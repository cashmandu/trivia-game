// The route of someone or something through a few places.

import { toDegrees } from '../engine/camera.js';
import { betweenPoints } from './ease.js';

const CORNER = 2.5; // metres before and after a corner over which it is rounded off
export const AHEAD = 2; // metres; people look this far along their path, so they turn into a bend
const PIECES = 12; // straight pieces in a rounded corner

const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** The same route with its corners rounded off. */
function rounded(stops) {
  const route = [stops[0]];
  for (let i = 1; i < stops.length - 1; i++) {
    const [before, corner, after] = [stops[i - 1], stops[i], stops[i + 1]];
    const [into, out] = [distance(before, corner), distance(corner, after)];
    if (into < 0.01 || out < 0.01) continue;
    const reach = Math.min(CORNER, into / 2, out / 2);
    const [enter, leave] = [betweenPoints(corner, before, reach / into), betweenPoints(corner, after, reach / out)];
    for (let piece = 0; piece <= PIECES; piece++) {
      const t = piece / PIECES;
      route.push(betweenPoints(betweenPoints(enter, corner, t), betweenPoints(corner, leave, t), t));
    }
  }
  return [...route, stops.at(-1)];
}

/**
 * The way through some points, each [x, y, z]. Gives its length in metres,
 * at(metres), and heading(metres), the way it leads there. last is the length
 * of its last stretch. ahead is how many metres along the way they look.
 */
export function pathThrough(stops, ahead = AHEAD) {
  const points = rounded(stops);
  const starts = [0]; // how far along each point is
  for (let i = 1; i < points.length; i++) starts.push(starts[i - 1] + distance(points[i - 1], points[i]));
  const length = starts.at(-1);
  const at = (along) => {
    if (length === 0) return [...points[0]];
    if (along === length) return [...points.at(-1)];
    let i = 1;
    while (i < points.length - 1 && starts[i] <= along) i++; // past the end, straight on
    return betweenPoints(points[i - 1], points[i], (along - starts[i - 1]) / (starts[i] - starts[i - 1]));
  };
  const heading = (along) => {
    const [back, front] = [at(along), at(along + ahead)];
    return toDegrees(Math.atan2(front[0] - back[0], front[2] - back[2]));
  };
  return { length, at, heading, last: distance(stops.at(-2), stops.at(-1)) };
}
