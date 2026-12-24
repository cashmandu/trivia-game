// Walls and paving of cut stones, worked out from the size of the stones. Each
// stone has its own tone and a rough face. What is smaller than a pixel melts
// together, so nothing flickers as someone comes closer.

import { color, pack } from './surface.js';

const ROUGH = 0.09; // metres; the size of the bumps on a stone
const PALEST = 1.1; // how light the upper edge of a stone is, where light catches it

/**
 * Ready to use. size: [width, height] of a stone. joint: metres between two.
 * colors: the tones the stones come in. gap: the colour of a joint. rough: 0
 * for smooth, 1 for hewn. uneven: how much the widths differ, 0 to 1.
 */
export function masonry({ size: [width, height], joint = 0.02, colors, gap = '#2a221a', rough = 0.3, uneven = 0.5 }) {
  return { width, height, joint, paints: colors.map(channels), gap: channels(gap), rough, uneven };
}

/** What is wrong with "stones", as a list of ends of sentences. */
export function problemsWithStones({ size, colors } = {}) {
  const problems = [];
  if (!(size?.length === 2 && size.every((metres) => metres > 0))) problems.push('has "stones" that need a "size" of [width, height] in metres');
  if (!(Array.isArray(colors) && colors.length)) problems.push('has "stones" that need a list of "colors"');
  return problems;
}

/** The colour at a place on the wall, in metres, where a pixel covers this many metres each way. */
export function stoneAt({ width, height, joint, paints, gap, rough, uneven }, across, up, wide, tall = wide) {
  const row = Math.floor(up / height);
  // Every row starts somewhere else, and pairs of stones share their width unevenly.
  const along = across / width + (row & 1) * 0.5 + noise(row, 7) * 0.4;
  const pair = Math.floor(along / 2);
  const split = 1 + (noise(pair, row) - 0.5) * uneven;
  const inPair = along - pair * 2;
  const second = inPair >= split;
  const left = second ? split : 0;
  const right = second ? 2 : split;
  const beside = Math.min(inPair - left, right - inPair) * width; // metres to the nearest upright joint
  const above = (row + 1) * height - up;
  const below = up - row * height;
  const open = Math.max(covered(beside, joint / 2, wide), covered(Math.min(above, below), joint / 2, tall));
  const stone = pair * 2 + (second ? 1 : 0);
  const paint = paints[Math.floor(noise(stone, row * 3 + 1) * paints.length)];
  let tone = 0.9 + noise(stone, row * 5 + 2) * 0.2;
  const pixel = Math.max(wide, tall);
  if (rough && pixel < ROUGH) {
    const bump = noise(Math.floor(across / ROUGH + noise(Math.floor(up / ROUGH), 3)), Math.floor(up / ROUGH) + 91);
    tone *= 1 + (bump - 0.5) * rough * (1 - pixel / ROUGH);
  }
  if (above < joint * 2) tone *= 1 + (PALEST - 1) * (1 - open);
  const mix = (k) => Math.min(255, paint[k] * tone + (gap[k] - paint[k] * tone) * open);
  return pack(mix(0), mix(1), mix(2));
}

/** How much of a pixel this wide lies within `half` of a line it is `away` from. */
const covered = (away, half, pixel) => Math.max(0, Math.min(1, (Math.min(away + pixel / 2, half) - Math.max(away - pixel / 2, -half)) / pixel));

/** Always the same number for the same two, from 0 to 1. */
function noise(a, b) {
  let mixed = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1540483477);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
}

const channels = (paint) => {
  const value = color(paint);
  return [value & 255, (value >> 8) & 255, (value >> 16) & 255];
};
