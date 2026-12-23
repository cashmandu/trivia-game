// Smaller copies of a picture, for things that are far away. Drawing the full
// picture small would skip pixels, so eyes and buttons would flicker in and
// out as the camera moves. Every pixel of a copy is still one solid colour.

import { Surface, CLEAR, pack } from './surface.js';

const CRISPNESS = 0.7; // 0 leaves a copy as soft as shrinking makes it
const copies = new WeakMap(); // for each picture, its copies by height

/** The picture at the height it takes up on screen, never larger than it is. */
export function shrunk(whole, onScreen) {
  const height = Math.max(1, Math.round(onScreen));
  if (height >= whole.height) return whole;
  if (!copies.has(whole)) copies.set(whole, new Map());
  const made = copies.get(whole);
  if (!made.has(height)) {
    const width = Math.max(1, Math.round((whole.width * height) / whole.height));
    made.set(height, sharpened(averaged(whole, width, height)));
  }
  return made.get(height);
}

/** Each pixel is the average of what it covers, or clear if most of that is. */
function averaged(whole, width, height) {
  const copy = new Surface(width, height);
  const across = whole.width / width;
  const down = whole.height / height;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const right = Math.min(whole.width, (x + 1) * across);
      const bottom = Math.min(whole.height, (y + 1) * down);
      const sum = new Sum();
      for (let row = Math.floor(y * down); row < bottom; row++) {
        for (let column = Math.floor(x * across); column < right; column++) {
          const wide = Math.min(right, column + 1) - Math.max(x * across, column);
          const tall = Math.min(bottom, row + 1) - Math.max(y * down, row);
          sum.add(whole.pixels[row * whole.width + column], wide * tall);
        }
      }
      if (sum.count >= (across * down) / 2) copy.pixels[y * width + x] = pack(...sum.average());
    }
  }
  return copy;
}

/** Averaging softens a picture. Push each pixel back away from those around it. */
function sharpened(soft) {
  const copy = new Surface(soft.width, soft.height);
  for (let y = 0; y < soft.height; y++) {
    for (let x = 0; x < soft.width; x++) {
      const paint = soft.get(x, y);
      if (paint === CLEAR) continue;
      const around = new Sum();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) around.add(soft.get(x + dx, y + dy));
      const channels = around.average().map((average, i) => {
        const own = (paint >> (i * 8)) & 255;
        return Math.min(255, Math.max(0, own + CRISPNESS * (own - average)));
      });
      copy.pixels[y * soft.width + x] = pack(...channels);
    }
  }
  return copy;
}

/** Adds up colours, leaving out clear pixels. */
class Sum {
  count = 0;
  total = [0, 0, 0];

  add(paint, amount = 1) {
    if (paint === CLEAR) return;
    this.count += amount;
    for (let i = 0; i < 3; i++) this.total[i] += ((paint >> (i * 8)) & 255) * amount;
  }

  average() {
    return this.total.map((total) => total / this.count);
  }
}
