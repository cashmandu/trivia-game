// Fine, mixed colour without a picture: blossom, leaves, grass, moss, gravel,
// the grain of wood. Space is cut into small cells and each one gets one of a
// few colours, or is left open, always the same one, so nothing crawls about.

import { CLEAR, color } from './surface.js';

const FINEST = 1.4; // pixels; cells that would look smaller than this are made bigger, so they do not flicker

/** Ready to use: colors is a list, grain the size of a cell in metres (one number, or one each way), holes the share left open. */
export function speckled({ colors, grain = 0.05, holes = 0 }) {
  const cell = Array.isArray(grain) ? grain : [grain, grain, grain];
  return { paints: Uint32Array.from(colors, color), cell, finest: Math.min(...cell), holes: Math.round(holes * 1024) };
}

/** How many times bigger than usual the cells should be, where a pixel covers this many metres. */
export const coarseness = ({ finest }, metres) => (metres * FINEST <= finest ? 1 : 2 ** Math.ceil(Math.log2((metres * FINEST) / finest)));

/** The colour at a place, in metres, or CLEAR. */
export function speckleAt({ paints, cell, holes }, x, y, z, coarse) {
  const row = Math.floor(y / (cell[1] * coarse));
  const line = Math.floor(z / (cell[2] * coarse) + (row & 1) * 0.5);
  const across = Math.floor(x / (cell[0] * coarse) + ((row + line) & 1) * 0.5);
  let mixed = Math.imul(across, 73856093) ^ Math.imul(row, 19349663) ^ Math.imul(line, 83492791);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1540483477);
  mixed = (mixed ^ (mixed >>> 15)) >>> 0;
  if (holes && (mixed >>> 12) % 1024 < holes) return CLEAR;
  return paints[mixed - Math.floor(mixed / paints.length) * paints.length]; // what is left over; % is slow for numbers this big
}
