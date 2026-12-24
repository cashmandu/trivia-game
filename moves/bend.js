// The road of something that steers: one smooth line through a few places,
// whose bends begin and end gradually, the way a steering wheel is turned.

import { toDegrees, toRadians, turnBetween } from '../engine/camera.js';

const STEP = 0.1; // metres between the points it is worked out at

/**
 * Through some points, each [x, y, z], setting off at one heading and, unless
 * it is null, arriving at another. Gives its length in metres, at(metres),
 * heading(metres) and curve(metres), 1 / the radius, more than 0 to the right.
 */
export function bendThrough(stops, setOff, arrive) {
  const points = stops.filter((stop, i) => i === 0 || apart(stop, stops[i - 1]) > 0.01);
  const height = points[0][1];
  if (points.length < 2) return { length: 0, at: () => [...points[0]], heading: () => setOff, curve: () => 0 };
  const knots = [0];
  for (let i = 1; i < points.length; i++) knots.push(knots[i - 1] + apart(points[i], points[i - 1]));
  const lines = [0, 2].map((k) => {
    const start = k ? Math.cos(toRadians(setOff)) : Math.sin(toRadians(setOff));
    const end = arrive === null ? null : k ? Math.cos(toRadians(arrive)) : Math.sin(toRadians(arrive));
    return spline(knots, points.map((point) => point[k]), start, end);
  });
  // Walk along it in small steps, to know how far each place is.
  const count = Math.max(8, Math.ceil(knots.at(-1) / STEP));
  const rows = [];
  let length = 0;
  for (let i = 0; i <= count; i++) {
    const [x, z] = lines.map((line) => line((knots.at(-1) * i) / count));
    if (i) length += Math.hypot(x.value - rows[i - 1].x, z.value - rows[i - 1].z);
    const speed = Math.hypot(x.slope, z.slope) || 1;
    rows.push({ x: x.value, z: z.value, length, heading: toDegrees(Math.atan2(x.slope, z.slope)), curve: (x.bend * z.slope - z.bend * x.slope) / speed ** 3 });
  }
  const find = (along) => {
    let [low, high] = [0, count];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (rows[middle].length <= along) low = middle;
      else high = middle;
    }
    const [a, b] = [rows[low], rows[high]];
    return { a, b, share: Math.min(1, Math.max(0, (along - a.length) / (b.length - a.length || 1))) };
  };
  const mixed = (key) => (along) => {
    const { a, b, share } = find(along);
    return a[key] + (b[key] - a[key]) * share;
  };
  return {
    length,
    at: (along) => [mixed('x')(along), height, mixed('z')(along)],
    heading: (along) => {
      const { a, b, share } = find(along);
      return turnBetween(a.heading, b.heading, share);
    },
    curve: mixed('curve'),
  };
}

const apart = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/**
 * The smoothest line of values through some knots: its bend never jumps. It
 * starts, and maybe ends, at a given slope. Solved row by row, top to bottom
 * and back up.
 */
function spline(knots, values, startSlope, endSlope) {
  const last = knots.length - 1;
  const gap = (i) => knots[i + 1] - knots[i];
  const rise = (i) => (values[i + 1] - values[i]) / gap(i);
  const rows = knots.map((_, i) => {
    if (i === 0) return [0, 2 * gap(0), gap(0), 6 * (rise(0) - startSlope)];
    if (i === last) return endSlope === null ? [0, 1, 0, 0] : [gap(i - 1), 2 * gap(i - 1), 0, 6 * (endSlope - rise(i - 1))];
    return [gap(i - 1), 2 * (gap(i - 1) + gap(i)), gap(i), 6 * (rise(i) - rise(i - 1))];
  });
  for (let i = 1; i <= last; i++) {
    const share = rows[i][0] / rows[i - 1][1];
    rows[i][1] -= share * rows[i - 1][2];
    rows[i][3] -= share * rows[i - 1][3];
  }
  const bends = [];
  for (let i = last; i >= 0; i--) bends[i] = (rows[i][3] - (i === last ? 0 : rows[i][2] * bends[i + 1])) / rows[i][1];
  return (at) => {
    let i = 0;
    while (i < last - 1 && knots[i + 1] <= at) i++;
    const h = gap(i);
    const [a, b] = [(knots[i + 1] - at) / h, (at - knots[i]) / h];
    return {
      value: a * values[i] + b * values[i + 1] + (((a ** 3 - a) * bends[i] + (b ** 3 - b) * bends[i + 1]) * h * h) / 6,
      slope: rise(i) + (((1 - 3 * a * a) * bends[i] + (3 * b * b - 1) * bends[i + 1]) * h) / 6,
      bend: a * bends[i] + b * bends[i + 1],
    };
  };
}
