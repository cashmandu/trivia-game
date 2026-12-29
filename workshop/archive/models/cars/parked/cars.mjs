// Which cars there are. All lengths are metres, along a car from its front bumper.
//
//   long, wide      of the body, without its mirrors
//   nose, tail      where the sides turn into the front and the back
//   belt            [along, height] of the lower edge of the windows
//   front, back     [height, along] of the front and the back in the middle
//   frontBend       how round it is seen from above: 2 is a bow, 20 is a flat box
//   screen, end     along the foot and the top of the windscreen, and of what is behind the last window
//   roof            [along, height, half its width]
//   windows         [from, to] along each side; null is the windscreen or the last pillar

import { AMBER, BLACK, CHROME, Car, DARK, GLASS, LAMP, OWN, RED, WHITE } from './body.mjs';
import { AHEAD, BEHIND, LEFT, UP, mix, span } from '../../lot-13/sedan/lib.mjs';

const SEAL = { color: '#0c0d10', shine: 0.2 };
const SILVER = { color: '#8d9299', shine: 0.7, mirror: 0.15 };
const YELLOW = { color: '#e8b010', shine: 0.85, mirror: 0.15 };

/** A supermini with five doors, as there are in every Spanish street. */
export function hatchback() {
  const car = new Car({
    long: 4.05, wide: 1.78, nose: 0.42, tail: 3.8, sill: 0.19, axles: [0.84, 3.4], radius: 0.315,
    belt: [[0.42, 0.74], [0.9, 0.86], [1.3, 0.92], [2.6, 0.97], [3.8, 1.03]],
    front: [[0.19, 0.06], [0.35, 0.01], [0.5, 0], [0.62, 0.03], [0.74, 0.12]], back: [[0.19, 3.94], [0.35, 4.03], [0.55, 4.05], [0.75, 4.01], [0.9, 3.98], [1.03, 3.94]],
    screen: [1.22, 1.98], end: [3.8, 3.66], roof: [[1.98, 1.395, 0.57], [2.5, 1.44, 0.6], [3.2, 1.425, 0.585], [3.66, 1.37, 0.55]], rise: 0.09, bow: 0.16, endBow: 0.05,
    windows: [[null, 2.42], [2.5, 3.22], [3.28, null]], endPost: [0.2, 0.12], backGlass: [0.12, 0.86, 0.84],
  });
  car.shell();
  car.band('sill', 1.24, 3.0, 0.15, 0.25, BLACK);
  car.strip('crease', 0.9, 3.75, (z) => car.belt(z) - 0.13, 0.014, OWN, { out: -0.001 });
  car.seams(1.27, 2.46, 3.3);
  car.handles(0.79, 2.2, 3.05);
  car.mirrors(1.52);
  car.patch('grille', 'front', [-0.42, -0.2, 0, 0.2, 0.42], [0.5, 0.485, 0.48, 0.485, 0.5], [0.6, 0.615, 0.62, 0.615, 0.6], 0.012, SEAL);
  car.patch('chrome over the grille', 'front', [-0.42, -0.2, 0, 0.2, 0.42], [0.592, 0.607, 0.612, 0.607, 0.592], [0.608, 0.623, 0.628, 0.623, 0.608], 0.018, CHROME);
  car.patch('badge', 'front', [-0.05, 0, 0.05], 0.51, 0.59, 0.022, CHROME);
  car.patch('lower grille', 'front', [-0.55, -0.25, 0, 0.25, 0.55], [0.23, 0.22, 0.22, 0.22, 0.23], [0.34, 0.37, 0.375, 0.37, 0.34], 0.012, SEAL);
  car.headlight([0.46, 0.58, 0.7, 0.8], [0.53, 0.535, 0.56, 0.6], [0.62, 0.645, 0.67, 0.685], [[0.57, 0.593, 0.085], [0.69, 0.617, 0.085]]);
  car.patches('indicator', 'front', [0.5, 0.64, 0.78], [0.527, 0.54, 0.575], [0.545, 0.56, 0.595], 0.017, AMBER);
  car.backLight([0.5, 0.62, 0.74, 0.83], [0.74, 0.735, 0.73, 0.74], [0.86, 0.88, 0.9, 0.9]);
  car.patches('white in the back light', 'back', [0.52, 0.62, 0.72], 0.785, 0.815, 0.017, WHITE);
  car.patch('back bumper', 'back', [-0.76, -0.4, 0, 0.4, 0.76], [0.2, 0.2, 0.2, 0.2, 0.2], [0.3, 0.34, 0.35, 0.34, 0.3], 0.012, BLACK);
  car.patches('reflector', 'back', [0.56, 0.72], 0.35, 0.385, 0.016, RED);
  car.seamOn('back', [[-0.6, 0.88], [-0.56, 0.52], [0, 0.49], [0.56, 0.52], [0.6, 0.88]]);
  car.patch('badge', 'back', [-0.055, 0, 0.055], 0.8, 0.89, 0.016, CHROME);
  car.plate('back', 0.62);
  car.plate('front', 0.42);
  car.wiper('back', [0.17, 0.02], [0.24, 0.55]);
  car.wiper('front', [0.03, 0.55], [0.1, -0.15]);
  car.antenna(3.4, 0.22);
  car.wheels('five');
  return car;
}

/** An estate with rails and a box on its roof. */
export function estate() {
  const car = new Car({
    long: 4.68, wide: 1.82, nose: 0.5, tail: 4.42, sill: 0.19, axles: [0.92, 3.6], radius: 0.325,
    belt: [[0.5, 0.72], [1.0, 0.85], [1.45, 0.92], [3.0, 0.96], [4.42, 0.99]],
    front: [[0.19, 0.08], [0.35, 0.02], [0.5, 0], [0.62, 0.04], [0.72, 0.13]], back: [[0.19, 4.55], [0.35, 4.66], [0.55, 4.68], [0.8, 4.64], [0.99, 4.57]],
    screen: [1.38, 2.2], end: [4.42, 4.14], roof: [[2.2, 1.4, 0.59], [2.8, 1.45, 0.62], [3.6, 1.44, 0.61], [4.14, 1.39, 0.57]], rise: 0.085, bow: 0.17, endBow: 0.05,
    windows: [[null, 2.6], [2.68, 3.42], [3.5, null]], endPost: [0.22, 0.14], backGlass: [0.1, 0.88, 0.85],
  });
  car.shell();
  car.band('sill', 1.3, 3.2, 0.15, 0.24, BLACK);
  car.strip('chrome under the windows', 1.5, 4.3, (z) => car.belt(z) - 0.006, 0.016, CHROME, { out: 0.004 });
  car.strip('crease', 1.0, 4.35, (z) => car.belt(z) - 0.16, 0.014, OWN, { out: -0.001 });
  car.seams(1.4, 2.64, 3.5);
  car.handles(0.8, 2.38, 3.24);
  car.mirrors(1.72);
  car.patch('grille', 'front', [-0.4, -0.2, 0, 0.2, 0.4], [0.42, 0.4, 0.395, 0.4, 0.42], [0.6, 0.625, 0.63, 0.625, 0.6], 0.012, SEAL);
  for (const y of [0.45, 0.5, 0.55]) car.patch('bar', 'front', [-0.39, -0.2, 0, 0.2, 0.39], y, y + 0.014, 0.018, CHROME);
  car.patch('frame of the grille', 'front', [-0.41, -0.2, 0, 0.2, 0.41], [0.598, 0.622, 0.628, 0.622, 0.598], [0.618, 0.642, 0.648, 0.642, 0.618], 0.02, CHROME);
  car.patch('lower grille', 'front', [-0.6, -0.3, 0, 0.3, 0.6], [0.22, 0.21, 0.21, 0.21, 0.22], [0.32, 0.33, 0.33, 0.33, 0.32], 0.012, SEAL);
  car.headlight([0.44, 0.58, 0.72, 0.82], [0.53, 0.53, 0.55, 0.58], [0.62, 0.645, 0.665, 0.67], [[0.55, 0.585, 0.09], [0.68, 0.6, 0.09]]);
  car.backLight([0.56, 0.66, 0.76, 0.84], [0.62, 0.62, 0.62, 0.64], [0.9, 0.92, 0.93, 0.92]);
  car.patches('indicator', 'back', [0.6, 0.7, 0.8], 0.72, 0.765, 0.017, AMBER);
  car.patch('chrome on the back', 'back', [-0.5, 0, 0.5], 0.72, 0.745, 0.016, CHROME);
  car.patch('back bumper', 'back', [-0.8, -0.4, 0, 0.4, 0.8], 0.2, 0.28, 0.012, BLACK);
  car.seamOn('back', [[-0.62, 0.95], [-0.62, 0.45], [0, 0.44], [0.62, 0.45], [0.62, 0.95]]);
  car.patches('exhaust', 'back', [0.46, 0.62], 0.215, 0.255, 0.02, CHROME);
  car.plate('back', 0.6);
  car.plate('front', 0.34);
  car.wiper('back', [0.15, 0], [0.2, 0.5]);
  car.rails(2.3, 4.05, CHROME);
  const y = 1.53;
  car.pod('roof box', [0.1, y, 3.0], [0.76, 1.9], [[0, 0.9], [0.04, 0.99], [0.16, 1], [0.25, 0.95], [0.3, 0.82], [0.31, 0.002]], { color: '#1d1f24', shine: 0.9, mirror: 0.2 });
  car.both('lock of the roof box', { block: [0.01, 0.03, 0.12], at: [0.485, y + 0.1, car.z(2.9)], ...SILVER });
  for (const at of [2.55, 3.6]) car.add('bar across the roof', { block: [1.16, 0.03, 0.06], at: [0, y - 0.028, car.z(at)], ...SILVER });
  car.wheels('ten');
  return car;
}

/** A tall family car that looks as if it could leave the road, and never has. */
export function crossover() {
  const car = new Car({
    long: 4.42, wide: 1.85, nose: 0.36, tail: 4.18, sill: 0.27, axles: [0.86, 3.5], radius: 0.355, arch: 0.405,
    belt: [[0.36, 0.92], [0.8, 1.0], [1.2, 1.03], [2.8, 1.07], [4.18, 1.14]],
    front: [[0.27, 0.07], [0.45, 0], [0.7, 0], [0.84, 0.03], [0.92, 0.1]], back: [[0.27, 4.32], [0.45, 4.41], [0.7, 4.42], [0.95, 4.37], [1.14, 4.3]], frontBend: 4,
    screen: [1.14, 1.86], end: [4.18, 3.98], roof: [[1.86, 1.55, 0.6], [2.5, 1.605, 0.63], [3.4, 1.59, 0.62], [3.98, 1.52, 0.57]], rise: 0.08, bow: 0.15, endBow: 0.05,
    windows: [[null, 2.38], [2.46, 3.24], [3.32, null]], endPost: [0.34, 0.2], backGlass: [0.12, 0.84, 0.82],
  });
  car.shell({ roof: { color: '#141519', shine: 0.9, mirror: 0.25 } });
  car.flares();
  car.band('sill', 1.28, 3.08, 0.27, 0.42, BLACK, 0.01);
  car.strip('crease', 0.9, 4.1, (z) => car.belt(z) - 0.17, 0.016, OWN, { out: -0.001 });
  car.seams(1.28, 2.42, 3.2);
  car.handles(0.9, 2.14, 2.98);
  car.mirrors(1.5, { style: BLACK, size: [0.21, 0.16, 0.1], up: 0.08 });
  car.patch('grille', 'front', [-0.55, -0.3, 0, 0.3, 0.55], [0.66, 0.62, 0.61, 0.62, 0.66], [0.79, 0.8, 0.8, 0.8, 0.79], 0.012, SEAL);
  for (const y of [0.67, 0.73]) car.patch('bar', 'front', [-0.5, -0.25, 0, 0.25, 0.5], y, y + 0.02, 0.018, SILVER);
  car.headlight([0.56, 0.68, 0.8, 0.87], [0.73, 0.73, 0.74, 0.76], [0.8, 0.82, 0.835, 0.84], [[0.66, 0.772, 0.07], [0.76, 0.782, 0.07]]);
  car.patches('fog light', 'front', [0.62, 0.74], 0.47, 0.55, 0.02, LAMP);
  car.patch('front guard', 'front', [-0.85, -0.55, 0, 0.55, 0.85], 0.27, [0.5, 0.47, 0.44, 0.47, 0.5], 0.012, BLACK);
  car.patch('silver plate under the front', 'front', [-0.4, 0, 0.4], 0.27, 0.34, 0.018, SILVER);
  car.patch('light across', 'back', [-0.86, -0.7, -0.4, 0, 0.4, 0.7, 0.86], [0.9, 0.86, 0.89, 0.89, 0.89, 0.86, 0.9], [0.98, 0.99, 0.95, 0.94, 0.95, 0.99, 0.98], 0.012, RED);
  car.patch('back guard', 'back', [-0.86, -0.55, 0, 0.55, 0.86], 0.27, [0.6, 0.54, 0.5, 0.54, 0.6], 0.01, BLACK);
  car.patch('silver plate under the back', 'back', [-0.4, 0, 0.4], 0.27, 0.35, 0.018, SILVER);
  car.patches('reflector', 'back', [0.6, 0.78], 0.5, 0.53, 0.018, RED);
  car.seamOn('back', [[-0.66, 1.05], [-0.62, 0.6], [0, 0.58], [0.62, 0.6], [0.66, 1.05]]);
  car.plate('back', 0.75);
  car.plate('front', 0.52);
  car.wiper('back', [0.18, 0.02], [0.24, 0.5]);
  car.rails(1.98, 3.9, SILVER, 0.045);
  car.wheels('five', { rim: 0.7 });
  return car;
}

/** A plumber's or a baker's van: no windows behind the doors. */
export function van() {
  const car = new Car({
    long: 4.92, wide: 1.93, nose: 0.42, tail: 4.8, sill: 0.24, axles: [0.92, 3.9], radius: 0.335, frontBend: 3.6, backBend: 9,
    belt: [[0.42, 0.93], [0.8, 1.04], [1.2, 1.09], [4.8, 1.09]], swell: [[0.15, 0.94], [0.35, 0.985], [0.6, 1], [1, 0.985]],
    front: [[0.24, 0.05], [0.45, 0], [0.7, 0.02], [0.84, 0.08], [0.93, 0.16]], back: [[0.24, 4.88], [0.45, 4.92], [1.09, 4.9]],
    screen: [0.98, 1.72], end: [4.8, 4.74], roof: [[1.72, 1.86, 0.72], [2.4, 1.94, 0.78], [4.0, 1.94, 0.79], [4.74, 1.9, 0.77]], rise: 0.09, bow: 0.15, endBow: 0.06, crown: 0.05,
    windows: [[null, 2.0]], panels: [2.12, 3.4], glassTop: 0.8, post: 0.1, backGlass: null, handle: BLACK,
  });
  car.shell();
  car.band('strip', 1.35, 3.45, 0.42, 0.53, BLACK, 0.012);
  car.band('sill', 1.35, 3.45, 0.22, 0.31, BLACK);
  car.seams(1.15, 2.08, 3.3);
  for (const at of [2.08, 3.3]) car.both('line of a door', { tube: [0, 0.35, 0.7, 0.95].map((v) => [...car.house(car.z(at), v, 0.002), 0.007]), round: 3, steps: 1, thin: true, ...DARK });
  car.strip('rail of the sliding door', 3.32, 4.6, 0.98, 0.022, BLACK, { out: 0.004, n: 3 });
  car.handles(0.86, 1.82, 2.16);
  car.mirrors(1.42, { style: BLACK, size: [0.19, 0.27, 0.11], up: 0.16 });
  car.patch('grille', 'front', [-0.5, -0.25, 0, 0.25, 0.5], [0.62, 0.61, 0.61, 0.61, 0.62], [0.75, 0.77, 0.775, 0.77, 0.75], 0.012, SEAL);
  car.patch('bar', 'front', [-0.5, -0.25, 0, 0.25, 0.5], [0.685, 0.69, 0.69, 0.69, 0.685], [0.7, 0.705, 0.705, 0.705, 0.7], 0.018, CHROME);
  car.headlight([0.54, 0.66, 0.78, 0.88], [0.64, 0.64, 0.66, 0.7], [0.8, 0.83, 0.86, 0.88], [[0.64, 0.73, 0.13], [0.78, 0.76, 0.11]]);
  car.patch('front bumper', 'front', [-0.88, -0.5, 0, 0.5, 0.88], 0.24, [0.5, 0.52, 0.53, 0.52, 0.5], 0.012, BLACK);
  car.backLight([0.8, 0.86, 0.92], 0.68, 1.07);
  car.patches('indicator', 'back', [0.805, 0.86, 0.915], 0.84, 0.92, 0.018, AMBER);
  car.patches('white light', 'back', [0.805, 0.86, 0.915], 0.76, 0.83, 0.018, WHITE);
  car.patch('back bumper', 'back', [-0.92, -0.5, 0, 0.5, 0.92], 0.24, 0.42, 0.03, BLACK);
  const [y0, y1] = [1.09, 1.9];
  const back = (x, y, out) => { const v = Math.max(0, (y - y0) / (y1 - y0)); return y <= y0 ? car.onBack(x, y, out) : [x, y, car.backWindow(v, x / 0.85, out)[2]]; };
  car.add('line between the doors', { tube: [0.44, 0.75, y0, 1.4, 1.84].map((y) => [...back(0, y, 0.004), 0.01]), round: 3, steps: 1, thin: true, ...DARK });
  for (const s of [1, -1]) {
    car.skin('back window', BEHIND, [0.3, 0.55, 0.8].map((v) => [0.12, 0.45, 0.78].map((k) => car.backWindow(v, s * k, 0.012))), GLASS);
    for (const y of [0.62, 1.28, 1.72]) car.add('hinge', { block: [0.09, 0.05, 0.03], at: [s * 0.8, y, back(s * 0.8, y, 0.005)[2]], ...BLACK });
  }
  car.add('door handle', { block: [0.2, 0.05, 0.03], at: [-0.16, 0.92, back(0, 0.92, 0.012)[2]], ...BLACK });
  car.plate('back', 0.68, { x: 0.36 });
  car.plate('front', 0.4, { out: 0.02 });
  for (const at of [1.9, 2.9, 4.0]) car.add('roof bar', { block: [1.46, 0.035, 0.05], at: [0, 2.04, car.z(at)], ...SILVER });
  for (const x of [-0.18, -0.52]) car.add('side of the ladder', { block: [0.045, 0.075, 3.1], at: [x, 2.075, car.z(3.05)], color: '#b9bcc0', shine: 0.5 });
  for (const at of span(1.65, 4.45, 9)) car.add('rung', { block: [0.34, 0.03, 0.035], at: [-0.35, 2.1, car.z(at)], color: '#a9acb0', shine: 0.5 });
  car.wheels('cover', { style: { color: '#7f848a', shine: 0.4 } });
  return car;
}

/** A low sports car with one long red light across its back. */
export function coupe() {
  const car = new Car({
    long: 4.46, wide: 1.88, nose: 0.55, tail: 4.1, sill: 0.15, axles: [0.96, 3.42], radius: 0.345, frontBend: 2.6, backBend: 2.8,
    belt: [[0.55, 0.68], [0.96, 0.8], [1.6, 0.83], [2.7, 0.88], [3.4, 0.97], [4.1, 0.94]], swell: [[0.15, 0.93], [0.35, 0.95], [0.6, 0.985], [0.8, 1], [1, 0.95]],
    plan: [[0, 0.86], [0.96, 0.925], [2.2, 0.9], [3.42, 0.94], [4.46, 0.88]],
    front: [[0.15, 0.1], [0.3, 0.02], [0.45, 0], [0.58, 0.07], [0.68, 0.2]], back: [[0.15, 4.34], [0.35, 4.44], [0.6, 4.46], [0.82, 4.42], [0.94, 4.4]],
    screen: [1.5, 2.28], end: [3.86, 2.95], roof: [[2.28, 1.225, 0.55], [2.6, 1.255, 0.565], [2.95, 1.235, 0.54]], rise: 0.03, cowl: 0.05, bow: 0.2, endBow: 0.06,
    windows: [[null, 2.72], [2.78, null]], endPost: [0.5, 0.1], backGlass: [0.12, 0.92, 0.78],
  });
  car.shell();
  car.band('sill', 1.4, 3.0, 0.1, 0.2, BLACK);
  car.seams(1.5, 2.76);
  car.handles(0.74, 2.5);
  car.mirrors(1.82, { size: [0.19, 0.11, 0.09], up: 0.09 });
  car.patches('side inlet', 'front', [0.42, 0.56, 0.7, 0.78], [0.2, 0.2, 0.21, 0.25], [0.33, 0.37, 0.38, 0.36], 0.012, SEAL);
  car.patch('lower grille', 'front', [-0.34, 0, 0.34], 0.2, 0.31, 0.012, SEAL);
  for (const s of [1, -1]) car.add('headlight', { ball: [0.23, 0.2, 0.34], at: [s * 0.68, 0.665, car.z(0.52)], turn: [-24, s * 8, 0], round: 14, steps: 7, ...LAMP });
  car.patch('light across', 'back', [-0.84, -0.66, -0.4, 0, 0.4, 0.66, 0.84], [0.77, 0.755, 0.77, 0.77, 0.77, 0.755, 0.77], [0.82, 0.835, 0.81, 0.805, 0.81, 0.835, 0.82], 0.014, { color: '#a31812', shine: 1 });
  car.patch('lip on the boot', 'back', [-0.7, -0.35, 0, 0.35, 0.7], 0.93, [0.965, 0.985, 0.99, 0.985, 0.965], 0.03, BLACK);
  car.patch('back guard', 'back', [-0.74, -0.45, 0, 0.45, 0.74], 0.15, [0.3, 0.33, 0.34, 0.33, 0.3], 0.012, BLACK);
  car.patches('air outlet', 'back', [0.66, 0.78], 0.4, 0.52, 0.012, SEAL);
  for (const s of [1, -1]) for (const x of [0.4, 0.52]) car.add('exhaust', { ball: [0.095, 0.095, 0.05], at: [s * x, 0.24, car.onBack(s * x, 0.24, 0.02)[2]], round: 10, steps: 4, ...CHROME }, car.add('its hole', { ball: [0.066, 0.066, 0.05], at: [s * x, 0.24, car.onBack(s * x, 0.24, 0.028)[2]], round: 8, steps: 4, ...DARK }));
  for (const v of [0.22, 0.3, 0.38]) car.skin('slot in the engine lid', UP, [v, v + 0.03].map((k) => [-0.5, 0, 0.5].map((s) => car.backWindow(k - 0.14, s, 0.013))), DARK);
  car.plate('back', 0.5);
  car.wheels('ten', { tyre: 0.26, rim: 0.76, style: { color: '#5b5f66', shine: 0.8, mirror: 0.2 } });
  return car;
}

/** A Barcelona taxi: black, with yellow doors and a green light when it is free. */
export function taxi() {
  const car = new Car({
    long: 4.62, wide: 1.8, nose: 0.48, tail: 4.36, sill: 0.18, axles: [0.94, 3.64], radius: 0.32,
    belt: [[0.48, 0.72], [1.0, 0.86], [1.42, 0.92], [3.0, 0.97], [4.36, 1.04]],
    front: [[0.18, 0.08], [0.35, 0.02], [0.5, 0], [0.62, 0.04], [0.72, 0.13]], back: [[0.18, 4.5], [0.35, 4.6], [0.6, 4.62], [0.85, 4.58], [1.04, 4.56]],
    screen: [1.3, 2.16], end: [4.2, 3.4], roof: [[2.16, 1.42, 0.58], [2.6, 1.47, 0.61], [3.4, 1.42, 0.58]], rise: 0.09, bow: 0.17,
    windows: [[null, 2.56], [2.64, 3.42], [3.48, null]], endPost: [0.34, 0.12], backGlass: [0.1, 0.92, 0.82],
  });
  const NIGHT = { color: '#15161a', shine: 0.95, mirror: 0.35 };
  car.shell({ paint: NIGHT });
  // Its doors are what everybody knows it by.
  for (const [a, b] of [[1.34, 2.59], [2.61, 3.5]]) {
    const zs = car.along(car.z(a), car.z(b), 5);
    car.skin('yellow door', LEFT, [0, 0.3, 0.58, 0.82, 0.985].map((v) => zs.map((z) => { const y = mix(Math.max(0.24, car.low(z)), car.belt(z), v); return [car.side(z, y) + 0.006, y, z]; })), { ...YELLOW, mirrored: true });
  }
  car.seams(1.33, 2.6, 3.5);
  for (const at of [2.32, 3.2]) car.both('door handle', { block: [0.024, 0.03, 0.17], at: [car.side(car.z(at), 0.8) + 0.014, 0.785, car.z(at)], ...NIGHT });
  car.mirrors(1.64, { style: NIGHT });
  car.both('shield on the door', { block: [0.012, 0.17, 0.15], at: [car.side(car.z(1.95), 0.55) + 0.006, 0.47, car.z(1.95)], color: '#b32018', shine: 0.5 });
  car.patch('grille', 'front', [-0.5, -0.25, 0, 0.25, 0.5], [0.3, 0.27, 0.26, 0.27, 0.3], [0.44, 0.46, 0.465, 0.46, 0.44], 0.012, SEAL);
  car.patch('chrome', 'front', [-0.4, 0, 0.4], [0.575, 0.585, 0.575], [0.595, 0.61, 0.595], 0.016, CHROME);
  car.headlight([0.44, 0.58, 0.72, 0.81], [0.53, 0.54, 0.57, 0.61], [0.6, 0.64, 0.67, 0.68], [[0.56, 0.588, 0.075], [0.68, 0.612, 0.075]]);
  car.backLight([0.4, 0.55, 0.72, 0.83], [0.82, 0.8, 0.78, 0.8], [0.88, 0.91, 0.94, 0.95]);
  car.patch('back bumper', 'back', [-0.78, -0.4, 0, 0.4, 0.78], 0.18, 0.27, 0.012, BLACK);
  car.seamOn('back', [[-0.62, 1.0], [-0.58, 0.5], [0, 0.48], [0.58, 0.5], [0.62, 1.0]]);
  car.plate('back', 0.64);
  car.plate('front', 0.36, { out: 0.02 });
  const y = 1.53;
  car.add('taxi sign', { block: [0.52, 0.15, 0.13], at: [0, y, car.z(2.42)], taper: 0.88, color: '#d9d4c2', shine: 0.4 });
  for (const way of [1, -1]) {
    const z = car.z(2.42) + way * 0.069;
    const flat = (x0, x1, y0, y1, off, lean = 0) => [y0, y1].map((h, i) => [x0, x1].map((x) => [-(x + lean * i) * way, y + h, z + way * off]));
    car.skin('green light', way > 0 ? BEHIND : AHEAD, flat(0.15, 0.225, 0.03, 0.12, 0), { color: '#38ff6a', glow: true });
    // T A X I
    for (const [x0, x1, y0, y1, lean] of [[-0.2, -0.12, 0.1, 0.12], [-0.17, -0.15, 0.03, 0.12], [-0.1, -0.085, 0.03, 0.12], [-0.045, -0.03, 0.03, 0.12], [-0.1, -0.03, 0.1, 0.12], [-0.1, -0.03, 0.06, 0.075], [-0.01, 0.01, 0.03, 0.12, 0.045], [0.035, 0.055, 0.03, 0.12, -0.045], [0.085, 0.1, 0.03, 0.12]]) car.skin('letter', way > 0 ? BEHIND : AHEAD, flat(x0, x1, y0, y1, 0.001, lean), { color: '#1b1c20' });
  }
  car.wheels('cover');
  return car;
}

/** A square saloon of the seventies with chrome bumpers, still going. */
export function saloon() {
  const car = new Car({
    long: 4.06, wide: 1.62, nose: 0.16, tail: 3.94, sill: 0.22, axles: [0.74, 3.16], radius: 0.29, arch: 0.32, frontBend: 7, backBend: 9,
    belt: [[0.16, 0.77], [0.6, 0.82], [1.2, 0.86], [2.9, 0.88], [3.94, 0.85]], swell: [[0.2, 0.95], [0.4, 0.99], [0.7, 1], [0.9, 0.985], [1, 0.95]],
    front: [[0.22, 0.12], [0.35, 0.09], [0.6, 0.06], [0.77, 0.08]], back: [[0.22, 3.96], [0.4, 4], [0.7, 4], [0.85, 3.97]],
    screen: [1.2, 1.68], end: [3.2, 2.82], roof: [[1.68, 1.345, 0.54], [2.2, 1.38, 0.555], [2.82, 1.35, 0.535]], rise: 0.045, cowl: 0.035, bow: 0.07, endBow: 0.05, crown: 0.035,
    windows: [[null, 2.14], [2.2, 2.78], [2.83, null]], post: 0.055, endPost: [0.12, 0.09], glassTop: 0.9, backGlass: [0.08, 0.92, 0.88], handle: CHROME,
  });
  car.shell();
  car.strip('chrome strip', 0.2, 3.9, 0.62, 0.022, CHROME, { out: 0.004, n: 7 });
  car.strip('chrome under the windows', 1.26, 3.2, (z) => car.belt(z) - 0.004, 0.018, CHROME, { out: 0.002 });
  car.strip('sill', 1.1, 2.8, 0.235, 0.03, CHROME, { out: 0.002 });
  car.seams(1.24, 2.17, 2.84);
  car.handles(0.74, 1.94, 2.6);
  car.mirrors(1.5, { style: CHROME, size: [0.13, 0.1, 0.05], up: 0.07 });
  car.patch('grille', 'front', [-0.72, -0.36, 0, 0.36, 0.72], 0.5, 0.71, 0.012, SEAL);
  for (const y of [0.545, 0.6, 0.655]) car.patch('bar', 'front', [-0.36, 0, 0.36], y, y + 0.01, 0.02, SILVER);
  car.patch('frame of the grille', 'front', [-0.74, -0.36, 0, 0.36, 0.74], 0.705, 0.725, 0.02, CHROME);
  car.roundLamp('front', 0.62, 0.605, 0.17, { ...LAMP, color: '#ddd8c4' });
  car.roundLamp('front', 0.44, 0.605, 0.145, { ...LAMP, color: '#ddd8c4' });
  car.bumper('front', 0.42, 0.095, 0.05);
  car.bumper('back', 0.44, 0.095, 0.05);
  for (const on of ['front', 'back']) for (const s of [0.42, -0.42]) car.add('horn of the bumper', { block: [0.05, 0.15, 0.05], at: [s, 0.36, (on === 'front' ? car.onFront(s, 0.42, 0.085) : car.onBack(s, 0.44, 0.085))[2]], color: '#17181b' });
  car.backLight([0.46, 0.58, 0.7], 0.6, 0.74);
  car.patches('indicator', 'back', [0.7, 0.745], 0.6, 0.74, 0.014, AMBER);
  car.patches('frame of the back light', 'back', [0.45, 0.6, 0.75], 0.74, 0.755, 0.018, CHROME);
  car.patches('white light', 'back', [0.47, 0.55], 0.61, 0.65, 0.02, WHITE);
  car.seamOn('back', [[-0.7, 0.83], [-0.42, 0.79], [-0.42, 0.56], [0.42, 0.56], [0.42, 0.79], [0.7, 0.83]]);
  car.plate('back', 0.655, { wide: 0.46 });
  car.plate('front', 0.33, { out: 0.03, wide: 0.46 });
  car.add('exhaust', { tube: [[-0.5, 0.2, car.z(3.8), 0.05], [-0.5, 0.2, car.z(4.05), 0.05]], round: 8, steps: 1, color: '#4a4a4c' });
  car.wiper('front', [0.03, 0.6], [0.14, 0.02]);
  car.wiper('front', [0.03, 0], [0.14, -0.6]);
  car.wheels('steel', { tyre: 0.17, rim: 0.7 });
  return car;
}

/** A city car for two that fits across a parking space. */
export function microcar() {
  const car = new Car({
    long: 2.72, wide: 1.66, nose: 0.3, tail: 2.52, sill: 0.2, axles: [0.43, 2.3], radius: 0.3, frontBend: 3,
    belt: [[0.3, 0.8], [0.6, 0.93], [1.0, 0.97], [2.52, 1.02]],
    front: [[0.2, 0.05], [0.4, 0], [0.6, 0.01], [0.72, 0.05], [0.8, 0.1]], back: [[0.2, 2.62], [0.45, 2.71], [0.7, 2.72], [1.02, 2.66]],
    screen: [0.62, 1.16], end: [2.52, 2.36], roof: [[1.16, 1.49, 0.58], [1.6, 1.54, 0.6], [2.36, 1.48, 0.56]], rise: 0.07, bow: 0.16, endBow: 0.05,
    windows: [[null, 1.72], [1.86, null]], endPost: [0.3, 0.24], backGlass: [0.1, 0.8, 0.84],
  });
  const CELL = { color: '#191b1f', shine: 0.9, mirror: 0.25 };
  car.shell({ top: CELL, roof: CELL });
  // The bow behind the door has the color of the frame, from the roof down to the sill.
  const bow = (v) => mix(1.74, 1.62, v);
  car.skin('bow behind the door', LEFT, [0, 0.3, 0.58, 0.82, 1].map((v) => [0, 0.17].map((d) => { const z = car.z(bow(v) + d); const y = mix(car.sill, car.belt(z), v); return [car.side(z, y) + 0.006, y, z]; })), { ...CELL, mirrored: true });
  car.band('sill', 0.8, 1.9, 0.2, 0.3, CELL, 0.007);
  car.seams(0.74, 1.72);
  car.handles(0.86, 1.5);
  car.mirrors(0.86, { style: CELL });
  car.patch('grille', 'front', [-0.42, -0.2, 0, 0.2, 0.42], [0.38, 0.35, 0.34, 0.35, 0.38], [0.52, 0.54, 0.545, 0.54, 0.52], 0.012, SEAL);
  car.patch('badge', 'front', [-0.05, 0, 0.05], 0.63, 0.71, 0.014, CHROME);
  car.headlight([0.42, 0.53, 0.64, 0.72], [0.6, 0.58, 0.6, 0.65], [0.7, 0.74, 0.76, 0.76], [[0.55, 0.665, 0.12]]);
  car.backLight([0.52, 0.62, 0.72], [0.66, 0.65, 0.67], [0.85, 0.86, 0.85]);
  car.patches('white in the back light', 'back', [0.57, 0.67], 0.73, 0.78, 0.018, WHITE);
  car.patch('back guard', 'back', [-0.7, -0.35, 0, 0.35, 0.7], 0.2, 0.36, 0.012, BLACK);
  car.seamOn('back', [[-0.48, 0.98], [-0.48, 0.5], [0.48, 0.5], [0.48, 0.98]]);
  car.plate('back', 0.5);
  car.plate('front', 0.28, { out: 0.02 });
  car.wiper('back', [0.13, 0], [0.18, 0.5]);
  car.wheels('five', { tyre: 0.17 });
  return car;
}

/** A small open two-seater with its cloth top up. */
export function roadster() {
  const car = new Car({
    long: 3.92, wide: 1.72, nose: 0.5, tail: 3.52, sill: 0.17, axles: [0.8, 3.1], radius: 0.305, frontBend: 2.6, backBend: 2.6,
    belt: [[0.5, 0.66], [0.85, 0.77], [1.4, 0.81], [2.4, 0.83], [3.1, 0.88], [3.52, 0.86]], plan: [[0, 0.78], [0.8, 0.85], [2, 0.835], [3.1, 0.86], [3.92, 0.8]],
    front: [[0.17, 0.1], [0.3, 0.02], [0.42, 0], [0.55, 0.05], [0.66, 0.16]], back: [[0.17, 3.8], [0.35, 3.9], [0.55, 3.92], [0.75, 3.89], [0.86, 3.84]],
    screen: [1.4, 1.86], end: [2.98, 2.62], roof: [[1.86, 1.17, 0.53], [2.2, 1.215, 0.55], [2.62, 1.18, 0.52]], rise: 0.05, cowl: 0.05, bow: 0.15, endBow: 0.05,
    windows: [[null, 2.52]], post: 0.05, backGlass: [0.2, 0.78, 0.6],
  });
  car.shell({ top: { color: '#23211f', shine: 0.08 } });
  car.band('sill', 1.2, 2.7, 0.13, 0.2, BLACK);
  car.seams(1.36, 2.56);
  car.handles(0.7, 2.32);
  car.mirrors(1.62, { size: [0.17, 0.11, 0.08], up: 0.07 });
  car.patch('mouth', 'front', [-0.42, -0.2, 0, 0.2, 0.42], [0.26, 0.23, 0.22, 0.23, 0.26], [0.37, 0.41, 0.42, 0.41, 0.37], 0.012, SEAL);
  for (const s of [1, -1]) car.add('headlight', { ball: [0.2, 0.14, 0.24], at: [s * 0.62, 0.6, car.z(0.4)], turn: [-18, s * 14, 0], round: 12, steps: 6, ...LAMP });
  car.roundLamp('back', 0.62, 0.67, 0.15, RED, CHROME);
  car.roundLamp('back', 0.44, 0.67, 0.11, RED, CHROME);
  car.patch('back guard', 'back', [-0.6, -0.3, 0, 0.3, 0.6], 0.17, 0.27, 0.012, BLACK);
  car.add('exhaust', { tube: [[0.44, 0.22, car.z(3.7), 0.07], [0.44, 0.22, car.z(3.86), 0.07]], round: 8, steps: 1, ...CHROME });
  car.seamOn('back', [[-0.52, 0.84], [-0.3, 0.76], [0.3, 0.76], [0.52, 0.84]]);
  car.plate('back', 0.47, { wide: 0.46 });
  car.plate('front', 0.36, { out: 0.02, wide: 0.42 });
  car.antenna(3.0, 0.05);
  car.wheels('ten', { rim: 0.72 });
  return car;
}

/** A camper van from the sixties: flat nose, two colors, its spare wheel in front. */
export function camper() {
  const car = new Car({
    long: 4.42, wide: 1.74, nose: 0.3, tail: 4.2, sill: 0.26, axles: [0.98, 3.38], radius: 0.325, frontBend: 2.7, backBend: 4,
    belt: [[0.3, 1.13], [1.0, 1.15], [4.2, 1.15]], swell: [[0.2, 0.95], [0.4, 0.99], [0.65, 1], [1, 0.99]],
    front: [[0.26, 0.05], [0.45, 0], [0.8, 0], [1.13, 0.04]], back: [[0.26, 4.36], [0.5, 4.41], [0.85, 4.42], [1.15, 4.4]],
    screen: [0.31, 0.62], end: [4.2, 4.1], roof: [[0.62, 1.78, 0.62], [1.4, 1.9, 0.68], [3.4, 1.9, 0.68], [4.1, 1.8, 0.62]], rise: 0, cowl: 0.0, bow: 0.24, endBow: 0.2, crown: 0.06,
    windows: [[null, 1.24], [1.38, 2.18], [2.3, 3.1], [3.22, null]], post: 0.09, endPost: [0.2, 0.18], glassTop: 0.74, backGlass: [0.16, 0.74, 0.76], handle: CHROME,
  });
  const CREAM = { color: '#e6dfca', shine: 0.8, mirror: 0.12 };
  car.shell({ top: CREAM });
  car.strip('strip between the colors', 0.32, 4.2, 1.125, 0.03, CHROME, { out: 0, n: 7 });
  car.seams(0.62, 1.3, 2.24);
  car.handles(0.98, 1.1, 2.04);
  car.mirrors(0.62, { style: CHROME, size: [0.14, 0.18, 0.05], up: 0.12 });
  car.roundLamp('front', 0.58, 0.78, 0.2, { ...LAMP, color: '#ddd8c4' });
  car.roundLamp('front', 0.58, 0.99, 0.09, AMBER);
  car.wheel('steel', [0, 0.76, car.onFront(0, 0.76)[2] - 0.17], { facing: 'front', mirrored: false, tyre: 0.16, rim: 0.68 });
  car.bumper('front', 0.4, 0.12, 0.06, { ...CREAM });
  car.bumper('back', 0.42, 0.12, 0.06, { ...CREAM });
  car.backLight([0.66, 0.72, 0.78], 0.66, 0.88);
  car.patches('indicator', 'back', [0.665, 0.72, 0.775], 0.81, 0.88, 0.02, AMBER);
  car.seamOn('back', [[-0.62, 1.12], [-0.62, 0.92], [0.62, 0.92], [0.62, 1.12]]);
  car.seamOn('back', [[-0.5, 0.84], [-0.5, 0.52], [0.5, 0.52], [0.5, 0.84], [-0.5, 0.84]]);
  for (const s of [1, -1]) for (const at of [3.5, 3.6, 3.7, 3.8]) car.skin('air slot', LEFT.map((v) => v * s), [1.02, 1.09].map((y) => [0, 0.05].map((d) => [s * (car.side(car.z(at + d), y) + 0.006), y, car.z(at + d)])), DARK);
  car.plate('back', 0.68, { wide: 0.46 });
  car.plate('front', 0.3, { out: 0.1, wide: 0.46 });
  car.add('surfboard', { ball: [0.56, 0.09, 2.7], at: [0.1, 2.075, car.z(2.3)], round: 14, steps: 6, color: '#e8d9a8', shine: 0.6 });
  car.add('stripe on the surfboard', { ball: [0.09, 0.094, 2.6], at: [0.1, 2.075, car.z(2.3)], round: 8, steps: 5, color: '#c4452f', shine: 0.6 });
  for (const at of [1.5, 3.0]) car.add('roof bar', { block: [1.34, 0.03, 0.05], at: [0, 1.99, car.z(at)], ...SILVER });
  car.wheels('steel', { tyre: 0.18, rim: 0.68 });
  return car;
}

/** An old four-wheel drive, all boxes, with its spare wheel on the back door. */
export function offroader() {
  const car = new Car({
    long: 3.9, wide: 1.78, nose: 0.07, tail: 3.86, sill: 0.4, axles: [0.66, 3.02], radius: 0.39, arch: 0.46, frontBend: 14, backBend: 20,
    belt: [[0.07, 1.1], [1.1, 1.13], [3.86, 1.14]], swell: [[0.3, 0.975], [0.6, 1], [1, 0.985]], plan: [[0, 0.86], [0.8, 0.87], [3.9, 0.87]],
    front: [[0.4, 0.05], [0.6, 0.02], [1.1, 0.05]], back: [[0.4, 3.89], [1.14, 3.88]],
    screen: [1.22, 1.38], end: [3.86, 3.8], roof: [[1.38, 1.86, 0.72], [2.4, 1.93, 0.75], [3.8, 1.9, 0.74]], rise: 0.02, cowl: 0.02, bow: 0.02, endBow: 0.02, crown: 0.03,
    windows: [[null, 1.98], [2.1, 2.7], [2.82, 3.68]], post: 0.06, glassTop: 0.82, backGlass: null, handle: BLACK,
  });
  const CREAM = { color: '#d8d4c4', shine: 0.5 };
  car.shell({ top: CREAM });
  car.flares(BLACK, 0.05);
  car.strip('edge along the side', 0.1, 3.84, 1.09, 0.03, SILVER, { out: 0.002, n: 3 });
  car.band('step', 1.2, 2.5, 0.36, 0.42, BLACK, 0.06);
  car.seams(1.26, 2.02);
  car.handles(0.95, 1.8);
  car.mirrors(1.34, { style: BLACK, size: [0.17, 0.2, 0.05], up: 0.14 });
  car.patch('grille', 'front', [-0.4, 0, 0.4], 0.66, 1.02, 0.014, SEAL);
  for (const y of [0.72, 0.8, 0.88, 0.96]) car.patch('bar', 'front', [-0.38, 0, 0.38], y, y + 0.02, 0.022, SILVER);
  car.roundLamp('front', 0.6, 0.86, 0.19, LAMP, BLACK);
  car.roundLamp('front', 0.78, 0.94, 0.08, AMBER, null);
  car.roundLamp('front', 0.78, 0.8, 0.08, { ...WHITE, shine: 0.6 }, null);
  car.bumper('front', 0.52, 0.13, 0.06, { color: '#2a2c30', shine: 0.3 }, 1);
  car.roundLamp('back', 0.77, 0.98, 0.09, RED, null);
  car.roundLamp('back', 0.77, 0.86, 0.09, RED, null);
  car.roundLamp('back', 0.77, 0.74, 0.09, AMBER, null);
  car.patches('back bumper', 'back', [0.56, 0.86], 0.4, 0.52, 0.04, { color: '#2a2c30', shine: 0.3 });
  car.seamOn('back', [[-0.44, 1.13], [-0.44, 0.44], [0.44, 0.44], [0.44, 1.13]]);
  for (const s of [1, -1]) car.add('line of the back door', { tube: [0, 0.4, 0.9].map((v) => [...car.backWindow(v, s * 0.5, 0.003), 0.01]), round: 3, steps: 1, thin: true, ...DARK });
  car.skin('back window', BEHIND, [0.22, 0.5, 0.8].map((v) => [-0.42, 0, 0.42].map((s) => car.backWindow(v, s, 0.01))), GLASS);
  for (const s of [1, -1]) car.skin('corner window', BEHIND, [0.22, 0.8].map((v) => [0.6, 0.86].map((k) => car.backWindow(v, s * k, 0.01))), GLASS);
  car.wheel('black', [0, 0.98, car.onBack(0, 0.98)[2] + 0.2], { facing: 'back', mirrored: false, tyre: 0.2, rim: 0.6 });
  car.plate('back', 0.56, { x: -0.64, wide: 0.36, tall: 0.16, out: 0.02 });
  car.plate('front', 0.44, { out: 0.14 });
  car.wheels('black', { tyre: 0.22, rim: 0.6, style: { color: '#c9c5b6', shine: 0.3 } });
  return car;
}

/** A small round car of the sixties, its engine at the back. */
export function towncar() {
  const car = new Car({
    long: 3.24, wide: 1.4, nose: 0.42, tail: 2.86, sill: 0.2, axles: [0.62, 2.62], radius: 0.265, arch: 0.3, frontBend: 2.3, backBend: 2.3,
    belt: [[0.42, 0.72], [0.8, 0.8], [1.2, 0.84], [2.2, 0.85], [2.86, 0.8]], swell: [[0.2, 0.92], [0.45, 0.99], [0.65, 1], [0.85, 0.97], [1, 0.9]], plan: [[0, 0.6], [0.6, 0.68], [1.6, 0.7], [2.6, 0.69], [3.24, 0.62]],
    front: [[0.2, 0.14], [0.35, 0.03], [0.5, 0], [0.62, 0.05], [0.72, 0.14]], back: [[0.2, 3.1], [0.35, 3.2], [0.5, 3.24], [0.65, 3.2], [0.8, 3.08]],
    screen: [0.98, 1.36], end: [2.72, 2.3], roof: [[1.36, 1.27, 0.48], [1.75, 1.32, 0.505], [2.3, 1.24, 0.46]], rise: 0.09, cowl: 0.05, bow: 0.09, endBow: 0.07,
    windows: [[null, 1.86], [1.93, null]], post: 0.05, endPost: [0.24, 0.13], backGlass: [0.3, 0.85, 0.66], handle: CHROME,
  });
  car.shell();
  car.strip('chrome strip', 0.95, 2.3, 0.47, 0.018, CHROME, { out: 0.003 });
  car.strip('sill', 0.95, 2.3, 0.215, 0.03, CHROME, { out: 0.002 });
  car.seams(1.02, 1.9);
  car.handles(0.72, 1.66);
  car.mirrors(1.2, { style: CHROME, size: [0.11, 0.11, 0.05], up: 0.09 });
  car.roundLamp('front', 0.44, 0.57, 0.18, { ...LAMP, color: '#ddd8c4' }, CHROME, -0.01);
  car.roundLamp('front', 0.44, 0.42, 0.06, AMBER, null);
  car.patch('badge', 'front', [-0.04, 0, 0.04], 0.53, 0.59, 0.014, { color: '#a02a24', shine: 0.8 });
  car.patches('whisker', 'front', [0.06, 0.18, 0.3], [0.553, 0.548, 0.54], [0.568, 0.563, 0.555], 0.014, CHROME);
  car.bumper('front', 0.34, 0.07, 0.04);
  car.bumper('back', 0.36, 0.07, 0.04);
  car.backLight([0.44, 0.5, 0.55], 0.48, 0.64);
  car.patches('indicator', 'back', [0.445, 0.5, 0.545], 0.59, 0.64, 0.017, AMBER);
  car.seamOn('back', [[-0.36, 0.78], [-0.36, 0.44], [0.36, 0.44], [0.36, 0.78]]);
  for (const y of [0.64, 0.67, 0.7, 0.73]) car.patches('air slot', 'back', [0.06, 0.28], y, y + 0.012, 0.02, DARK);
  car.plate('back', 0.54, { wide: 0.42, tall: 0.1 });
  car.plate('front', 0.27, { out: 0.02, wide: 0.42, tall: 0.1 });
  car.wiper('front', [0.04, 0.5], [0.16, -0.05]);
  car.wheels('steel', { tyre: 0.14, rim: 0.7 });
  return car;
}
