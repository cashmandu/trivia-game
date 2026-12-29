// Things that happen to the camera itself: darkness, water, blood, cracks, fire.
// Each is a number from 0 (none) to 1 (covers the lens).

import { CLEAR, color, mix } from './surface.js';

export const LENS_STYLES = ['dark', 'water', 'blood', 'cracks', 'fire'];
const CLEAREST = 0.35; // how much of a picture of water shows over something touching the lens
const FLAMES = [
  { edge: 0.22, paint: '#fff1cc' },
  { edge: 0.42, paint: '#ffc532' },
  { edge: 0.68, paint: '#ff8a2a' },
  { edge: 0.88, paint: '#e84122' },
  { edge: 1, paint: '#7a2412' },
];

export const clearLens = () => ({
  ...Object.fromEntries(LENS_STYLES.map((style) => [style, 0])),
  pictures: {}, // art to use for a style, in place of the drawn one
  bag: null, // over their head: how far down, as in bag.js
});

/**
 * pictureOf(style) gives a style's picture, if it has one. Things close to the
 * lens show through a picture of water: murk(pixel) is 0 for something at the
 * lens, up to 1 for something too far off to see.
 */
export function drawLens(surface, lens, pictureOf = () => undefined, murk = () => 1) {
  const { width, height } = surface;
  if (lens.water > 0) {
    const top = Math.round(height * (1 - lens.water));
    const picture = pictureOf('water');
    for (let y = top; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        const seen = surface.pixels[index];
        const water = picture ? picture.get(x, y - top) : CLEAR;
        if (water !== CLEAR) surface.pixels[index] = mix(seen, water, CLEAREST + (1 - CLEAREST) * murk(index));
        else surface.pixels[index] = y - top < 2 ? color('#9fe0d8') : mix(seen, '#0c4a55', 0.5);
      }
    }
  }
  if (lens.blood > 0 && !reveal(surface, 'blood', lens.blood, pictureOf)) {
    for (let i = 0; i < 26 * lens.blood; i++) {
      const x = scatter(i, 1) * width;
      const y = scatter(i, 2) * height * 0.8;
      const size = 4 + scatter(i, 3) * 20;
      surface.ellipse(x, y, size, size * 0.8, i % 3 ? '#8a081c' : '#b3122a');
      surface.rect(x - size / 4, y, size / 2, size * (1 + lens.blood), i % 3 ? '#8a081c' : '#b3122a');
    }
  }
  if (lens.cracks > 0 && !reveal(surface, 'cracks', lens.cracks, pictureOf)) {
    const [cx, cy] = [width * 0.55, height * 0.45];
    for (let i = 0; i < 11; i++) {
      const angle = (i / 11) * Math.PI * 2 + scatter(i, 4) * 0.5;
      const reach = lens.cracks * width * (0.3 + scatter(i, 5) * 0.4);
      const [mx, my] = [cx + Math.cos(angle) * reach * 0.5, cy + Math.sin(angle) * reach * 0.5];
      const bend = angle + (scatter(i, 6) - 0.5);
      surface.line(cx, cy, mx, my, '#dfe9ea');
      surface.line(mx, my, mx + Math.cos(bend) * reach * 0.5, my + Math.sin(bend) * reach * 0.5, '#aebcc0');
    }
  }
  if (lens.fire > 0 && !reveal(surface, 'fire', lens.fire, pictureOf)) {
    // A ragged ball of flame that swells from low in the middle.
    const [cx, cy] = [width * 0.5, height * 0.7];
    const full = Math.hypot(width / 2, cy) * 1.5;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const angle = Math.atan2(y - cy, x - cx);
        const ragged = 1 + 0.12 * Math.sin(angle * 7 + 1) + 0.08 * Math.sin(angle * 17) + 0.05 * Math.sin(angle * 31);
        const out = Math.hypot(x - cx, y - cy) / (full * lens.fire * ragged);
        const flame = FLAMES.find(({ edge }) => out < edge);
        if (flame) surface.set(x, y, flame.paint);
      }
    }
  }
  if (lens.dark > 0) {
    const [top, bottom] = openRows(lens, height);
    surface.rect(0, 0, width, top, '#000000');
    surface.rect(0, bottom, width, height, '#000000');
  }
}

/** The first row that the dark leaves open and the one after the last. It closes in from the edges like an eye shutting. */
export function openRows({ dark }, height) {
  const open = Math.round((height / 2) * (1 - dark));
  return [height / 2 - open, height / 2 + open];
}

// How each picture comes into view: how far along a pixel is, 0 first, 1 last.
const REVEALS = {
  blood: (x, y) => 0.75 * y + 0.25 * scatter(Math.floor(x * 40), 9), // runs down in drips
  cracks: (x, y) => Math.hypot(x - 0.5, y - 0.5) / 0.71, // out from the middle
  fire: (x, y) => Math.hypot(x - 0.5, y - 1) / 1.12, // up from the bottom
};

/** Show part of a style's picture. False if it has none. */
function reveal(surface, style, amount, pictureOf) {
  const picture = pictureOf(style);
  if (!picture) return false;
  const { width, height } = picture;
  picture.pixels.forEach((paint, i) => {
    const x = i % width;
    const y = (i - x) / width;
    if (paint !== CLEAR && REVEALS[style](x / width, y / height) <= amount) surface.set(x, y, paint);
  });
  return true;
}

/** The same "random" number every time, so splats never crawl around. */
export function scatter(seed, salt) {
  const value = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}
