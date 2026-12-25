// Walls and paving of cut stones, worked out from the size of the stones. Each
// stone has its own tone and a rough face. What is smaller than a pixel melts
// together, so nothing flickers as someone comes closer.

import { color, pack } from './surface.js';

const ROUGH = 0.09; // metres; the size of the bumps on a stone
const PALEST = 1.1; // how light the upper edge of a stone is, where light catches it

/**
 * Ready to use. size: [width, height] of a stone. joint: metres between two.
 * colors: the tones the stones come in. gap: the colour of a joint. rough: 0
 * for smooth, 1 for hewn. uneven: how much the widths differ, 0 to 1. even:
 * every row starts at the same place, as tiles do, and the windows of a house.
 */
export function masonry({ size: [width, height], joint = 0.02, colors, gap = '#2a221a', rough = 0.3, uneven = 0.5, even = false }) {
  return { width, height, joint, paints: colors.map(channels), gap: channels(gap), rough, uneven, even, last: new Float64Array(12).fill(NaN) };
}

/** What is wrong with "stones", as a list of ends of sentences. */
export function problemsWithStones({ size, colors } = {}) {
  const problems = [];
  if (!(size?.length === 2 && size.every((metres) => metres > 0))) problems.push('has "stones" that need a "size" of [width, height] in metres');
  if (!(Array.isArray(colors) && colors.length)) problems.push('has "stones" that need a list of "colors"');
  return problems;
}

// Next to one pixel there is usually another on the same stone. So the wall
// remembers what it worked out last, in stones.last, and where that was.
const [ROW, SHIFT, PAIR, SPLIT, STONE, PAINT, TONE, BUMP_ROW, BUMP_SHIFT, BUMP_CELL, BUMP] = Array.from({ length: 11 }, (_, i) => i);

/** The colour at a place on the wall, in metres, where a pixel covers this many metres each way. */
export function stoneAt(stones, across, up, wide, tall = wide) {
  const { width, height, joint, paints, gap, rough, uneven, even, last } = stones;
  const row = Math.floor(up / height);
  if (row !== last[ROW]) {
    last[ROW] = row;
    last[SHIFT] = noise(row, 7) * 0.4;
    last[PAIR] = last[STONE] = NaN;
  }
  // Every row starts somewhere else, unless they are even, and pairs of stones share their width unevenly.
  const along = across / width + (even ? 0 : (row & 1) * 0.5 + last[SHIFT]);
  const pair = Math.floor(along / 2);
  if (pair !== last[PAIR]) {
    last[PAIR] = pair;
    last[SPLIT] = 1 + (noise(pair, row) - 0.5) * uneven;
  }
  const split = last[SPLIT];
  const inPair = along - pair * 2;
  const second = inPair >= split;
  const left = second ? split : 0;
  const right = second ? 2 : split;
  const beside = Math.min(inPair - left, right - inPair) * width; // metres to the nearest upright joint
  const above = (row + 1) * height - up;
  const below = up - row * height;
  const open = Math.max(covered(beside, joint / 2, wide), covered(Math.min(above, below), joint / 2, tall));
  const stone = pair * 2 + (second ? 1 : 0);
  if (stone !== last[STONE]) {
    last[STONE] = stone;
    last[PAINT] = Math.floor(noise(stone, row * 3 + 1) * paints.length);
    last[TONE] = 0.9 + noise(stone, row * 5 + 2) * 0.2;
  }
  const paint = paints[last[PAINT]];
  let tone = last[TONE];
  const pixel = Math.max(wide, tall);
  if (rough && pixel < ROUGH) {
    const line = Math.floor(up / ROUGH);
    if (line !== last[BUMP_ROW]) {
      last[BUMP_ROW] = line;
      last[BUMP_SHIFT] = noise(line, 3);
      last[BUMP_CELL] = NaN;
    }
    const cell = Math.floor(across / ROUGH + last[BUMP_SHIFT]);
    if (cell !== last[BUMP_CELL]) {
      last[BUMP_CELL] = cell;
      last[BUMP] = noise(cell, line + 91);
    }
    tone *= 1 + (last[BUMP] - 0.5) * rough * (1 - pixel / ROUGH);
  }
  if (above < joint * 2) tone *= 1 + (PALEST - 1) * (1 - open);
  const red = paint[0] * tone;
  const green = paint[1] * tone;
  const blue = paint[2] * tone;
  return pack(Math.min(255, red + (gap[0] - red) * open), Math.min(255, green + (gap[1] - green) * open), Math.min(255, blue + (gap[2] - blue) * open));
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
