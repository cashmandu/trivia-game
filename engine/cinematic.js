// The light of a film, over any room that asks for it with "cinematic". It goes
// over the smooth picture, under the lettering:
//   shade  soft shade in corners and under things (corners.js), and people with a round side (rounded.js)
//   glow   a halo round lamps (halo.js), and the beams of spotlights (beams.js)
//   mood   what no lamp reaches is darker and cooler, colours are a little deeper, and the corners of the picture darker
// All of it comes from what the renderer knows already: how far away each pixel
// is, what it shows and how much light falls on it.

import { Beams } from './beams.js';
import { Corners } from './corners.js';
import { FULL, Halo, between, rowBetween } from './halo.js';
import { smooth } from './lighting.js';
import { Rounded } from './rounded.js';

const LIT = 1.05; // light on a pixel that counts as well lit; with less it gets darker and cooler
const UNLIT = 1.2; // what stands for the light on what shines by itself, and on the sky
const [DARKER, COOLER, WARMER] = [0.27, 0.1, 0.065]; // most that the dark loses, that its blue gains and that its red loses
const DEEPER = 1.08; // colours
const CONTRAST = 0.5;
const TURNS = 0.36; // how bright something is that the contrast leaves as it is; darker gets darker and lighter lighter
const EDGE = 0.26; // most that the corners of the picture lose
const [SAFE, ROOM] = [252, 110]; // out of 255; what is nearer to the brightest than this gets less brighter, so it keeps its texture

export class Cinematic {
  /** The size of the picture on the feed. */
  constructor(width, height) {
    const size = width * height;
    this.colors = new Float32Array(size * 3);
    this.corners = new Corners(width, height);
    this.rounded = new Rounded(width, height);
    this.halo = new Halo(width, height);
    this.beams = new Beams(width, height);
    this.row = new Float32Array((width >> 1) * 3); // what glows, a row of it at a time
    this.airRow = new Float32Array((width >> 2) * 3);
    this.lens = new Float32Array(size); // what the corners of the picture keep
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [aside, above] = [(x * 2) / width - 1, (y * 2) / height - 1];
        this.lens[y * width + x] = 1 - EDGE * smooth((aside * aside + above * above * 0.7 - 0.5) / 1.25);
      }
    }
  }

  /** fine is the renderer that drew the room, over the one with the smooth picture of it, which is changed. */
  draw(fine, over, stage) {
    const { colors } = this;
    const { ids, lamps } = fine;
    const { pixels } = over.surface;
    for (let index = 0, i = 0; index < pixels.length; index++, i += 3) {
      const paint = pixels[index];
      colors[i] = paint & 255;
      colors[i + 1] = (paint >> 8) & 255;
      colors[i + 2] = (paint >> 16) & 255;
    }
    const flat = new Uint8Array(ids.size + 1);
    for (const [thing, id] of ids) if (thing.shape === 'card') flat[id] = 1;
    this.corners.draw(colors, fine, over, flat);
    this.rounded.draw(colors, over, stage, ids, lamps);
    this.shine(over.surface, this.halo.draw(colors, fine, over, ids, lamps));
    this.shine(over.surface, this.beams.draw(over, lamps));
    this.mood(fine, over);
  }

  /** Add a small picture of light, if there is one. The brighter something is already, the less it gains. */
  shine({ width, height }, light) {
    if (!light) return;
    const { colors } = this;
    const row = light.w === this.row.length / 3 ? this.row : this.airRow;
    const across = between(width, light.w);
    const down = between(height, light.h);
    const { before, after, part } = across;
    for (let y = 0; y < height; y++) {
      if (!rowBetween(light, down, y, row)) continue;
      for (let x = 0, at = y * width * 3; x < width; x++, at += 3) {
        const i = before[x] * 3;
        const j = after[x] * 3;
        const t = part[x];
        const red = colors[at];
        const green = colors[at + 1];
        const blue = colors[at + 2];
        colors[at] = red + (row[i] + (row[j] - row[i]) * t) * (1 - red / FULL);
        colors[at + 1] = green + (row[i + 1] + (row[j + 1] - row[i + 1]) * t) * (1 - green / FULL);
        colors[at + 2] = blue + (row[i + 2] + (row[j + 2] - row[i + 2]) * t) * (1 - blue / FULL);
      }
    }
  }

  /** What the lamps hardly reach falls away and cools down, and what they light stays as it is. Then the colours go back into the picture. */
  mood({ surface: { width: wide }, depth, glow, lighting: { light, base } }, { surface: { width, height, pixels } }) {
    const { colors, lens } = this;
    const ground = base[0] * 0.3 + base[1] * 0.55 + base[2] * 0.15;
    const litAt = (i) => (depth[i] === 0 || glow[i] !== 0 ? UNLIT : Math.min(UNLIT, ground + light[i * 3] * 0.3 + light[i * 3 + 1] * 0.55 + light[i * 3 + 2] * 0.15));
    for (let y = 0, index = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, index++, i += 3) {
        const from = (y * wide + x) * 2;
        const lit = (litAt(from) + litAt(from + wide + 1)) / 2; // two of its four, across from each other
        const dim = lit >= LIT ? 0 : smooth((LIT - lit) / LIT);
        const red = colors[i];
        const green = colors[i + 1];
        const blue = colors[i + 2];
        const grey = red * 0.3 + green * 0.55 + blue * 0.15;
        const bright = grey < 255 ? grey / 255 : 1;
        const dark = 1 - bright;
        let gain = (1 + CONTRAST * dark * (bright - TURNS)) * lens[index] * (1.04 - DARKER * dim);
        if (gain > 1) gain = 1 + (gain - 1) * smooth((SAFE - Math.max(red, green, blue)) / ROOM);
        const cool = Math.min(1, dim * 1.1 + dark * dark * dark * dark * 0.35);
        let r = (grey + (red - grey) * DEEPER) * gain * (1 - WARMER * cool);
        let g = (grey + (green - grey) * DEEPER) * gain;
        let b = (grey + (blue - grey) * DEEPER) * gain * (1 + COOLER * cool);
        if (r < 0) r = 0;
        if (g < 0) g = 0;
        if (b < 0) b = 0;
        const most = Math.max(r, g, b);
        if (most > 255) {
          const share = 255 / most; // too bright for the screen: turn all three down together, to keep the hue
          r *= share;
          g *= share;
          b *= share;
        }
        pixels[index] = (0xff000000 | ((b + 0.5) << 16) | ((g + 0.5) << 8) | (r + 0.5)) >>> 0;
      }
    }
  }
}
