// A length of cloth that hangs upright along a line, such as canvas coming off
// a roller: a solid that is made anew whenever the line changes.

import { solidFrom } from './solids.js';

const ROWS = 4; // of points, from the hem to the top
const THICK = 0.006; // metres between its two sides
const FOLD = 0.6; // metres from one fold to the next
const SLANT = 0.9; // how far the folds lean, in radians from the hem to the top

/**
 * The solid, in a box of the given size. line: the points [east, up, north] of
 * its hem, from its middle. drawn: how many of them to make, if not all.
 */
export function clothAlong(line, { size, folds, color, speckle, grain, drawn }) {
  const far = lengthsOf(line); // from its loose end
  const long = far.at(-1);
  const across = line.map((_, i) => squareTo(line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]));
  const side = (out) =>
    Array.from({ length: ROWS }, (_, row) => {
      const up = row / (ROWS - 1);
      return line.slice(0, drawn ?? line.length).map(([x, y, z], i) => {
        // Pulled tight at the end where it comes from, it has no folds there.
        const loose = Math.min(1, (long - far[i]) / (2 * FOLD));
        const wave = folds * loose * Math.sin((far[i] / FOLD) * Math.PI * 2 + up * SLANT) + out;
        return [x + across[i][0] * wave, y + up * size[1], z + across[i][1] * wave];
      });
    });
  const cloth = { color, speckle, grain };
  const solid = solidFrom({ size, parts: [{ ...cloth, skin: side(THICK / 2) }, { ...cloth, skin: side(-THICK / 2).map((row) => row.reverse()) }] });
  const flat = (along) => Array.from({ length: ROWS }, (_, row) => along.flatMap((metres) => [metres / size[0], row / (ROWS - 1), 0])).flat();
  const made = far.slice(0, drawn ?? far.length);
  return { ...solid, woven: Float64Array.from([...flat(made), ...flat(made.reverse())]) }; // where each corner is on the cloth laid flat
}

/** How far along the line each of its points is, in metres. */
function lengthsOf(line) {
  let far = 0;
  return line.map((point, i) => (far += i ? Math.hypot(point[0] - line[i - 1][0], point[2] - line[i - 1][2]) : 0));
}

/** Level, and square to the way from one point to another. */
function squareTo([ax, , az], [bx, , bz]) {
  const long = Math.hypot(bx - ax, bz - az) || 1;
  return [(bz - az) / long, -(bx - ax) / long];
}
