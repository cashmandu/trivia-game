// Whoever talks to the person on the feed is a little crisper than everything
// else there, so that their face can be read. The smoothing of smooth.js mixes
// four looks into each pixel, and the pixels of a picture lie across those.
// Part of someone's colour therefore comes from a copy of the picture that has
// just one pixel for each of the feed, which leaves nothing to mix. Their
// outline, their light and all that is around them stay as they were.

import { CLEAR } from './surface.js';

const SHARE = Math.round(0.55 * 256); // of the colour that comes from the copy: 0 is as soft as the rest, 256 has no softness left

/**
 * Go over a flat picture that has just been drawn. points are its corners on
 * screen, as shape() has them, and paint(u, v) gives the colours of the copy.
 */
export function sharpen({ surface: { width, height, pixels }, owner, drawing, looks }, points, paint) {
  const plane = planeThrough(points);
  if (!plane) return;
  const [across, down] = [points.map(({ x }) => x), points.map(({ y }) => y)];
  const left = Math.max(0, Math.floor(Math.min(...across) / looks));
  const right = Math.min(width / looks, Math.ceil(Math.max(...across) / looks));
  const top = Math.max(0, Math.floor(Math.min(...down) / looks));
  const bottom = Math.min(height / looks, Math.ceil(Math.max(...down) / looks));
  const { d, u, v } = plane;
  for (let y = top; y < bottom; y++) {
    const py = (y + 0.5) * looks;
    for (let x = left; x < right; x++) {
      const first = (y * width + x) * looks;
      const px = (x + 0.5) * looks;
      const near = d.start + px * d.across + py * d.down;
      const from = (v.start + px * v.across + py * v.down) / near;
      if (near <= 0 || from < 0 || from >= 1) continue;
      const crisp = paint((u.start + px * u.across + py * u.down) / near, from);
      if (crisp === CLEAR) continue;
      for (let row = first, end = first + looks * width; row < end; row += width) {
        for (let index = row; index < row + looks; index++) {
          if (owner[index] === drawing) pixels[index] = blended(pixels[index], crisp);
        }
      }
    }
  }
}

/** Two colours at a time, with room above each for what they add up to. */
function blended(soft, crisp) {
  const redBlue = (soft & 0xff00ff) * (256 - SHARE) + (crisp & 0xff00ff) * SHARE + 0x800080;
  const green = (soft & 0xff00) * (256 - SHARE) + (crisp & 0xff00) * SHARE + 0x8000;
  return (0xff000000 | ((redBlue >>> 8) & 0xff00ff) | ((green >>> 8) & 0xff00)) >>> 0;
}

/** How d, u and v go on across the screen. They change evenly, so three corners say it all. Null if the picture is seen from its edge. */
function planeThrough([a, ...others]) {
  for (let i = 1; i < others.length; i++) {
    const [b, c] = [others[i - 1], others[i]];
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(area) < 1e-9) continue;
    const along = (key) => {
      const [toB, toC] = [b[key] - a[key], c[key] - a[key]];
      const across = (toB * (c.y - a.y) - toC * (b.y - a.y)) / area;
      const down = (toC * (b.x - a.x) - toB * (c.x - a.x)) / area;
      return { start: a[key] - a.x * across - a.y * down, across, down };
    };
    return { d: along('d'), u: along('u'), v: along('v') };
  }
  return null;
}
