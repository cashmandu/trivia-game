// The hands of the person on the feed, as they see them. Never their face or
// body. Show them with the "hold" move and change what they do with "pose":
//
//   import { hands } from '../../../shared/art/hands.js';
//   export const { size, draw } = hands({ glove: '#2b3a63' });
//
// They are drawn straight onto the feed, pixel for pixel, from the bottom up.

import { Surface, mix } from '../../engine/surface.js';
import { INK, outline } from './outline.js';

const SIZE = [320, 150];

// Per hand: pixels from the middle, pixels up, lean in degrees, and the shape.
// Hands left out of a pose stay out of sight.
const POSES = {
  stand: { both: [100, 14, 24, 'fist'] },
  raise: { right: [52, 74, 8, 'fist'] },
  palm: { right: [30, 76, 10, 'open'] },
  point: { right: [38, 62, 14, 'point'] },
  reach: { both: [46, 72, 14, 'open'] },
  grip: { both: [58, 48, 18, 'fist'] },
  surrender: { both: [104, 84, -8, 'open'] },
};
const AWAY = [90, -70, 20, 'fist'];

export function hands({ glove = '#d9a47c', sleeve = glove, cuff = null, wear = () => {} } = {}) {
  function draw(target, { time = 0, thing = null }) {
    const surface = new Surface(...SIZE);
    const amount = thing?.poseAmount ?? 1;
    const breath = Math.sin(time * 1.6) > 0 ? 1 : 0;
    const spot = (name, side) => (POSES[name] ?? POSES.stand)[side] ?? (POSES[name] ?? POSES.stand).both ?? AWAY;
    const places = {};
    for (const side of ['left', 'right']) {
      const from = spot(thing?.poseFrom ?? 'stand', side);
      const to = spot(thing?.pose ?? 'stand', side);
      const [x, up, lean] = [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * amount);
      const flip = side === 'left' ? -1 : 1;
      places[side] = { x: SIZE[0] / 2 + x * flip, y: SIZE[1] - up - breath };
      drawHand(surface, { ...places[side], lean, flip, shape: (amount < 0.5 ? from : to)[3], glove, sleeve, cuff });
    }
    wear({ surface, pose: thing?.pose ?? 'stand', ...places });
    outline(surface);
    target.copy(surface, 0, 0);
  }
  return { size: SIZE, draw };
}

/** One hand seen from behind. x, y is the middle of the back of it. */
function drawHand(surface, { x, y, lean, flip, shape, glove, sleeve, cuff }) {
  const angle = (-lean * Math.PI) / 180;
  // Along the hand: across is toward the little finger, up is toward the fingertips.
  const at = (across, up) => {
    const turnedX = across * Math.cos(angle) + up * Math.sin(angle);
    const turnedY = up * Math.cos(angle) - across * Math.sin(angle);
    return [x + turnedX * flip, y - turnedY];
  };
  const fill = (points, paint) => surface.polygon(points.map(([a, b]) => at(a, b)), paint);
  const finger = ([a1, b1], [a2, b2], from, to, paint) => {
    const length = Math.hypot(a2 - a1, b2 - b1) || 1;
    const [na, nb] = [-(b2 - b1) / length, (a2 - a1) / length];
    fill([[a1 + na * from, b1 + nb * from], [a2 + na * to, b2 + nb * to], [a2 - na * to, b2 - nb * to], [a1 - na * from, b1 - nb * from]], paint);
    surface.ellipse(...at(a2, b2), to, to, paint);
    surface.ellipse(...at(a1, b1), from, from, paint);
  };
  const shade = mix(glove, INK, 0.35);
  const deep = mix(glove, INK, 0.6);
  const shine = mix(glove, '#ffffff', 0.22);

  // Forearm, running off the bottom of the picture.
  fill([[-12, -20], [12, -20], [22, -150], [-22, -150]], sleeve);
  fill([[4, -20], [12, -20], [22, -150], [8, -150]], mix(sleeve, INK, 0.35));
  fill([[-10, -14], [10, -14], [13, -34], [-13, -34]], glove);
  fill([[3, -14], [10, -14], [13, -34], [5, -34]], shade);
  if (cuff) {
    fill([[-13, -31], [13, -31], [14, -36], [-14, -36]], cuff);
    fill([[4, -31], [13, -31], [14, -36], [5, -36]], mix(cuff, INK, 0.35));
  }

  if (shape === 'open') {
    finger([-11, -8], [-25, 13], 6, 4, glove); // thumb
    const tips = [[-10, 40], [-3, 46], [5, 43], [13, 33]];
    tips.forEach(([across, up], i) => {
      const root = [-9 + i * 6.2, 13];
      finger(root, [across, up], 3.6, 2.8, i > 1 ? shade : glove);
      surface.line(...at(root[0] - 1.5, 16), ...at(across - 1, up - 3), i > 1 ? glove : shine);
    });
  }
  // Back of the hand.
  fill([[-13, 12], [-9, 17], [9, 17], [14, 11], [11, -16], [-11, -16]], glove);
  fill([[5, 17], [9, 17], [14, 11], [11, -16], [3, -16]], shade);
  surface.line(...at(-11, 10), ...at(-9, -12), shine);
  if (shape === 'open') {
    for (const across of [-6, 0.3, 6.5]) surface.line(...at(across, 15), ...at(across * 0.7, 4), deep);
    return;
  }
  // Fingers curled over, knuckles on top.
  for (let i = 3; i >= 0; i--) {
    if (shape === 'point' && i === 0) continue;
    const across = -9 + i * 6.2;
    finger([across, 15], [across, 22 - i], 3.6, 3.4, i > 1 ? shade : glove);
    surface.line(...at(across + 3, 21 - i), ...at(across + 3, 11), deep);
    surface.ellipse(...at(across - 1, 21 - i), 1.4, 1, i > 1 ? glove : shine);
  }
  if (shape === 'point') {
    finger([-9, 14], [-10, 46], 4, 3, glove);
    surface.line(...at(-11, 17), ...at(-11.5, 43), shine);
  }
  finger([-12, -4], [-12, 12], 5, 4, glove);
  surface.line(...at(-8, 13), ...at(-8, -2), deep);
}
