// Makes the small things that turn up when Carter gets away with a wrong answer in Lot 13, and what the new
// ways to die need: the light on the dashboard, an airbag, a banana peel, a lock of hair and an elevator shaft.
// To change one, edit the numbers and run
//
//   node hearts.mjs <folder for the models>

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? new URL('../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const { sin, cos, PI } = Math;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === 'number' ? Number(v.toFixed(4)) : v);

function write(name, about, size, parts) {
  const lines = parts.map((part) => `    ${JSON.stringify(Object.fromEntries(Object.entries(part).map(([key, value]) => [key, round(value)])))}`);
  writeFileSync(join(OUT, `${name}.json`), `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(size)},\n  "parts": [\n${lines.join(',\n')}\n  ]\n}\n`);
  console.log(name, parts.length, 'parts');
}

// The light that means low tire pressure: a tire cut through, open at the top, with its tread below and an exclamation mark in it.
const AMBER = { color: '#ffb02e', glow: true };
write('tire-light', 'The light in a car that means low tire pressure: a horseshoe with an exclamation mark.', [0.058, 0.056, 0.006], [
  { name: 'tire', tube: [[-0.017, 0.054, 0, 0.0055], [-0.026, 0.036, 0, 0.0055], [-0.022, 0.018, 0, 0.0055], [-0.014, 0.009, 0, 0.0055], [0.014, 0.009, 0, 0.0055], [0.022, 0.018, 0, 0.0055], [0.026, 0.036, 0, 0.0055], [0.017, 0.054, 0, 0.0055]], round: 4, steps: 1, ...AMBER },
  ...[-0.014, -0.0047, 0.0047, 0.014].map((x) => ({ name: 'tread', block: [0.005, 0.006, 0.005], at: [x, 0, 0], ...AMBER })),
  { name: 'stroke', block: [0.006, 0.021, 0.005], at: [0, 0.028, 0], ...AMBER },
  { name: 'dot', block: [0.006, 0.006, 0.005], at: [0, 0.0175, 0], ...AMBER },
]);

// A full airbag: two round sheets sewn together at the rim and blown up. The seam gathers the cloth, so it puckers
// there, and a ring of stitches holds the middle back. The cloth between two creases is a skin of its own, which
// keeps the creases sharp. No two are the same, but both sides of a crease are, or there would be a gap.
const GORES = 26;
const [WIDE, THICK] = [0.31, 0.18];
const edges = range(GORES + 1).map((i) => ((i + (i % GORES ? 0.3 * sin(i * 2.7) : 0)) / GORES) * 2 * PI);
const depths = edges.map((_, i) => 0.55 + 0.45 * sin((i % GORES) * 4.1)); // of each crease
const gore = (i, side) => range(side > 0 ? 5 : 10).map((row, _, rows) => {
  const out = 1 - (row / (rows.length - 1)) ** 1.3; // from the seam to the middle
  const cuts = side > 0 ? 2 : 4; // the back is never seen, so it is cut more coarsely
  return range(cuts + 1).map((column) => {
    const share = side > 0 ? column / cuts : 1 - column / cuts;
    const turn = edges[i] + (edges[i + 1] - edges[i]) * share;
    const crease = (1 - sin(share * PI) ** 0.7) * (share < 0.5 ? depths[i] : depths[i + 1]); // nothing on the back of the fold
    const held = 0.02 * Math.exp(-(((out - 0.42) / 0.1) ** 2)); // the ring of stitches
    const far = THICK * (1 - out ** 2.4) ** 0.55 - held - 0.03 * crease * out ** 5 * (1 - out ** 12);
    return [sin(turn) * WIDE * out, 0.31 + cos(turn) * WIDE * out, side * Math.max(0, far)];
  });
});
const ring = (out, far, thick, color) => ({ name: 'stitches', tube: range(28).map((i) => [sin((i / 28) * 2 * PI) * WIDE * out, 0.31 + cos((i / 28) * 2 * PI) * WIDE * out, far, thick]), round: 3, steps: 1, closed: true, color });
write('airbag', 'An airbag that has come out: a white cushion with creases all round its seam and a ring of stitches.', [0.62, 0.62, 0.36], [
  ...[1, -1].flatMap((side) => range(GORES).map((i) => ({ name: 'cloth', skin: gore(i, side), color: ['#dfe0df', '#d8d9d9', '#dcdddc'][i % 3] }))),
  ring(0.42, 0.0195 - THICK * (1 - 0.42 ** 2.4) ** 0.55, 0.003, '#a9a8a4'),
  ring(1, 0, 0.004, '#c4c4c0'),
]);

// A peel on the floor: four strips, each up over its fold and down again, on the stub they are still joined to.
const strip = (turn, long) => {
  const at = (out, up, aside) => [sin(turn) * out + cos(turn) * aside, up, cos(turn) * out - sin(turn) * aside];
  const spine = [[0.005, 0.034, 0.012], [0.035, 0.05, 0.022], [0.075, 0.032, 0.026], [long * 0.85, 0.008, 0.02], [long, 0.004, 0.004]];
  return [
    { name: 'skin', skin: [spine.map(([out, up, wide]) => at(out, up + 0.004, wide)), spine.map(([out, up, wide]) => at(out, up + 0.004, -wide))], color: '#e9bd23' },
    { name: 'inside', skin: [spine.map(([out, up, wide]) => at(out, up, -wide)), spine.map(([out, up, wide]) => at(out, up, wide))], color: '#f3e6b4' },
  ];
};
write('banana-peel', 'A banana peel on the floor, its yellow side up.', [0.27, 0.09, 0.27], [
  ...[0.3, 1.9, 3.35, 4.9].flatMap((turn, i) => strip(turn, 0.115 + (i % 2) * 0.018)),
  { name: 'stub', tube: [[0, 0.03, 0, 0.022], [0.004, 0.06, 0.003, 0.014], [0.012, 0.084, 0.008, 0.011]], round: 6, steps: 1, color: '#c99a1a' },
  { name: 'tip', ball: [0.013, 0.01, 0.013], at: [0.012, 0.085, 0.008], round: 6, steps: 3, color: '#4b3512' },
]);

// A lock of Carter's hair that a blade has cut off, lying flat.
write('lock-of-hair', 'A lock of blonde hair.', [0.2, 0.012, 0.09], range(7).map((i) => {
  const [aside, bend] = [-0.03 + i * 0.01, 0.01 + (i % 3) * 0.006];
  return { name: 'hair', tube: range(5).map((j) => [-0.09 + j * 0.045 + (i % 2) * 0.006, 0.006, aside + sin((j / 4) * PI) * bend, 0.007 - j * 0.001]), round: 3, steps: 1, color: ['#f3d67c', '#e2bd5c', '#ffe7a0'][i % 3] };
}));

// An elevator shaft without its elevator, to look at from inside: concrete in lifts of a metre, a steel beam at every
// floor, two rails and a cable. The floor she steps off is 19 m up, and it goes on for 4 m above that. No lamp
// reaches in here, so the walls shine by themselves, darker the further down they are.
const [HALF, DOWN, UP, FLOOR] = [1.15, 19, 4, 3.6];
const grey = (low, shade) => {
  const light = (0.32 + 0.68 * Math.min(1, (low + DOWN) / DOWN) ** 1.6) * [1, 0.88, 1.1][shade];
  return `#${[86, 89, 98].map((value) => Math.round(value * light).toString(16).padStart(2, '0')).join('')}`;
};
const corners = [[-HALF, HALF], [HALF, HALF], [HALF, -HALF], [-HALF, -HALF]];
const wall = ([[x1, z1], [x2, z2]], low, high) => {
  const along = range(4).map((i) => [x1 + ((x2 - x1) * i) / 3, z1 + ((z2 - z1) * i) / 3]);
  return [low, high].map((y) => along.map(([x, z]) => [x, y + DOWN, z]));
};
const lifts = range(DOWN + UP).map((i) => i - DOWN);
write('empty-elevator-shaft', 'An elevator shaft without its elevator, seen from inside. The side towards the hall is open at the top floor.', [2 * HALF, DOWN + UP, 2 * HALF], [
  ...lifts.flatMap((low, i) => corners.flatMap((corner, side) => {
    const next = corners[(side + 1) % 4];
    const isDoorway = side === 0 && low >= 0 && low < 3; // the opening to the hall
    return isDoorway ? [] : [{ name: 'concrete', skin: wall([corner, next], low, low + 1), color: grey(low, (i + side) % 3), glow: true }];
  })),
  ...range(5).map((floor) => ({ name: 'light under a door', block: [1.1, 0.05, 0.03], at: [0, DOWN - (floor + 1) * FLOOR, HALF - 0.03], color: '#ffdf9e', glow: true })),
  ...range(5).map((floor) => ({ name: 'beam', block: [2 * HALF - 0.02, 0.2, 0.08], at: [0, DOWN - (floor + 1) * FLOOR - 0.24, HALF - 0.05], color: '#6b3527', glow: true })),
  { name: 'top', skin: [[-HALF, HALF], [-HALF, -HALF]].map(([x, z]) => [[x, DOWN + UP, z], [-x, DOWN + UP, z]]), color: '#1b1c20', glow: true },
  { name: 'motor', block: [0.9, 0.35, 0.7], at: [0, DOWN + UP - 0.4, -0.3], color: '#33353c', glow: true },
  ...[-1, 1].map((side) => ({ name: 'rail', block: [0.07, DOWN + UP, 0.07], at: [side * (HALF - 0.05), 0, -0.2], color: '#5c6069', glow: true })),
  { name: 'cable', tube: [[0, 0, -0.3, 0.025], [0, DOWN + UP, -0.3, 0.025]], round: 4, steps: 1, color: '#5c6069', glow: true },
]);
