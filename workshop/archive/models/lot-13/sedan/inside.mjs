// The inside of the sedan: quilted tan seats, a dashboard of tan leather with a walnut panel full of screens, and a black wheel.

import { AHEAD, BEHIND, DOWN, LEFT, Model, RIGHT, UP, across, curve, mix, rad, span } from './lib.mjs';
import { CHROME, LINING, RUBBER, TRIM } from './outside.mjs';
import { DOOR_A, DOOR_B, DOOR_C, belt, sideX, windscreen } from './shape.mjs';

export const LEATHER = { color: '#9e5f42', shine: 0.3 };
const PERFORATED = { color: '#a6684a', shine: 0.2 };
const SEAM = { color: '#cb8f62' };
const WIDTH = 0.045; // half of a seam, as a share of a diamond
const SHADED = { color: '#73442e', shine: 0.2 }; // the leather low down
const WALNUT = { wood: ['#1f110a', '#3a2013', '#5a3520', '#7c4e30', '#93613d'], shine: 0.45, mirror: 0.05 }; // round the screens
const HIDE = { color: '#a06042', leather: {} }; // the leather of the dashboard, with a grain that one can see
const STITCHED = { seams: [0.066], thread: '#f3cda4' }; // metres from its edge
const OFF = { color: '#000000', glow: true }; // a screen that is off: black in any light, so it stands out from the wood round it
const BEZEL = { color: '#565962', shine: 0.4 };
const LACQUER = { color: '#0d0e12', shine: 0.9, mirror: 0.3 };
const STRIPE = { color: '#857462' };
const CARPET = { color: '#663f2a' };
const both = (style) => ({ ...style, mirrored: true });
export const FLOOR = 0.24;

// ---- The dashboard. DASH is its line from its edge to the windscreen, seen from the side: [z, y].
const DASH = [[-0.652, 0.856], [-0.675, 0.876], [-0.74, 0.892], [-0.88, 0.897], [-1.05, 0.888], [-1.2, 0.868]];
const WIDE = 0.86;
const DX = [-1, -0.8, -0.55, -0.27, 0, 0.27, 0.55, 0.8, 1].map((s) => s * WIDE);
const bow = (x) => -0.05 * (x / WIDE) ** 2; // it curves away towards the doors
const PANEL = [0.846, -0.648]; // the top edge of the walnut
const lowEdge = curve([[0, 0.615], [0.2, 0.62], [0.34, 0.69], [0.5, 0.712], [0.86, 0.722]]); // and its lower one, further down in the middle
const glassZ = (y) => mix(-0.648, -0.602, (PANEL[0] - y) / 0.23);
/** A place on the walnut. */
export const onGlass = (x, y, out = 0) => [x, y, glassZ(y) + bow(x) + out];

const SCREENS = [[-0.165, 0.165, 0.645, 0.822], [-0.62, -0.29, 0.738, 0.818]]; // from side to side, and from their lower to their upper edge
function dashboard(car) {
  const row = ([z, y]) => DX.map((x) => [x, y - 0.022 * Math.abs(x / WIDE) ** 3, z + bow(x) * (z > -1.1 ? 1 : 0) - (z > -1.2 ? 0 : 0.1 * (1 - (x / WIDE) ** 2))]);
  car.skin('top of the dashboard', UP, DASH.map(row), { ...HIDE, leather: STITCHED, shine: 0.26 });
  car.skin('dark edge by the windscreen', UP, [[-1.2, 0.874], [-1.08, 0.892]].map(row), { color: '#151416' });
  const strip = (name, y0, y1, out, style) => car.skin(name, BEHIND, [y0, y1].map((y) => DX.map((x) => onGlass(x, y - 0.022 * Math.abs(x / WIDE) ** 3, out))), style);
  strip('edge of the dashboard', 0.862, 0.852, -0.004, { ...HIDE, shine: 0.3 });
  strip('chrome along the dashboard', 0.853, 0.843, 0.004, CHROME);
  const GX = [-0.86, -0.7, -0.5, -0.42, -0.34, -0.27, -0.2, -0.1, 0, 0.1, 0.2, 0.27, 0.34, 0.42, 0.5, 0.7, 0.86];
  car.skin('walnut round the screens', BEHIND, [0, 0.5, 1].map((v) => GX.map((x) => onGlass(x, mix(0.844 - 0.022 * Math.abs(x / WIDE) ** 3, lowEdge(Math.abs(x)), v)))), WALNUT);
  car.skin('chrome under the walnut', BEHIND, [[0, 0.004], [-0.011, 0.006]].map(([d, out]) => GX.map((x) => onGlass(x, lowEdge(Math.abs(x)) + d, out))), CHROME);
  car.skin('front of the dashboard', BEHIND, [[-0.01, 0], [-0.07, -0.02], [-0.16, -0.09], [-0.26, -0.2]].map(([d, out]) => GX.map((x) => onGlass(x, lowEdge(Math.abs(x)) + d, out))), { ...HIDE, color: '#7a4930', shine: 0.2 });

  // The screens as they are when they are off, each with a thin edge round it. What they show is in screens().
  for (const [x0, x1, y0, y1] of SCREENS) {
    const across = span(x0, x1, 5);
    const piece = (name, xs, ys, out, style) => car.skin(name, BEHIND, ys.map((y) => xs.map((x) => onGlass(x, y, out))), style);
    piece('screen that is off', across, [y0, y1], 0.0015, OFF);
    for (const [low, high] of [[y0 - EDGE, y0], [y1, y1 + EDGE]]) piece('edge of a screen', [x0 - EDGE, ...across, x1 + EDGE], [low, high], 0.003, BEZEL);
    for (const [left, right] of [[x0 - EDGE, x0], [x1, x1 + EDGE]]) piece('edge of a screen', [left, right], [y0, y1], 0.003, BEZEL);
  }
  // Round vents at both ends
  for (const side of [1, -1]) {
    const [vx, vy, vz] = onGlass(0.745 * side, 0.775, 0.006);
    const ring = (r, out) => span(0, 360, 17).map((k) => [vx + r * Math.cos(rad(k)), vy + r * Math.sin(rad(k)), vz + out]);
    car.skin('vent', BEHIND, [ring(0.052, 0), ring(0.046, 0.012), ring(0.036, 0.004)], CHROME);
    car.skin('inside of the vent', BEHIND, [ring(0.036, 0.004), ring(0.02, 0.001), ring(0, 0.001)], { color: '#17181d', shine: 0.5 });
    car.add('middle of the vent', { ball: [0.03, 0.03, 0.014], at: [vx, vy, vz + 0.004], round: 8, steps: 3, ...CHROME });
  }
  instruments(car);
  // Where the key goes, to the right of the wheel, and its ring of chrome
  const [kx, ky, kz] = onGlass(0.13, 0.7, 0.002);
  car.add('lock', { tube: [[kx, ky, kz - 0.01, 0.046], [kx, ky, kz + 0.008, 0.044]], round: 12, steps: 1, ...CHROME });
  car.add('middle of the lock', { tube: [[kx, ky, kz, 0.03], [kx, ky, kz + 0.0095, 0.03]], round: 10, steps: 1, color: '#15161b', shine: 0.5 });
}

const EDGE = 0.005; // metres, round a screen
export const DIALS = { x: 0.38, apart: 0.105, y: 0.876, z: -0.63 };
const [HALF, LOW, HIGH] = [0.19, 0.8, 0.942]; // half as wide as the instruments are, and their lower and upper edge
const onDials = (u, v, out = 0) => [DIALS.x + u, v, DIALS.z + (v - LOW) * -0.12 + out];
function instruments(car) {
  const { x, z } = DIALS;
  car.skin('instrument frame', BEHIND, [[LOW - 0.01, 1], [LOW, 1.02], [HIGH, 1.02], [HIGH + 0.012, 0.97]].map(([v, k]) => [-1, 0, 1].map((s) => onDials(s * HALF * k, v, 0.004))), { color: '#24252c', shine: 0.4 });
  car.skin('screen that is off', BEHIND, [LOW + 0.006, HIGH - 0.008].map((v) => [-1, 1].map((s) => onDials(s * (HALF - 0.012), v, 0.005))), OFF);
  car.skin('instrument hood', UP, [[-0.2, -0.05], [-0.06, 0.001], [0.01, 0.004]].map(([d, up]) => [-1, -0.7, 0, 0.7, 1].map((s) => [x + s * (HALF + 0.004), HIGH + 0.012 + up, z + d])), { color: '#141316', shine: 0.25 });
  for (const s of [1, -1]) car.skin('side of the instruments', [s, 0, 0], [LOW - 0.01, HIGH + 0.01].map((v) => [-0.16, 0.004].map((d) => [x + s * (HALF + 0.003), v, z + d])), { color: '#101013', shine: 0.25 });
  const [cx, cy, cz] = [x, 0.79, -0.56];
  car.add('steering column', { tube: [[cx, cy, cz + 0.06, 0.09], [cx, cy - 0.06, cz - 0.12, 0.12]], round: 8, steps: 1, color: '#161518', shine: 0.2 });
  for (const side of [1, -1]) car.add('stalk', { tube: [[cx + side * 0.03, cy + 0.045, cz + 0.05, 0.016], [cx + side * 0.14, cy + 0.062, cz + 0.055, 0.02], [cx + side * 0.155, cy + 0.064, cz + 0.055, 0.02]], round: 6, steps: 1, ...CHROME });
}

/** What is lit on the dashboard: a model of its own, so that it can go out. Dark glass is left behind it. It gives light, so it is flat color without shading. */
export function screens() {
  const car = new Model();
  const show = (x0, x1, y0, y1, color, out = 0.003, lean = 0) => car.skin('screen', BEHIND, [[y0, 0], [y1, lean]].map(([y, d]) => span(x0 + d, x1 + d, x1 - x0 > 0.2 ? 5 : 2).map((x) => onGlass(x, y, out))), { color, glow: true });
  show(...SCREENS[0], '#1d1a33');
  for (const [y, tall, lean, color] of [[0.768, 0.03, 0.1, '#6d6488'], [0.752, 0.014, 0.1, '#d9cfe0'], [0.728, 0.018, 0.05, '#4a4468'], [0.712, 0.008, 0.05, '#a99fbe']]) {
    car.skin('sweep of light', BEHIND, [0, 1].map((v) => span(-0.163, 0.163, 6).map((x) => onGlass(x, y + tall * v * (1 - Math.abs(x) * 3) - lean * (x + 0.05) ** 2 * 3 + 0.012 * v, 0.0045))), { color, glow: true });
  }
  show(-0.155, -0.045, 0.797, 0.811, '#f0edf5', 0.005); // the line to type in where to go
  show(-0.158, -0.148, 0.797, 0.811, '#4fb36b', 0.0055);
  for (const [i, color] of ['#c9d3ea', '#4d7dff', '#e8e4ee', '#f2c14b', '#e8e4ee', '#ff4d5e', '#c9d3ea'].entries()) show(-0.135 + i * 0.043, -0.123 + i * 0.043, 0.654, 0.664, color, 0.005);
  show(...SCREENS[1], '#121120');
  for (const [y, tall, color] of [[0.775, 0.022, '#57507a'], [0.765, 0.009, '#d8c9d8']]) {
    car.skin('sweep of light', BEHIND, [0, 1].map((v) => span(-0.615, -0.295, 5).map((x) => onGlass(x, y + tall * v * (0.4 + (x + 0.62) * 2) + 0.08 * (x + 0.45), 0.0045))), { color, glow: true });
  }
  // The dials behind the wheel
  const { x, apart, y, z } = DIALS;
  const dial = (name, u0, u1, v0, v1, color, out) => car.skin(name, BEHIND, [[u0, u1].map((u) => onDials(u, v0, out)), [u0, u1].map((u) => onDials(u, v1, out))], { color, glow: true });
  dial('instrument screen', -HALF + 0.012, HALF - 0.012, LOW + 0.006, HIGH - 0.008, '#0e0d18', 0.006);
  for (const [k, color] of [[0.05, '#2b2748'], [0.036, '#6c6590']]) dial('glow in the middle', -k, k, LOW + 0.012, LOW + k * 1.5, color, 0.0065 + 0.05 / k / 1000);
  car.add('sign in the middle', { tube: [[x, y - 0.012, z + 0.005, 0.02], [x, y + 0.008, z + 0.003, 0.004]], round: 3, steps: 1, color: '#e6ddf0', glow: true });
  for (const side of [-1, 1]) {
    car.add('dial', { tube: span(-45, 225, 13).map((k) => [...onDials(side * apart + 0.054 * Math.cos(rad(k)), y + 0.054 * Math.sin(rad(k)), 0.0085), 0.0065]), round: 4, steps: 1, color: '#eef2ff', glow: true });
    for (const k of span(-45, 225, 7)) car.skin('mark', BEHIND, [0.04, 0.05].map((r) => [-0.002, 0.002].map((d) => onDials(side * apart + r * Math.cos(rad(k)) - d * Math.sin(rad(k)), y + r * Math.sin(rad(k)) + d * Math.cos(rad(k)), 0.0085))), { color: '#aab4dc', glow: true });
  }
  return car;
}

// ---- Between the seats: black lacquer with pale lines along it, and an arm rest
function console_(car) {
  const top = [[-0.6, 0.615], [-0.5, 0.54], [-0.36, 0.5], [-0.12, 0.49], [0.02, 0.49]];
  const wide = (z) => 0.125 + 0.02 * (z + 0.6);
  car.skin('console', UP, top.map(([z, y]) => [-1, 0, 1].map((s) => [s * wide(z), y, z])), LACQUER);
  for (const s of [-0.67, -0.33, 0, 0.33, 0.67]) car.add('line along the console', thread(top.slice(1).map(([z, y]) => [s * wide(z), y + 0.002, z]), 0.003, STRIPE));
  car.add('edge of the console', { tube: top.map(([z, y]) => [wide(z) + 0.004, y - 0.001, z, 0.013]), round: 5, steps: 1, mirrored: true, ...CHROME });
  car.skin('side of the console', LEFT, [top.map(([z]) => [0.15, FLOOR, z]), top.map(([z, y]) => [wide(z) + 0.004, y - 0.004, z])], both(SHADED));
  car.skin('cup holders', UP, [[-0.55, 0.578], [-0.42, 0.517]].map(([z, y]) => [-0.085, 0, 0.085].map((x) => [x, y + 0.006, z])), { color: '#26262c', shine: 0.6, mirror: 0.15 });
  car.add('edge of the cup holders', { tube: [[-0.085, 0.585, -0.55], [-0.085, 0.524, -0.42], [0.085, 0.524, -0.42], [0.085, 0.585, -0.55]].map((p) => [...p, 0.007]), round: 4, steps: 1, closed: true, ...CHROME });
  car.add('arm rest', { block: [0.27, 0.32, 0.52], at: [0, FLOOR, 0.29], ...LEATHER });
  car.add('top of the arm rest', { loft: [[0, 0.27, 0.5], [0.025, 0.29, 0.53], [0.045, 0.27, 0.5]], at: [0, 0.545, 0.29], round: 12, steps: 1, ...LEATHER });
  car.skin('split of the arm rest', UP, [[0.05], [0.53]].map(([z]) => [-0.002, 0.002].map((x) => [x, 0.592, z])), { color: '#4a2613' });
  car.add('catch of the arm rest', { block: [0.09, 0.012, 0.03], at: [0, 0.565, 0.018], ...CHROME });
}

// ---- A seat, as one surface that is as wide as the seat and goes from its front edge up to its top
const CUSHION = [[-0.3, 0.27], [-0.325, 0.36], [-0.3, 0.43], [-0.2, 0.452], [-0.02, 0.442], [0.16, 0.43]]; // [z, y]
const BACK = [[0.17, 0.42], [0.2, 0.55], [0.245, 0.72], [0.3, 0.9], [0.335, 0.99], [0.36, 1.02]];
const ACROSS = [[-1, 0], [-0.97, 0.8], [-0.86, 1.25], [-0.7, 1], [-0.35, 0.93], [0, 0.92], [0.35, 0.93], [0.7, 1], [0.86, 1.25], [0.97, 0.8], [1, 0]]; // how far across, and how proud it is there

/** A point on it: s is -1 to 1 across, and t goes along its line. more: metres above the leather. */
function onSeat(line, way, half, x0, z0, s, t, more = 0) {
  const i = Math.min(line.length - 2, Math.floor(t));
  const [z, y] = [0, 1].map((k) => mix(line[i][k], line[i + 1][k], t - i));
  const at = Math.abs(s);
  let j = 5;
  while (j < ACROSS.length - 2 && at > ACROSS[j + 1][0]) j++;
  const proud = mix(ACROSS[j][1], ACROSS[j + 1][1], (at - ACROSS[j][0]) / (ACROSS[j + 1][0] - ACROSS[j][0]));
  const out = 0.05 * (proud - 1) + more;
  return [x0 + s * half * (way === UP ? 1 : 1 - 0.16 * Math.max(0, t - 2) / 3), y + (way === UP ? out : out * 0.25), z0 + z - (way === UP ? 0 : out * 0.97)];
}

/** A thread that stays whole however far away it is. */
const thread = (points, thick, style) => ({ tube: points.map((point) => [...point, thick]), round: 3, steps: 1, thin: true, ...style });

/** Seams that cross each other at a slant, so that they leave a row of diamonds. They are flat, and just wide enough to stay whole for whoever stands beside the car. */
function quilt(car, facing, point, from, to, columns, rows) {
  const inside = 0.66;
  for (const way of [1, -1]) {
    for (let k = -rows + 1; k < columns; k++) {
      // Along each seam u goes across, 0 to columns, and v along the seat, 0 to rows.
      const ends = [Math.max(0, k), Math.min(columns, k + rows)];
      if (ends[1] - ends[0] < 0.5) continue;
      const dots = span(ends[0], ends[1], Math.max(2, Math.round((ends[1] - ends[0]) * 1.5) + 1));
      const spot = (u, d) => point(way * mix(-inside, inside, (u + d) / columns), mix(from, to, (u - k) / rows), 0.006);
      car.skin('seam', facing, [dots.map((u) => spot(u, -WIDTH)), dots.map((u) => spot(u, WIDTH))], SEAM);
    }
  }
}

function seat(car, x, z, { half = 0.265, front = true } = {}) {
  for (const [line, way, name, from, to, rows] of [[CUSHION, UP, 'cushion', 2, 5, 3], [BACK, AHEAD, 'back of the seat', 0.7, 4, 4]]) {
    const point = (s, t, more) => onSeat(line, way, half, x, z, s, t, more);
    const sheet = (list, more) => line.map((_, t) => list.map((s) => point(s, t, more)));
    car.skin(name, way, sheet(ACROSS.map(([s]) => s)), LEATHER);
    car.skin(`${name}, middle`, way, line.map((_, t) => t).filter((t) => t >= Math.floor(from) && t <= to).map((t) => [-0.68, -0.35, 0, 0.35, 0.68].map((s) => point(s, Math.max(from - 0.15, t), 0.0015))), PERFORATED);
    if (front || way !== UP) quilt(car, way, point, from, to, 3, rows); // nobody sees what one sits on in the back
  }
  // Its sides, and what is behind it
  for (const side of [1, -1]) {
    car.skin('side of the seat', [side, 0, 0], [CUSHION.map(([dz]) => [x + side * half, FLOOR + 0.03, z + dz]), CUSHION.map((_, t) => onSeat(CUSHION, UP, half, x, z, side, t))], LEATHER);
    car.skin('side of the back', [side, 0, 0], [BACK.map((_, t) => onSeat(BACK, AHEAD, half, x, z, side, t)), BACK.map(([dz, y], t) => { const [px] = onSeat(BACK, AHEAD, half, x, z, side, t); return [px, y, z + dz + 0.13]; })], LEATHER);
  }
  car.skin('behind the seat', BEHIND, BACK.map(([dz, y], t) => [-1, 0, 1].map((s) => { const [px] = onSeat(BACK, AHEAD, half, x, z, s, t); return [px, y, z + dz + 0.13]; })), SHADED);
  car.skin('top of the back', UP, [0, 0.13].map((d) => [-1, 0, 1].map((s) => { const [px] = onSeat(BACK, AHEAD, half, x, z, s, 5); return [px, 1.02, z + 0.35 + d]; })), LEATHER);
  car.add('head rest', { loft: [[0, 0.2, 0.07], [0.03, 0.27, 0.1], [0.13, 0.27, 0.1], [0.17, 0.22, 0.06]], at: [x, 1.045, z + 0.4], round: front ? 12 : 8, steps: 1, ...LEATHER });
  if (!front) return;
  car.add('foot of the head rest', { tube: [[x + 0.05, 1.0, z + 0.4, 0.014], [x + 0.05, 1.07, z + 0.4, 0.014]], round: 4, steps: 1, ...CHROME });
  car.add('foot of the head rest', { tube: [[x - 0.05, 1.0, z + 0.4, 0.014], [x - 0.05, 1.07, z + 0.4, 0.014]], round: 4, steps: 1, ...CHROME });
}

/** All that is inside, apart from the doors in front. */
export function inside(car) {
  const zs = span(-1.12, 2.0, 5);
  car.skin('carpet', UP, zs.map((z) => [-0.86, 0, 0.86].map((x) => [x, FLOOR, z])), CARPET);
  car.skin('firewall', BEHIND, [FLOOR, 0.84].map((y) => [-0.88, 0, 0.88].map((x) => [x, y, -1.06])), { color: '#2a1a12' });
  car.skin('foot of the pillar', RIGHT, [FLOOR, 0.55, 0.9].map((y) => [-1.12, DOOR_A + 0.02].map((z) => [sideX(z, y) - 0.05, y, z])), both(SHADED));
  dashboard(car);
  console_(car);
  for (const [x, wide] of [[0.33, 0.1], [0.22, 0.06]]) car.add('pedal', { block: [wide, 0.075, 0.014], at: [x, FLOOR + 0.09, -0.86], turn: [-24, 0, 0], color: '#55575e', shine: 0.5 });
  seat(car, 0.38, 0.12);
  seat(car, -0.38, 0.12);
  seat(car, 0.4, 1.12, { half: 0.29, front: false });
  seat(car, -0.4, 1.12, { half: 0.29, front: false });
  car.add('arm rest at the back', { block: [0.2, 0.3, 0.6], at: [0, FLOOR, 1.12], ...LEATHER });

  // The sides at the back, and all that would let the street show through
  const trimZ = [DOOR_B + 0.01, 0.6, 1.0, DOOR_C, 1.7, 2.0, 2.2];
  const trim = (v, z) => [Math.min(sideX(z, mix(FLOOR, belt(z), v)) - 0.05, z > 1.2 ? mix(0.55, sideX(z, belt(z)) - 0.05, Math.min(1, Math.max(0, v - 0.75) * 4)) : 9), mix(FLOOR, belt(z), v), z];
  car.skin('door card at the back', RIGHT, [0, 0.45, 0.75, 0.94, 1].map((v) => trimZ.map((z) => trim(v, z))), both(LEATHER));
  car.skin('lacquer at the back', RIGHT, [0.76, 0.9].map((v) => trimZ.slice(0, 4).map((z) => { const [x, y, d] = trim(v, z); return [x - 0.006, y, d]; })), both(LACQUER));
  car.skin('sill of the windows', UP, [trimZ.map((z) => trim(1, z)), trimZ.map((z) => [sideX(z, belt(z)) - 0.008, belt(z) + 0.006, z])], both(TRIM));
  car.skin('shelf at the back', UP, [[1.55, 0.93], [2.34, 0.955]].map(([z, y]) => [-0.86, 0, 0.86].map((x) => [x, y, z])), { color: '#1d1a1b' });
  car.skin('behind the back seats', AHEAD, [FLOOR, 0.94].map((y) => [-0.86, 0, 0.86].map((x) => [x, y, 1.62])), SHADED);
  car.skin('edge of the floor', UP, [[0.84, 0.243], [0.88, 0.225]].map(([x, y]) => [-1.12, 0.2].map((z) => [x, y, z])), both({ color: '#8d9098', shine: 0.7, mirror: 0.3 }));
  car.skin('foot of the floor', UP, [[0.8, 0.236], [0.88, 0.215]].map(([x, y]) => [0.2, 1.3].map((z) => [x, y, z])), both(TRIM));
  // From the seats: behind the edge of the windscreen, and between it and the dashboard.
  car.skin('cowl', UP, [DX.map((x) => [x * 1.03, 0.86, -1.19 - 0.1 * (1 - (x / WIDE) ** 2)]), DX.map((x) => { const s = x / WIDE; const [, y, z] = windscreen(0.02, s); return [s * 0.9, y + 0.004, z + 0.004]; })], { color: '#121113' });
  car.skin('edge of the windscreen behind', RIGHT, span(0, 1, 7).map((v) => { const [x, y, z] = windscreen(v, 0.94); const [px, py, pz] = windscreen(v, 1); return [[px - 0.012, py, pz + 0.062], [x, y, z + 0.004]]; }), both(RUBBER));
  car.skin('foot of the pillar behind', RIGHT, [0.84, 0.93].map((y) => [-1.22, -0.95].map((z) => [sideX(z, y) - 0.03, y, z])), both(RUBBER));
  const sealY = [0.24, 0.4, 0.6, 0.8, belt(DOOR_B)];
  for (const [z0, z1] of [[0.125, 0.2]]) {
    const rows = sealY.map((y) => [z0, z1].map((z) => [sideX(z, y) - 0.055, y, z]));
    car.skin('door seal', RIGHT, rows, both(RUBBER));
    car.skin('door seal behind', LEFT, rows, both({ color: '#0b0b0c' }));
  }
  // Above: visors, the lamp, and what the mirror hangs from
  car.add('sun visor', { block: [0.42, 0.012, 0.15], at: [0.34, 1.372, -0.2], turn: [-9, 0, 0], color: '#242122', mirrored: true });
  car.add('console above', { block: [0.24, 0.022, 0.2], at: [0, 1.425, -0.2], turn: [-6, 0, 0], color: '#2a2728', shine: 0.4 });
  car.add('ceiling lamp', { block: [0.14, 0.01, 0.07], at: [0, 1.419, -0.18], turn: [-6, 0, 0], color: '#686359' });
  car.add('foot of the mirror', { tube: [[0, 1.4, -0.5, 0.03], [0, 1.335, -0.462, 0.024]], round: 6, steps: 1, ...TRIM });
}

// ---- The inside of a front door
export const card = (z, v, more = 0) => [sideX(z, mix(0.26, belt(z), v)) - (v < 0.99 ? 0.1 : 0.06) - more, mix(0.26, belt(z), v), z];
/** Where the middle of the lever is that opens it. */
export const LEVER = { z: -0.42, y: 0.735 };

export function doorInside(car, side) {
  const turned = (rows) => (side > 0 ? rows : across(rows));
  const put = (name, way, rows, style) => car.skin(name, [way[0] * side, way[1], way[2]], turned(rows), style);
  const zz = span(DOOR_A + 0.02, DOOR_B - 0.01, 6);
  put('door card', RIGHT, [0, 0.3, 0.52, 0.72, 0.9, 1].map((v) => zz.map((z) => card(z, v, v > 0.6 && v < 0.95 ? 0.004 : 0))), LEATHER);
  put('top of the door', UP, [zz.map((z) => card(z, 1)), zz.map((z) => [sideX(z, belt(z)) - 0.012, belt(z) + 0.004, z])], { color: '#8a533a', shine: 0.25 });
  // Black lacquer with pale lines, wider at the front, and chrome over it
  const band_ = (z) => { const t = (z - zz[0]) / (zz[5] - zz[0]); return [mix(0.66, 0.74, t), mix(0.9, 0.87, t)]; };
  put('lacquer', RIGHT, [0, 0.5, 1].map((k) => zz.map((z) => { const [a, b] = band_(z); return card(z, mix(a, b, k), 0.01); })), LACQUER);
  for (const k of [0.25, 0.5, 0.75]) car.add('line on the lacquer', thread(zz.map((z) => { const [a, b] = band_(z); const [x, y] = card(z, mix(a, b, k), 0.012); return [side * x, y, z]; }), 0.0036, STRIPE));
  const tube = (points, thick, style) => ({ tube: points.map(([x, y, z]) => [side * x, y, z, thick]), round: 5, steps: 1, ...style });
  car.add('chrome on the door', tube(zz.map((z) => card(z, band_(z)[1] + 0.012, 0.012)), 0.012, CHROME));
  car.add('chrome on the door', tube(zz.map((z) => card(z, band_(z)[0] - 0.01, 0.01)), 0.008, CHROME));
  // The arm rest, with its own strip of chrome
  const rest = (d, y) => span(-0.62, 0.12, 5).map((z, i) => [sideX(z, y) - 0.1 - d * [0.25, 0.85, 1, 1, 1][i], y, z]);
  put('arm rest', UP, [rest(0.085, 0.585), rest(0.09, 0.6), rest(0, 0.612)], LACQUER);
  put('side of the arm rest', RIGHT, [rest(0, 0.45), rest(0.07, 0.52), rest(0.088, 0.59)], LEATHER);
  car.add('chrome on the arm rest', tube(rest(0.088, 0.592), 0.011, CHROME));
  // Diamonds below it, as on the seats
  for (let k = 0; k < 5; k++) {
    for (const way of [1, -1]) {
      const middle = -0.53 + k * 0.14;
      put('seam', RIGHT, [-0.0045, 0.0045].map((d) => span(-1, 1, 4).map((t) => card(middle + way * t * 0.07 + d, 0.165 + t * 0.11, 0.008))), SEAM);
    }
  }
  // A round loudspeaker low down, and one by the foot of the windscreen
  const low = (r, out) => span(0, 360, 17).map((a) => { const [x, y, z] = card(-0.8 + r * Math.cos(rad(a)), 0.3 + (r * Math.sin(rad(a))) / 0.65, 0.006 + out); return [x, y, z]; });
  put('loudspeaker', RIGHT, [low(0.075, 0), low(0.07, 0.008), low(0.062, 0.008)], { color: '#8a7a6c', shine: 0.7, mirror: 0.3 });
  put('loudspeaker, middle', RIGHT, [low(0.062, 0.008), low(0.03, 0.002), low(0, 0.002)], { color: '#2e2723', shine: 0.5 });
  const [tx, ty, tz] = [sideX(-0.93, belt(-0.93)) - 0.075, belt(-0.93) + 0.03, -0.905];
  const [turn, r] = [rad(38), 0.05];
  const ring = (k, out) => span(0, 360, 13).map((a) => { const [p, q] = [r * k * Math.cos(rad(a)), r * k * Math.sin(rad(a))]; return [tx - Math.sin(turn) * out + Math.cos(turn) * p * 0.9, ty + q, tz + Math.cos(turn) * out + Math.sin(turn) * p * 0.9]; });
  put('loudspeaker by the window', [-0.6, 0, 0.8], [ring(1, 0), ring(0.94, 0.012), ring(0.6, 0.006)], { color: '#5a4a40', shine: 0.6, mirror: 0.2 });
  put('loudspeaker by the window, middle', [-0.6, 0, 0.8], [ring(0.6, 0.006), ring(0.35, 0.009), ring(0, 0.011)], { color: '#4b4038', shine: 0.7, mirror: 0.3 });
  // Its edges, which show when it is open
  const heights = [0.21, 0.3, 0.45, 0.62, 0.78, belt(DOOR_B)];
  put('edge of the door', BEHIND, heights.map((y) => [0, 0.1].map((d) => [sideX(DOOR_B, y) - d, y, DOOR_B])), { color: '#17171b', shine: 0.5 });
  put('front edge of the door', AHEAD, heights.map((y) => [0, 0.1].map((d) => [sideX(DOOR_A, Math.min(y, belt(DOOR_A))) - d, Math.min(y, belt(DOOR_A)), DOOR_A + 0.006])), { color: '#17171b', shine: 0.5 });
  put('bottom of the door', DOWN, [0, 0.1].map((d) => [DOOR_A, DOOR_B].map((z) => [sideX(z, 0.21) - d, 0.205, z])), TRIM);
  put('door from inside', RIGHT, [0.21, 0.5, 0.9].map((y) => [DOOR_A + 0.004, DOOR_B - 0.004].map((z) => [sideX(z, Math.min(y, belt(z))) - 0.02, Math.min(y, belt(z)), z])), RUBBER);
}

// ---- The steering wheel: its face at the front, its middle at half its height
export function steeringWheel() {
  const wheel = new Model();
  const [R, C] = [0.18, 0.2];
  const LEATHERY = { color: '#17171a', shine: 0.5 };
  wheel.add('rim', { tube: span(0, 360, 29).slice(0, 28).map((k) => [R * Math.cos(rad(k)), C + R * Math.sin(rad(k)), 0, 0.034]), round: 8, steps: 1, closed: true, ...LEATHERY });
  for (const side of [1, -1]) {
    const at = (list) => list.map(([x, y, z, thick]) => [side * x, C + y, z, thick]);
    // A chrome line runs out along the spoke, and back down to the foot of the wheel.
    wheel.add('spoke', { tube: at([[0.05, -0.006, 0.016, 0.062], [0.11, 0.002, 0.012, 0.05], [0.172, 0.004, 0.002, 0.036]]), round: 8, steps: 1, flat: 0.4, color: '#101014', shine: 0.7, mirror: 0.15 });
    wheel.add('chrome of the spoke', { tube: at([[0.168, -0.014, -0.004, 0.009], [0.115, -0.028, -0.006, 0.011], [0.078, -0.05, -0.008, 0.012], [0.052, -0.1, -0.008, 0.011], [0.036, -0.168, -0.006, 0.009]]), round: 5, steps: 1, ...CHROME });
    wheel.add('buttons', { block: [0.044, 0.02, 0.008], at: [side * 0.11, C - 0.004, -0.006], color: '#6d7078', shine: 0.6 });
  }
  wheel.skin('lower spoke', AHEAD, [[-0.17, 0.034], [-0.1, 0.05], [-0.045, 0.074]].map(([y, half]) => [-half, 0, half].map((x) => [x, C + y, -0.002])), { color: '#0e0e12', shine: 0.8, mirror: 0.2 });
  wheel.add('middle', { ball: [0.146, 0.138, 0.056], at: [0, C - 0.002, 0.01], round: 16, steps: 8, color: '#1b1a1d', shine: 0.35 });
  wheel.add('badge', { ball: [0.056, 0.056, 0.014], at: [0, C, -0.016], round: 14, steps: 4, color: '#232329', shine: 0.8, mirror: 0.2 });
  wheel.add('ring of the badge', { tube: span(0, 360, 15).slice(0, 14).map((k) => [0.029 * Math.cos(rad(k)), C + 0.029 * Math.sin(rad(k)), -0.018, 0.006]), round: 4, steps: 1, closed: true, ...CHROME });
  return wheel;
}

export function needle() {
  const model = new Model();
  model.add('pointer', { tube: [[0.006, 0.06, 0, 0.006], [-0.038, 0.026, 0, 0.005]], round: 4, steps: 1, color: '#ff5a3a', glow: true });
  model.add('hub', { ball: [0.014, 0.014, 0.008], at: [0, 0.055, 0], round: 8, steps: 3, color: '#cfd4e6' });
  return model;
}
