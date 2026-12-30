// What shines gives off a soft halo, as it does through a real lens: glowing
// things, and lamps that can be seen themselves. A lamp that is aimed has one
// only for who it shines at: from behind or beside it there is none. It is made of the bright parts
// of the picture alone, spread out at a half, a quarter, an eighth and a
// sixteenth of its size.

import { toView } from './camera.js';
import { smooth } from './lighting.js';

const [DIM, BRIGHT] = [95, 205]; // out of 255; what glows less than the first has no halo, and more than the second has all of it
const LEVELS = [0.42, 0.52, 0.62, 0.6]; // how much the halo at each size counts
const LAMP = 0.16; // metres; half as wide as a lamp looks
const LAMP_LIGHT = 210;
export const FULL = 262; // a colour can hardly get past this; the nearer it is, the less is added

export class Halo {
  /** The size of the picture on the feed. */
  constructor(width, height) {
    this.levels = LEVELS.map((share, k) => {
      const [w, h] = [Math.ceil((width >> 1) / 2 ** k), Math.ceil((height >> 1) / 2 ** k)];
      return { share, w, h, a: new Float32Array(w * h * 3), b: new Float32Array(w * h * 3) };
    });
  }

  /** Gives a picture of half the size with what is to be added, or null if nothing shines. */
  draw(colors, fine, over, ids, lamps) {
    const { levels } = this;
    const [first] = levels;
    const some = this.shining(fine, atTheEye(fine.view, ids, lamps));
    if (some) this.withoutWalls();
    if (!this.bulbs(colors, over, ids, lamps) && !some) return null;
    for (let k = 0; k < levels.length; k++) {
      if (k) halve(levels[k - 1], levels[k]);
      soften(levels[k]);
      soften(levels[k]);
    }
    // From the smallest up, each on top of the one that is twice as wide.
    const last = levels[levels.length - 1];
    for (let i = 0; i < last.a.length; i++) last.a[i] *= last.share;
    for (let k = levels.length - 1; k > 0; k--) spread(levels[k], levels[k - 1]);
    return first;
  }

  /** The light of all that glows, at half the size of the picture. shares is how much of its light each thing sends this way. */
  shining({ glow, owner, surface: { width, pixels } }, shares) {
    const { w, h, a } = this.levels[0];
    a.fill(0);
    const inFours = new Uint32Array(glow.buffer, glow.byteOffset, glow.length >> 2); // hardly anything shines, so rule out four pixels at once
    let some = false;
    for (let y = 0; y < h * 4; y++) {
      const row = (y >> 2) * w;
      for (let x = 0, index = y * width; x < w * 4; x++, index++) {
        if ((x & 3) === 0 && inFours[index >> 2] === 0) {
          x += 3;
          index += 3;
          continue;
        }
        if ((glow[index] & 1) === 0) continue;
        const paint = pixels[index];
        const r = paint & 255;
        const g = (paint >> 8) & 255;
        const b = (paint >> 16) & 255;
        const bright = r * 0.35 + g * 0.5 + b * 0.15;
        const strong = glow[index] >> 1 || (bright <= DIM ? 0 : smooth((bright - DIM) / (BRIGHT - DIM))); // see dazzling() in solids.js
        const share = (strong * shares[owner[index]]) / 16;
        if (share === 0) continue;
        const at = (row + (x >> 2)) * 3;
        a[at] += r * share;
        a[at + 1] += g * share;
        a[at + 2] += b * share;
        some = true;
      }
    }
    return some;
  }

  /** A wall that shines all over is a picture, not a lamp. Only what is brighter than all around it keeps its light. */
  withoutWalls() {
    const { levels } = this;
    const [first] = levels;
    for (let k = 1; k < levels.length; k++) halve(levels[k - 1], levels[k]);
    const last = levels[levels.length - 1];
    soften(last);
    const row = new Float32Array(last.w * 3);
    const across = between(first.w, last.w);
    const down = between(first.h, last.h);
    for (let y = 0; y < first.h; y++) {
      if (!rowBetween(last, down, y, row)) continue;
      for (let x = 0, at = y * first.w * 3; x < first.w; x++, at += 3) {
        const i = across.before[x] * 3;
        const j = across.after[x] * 3;
        const t = across.part[x];
        for (let n = 0; n < 3; n++) first.a[at + n] = Math.max(0, first.a[at + n] - (row[i + n] + (row[j + n] - row[i + n]) * t) * 0.95) * 1.25;
      }
    }
  }

  /** A bright spot where a lamp can be seen whose bulb does not glow by itself: as much of it as is in sight. */
  bulbs(colors, { view, owner, surface: { width, height } }, ids, lamps) {
    const { w, h, a } = this.levels[0];
    let some = false;
    for (const lamp of lamps) {
      const id = ids.get(lamp.on);
      if (!id) continue; // it lights the room, but there is nothing to see
      const [right, up, forward] = toView(view, [lamp.x, lamp.y, lamp.z]);
      if (forward < 0.5 || forward > 40) continue;
      const toUs = shineAt(lamp, view.eye);
      if (toUs === 0) continue; // it shines another way
      const x = view.centerX + (right * view.focal) / forward;
      const y = view.centerY - (up * view.focal) / forward;
      const size = Math.min(9, Math.max(0.7, (LAMP * view.focal) / forward)); // half its width, in pixels
      let [seen, bright] = [0, 0];
      for (let k = 0; k < 25; k++) {
        const px = Math.round(x + ((k % 5) - 2) * size * 0.5);
        const py = Math.round(y + (Math.floor(k / 5) - 2) * size * 0.5);
        if (px < 0 || py < 0 || px >= width || py >= height || owner[py * width + px] !== id) continue;
        const i = (py * width + px) * 3;
        seen++;
        bright += colors[i] * 0.3 + colors[i + 1] * 0.55 + colors[i + 2] * 0.15;
      }
      const lit = seen && smooth((bright / seen - 110) / 90);
      if (!lit) continue;
      some = true;
      const share = ((seen / 25) * Math.min(1.3, lamp.reach / 9) * LAMP_LIGHT * lit * toUs) / Math.max(...lamp.tint);
      const half = size / 2;
      for (let j = Math.max(0, Math.floor(y / 2 - half - 1)); j < Math.min(h, y / 2 + half + 1); j++) {
        for (let i = Math.max(0, Math.floor(x / 2 - half - 1)); i < Math.min(w, x / 2 + half + 1); i++) {
          const near = Math.min(1, half + 0.5 - Math.hypot(i + 0.5 - x / 2, j + 0.5 - y / 2));
          if (near <= 0) continue;
          const at = (j * w + i) * 3;
          for (let n = 0; n < 3; n++) a[at + n] = Math.max(a[at + n], lamp.tint[n] * share * near);
        }
      }
    }
    return some;
  }
}

/** How much of its light a lamp sends to an eye, from 0 to 1. */
function shineAt({ x, y, z, toward, towardX, towardY, towardZ, inner, outer }, eye) {
  if (!toward) return 1;
  const [dx, dy, dz] = [eye[0] - x, eye[1] - y, eye[2] - z];
  const straight = (dx * towardX + dy * towardY + dz * towardZ) / (Math.hypot(dx, dy, dz) || 1);
  return smooth((straight - outer) / (inner - outer));
}

/** The same for all that is in sight, by its number: 1 for what is no lamp. */
function atTheEye(view, ids, lamps) {
  const shares = new Float32Array(ids.size + 1).fill(1);
  const seen = new Set();
  for (const lamp of lamps) {
    const id = ids.get(lamp.on);
    if (!id) continue;
    const share = shineAt(lamp, view.eye);
    shares[id] = seen.has(id) ? Math.max(shares[id], share) : share;
    seen.add(id);
  }
  return shares;
}

/** Where each pixel of a row, or of a column, falls between those of a smaller picture. */
const remembered = new Map();
export function between(large, small) {
  const name = `${large} ${small}`;
  if (!remembered.has(name)) {
    const step = 2 ** Math.round(Math.log2(large / small));
    const [before, after, part] = [new Int32Array(large), new Int32Array(large), new Float32Array(large)];
    for (let i = 0; i < large; i++) {
      const at = Math.min(small - 1, Math.max(0, (i + 0.5) / step - 0.5));
      before[i] = Math.floor(at);
      after[i] = Math.min(small - 1, before[i] + 1);
      part[i] = at - before[i];
    }
    remembered.set(name, { before, after, part });
  }
  return remembered.get(name);
}

/** A row of a small picture at the height that a row of a larger one falls. False if there is nothing in it. */
export function rowBetween({ w, a }, { before, after, part }, y, row) {
  const from = before[y] * w * 3;
  const to = after[y] * w * 3;
  const share = part[y];
  let sum = 0;
  for (let i = 0; i < row.length; i++) sum += row[i] = a[from + i] + (a[to + i] - a[from + i]) * share;
  return sum > 0.5;
}

/** Add a small picture to one twice its size, as two lights add up on a screen: together they never get past the brightest it can be. */
function spread(small, large) {
  const across = between(large.w, small.w);
  const down = between(large.h, small.h);
  const { a, share } = large;
  const row = new Float32Array(small.w * 3);
  for (let y = 0; y < large.h; y++) {
    const some = rowBetween(small, down, y, row);
    for (let x = 0, at = y * large.w * 3; x < large.w; x++, at += 3) {
      const i = across.before[x] * 3;
      const j = across.after[x] * 3;
      const t = across.part[x];
      for (let n = 0; n < 3; n++) {
        const own = a[at + n] * share;
        a[at + n] = some ? own + (row[i + n] + (row[j + n] - row[i + n]) * t) * (1 - own / FULL) : own;
      }
    }
  }
}

function halve({ w: wide, h: tall, a: from }, { w, h, a }) {
  for (let y = 0; y < h; y++) {
    const above = y * 2 * wide;
    const under = Math.min(tall - 1, y * 2 + 1) * wide;
    for (let x = 0; x < w; x++) {
      const left = x * 2;
      const right = Math.min(wide - 1, left + 1);
      const at = (y * w + x) * 3;
      const [p, q, r, s] = [(above + left) * 3, (above + right) * 3, (under + left) * 3, (under + right) * 3];
      a[at] = (from[p] + from[q] + from[r] + from[s]) / 4;
      a[at + 1] = (from[p + 1] + from[q + 1] + from[r + 1] + from[s + 1]) / 4;
      a[at + 2] = (from[p + 2] + from[q + 2] + from[r + 2] + from[s + 2]) / 4;
    }
  }
}

/** Blur a picture a little, first across and then down. b is room to work in. */
export function soften({ w, h, a, b }) {
  const wide = w * 3;
  for (let y = 0; y < h; y++) {
    const first = y * wide;
    const last = first + wide - 3;
    for (let x = 0; x < w; x++) {
      const at = first + x * 3;
      const l = x > 0 ? at - 3 : first;
      const l2 = x > 1 ? at - 6 : first;
      const r = x < w - 1 ? at + 3 : last;
      const r2 = x < w - 2 ? at + 6 : last;
      b[at] = a[at] * 0.36 + (a[l] + a[r]) * 0.24 + (a[l2] + a[r2]) * 0.08;
      b[at + 1] = a[at + 1] * 0.36 + (a[l + 1] + a[r + 1]) * 0.24 + (a[l2 + 1] + a[r2 + 1]) * 0.08;
      b[at + 2] = a[at + 2] * 0.36 + (a[l + 2] + a[r + 2]) * 0.24 + (a[l2 + 2] + a[r2 + 2]) * 0.08;
    }
  }
  for (let y = 0; y < h; y++) {
    const at = y * wide;
    const u = Math.max(0, y - 1) * wide;
    const u2 = Math.max(0, y - 2) * wide;
    const d = Math.min(h - 1, y + 1) * wide;
    const d2 = Math.min(h - 1, y + 2) * wide;
    for (let i = 0; i < wide; i++) a[at + i] = b[at + i] * 0.36 + (b[u + i] + b[d + i]) * 0.24 + (b[u2 + i] + b[d2 + i]) * 0.08;
  }
}
