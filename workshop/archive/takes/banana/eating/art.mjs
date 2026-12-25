// node art.mjs <game>: the take in which Carter peels a banana off a wall, peels it and eats it
import fs from 'node:fs';
import { eyes, spotOn, HOLD, px, ends, keys, smooth, lerp, end, tape, X, FACE, ROLL, F, local, add, sub, TAPE_AT } from './build.mjs';
const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === 'number' ? +v.toFixed(4) : v);
const out = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3; // quick at first
const into = (t) => Math.min(1, Math.max(0, t)) ** 2;
const line = (t) => t;
const count = 92;
const all = (f) => Array.from({ length: count }, (_, n) => round(f(n)));

// ---- off the wall
const PEELS = [3, 17]; // the pictures in which the tape comes off
const LOOSE = 19; // she lets go of it
const state = (n) => n < LOOSE ? 5 * keys([[PEELS[0], 0], [PEELS[1], 1]], (t) => 0.35 * t + 0.65 * smooth(t))(n) : [5.35, 5.82, 6, 5.93, 5.97, 6][Math.min(5, n - LOOSE)];
const BANANA = [X, 1.486, FACE + 0.026];
const ROUND_IT = [-0.079, 0.066, 0]; // the spot on the banana that her left hand has, from the middle of its foot
const NEARER = 0.014; // and how much nearer than that the hand is
const OFF = 21; // it comes off the wall
const GONE = 31;
const carried = keys([[OFF, [0, 0, 0]], [OFF + 3, [0.012, 0.004, 0.062]], [OFF + 6, [0.03, -0.09, 0.14]], [GONE, [0.05, -0.36, 0.26]]], (t) => smooth(t) * 0.5 + t * 0.5);
const swing = keys([[OFF, 0], [OFF + 3, 7], [GONE, 26]]);
const heldFrom = (n) => local({ at: [0, 0, 0], size: [0.222, 0.098, 0.045], roll: ROLL - swing(n), yaw: 180 }, ROUND_IT);
const spot = add(BANANA, heldFrom(0)); // in the room, while it is still on the wall
const heldByLeft = (n) => add(add(spot, carried(n)), [0, 0, NEARER]);
const banana = (n) => sub(add(spot, carried(n)), heldFrom(n));
const wrist = { right: -8, left: 16 };
const letsGo = LOOSE;
const rightHand = (n) => {
  if (n < letsGo) return end(state(n));
  const from = end(5), t = (n - letsGo) / 9;
  return add(lerp(from, eyes(0.2, -0.5, 0.3), smooth(Math.min(1, t))), [0, 0.012 * Math.sin(Math.PI * Math.min(1, t)), 0]);
};

// ---- the peel comes off
const UP = GONE + 1; // the banana comes up in her right hand
const P = [0.055, -0.088, 0.41];
const PULL = [UP + 12, UP + 27]; // when each half is pulled down
const MOUTH = [0.022, -0.215, 0.27], IN = [0.024, -0.285, 0.25];
const BITE = [PULL[1] + 19]; // the picture in which the bite is taken
const tug = (n) => PULL.reduce((sum, at, i) => sum + (n >= at && n < at + 9 ? Math.sin(Math.PI * Math.min(1, (n - at) / 9)) * (i ? 1 : -1) : 0), 0);
const path = keys([
  [UP, [0.12, -0.42, 0.36]], [UP + 7, add(P, [0, 0.006, 0])], [UP + 10, P], [PULL[1] + 11, P],
  ...BITE.flatMap((at) => [[at - 7, P], [at - 2, MOUTH], [at, IN], [at + 1, IN], [at + 8, add(P, [0.004, -0.006, 0])], [at + 11, add(P, [0, -0.008, 0])]]),
]);
const chew = (n) => BITE.reduce((sum, at) => sum + (n > at + 9 && n < at + 26 ? 0.0012 * Math.sin((n - at) * 1.9) : 0), 0);
const holds = (n) => eyes(...add(path(n), [0.007 * tug(n), -0.004 * Math.abs(tug(n)) + chew(n), 0]));
const lean = (n) => keys([[UP, 14], [UP + 9, 0]])(n) + 3 * tug(n) + BITE.reduce((sum, at) => sum + keys([[at - 7, 0], [at - 1, -5], [at + 2, -5], [at + 8, 0]])(n), 0);
const shows = (n) => n >= BITE[0] + 1 ? 13 : n >= PULL[1] ? 6 + Math.min(6, Math.floor((n - PULL[1]) * 0.75) + 1) : n >= PULL[0] ? Math.min(6, Math.floor((n - PULL[0]) * 0.75) + 1) : 0;
const onPeel = (n, spot) => { const at = spotOn('right', holds(n), lean(n), HOLD, px(...spot)); const eye = eyes(0, 0, 0); const d = sub(eye, at); const l = Math.hypot(...d); return add(at, d, 0.03 / l); };
const NEAR_TIP = 5; // pictures it takes to get from one to the next
const pulled = (n, k) => ends.pulled[shows(n)][k];
const leftHand = (n) => {
  if (n < GONE) return heldByLeft(n);
  const first = PULL[0], second = PULL[1];
  const low = eyes(-0.22, -0.5, 0.33);
  if (n < first) { const t = keys([[UP + 2, 0], [first - 2, 1]])(n); return add(lerp(low, onPeel(n, ends.stem), t), [0, 0.02 * Math.sin(Math.PI * t), 0]); }
  if (n < first + 10) return onPeel(n, pulled(n, 0));
  if (n < second) { const t = keys([[first + 10, 0], [second - 2, 1]])(n); return add(lerp(onPeel(n, ends.pulled[6][0]), onPeel(n, ends.half), t), [0.02 * Math.sin(Math.PI * t), 0.02 * Math.sin(Math.PI * t), 0.02 * Math.sin(Math.PI * t)]); }
  if (n < second + 10) return onPeel(n, pulled(n, 1));
  return lerp(onPeel(n, ends.pulled[12][1]), low, smooth((n - second - 10) / 9));
};
const LEFT_GONE = PULL[1] + 18;
const leftClosed = (n) => { const [a, b] = PULL; return keys([[UP + 2, 0], [a - 3, 0.1], [a - 1, 1], [a + 9, 1], [a + 11, 0.2], [b - 3, 0.2], [b - 1, 1], [b + 9, 1], [b + 11, 0]])(n); };
const leftTurn = keys([[0, wrist.left], [GONE, wrist.left], [UP + 2, 30], [PULL[0], 34], [PULL[0] + 9, 6], [PULL[1] - 2, 46], [PULL[1] + 8, 58], [LEFT_GONE, 20]]);
const take = {
  about: 'Carter pulls the tape off a banana on a wall, takes the banana, peels it and takes a bite. Made by workshop/archive/takes/banana.',
  framesPerSecond: 12, count,
  marks: { 'the tape': [0, GONE], 'the peel': [UP, LEFT_GONE - 1], 'the bite': [LEFT_GONE, count - 1] },
  things: {
    'banana tape': { shape: all((n) => tape.mix(state(n)).shares) },
    banana: { at: all(banana), roll: all((n) => ROLL - swing(n)), shown: all((n) => (n <= GONE ? 1 : 0)) },
    'left arm': { at: all(leftHand), roll: all(leftTurn), pose: all((n) => (n <= GONE ? ['take', 1] : ['pinch', leftClosed(n)])), shown: all((n) => (n < LEFT_GONE ? 1 : 0)) },
    'right arm': { at: all(rightHand), roll: all((n) => wrist.right), pose: all((n) => ['pinch', keys([[LOOSE - 1, 1], [LOOSE + 1, 0.2]])(n)]), shown: all((n) => (n < LOOSE + 9 ? 1 : 0)) },
    'hand with the banana': { at: all(holds), roll: all(lean), picture: all(shows), shown: all((n) => (n >= UP ? 1 : 0)) },
  },
};
fs.mkdirSync(F + 'takes', { recursive: true });
fs.writeFileSync(F + 'takes/eating-the-art.json', JSON.stringify(take));
console.log(take.marks, 'starts', heldByLeft(0).map((v) => +v.toFixed(3)), rightHand(0).map((v) => +v.toFixed(3)), JSON.stringify(take).length);
export { take };
