// The outline of the sedan, which everything else is measured from. Its nose is at -z.
// Whoever drives has their eyes at EYE, and that is the same spot as in the SUV before it, only lower.

import { curve, mix, span, rad } from './lib.mjs';

export const EYE = [0.38, 1.17, 0.1];
export const SIZE = [2.3, 1.5, 5.8];
export const WHEEL = { front: -1.7, back: 1.7, radius: 0.37, arch: 0.415, x: 0.83 };
export const [NOSE, TAIL] = [-2.2, 2.55]; // where the sides turn into the front and the back
export const [DOOR_A, DOOR_B, DOOR_C] = [-1.0, 0.16, 1.27]; // the front of the front door, and the backs of both

const wide = curve([[-2.2, 0.86], [-1.7, 0.94], [-1.0, 0.945], [0, 0.95], [1.2, 0.95], [1.7, 0.945], [2.2, 0.91], [2.55, 0.855]]);
/** How high the painted sides go: to the bonnet, the windows and the lid of the boot. */
export const belt = curve([[-2.2, 0.765], [-1.7, 0.85], [-1.14, 0.9], [-0.5, 0.925], [0.6, 0.945], [1.5, 0.955], [2.1, 0.955], [2.55, 0.94]]);
/** Where the tan paint ends and the black begins. */
export const split = (z) => belt(z) - curve([[-2.2, 0.035], [-1.7, 0.05], [-1.0, 0.06], [2.55, 0.06]])(z);
const swell = curve([[0.18, 0.935], [0.32, 0.972], [0.5, 0.985], [0.7, 0.998], [0.82, 1], [0.92, 0.988], [1, 0.958]]);
/** How far out the side is at a place along it and a height. */
export const sideX = (z, y) => wide(z) * swell(y / belt(z));

/** The lower edge of the sides, which goes up over the wheels. */
export function low(z) {
  const y = 0.2 + 0.03 * Math.max(0, (Math.abs(z) - 2.1) / 0.45);
  const axle = z < 0 ? WHEEL.front : WHEEL.back;
  return Math.abs(z - axle) < WHEEL.arch ? Math.max(y, WHEEL.radius + Math.sqrt(WHEEL.arch ** 2 - (z - axle) ** 2)) : y;
}

/** Places along a side from a to b, with enough of them round a wheel. */
export function alongSide(a, b, n) {
  const round = [WHEEL.front, WHEEL.back].flatMap((axle) => [
    ...span(-90, 90, 11).map((k) => axle + WHEEL.arch * 0.9999 * Math.sin(rad(k))),
    axle - WHEEL.arch - 0.004,
    axle + WHEEL.arch + 0.004,
  ]).filter((z) => z > a + 0.001 && z < b - 0.001);
  const even = span(a, b, n).filter((z, i, all) => i === 0 || i === all.length - 1 || !round.some((o) => Math.abs(o - z) < 0.045));
  return [...round, ...even].sort((p, q) => p - q);
}

export const LOWER = [0, 0.14, 0.32, 0.52, 0.7, 0.86, 1]; // heights of the rows of the tan, from its lower edge to its upper one
export const UPPER = [0, 0.5, 1]; // and of the black above it
export const tanRows = (zs) => LOWER.map((v) => zs.map((z) => { const y = mix(low(z), split(z), v); return [sideX(z, y), y, z]; }));
export const blackRows = (zs) => UPPER.map((v) => zs.map((z) => { const y = mix(split(z), belt(z), v); return [sideX(z, y), y, z]; }));

// ---- The part with the windows. A place on it: how far back (z), and how far up from the belt to the roof (v, 0 to 1).
const roofY = curve([[-0.34, 1.365], [0.2, 1.42], [0.8, 1.42], [1.42, 1.335]]);
const roofX = curve([[-0.34, 0.595], [0.3, 0.635], [1.0, 0.625], [1.42, 0.575]]);
export const [ROOF_A, ROOF_B] = [-0.34, 1.42];
export const pillarA = (v) => mix(-1.14, ROOF_A, v);
export const pillarD = (v) => mix(2.2, ROOF_B, v);
export function house(z, v, out = 0) {
  const zr = Math.min(Math.max(z, ROOF_A), ROOF_B);
  const y0 = belt(z);
  const x = mix(sideX(z, y0) - 0.012, roofX(zr), v ** 1.12) + 0.014 * Math.sin(Math.PI * v) + out;
  return [x, mix(y0, roofY(zr), v), z];
}
/** A band of it between two lines that go up. */
export const band = (front, back, v0, v1, n = 6, m = 2, out = 0) =>
  span(v0, v1, n).map((v) => span(0, 1, m).map((u) => house(mix(front(v), back(v), u), v, out)));

// ---- The front and the back, seen from above: from one side round the corner to the middle. s is -1 to 1.
export const S = [-1, -0.94, -0.84, -0.68, -0.48, -0.24, 0, 0.24, 0.48, 0.68, 0.84, 0.94, 1];
const plan = (s, tip, side, bend) => mix(tip, side, Math.abs(s) ** bend);
const frontZ = curve([[0.2, -2.5], [0.3, -2.555], [0.45, -2.572], [0.6, -2.562], [0.7, -2.535], [0.765, -2.49]]);
const backZ = curve([[0.2, 2.79], [0.35, 2.86], [0.55, 2.885], [0.75, 2.865], [0.88, 2.85], [0.94, 2.82]]);
export function onFront(x, y, out = 0) {
  const s = Math.max(-1, Math.min(1, x / sideX(NOSE, y)));
  return [x, y, plan(s, frontZ(y), NOSE, 3.2) - out];
}
export function onBack(x, y, out = 0) {
  const s = Math.max(-1, Math.min(1, x / sideX(TAIL, y)));
  return [x, y, plan(s, backZ(y), TAIL, 3.6) + out];
}

// ---- Glass
export const X = [-1, -0.82, -0.52, 0, 0.52, 0.82, 1];
export function windscreen(v, s, out = 0) {
  const [x, y, z] = house(pillarA(v), v);
  const k = 1 - s * s;
  return [s * x, y + 0.05 * k * v + 0.03 * k * (1 - v) + out, z - 0.15 * k * (1 - 0.35 * v) - out];
}
export function backWindow(v, s) {
  const [x, y, z] = house(pillarD(v), v);
  const k = 1 - s * s;
  return [s * x, y + 0.05 * k * v + 0.02 * k * (1 - v), z + 0.13 * k * (1 - 0.35 * v)];
}
export function roof(t, s, down = 0) {
  const z = mix(ROOF_A, ROOF_B, t);
  const [x, y] = house(z, 1);
  const k = 1 - s * s;
  const end = Math.min(1, Math.min(t, 1 - t) * 5);
  const bow = t < 0.5 ? -0.15 * 0.65 * k * (1 - t) ** 6 : 0.13 * 0.65 * k * t ** 6; // it meets the curved glass
  return [s * x, y + 0.05 * k + 0.022 * (1 - Math.abs(s) ** 2.4) * end - down, z + bow];
}
