// Smaller copies of a picture, for things that are far away. Drawing the full
// picture small would skip pixels, so eyes and buttons would flicker in and
// out as the camera moves. Every pixel of a copy is still one solid colour.

import { Surface, CLEAR, pack } from './surface.js';

const CRISPNESS = 0.7; // 0 leaves a copy as soft as shrinking makes it
const STEPS = 3; // widths to choose from, each time a picture seen from the side gets half as wide
const copies = new WeakMap(); // for each picture, its copies by height

/**
 * The picture at the height it takes up on screen, never larger than it is.
 * narrowed: how much of its width is left when it is seen from the side, 0 to 1.
 */
export function shrunk(whole, onScreen, narrowed = 1) {
  const height = Math.min(whole.height, Math.max(1, Math.round(onScreen)));
  const steps = Math.min(8, Math.max(0, Math.floor(-Math.log2(Math.max(narrowed, 0.01)) * STEPS))); // a few widths do
  if (height === whole.height && !steps) return whole;
  if (!copies.has(whole)) copies.set(whole, new Map());
  const made = copies.get(whole);
  const key = height * 10 + steps;
  if (!made.has(key)) {
    const width = Math.max(1, Math.round((whole.width * height) / whole.height / 2 ** (steps / STEPS)));
    made.set(key, sharpened(averaged(whole, width, height)));
  }
  return made.get(key);
}

/** Each pixel is the average of what it covers, or clear if most of that is. */
function averaged(whole, width, height) {
  const copy = new Surface(width, height);
  const across = whole.width / width;
  const down = whole.height / height;
  for (let y = 0; y < height; y++) {
    const top = y * down;
    const bottom = Math.min(whole.height, (y + 1) * down);
    for (let x = 0; x < width; x++) {
      const left = x * across;
      const right = Math.min(whole.width, (x + 1) * across);
      let count = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let row = Math.floor(top); row < bottom; row++) {
        const tall = Math.min(bottom, row + 1) - Math.max(top, row);
        for (let column = Math.floor(left); column < right; column++) {
          const paint = whole.pixels[row * whole.width + column];
          if (paint === CLEAR) continue;
          const amount = (Math.min(right, column + 1) - Math.max(left, column)) * tall;
          count += amount;
          r += (paint & 255) * amount;
          g += ((paint >> 8) & 255) * amount;
          b += ((paint >> 16) & 255) * amount;
        }
      }
      if (count >= (across * down) / 2) copy.pixels[y * width + x] = pack(r / count, g / count, b / count);
    }
  }
  return copy;
}

/** Averaging softens a picture. Push each pixel back away from those around it. */
function sharpened(soft) {
  const { width, height, pixels } = soft;
  const copy = new Surface(width, height);
  const crisp = (own, average) => Math.min(255, Math.max(0, own + CRISPNESS * (own - average)));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const paint = pixels[y * width + x];
      if (paint === CLEAR) continue;
      let count = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row++) {
        for (let column = Math.max(0, x - 1); column <= Math.min(width - 1, x + 1); column++) {
          const near = pixels[row * width + column];
          if (near === CLEAR) continue;
          count++;
          r += near & 255;
          g += (near >> 8) & 255;
          b += (near >> 16) & 255;
        }
      }
      copy.pixels[y * width + x] = pack(
        crisp(paint & 255, r / count),
        crisp((paint >> 8) & 255, g / count),
        crisp((paint >> 16) & 255, b / count),
      );
    }
  }
  return copy;
}

const checked = new WeakMap();

/** Is every pixel of a picture painted? */
export function holeless(picture) {
  if (!checked.has(picture)) checked.set(picture, !picture.pixels.includes(CLEAR));
  return checked.get(picture);
}
