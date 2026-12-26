// The outside of the sedan: paint, chrome, lights and glass.

import { AHEAD, BEHIND, DOWN, LEFT, Model, RIGHT, UP, across, mix, rad, r3, span } from './lib.mjs';
import {
  DOOR_A, DOOR_B, DOOR_C, LOWER, NOSE, S, TAIL, UPPER, WHEEL, X, alongSide, backWindow, band, belt, blackRows, house, low, onBack, onFront, pillarA, pillarD, roof, sideX, split, tanRows, windscreen,
} from './shape.mjs';

export const TAN = { color: '#c79a68', shine: 0.9, mirror: 0.22 };
export const BLACK = { color: '#15161b', shine: 1, mirror: 0.75 };
export const TRIM = { color: '#121317', shine: 0.3 };
export const CHROME = { color: '#a9aeb8', shine: 0.85, mirror: 0.6 };
export const RUBBER = { color: '#101013' };
export const LINING = { color: '#1c1a1b' };
const DARK = { color: '#08090b' };
const TOP = 0.9; // how far up the windows go

const always = (z) => () => z;
const both = (style) => ({ ...style, mirrored: true });
const lastEdge = (v) => pillarD(v) - mix(0.5, 0.36, v); // the back of the small window at the back

export function outside() {
  const car = new Model();
  const skin = (...all) => car.skin(...all);

  // ---- The front, tan below and black above, and the bonnet, which runs on from it
  const nose = (heights) => heights.map((y) => S.map((s) => onFront(s * sideX(NOSE, y), y)));
  const lowNose = LOWER.map((v) => mix(low(NOSE), split(NOSE), v));
  const highNose = UPPER.map((v) => mix(split(NOSE), belt(NOSE), v));
  skin('front', AHEAD, nose(lowNose), TAN);
  skin('front, black', AHEAD, nose(highNose), BLACK);
  const wingZ = alongSide(NOSE, DOOR_A, 8);
  const hoodZ = wingZ.filter((z) => z <= -1.139);
  if (hoodZ.at(-1) < -1.145) hoodZ.push(-1.14);
  const edge = S.map((s) => onFront(s * sideX(NOSE, belt(NOSE)), belt(NOSE)));
  const bonnet = hoodZ.map((z) => {
    const t = (z - NOSE) / (-1.14 - NOSE);
    return S.map((s, i) => {
      const end = -1.14 - 0.15 * (1 - s * s) - 0.04 * (1 - s ** 8);
      const rise = 0.092 * Math.min(1, t / 0.55) ** 0.62 * (1 - 0.68 * Math.max(0, (t - 0.55) / 0.45) ** 1.6); // up from the nose, and down again to the foot of the windscreen
      return [s * sideX(z, belt(z)), belt(z) + rise * (1 - Math.abs(s) ** 2.6) + (Math.abs(Math.abs(s) - 0.48) < 0.01 ? 0.008 * Math.sin(Math.PI * t) : 0), mix(edge[i][2], end, t)];
    });
  });
  skin('bonnet', UP, bonnet, BLACK);
  // From the seats the edge of the bonnet would leave a gap over the dashboard.
  skin('behind the bonnet', BEHIND, [bonnet.at(-1).map(([x, y, z]) => [x, y - 0.14, z + 0.05]), bonnet.at(-1).map(([x, y, z]) => [x, y + 0.004, z + 0.004])], RUBBER);
  car.add('line along the bonnet', { tube: bonnet.filter((_, i) => i % 3 === 0 || i === bonnet.length - 1).map((row) => [row[6][0], row[6][1] + 0.005, row[6][2], 0.012]), round: 4, steps: 1, thin: true, ...CHROME });

  // ---- The sides
  const sides = [['front wing', NOSE, DOOR_A, 8], ['back door', DOOR_B, DOOR_C, 5], ['back wing', DOOR_C, TAIL, 7]];
  for (const [name, a, b, n] of sides) {
    const zs = alongSide(a, b, n);
    skin(name, LEFT, tanRows(zs), both(TAN));
    skin(`${name}, black`, LEFT, blackRows(zs), both(BLACK));
  }
  // The doors are drawn as lines, which stay whole however far away the car is.
  const seam = (z) => [...LOWER.map((v) => mix(low(z), split(z), v)), belt(z)].map((y) => [sideX(z, y), y, z, 0.007]); // at the heights the paint bends at, or it sinks into it
  for (const z of [DOOR_A, DOOR_B, DOOR_C]) car.add('line of a door', { tube: seam(z), round: 3, steps: 1, thin: true, mirrored: true, ...DARK });
  const along = (y, out, a, b, n) => span(a, b, n).map((z) => [sideX(z, y) + out, y, z]);
  skin('sill', LEFT, [[0.15, -0.05], [0.185, 0.004], [0.225, 0.008]].map(([y, out]) => along(y, out, -1.26, 1.26, 5)), both(TRIM));
  car.add('chrome strip', { tube: span(-1.2, 1.24, 5).map((z) => [sideX(z, 0.275) + 0.002, 0.275, z, 0.026]), round: 5, steps: 1, thin: true, mirrored: true, ...CHROME });
  car.add('door handle', { tube: handle(0.9), round: 5, steps: 1, mirrored: true, ...CHROME });
  for (const axle of [WHEEL.front, WHEEL.back]) {
    const ring = (reach, out, k) => {
      const z = axle + reach * Math.sin(rad(k));
      const y = Math.max(0.2, WHEEL.radius + reach * Math.cos(rad(k)));
      return [sideX(Math.max(NOSE, Math.min(TAIL, z)), y) + out, y, z];
    };
    const ks = span(-108, 108, 13);
    skin('edge of the arch', LEFT, [[0.03, 0.001], [0.012, 0.009], [-0.004, 0.004], [-0.012, -0.05]].map(([more, out]) => ks.map((k) => ring(WHEEL.arch + more, out, k))), both(TAN));
    skin('wheel well', DOWN, [0.52, 0.92].map((x) => ks.map((k) => [x, WHEEL.radius + WHEEL.arch * Math.cos(rad(k)), axle + WHEEL.arch * Math.sin(rad(k))])), both(DARK));
    skin('inside of the wheel well', LEFT, [0.2, 0.82].map((y) => [axle - 0.44, axle + 0.44].map((z) => [0.56, y, z])), both(DARK));
  }
  car.add('underside', { block: [1.5, 0.06, 4.6], at: [0, 0.17, 0.02], ...DARK });

  front(car);
  back(car);

  // ---- The windows, the roof and what holds it
  skin('windscreen', AHEAD, span(0.02, 0.985, 6).map((v) => X.map((s) => windscreen(v, s * 0.955))), { color: '#c8d6d0', glass: 0.4, shine: 1 });
  const foot = [X.map((s) => { const [x, y, z] = windscreen(0, s); return [x, y - 0.012, z - 0.06]; }), X.map((s) => windscreen(0.035, s, 0.003))];
  skin('windscreen foot', UP, foot, TRIM);
  const RS = [-1, -0.92, -0.72, -0.4, 0, 0.4, 0.72, 0.92, 1];
  const RT = [0, 0.08, 0.3, 0.55, 0.8, 0.94, 1];
  skin('roof', UP, RT.map((t) => RS.map((s) => roof(t, s))), BLACK);
  skin('roof lining', DOWN, RT.map((t) => RS.map((s) => roof(t, s * 0.985, 0.03))), LINING);
  skin('sunroof', UP, [0.14, 0.45, 0.8].map((t) => [-0.74, -0.4, 0, 0.4, 0.74].map((s) => { const [x, y, z] = roof(t, s); return [x, y + 0.004, z]; })), { color: '#0b0d12', shine: 1, mirror: 0.45 });
  skin('back window', BEHIND, span(0.08, 0.95, 5).map((v) => X.map((s) => backWindow(v, s * 0.93))), { color: '#aab4b4', glass: 0.8, shine: 1 });
  const lined = (name, way, rows, style, mirrored = true) => {
    skin(name, way, rows, { ...style, ...(mirrored && { mirrored }) });
    skin(`${name} behind`, way.map((v) => -v), rows, { ...RUBBER, ...(mirrored && { mirrored }) });
  };
  for (const [v0, v1] of [[0, 0.08], [0.95, 1]]) lined('back window frame', BEHIND, [v0, v1].map((v) => X.map((s) => backWindow(v, s))), BLACK, false);
  lined('back window side', BEHIND, span(0.08, 0.95, 4).map((v) => [0.93, 1].map((s) => backWindow(v, s))), BLACK);
  const inner = (rows) => rows.map((row) => row.map(([x, y, z]) => [x - 0.025, y, z]));
  const pillar = (name, rows, style) => {
    lined(name, LEFT, rows, style);
    skin(`${name} inside`, RIGHT, inner(rows), both(LINING));
  };
  pillar('windscreen pillar', band((v) => pillarA(v) - 0.004, (v) => pillarA(v) + 0.055, 0, 1, 7), BLACK);
  pillar('door pillar', band(always(DOOR_B - 0.012), always(0.235), 0, TOP, 5, 2, -0.008), TRIM); // it reaches behind the door
  pillar('back pillar', band(always(1.13), always(1.2), 0, TOP, 5), TRIM);
  pillar('last pillar', band(lastEdge, pillarD, 0, 1, 7, 4), BLACK);
  pillar('over the windows', band((v) => pillarA(v) + 0.055, lastEdge, TOP, 1, 2, 9), BLACK);
  const TINT = { color: '#aab4b4', glass: 0.82, shine: 1 };
  skin('back door window', LEFT, band(always(0.235), always(1.13), 0, TOP, 5, 4, -0.006), both(TINT));
  skin('back side window', LEFT, band(always(1.2), lastEdge, 0, TOP, 5, 3, -0.006), both(TINT));
  const line = (points, thick) => ({ tube: points.map((point) => [...point, thick]), round: 4, steps: 1, thin: true, ...CHROME });
  car.add('line under the windows', { ...line([DOOR_B, 0.6, 1.1, 1.45, 1.7].map((z) => house(z, 0, 0.01)), 0.014), mirrored: true });
  car.add('line over the windows', { ...line([...[DOOR_B, 0.5, 0.9, 1.05].map((z) => house(z, TOP, 0.006)), ...[0.86, 0.6, 0.3, 0].map((v) => house(lastEdge(v), v, 0.006))], 0.012), mirrored: true });

  // ---- The lid of the boot
  const deckZ = alongSide(2.2, TAIL, 4);
  const tail = S.map((s) => onBack(s * sideX(TAIL, belt(TAIL)), belt(TAIL)));
  const deck = deckZ.map((z) => {
    const t = (z - 2.2) / (TAIL - 2.2);
    return S.map((s, i) => [s * sideX(z, belt(z)), belt(z) + 0.02 * (1 - s * s) + 0.018 * Math.sin(Math.PI * t * 0.5) * (1 - s ** 6), mix(2.2 + 0.13 * (1 - s * s) - 0.02, tail[i][2], t)]);
  });
  deck.push(S.map((_, i) => tail[i]));
  skin('boot lid', UP, deck, BLACK);

  // ---- The passenger's front door, which stays shut
  doorOutside(car, -1);
  return car;
}

/** The door handles are bows of chrome. */
export const handle = (z) => [[0, -0.004], [0.025, 0.026], [0.18, 0.026], [0.205, -0.004]].map(([d, out]) => [sideX(z + d, 0.795) + out, 0.795, z + d, 0.024]);

/** What the front doors have on the outside. side: 1 for the driver's, -1 for the passenger's. */
export function doorOutside(car, side) {
  const turned = (rows) => (side > 0 ? rows : across(rows));
  const put = (name, way, rows, style) => car.skin(name, way.map((v) => v * side), turned(rows), style);
  const zs = alongSide(DOOR_A, DOOR_B, 6);
  put('door', LEFT, tanRows(zs), TAN);
  put('door, black', LEFT, blackRows(zs), BLACK);
  const A = (v) => pillarA(v) + 0.055;
  const G = (v) => pillarA(v) + 0.105;
  for (const [rows, style] of [[band(A, G, 0, 1, 7), BLACK], [band(always(0.095), always(DOOR_B), 0, TOP, 5), TRIM], [band(G, always(DOOR_B), TOP, 1, 2, 4), BLACK]]) {
    put('frame', LEFT, rows, style);
    put('frame behind', RIGHT, rows, RUBBER);
    put('frame inside', RIGHT, rows.map((row) => row.map(([x, y, z]) => [x - 0.025, y, z])), LINING);
  }
  put('window', LEFT, band(G, always(0.095), 0, TOP, 6, 4, -0.006), { color: '#b9c4c0', glass: 0.7, shine: 1 });
  const line = (points, thick) => ({ tube: points.map(([x, y, z]) => [side * x, y, z, thick]), round: 4, steps: 1, thin: true, ...CHROME });
  car.add('line under the window', line([-1.0, -0.6, -0.2, DOOR_B].map((z) => house(z, 0, 0.01)), 0.014));
  car.add('line over the window', line([...[0, 0.3, 0.6, TOP].map((v) => house(G(v), v, 0.006)), house(-0.05, TOP, 0.006), house(DOOR_B, TOP, 0.006)], 0.012));
  car.add('handle', { tube: handle(-0.09).map(([x, y, z, thick]) => [side * x, y, z, thick]), round: 5, steps: 1, ...CHROME });
}

/** A patch on the front or the back, between a lower and an upper edge that are each given as points across. */
function patch(car, name, way, on, xs, lower, upper, out, style, m = 3) {
  car.skin(name, way, span(0, 1, m).map((v) => xs.map((x, i) => on(x, mix(lower[i], upper[i], v), out))), style);
}

function front(car) {
  // The grille stands upright, a little in front of the paint, with bars from top to bottom.
  const shape = [[0.335, 0.2], [0.36, 0.31], [0.43, 0.385], [0.56, 0.41], [0.68, 0.4], [0.75, 0.36], [0.785, 0.28]]; // height, and half its width there
  const halfAt = (y) => { let i = 0; while (i < shape.length - 2 && y > shape[i + 1][0]) i++; const [[a, p], [b, q]] = [shape[i], shape[i + 1]]; return mix(p, q, (y - a) / (b - a)); };
  const reach = (x) => { let [lo, hi] = [0.335, 0.785]; for (const y of span(0.335, 0.785, 46)) if (halfAt(y) >= x) { lo = y; break; } for (const y of span(0.785, 0.335, 46)) if (halfAt(y) >= x) { hi = y; break; } return [lo, hi]; };
  const flat = (x, y, out) => [x, y, -2.575 - out + 0.12 * x * x + Math.max(0, y - 0.6) * 0.1];
  car.skin('grille', AHEAD, shape.map(([y, half]) => span(-1, 1, 7).map((s) => flat(s * half, y, 0.004))), { color: '#0a0b0e' });
  for (const x of span(-0.36, 0.36, 15)) {
    const [lo, hi] = reach(Math.abs(x));
    car.add('bar', { tube: [lo, hi].map((y) => [...flat(x, y, 0.014), 0.013]), round: 4, steps: 1, thin: true, ...CHROME });
  }
  const outline = [...shape.map(([y, half]) => flat(half, y, 0.014)), ...shape.toReversed().map(([y, half]) => flat(-half, y, 0.014))];
  car.add('grille frame', { tube: outline.map((point) => [...point, 0.038]), round: 6, steps: 1, closed: true, ...CHROME });
  // An upright ring on the bonnet.
  car.add('ornament foot', { tube: [[0, 0.79, -2.43, 0.012], [0, 0.83, -2.43, 0.01]], round: 5, steps: 1, ...CHROME });
  car.add('ornament', { tube: span(0, 330, 12).map((k) => [0.026 * Math.cos(rad(k)), 0.856 + 0.026 * Math.sin(rad(k)), -2.43, 0.009]), round: 4, steps: 1, closed: true, ...CHROME });
  for (const side of [1, -1]) {
    const xs = (list) => list.map((x) => x * side);
    const put = (name, list, lower, upper, out, style, m) => patch(car, name, AHEAD, onFront, xs(list), lower, upper, out, style, m);
    put('headlight housing', [0.47, 0.58, 0.7, 0.79, 0.835], [0.63, 0.6, 0.595, 0.615, 0.66], [0.685, 0.7, 0.715, 0.725, 0.728], 0.006, { color: '#1b1f27', shine: 0.9, mirror: 0.3 });
    put('headlight glass', [0.53, 0.63, 0.73, 0.79], [0.648, 0.642, 0.645, 0.655], [0.672, 0.678, 0.684, 0.686], 0.01, { color: '#7d858f', shine: 0.9, mirror: 0.3 }, 2);
    put('side inlet frame', [0.4, 0.46, 0.66, 0.78, 0.81], [0.235, 0.232, 0.24, 0.275, 0.33], [0.36, 0.435, 0.46, 0.44, 0.36], 0.008, CHROME);
    put('side inlet', [0.47, 0.54, 0.67, 0.75, 0.775], [0.272, 0.27, 0.278, 0.3, 0.335], [0.35, 0.405, 0.43, 0.415, 0.36], 0.016, { color: '#0b0c0f' });
    car.add('side marker', { block: [0.012, 0.022, 0.09], at: [side * (sideX(-2.17, 0.6) - 0.002), 0.6, -2.18], turn: [0, side * 14, 0], color: '#c8641c', shine: 0.7 });
  }
  patch(car, 'lower grille', AHEAD, onFront, [-0.42, -0.2, 0, 0.2, 0.42], [0.225, 0.225, 0.225, 0.225, 0.225], [0.3, 0.29, 0.285, 0.29, 0.3], 0.005, { color: '#0b0c0f' });
  patch(car, 'chrome lip', AHEAD, onFront, [-0.62, -0.3, 0, 0.3, 0.62], [0.202, 0.202, 0.202, 0.202, 0.202], [0.224, 0.224, 0.224, 0.224, 0.224], 0.014, CHROME, 2);
}

function back(car) {
  const heights = [...LOWER.map((v) => mix(low(TAIL), split(TAIL), v))];
  const rows = (ys) => ys.map((y) => S.map((s) => onBack(s * sideX(TAIL, y), y)));
  car.skin('back', BEHIND, rows(heights), TAN);
  car.skin('back, black', BEHIND, rows(UPPER.map((v) => mix(split(TAIL), belt(TAIL), v))), BLACK);
  const put = (name, xs, lower, upper, out, style, m) => patch(car, name, BEHIND, onBack, xs, xs.map(() => lower), xs.map(() => upper), out, style, m);
  for (const side of [1, -1]) {
    const xs = (list) => list.map((x) => x * side);
    put('back light', xs([0.4, 0.55, 0.7, 0.79, 0.84]), 0.7, 0.8, 0.007, { color: '#6a0d14', shine: 0.8 });
    put('exhaust', xs([0.42, 0.55, 0.68]), 0.255, 0.32, 0.014, CHROME, 2);
    put('exhaust hole', xs([0.445, 0.55, 0.655]), 0.27, 0.305, 0.02, { color: '#050506' }, 2);
  }
  put('chrome strip', [-0.4, 0, 0.4], 0.795, 0.815, 0.012, CHROME, 2);
  put('back bumper', [-0.78, -0.4, 0, 0.4, 0.78], 0.205, 0.25, 0.01, TRIM, 2);
  car.add('number plate', { block: [0.5, 0.11, 0.015], at: [0, 0.56, r3(onBack(0, 0.6)[2] + 0.008)], color: '#e9e9e2' });
}

/** The lamps while they are lit: a model of its own, so that they can go out. The body has their glass. */
export function lamps() {
  const car = new Model();
  for (const side of [1, -1]) {
    const put = (name, way, on, list, lower, upper, out, color) => patch(car, name, way, on, list.map((x) => x * side), lower, upper, out, { color, glow: true }, 2);
    put('headlight', AHEAD, onFront, [0.53, 0.63, 0.73, 0.79], [0.648, 0.642, 0.645, 0.655], [0.672, 0.678, 0.684, 0.686], 0.013, '#fff4d8');
    put('daytime light', AHEAD, onFront, [0.48, 0.58, 0.7, 0.79, 0.83], [0.675, 0.69, 0.704, 0.713, 0.717], [0.685, 0.7, 0.715, 0.725, 0.728], 0.014, '#ffffff');
    put('back light', BEHIND, onBack, [0.42, 0.55, 0.7, 0.79, 0.835], Array(5).fill(0.755), Array(5).fill(0.78), 0.014, '#ff3a30');
  }
  return car;
}

/** A wheel: its outside is at -z, and it stands on the ground. */
export function wheel() {
  const car = new Model();
  const [n, R] = [28, WHEEL.radius];
  const ring = (r, z, count = n) => span(0, 360, count + 1).map((k) => [r * Math.cos(rad(k)), R + r * Math.sin(rad(k)), z]);
  car.skin('tyre', null, [[0.275, 0.115], [0.33, 0.122], [0.358, 0.108], [R, 0.075], [R, -0.075], [0.358, -0.108], [0.33, -0.122], [0.275, -0.115]].map(([r, z]) => ring(r, z)), { color: '#191a1d', shine: 0.14 });
  const PAINTED = { color: '#c79a68', shine: 0.75, mirror: 0.12 };
  // One big disc of the car's own tan, a little hollow towards its edge.
  car.skin('rim', AHEAD, [[0.284, -0.112], [0.268, -0.12], [0.255, -0.106], [0.19, -0.098], [0.1, -0.106], [0.05, -0.108], [0, -0.108]].map(([r, z]) => ring(r, z)), PAINTED);
  for (const k of span(0, 288, 5)) { // slots along the edge
    const at = (r, a, z) => [r * Math.cos(rad(a)), R + r * Math.sin(rad(a)), z];
    car.skin('slot', AHEAD, [[0.196, -0.1005], [0.226, -0.1045], [0.25, -0.1075]].map(([r, z], i) => span(-20 - i * 2, 20 + i * 2, 5).map((a) => at(r, k + 54 + a, z))), { color: '#0d0c0c' });
  }
  car.add('hub', { ball: [0.1, 0.1, 0.034], at: [0, R, -0.108], round: 12, steps: 4, ...CHROME });
  car.add('cap', { ball: [0.062, 0.062, 0.02], at: [0, R, -0.12], round: 10, steps: 4, ...PAINTED });
  return car;
}
