// Three scooters side by side with their backs to the street, as in every
// Spanish street. They take up the place of one car.

import { AHEAD, BEHIND, LEFT, Model, UP, mix, r3, rad, span } from '../../lot-13/sedan/lib.mjs';
import { AMBER, CHROME, DARK, GLASS, LAMP, RED, WHITE } from './body.mjs';

const SEAT = { color: '#1a1614', shine: 0.3 };
const TYRE = { color: '#191a1d', shine: 0.14 };
const RIM = { color: '#b9bcc0', shine: 0.6 };

/** One of them, its front at -z, standing on the ground at the middle. */
function scooter(paint, { box = false, screen = false, seat = SEAT } = {}) {
  const one = new Model();
  const both = (name, part) => one.add(name, { ...part, mirrored: true });
  const wheel = (z) => {
    const ring = (r, x) => span(0, 360, 15).map((a) => [x, 0.215 + r * Math.cos(rad(a)), z + r * Math.sin(rad(a))]);
    one.add('tread', { skin: [ring(0.2, -0.045), ring(0.215, -0.02), ring(0.215, 0.02), ring(0.2, 0.045)].map((row) => [...row].reverse()), ...TYRE });
    one.skin('tyre', LEFT, [ring(0.2, 0.045), ring(0.135, 0.05)], { ...TYRE, mirrored: true });
    one.skin('rim', LEFT, [ring(0.135, 0.048), ring(0.08, 0.03), ring(0.002, 0.05)], { ...RIM, mirrored: true });
  };
  wheel(-0.62);
  wheel(0.62);
  one.add('mudguard', { loft: [[0, 0.17, 0.5], [0.09, 0.17, 0.44], [0.17, 0.1, 0.24]], at: [0, 0.33, -0.63], round: 12, steps: 2, ...paint });
  // The shield in front of the knees goes on as the board for the feet.
  const board = [[0.98, -0.42, 0.1], [0.86, -0.45, 0.2], [0.62, -0.45, 0.235], [0.4, -0.4, 0.22], [0.3, -0.28, 0.2], [0.285, 0.05, 0.19], [0.29, 0.2, 0.18]];
  const plate = (off) => board.map(([y, z, half], i) => [-1, -0.6, 0, 0.6, 1].map((s) => [s * half, y + (i > 3 ? off : 0), z + (i > 3 ? 0 : -off) + 0.05 * s * s]));
  one.skin('shield', AHEAD, plate(0.02).slice(0, 5), paint);
  one.skin('back of the shield', BEHIND, plate(0).slice(0, 5), paint);
  one.skin('board', UP, plate(0.02).slice(4), { color: '#2a2a2c' });
  // The body under the seat, with a round cheek on each side.
  one.add('body', { loft: [[0, 0.16, 0.62], [0.14, 0.26, 0.78], [0.3, 0.28, 0.8], [0.42, 0.22, 0.66]], at: [0, 0.29, 0.52], round: 14, steps: 2, ...paint });
  both('cheek', { ball: [0.2, 0.32, 0.62], at: [0.14, 0.45, 0.55], round: 12, steps: 7, ...paint });
  one.add('seat', { loft: [[0, 0.24, 0.72], [0.05, 0.28, 0.78], [0.1, 0.22, 0.66]], at: [0, 0.71, 0.42], round: 12, steps: 2, ...seat });
  one.add('grab rail', { tube: [[-0.13, 0.76, 0.66, 0.018], [-0.12, 0.83, 0.88, 0.018], [0.12, 0.83, 0.88, 0.018], [0.13, 0.76, 0.66, 0.018]], round: 5, steps: 2, ...CHROME });
  one.add('steering column', { tube: [[0, 0.35, -0.58, 0.05], [0, 0.98, -0.44, 0.06]], round: 6, steps: 1, ...paint });
  one.add('handlebar', { tube: [[-0.33, 1.02, -0.32, 0.03], [-0.17, 1.04, -0.4, 0.034], [0, 1.03, -0.43, 0.05], [0.17, 1.04, -0.4, 0.034], [0.33, 1.02, -0.32, 0.03]], round: 6, steps: 1, ...paint });
  both('grip', { tube: [[0.23, 1.034, -0.365, 0.038], [0.35, 1.018, -0.312, 0.038]], round: 6, steps: 1, ...SEAT });
  one.add('head', { ball: [0.2, 0.18, 0.2], at: [0, 1.02, -0.46], round: 12, steps: 7, ...paint });
  one.add('headlight', { ball: [0.14, 0.14, 0.06], at: [0, 1.02, -0.55], round: 12, steps: 5, ...LAMP });
  both('stalk of the mirror', { tube: [[0.17, 1.05, -0.4, 0.012], [0.24, 1.22, -0.4, 0.012]], round: 4, steps: 1, thin: true, ...CHROME });
  both('mirror', { ball: [0.12, 0.085, 0.03], at: [0.27, 1.24, -0.4], round: 10, steps: 5, ...CHROME });
  both('mirror glass', { ball: [0.1, 0.066, 0.02], at: [0.27, 1.24, -0.389], round: 8, steps: 4, ...GLASS });
  both('indicator', { ball: [0.05, 0.04, 0.05], at: [0.15, 0.62, 0.86], round: 8, steps: 4, ...AMBER });
  one.add('back light', { ball: [0.13, 0.08, 0.08], at: [0, 0.6, 0.9], round: 10, steps: 5, ...RED });
  const flat = (x0, x1, y0, y1, z) => [y0, y1].map((y) => [x0, x1].map((x) => [x, y, z]));
  one.skin('number plate', BEHIND, flat(-0.1, 0.1, 0.37, 0.52, 0.94), WHITE);
  one.skin('its blue end', BEHIND, flat(-0.1, -0.075, 0.37, 0.52, 0.943), { color: '#2347a8' });
  for (const [y, xs] of [[0.46, [-0.045, 0, 0.045]], [0.39, [-0.03, 0.02, 0.07]]]) for (const x of xs) one.skin('number', BEHIND, flat(x - 0.014, x + 0.014, y, y + 0.045, 0.943), { color: '#22242a' });
  one.add('mudflap', { block: [0.16, 0.2, 0.02], at: [0, 0.2, 0.92], ...DARK });
  one.add('exhaust', { tube: [[-0.14, 0.2, 0.4, 0.05], [-0.16, 0.22, 0.62, 0.09], [-0.16, 0.24, 0.95, 0.08]], round: 8, steps: 1, color: '#5a5c60', shine: 0.5 });
  both('stand', { tube: [[0.07, 0.25, 0.22, 0.025], [0.13, 0.01, 0.3, 0.025]], round: 4, steps: 1, ...DARK });
  if (box) {
    one.add('box', { loft: [[0, 0.36, 0.34], [0.05, 0.42, 0.4], [0.22, 0.42, 0.4], [0.3, 0.32, 0.3]], at: [0, 0.84, 0.86], round: 14, steps: 1, color: '#1c1d21', shine: 0.7 });
    one.skin('reflector on the box', BEHIND, [0.93, 0.98].map((y) => span(-0.14, 0.14, 4).map((x) => [x, y, 1.07 - x * x * 1.2])), RED);
  }
  if (screen) one.add('screen', { skin: [[1.06, -0.5, 0.17], [1.25, -0.44, 0.2], [1.42, -0.36, 0.15]].map(([y, z, half]) => [-1, 0, 1].map((s) => [s * half, y, z - 0.05 * (1 - s * s)])).toReversed(), color: '#9fb0b4', shine: 1, mirror: 0.3 });
  return one.parts;
}

/** Put its parts somewhere else, turned round by some degrees. */
function placed(parts, [x, z], degrees) {
  const [c, s] = [Math.cos(rad(degrees)), Math.sin(rad(degrees))];
  const move = ([px, y, pz, ...more]) => [x + px * c + pz * s, y, z - px * s + pz * c, ...more];
  return parts.flatMap(({ mirrored, ...part }) => {
    // Their other half has to be made here, because the model is not the same on both sides.
    const halves = mirrored ? [part, otherHalf(part)] : [part];
    return halves.map((half) => {
      if (half.skin) return { ...half, skin: half.skin.map((row) => row.map(move)) };
      if (half.tube) return { ...half, tube: half.tube.map(move) };
      return { ...half, at: move(half.at), turn: [0, degrees, 0] };
    });
  });
}

function otherHalf(part) {
  const flip = ([x, ...more]) => [-x, ...more];
  if (part.skin) return { ...part, skin: part.skin.map((row) => row.map(flip).reverse()) };
  if (part.tube) return { ...part, tube: part.tube.map(flip) };
  return { ...part, at: flip(part.at) };
}

const OWN = { color: 'own', shine: 0.9, mirror: 0.2 };
const paint = (color) => ({ color, shine: 0.85, mirror: 0.15 });

export function scooters() {
  // x is the side of the street, so that is where their backs are.
  const parts = [
    ...placed(scooter(OWN, { seat: { color: '#6b3f26', shine: 0.35 } }), [-0.02, -1.0], 72),
    ...placed(scooter(paint('#e4dfd0'), { box: true }), [0.03, -0.12], 77),
    ...placed(scooter(paint('#23262c'), { screen: true, box: true }), [-0.04, 0.82], 69),
  ];
  return { parts, size: [2.2, 1.5, 3.4], covers: [1.5, 2.6] };
}
