// Smaller copies of a picture, for things that are far away. Drawing the full
// picture small would skip pixels, so eyes and buttons would flicker in and
// out as the camera moves. Every pixel of a copy is still one solid colour.

import { Surface, CLEAR, pack } from './surface.js';

const CRISPNESS = 0.7; // 0 leaves a copy as soft as shrinking makes it
const CRISPER = 1.2; // the same for a copy that has to stand out from what is around it
const LARGEST = 2; // times its own size, for such a copy; from closer by, its pixels are so large that they are clear anyway
const STEPS = 3; // widths to choose from, each time a picture seen from the side gets half as wide
const copies = new WeakMap(); // for each picture, its copies by height
const crispest = new WeakMap(); // for each picture, its latest crisp copy: each takes a while to make, but they would fill the memory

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

/**
 * A crisper copy at the height that the picture takes up on screen, larger than
 * it is as well. Every colour stays between those that the picture has in that
 * place. So nobody gets darker eyes or lighter edges than they were painted with.
 */
export function crisped(whole, onScreen) {
  const height = Math.min(whole.height * LARGEST, Math.max(1, Math.round(onScreen)));
  if (crispest.get(whole)?.height !== height) {
    const width = Math.max(1, Math.round((whole.width * height) / whole.height));
    crispest.set(whole, within(whole, sharpened(averaged(whole, width, height), CRISPER)));
  }
  return crispest.get(whole);
}

/** Each pixel is the average of what it covers, one pixel of the picture or more, or clear if most of that is. */
function averaged(whole, width, height) {
  const copy = new Surface(width, height);
  const across = whole.width / width;
  const down = whole.height / height;
  const [beside, above] = [Math.max(0, 1 - across) / 2, Math.max(0, 1 - down) / 2]; // for a larger copy
  const most = (Math.max(1, across) * Math.max(1, down)) / 2;
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y * down - above);
    const bottom = Math.min(whole.height, (y + 1) * down + above);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x * across - beside);
      const right = Math.min(whole.width, (x + 1) * across + beside);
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
      if (count >= most) copy.pixels[y * width + x] = pack(r / count, g / count, b / count);
    }
  }
  return copy;
}

/** Averaging softens a picture. Push each pixel back away from those around it. */
function sharpened(soft, amount = CRISPNESS) {
  const { width, height, pixels } = soft;
  const copy = new Surface(width, height);
  const crisp = (own, average) => Math.min(255, Math.max(0, own + amount * (own - average)));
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

/** Bring every colour of a copy back between the darkest and the lightest that the picture has there, for red, green and blue each. */
function within(whole, copy) {
  const { width, height, pixels } = copy;
  const across = whole.width / width;
  const down = whole.height / height;
  const [beside, above] = [Math.max(0, 1 - across) / 2, Math.max(0, 1 - down) / 2];
  const HAIR = 1e-6; // so that rounding doesn't let the next pixel in
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, Math.floor(y * down - above + HAIR));
    const bottom = Math.min(whole.height, (y + 1) * down + above - HAIR);
    for (let x = 0; x < width; x++) {
      const paint = pixels[y * width + x];
      if (paint === CLEAR) continue;
      const left = Math.max(0, Math.floor(x * across - beside + HAIR));
      const right = Math.min(whole.width, (x + 1) * across + beside - HAIR);
      let [r0, g0, b0, r1, g1, b1] = [255, 255, 255, 0, 0, 0];
      for (let row = top; row < bottom; row++) {
        for (let column = left; column < right; column++) {
          const near = whole.pixels[row * whole.width + column];
          if (near === CLEAR) continue;
          const [r, g, b] = [near & 255, (near >> 8) & 255, (near >> 16) & 255];
          if (r < r0) r0 = r;
          if (r > r1) r1 = r;
          if (g < g0) g0 = g;
          if (g > g1) g1 = g;
          if (b < b0) b0 = b;
          if (b > b1) b1 = b;
        }
      }
      pixels[y * width + x] = pack(
        Math.min(r1, Math.max(r0, paint & 255)),
        Math.min(g1, Math.max(g0, (paint >> 8) & 255)),
        Math.min(b1, Math.max(b0, (paint >> 16) & 255)),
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
