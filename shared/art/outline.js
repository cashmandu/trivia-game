import { CLEAR, color } from '../../engine/surface.js';

export const INK = '#0b0b12';

/** One dark pixel all the way round, so art stands out from any wall. */
export function outline(surface) {
  const { width, height } = surface;
  const before = surface.pixels.slice();
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && before[y * width + x] !== CLEAR;
  const ink = color(INK);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) surface.pixels[y * width + x] = ink;
    }
  }
}
