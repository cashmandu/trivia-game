// The laps and legs of the guests who sit in the lobby: node laps.mjs <folder to write to>
// The rest of them is a picture (see seated.py). The seat is 0.45 m high and ends 0.29 m in front of the hips, south is ahead.
import { writeFileSync } from 'node:fs';
const to = process.argv[2] ?? new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const save = (name, about, parts) => writeFileSync(`${to}/lobby-lap-${name}.json`, `{\n  "about": "${about} The rest of them is a picture.",\n  "size": [0.6, 0.66, 1.3],\n  "parts": [\n${parts.map((p) => `    ${JSON.stringify(p)}`).join(',\n')}\n  ]\n}\n`);

/** A long gown: two thighs under the cloth, and the skirt that falls from the knees. aside is how far the feet stand to the east. */
function gown(name, color, shoe, aside, { thighs, lap = [[0.36, 0.17, 0.5], [0, 0.525, -0.09]] } = {}) {
  const over = (up) => Math.round(aside * (1 - up / 0.52) * 1000) / 1000; const slice = (up, wide, deep, ahead) => [up, wide, deep, over(up), -ahead];
  const thigh = thighs ?? ((x) => [[x * 1.05, 0.52, 0.09, 0.18], [x * 1.1, 0.535, -0.1, 0.2], [x, 0.535, -0.3, 0.175], [x * 0.95 + over(0.42) * 0.6, 0.47, -0.36, 0.15]]);
  save(name, `The lap and skirt of someone in a gown on a sofa.`, [
    { name: 'left thigh', tube: thigh(-0.082), round: 8, steps: 1, color }, { name: 'right thigh', tube: thigh(0.082), round: 8, steps: 1, color },
    { name: 'lap', ball: lap[0], at: lap[1], round: 8, steps: 5, color },
    { name: 'skirt', loft: [slice(0.012, 0.46, 0.36, 0.4), slice(0.1, 0.41, 0.31, 0.39), slice(0.3, 0.35, 0.23, 0.36), slice(0.46, 0.33, 0.17, 0.33), slice(0.55, 0.3, 0.11, 0.3)], round: 24, steps: 1, folds: [6, 0.12], color },
    ...[-0.055, 0.055].map((x, i) => ({ name: `shoe ${i + 1}`, ball: [0.08, 0.06, 0.2], at: [Math.round((over(0) + x) * 1000) / 1000, 0.033, i ? -0.535 : -0.515], round: 6, steps: 4, color: shoe, shine: 0.4 })),
  ]);
}
const leg = (name, points, color) => ({ name, tube: points, round: 7, steps: 2, color });
const shoe = (name, at, turn) => ({ name, ball: [0.095, 0.09, 0.28], at, ...(turn && { turn }), round: 6, steps: 5, color: '#0e0d11', shine: 0.4 });
/** Trousers, one knee over the other. */
function crossed(name, color, sock) {
  save(name, 'The legs of someone in trousers on a sofa, one knee over the other.', [
    leg('left leg', [[-0.09, 0.52, 0.12, 0.16], [-0.06, 0.525, -0.3, 0.145], [-0.055, 0.48, -0.36, 0.13], [-0.045, 0.08, -0.38, 0.105]], color), shoe('left shoe', [-0.045, 0.045, -0.44]),
    leg('right leg', [[0.09, 0.52, 0.12, 0.16], [0.03, 0.62, -0.28, 0.145], [-0.02, 0.625, -0.36, 0.135], [-0.12, 0.27, -0.55, 0.105]], color),
    { name: 'right sock', tube: [[-0.118, 0.285, -0.543, 0.075], [-0.132, 0.21, -0.578, 0.07]], round: 6, steps: 1, color: sock }, shoe('right shoe', [-0.145, 0.185, -0.645], [18, 14, 0]),
  ]);
}
/** Trousers, both feet on the floor and a little apart. */
function apart(name, color) {
  const at = (s, side) => [leg(`${side} leg`, [[s * 0.085, 0.52, 0.12, 0.165], [s * 0.125, 0.535, -0.3, 0.15], [s * 0.128, 0.5, -0.36, 0.135], [s * 0.125, 0.08, -0.36, 0.105]], color), shoe(`${side} shoe`, [s * 0.135, 0.045, -0.42], [0, s * -12, 0])];
  save(name, 'The legs of someone in trousers on a sofa, both feet on the floor.', [...at(-1, 'left'), ...at(1, 'right')]);
}
gown('grey-blue', '#7f91a0', '#8b909a', 0.13);
// Between the arms of the armchair there is less room.
gown('red', '#b02a25', '#a3854c', 0.02, { thighs: (x) => [[x * 0.8925, 0.5, 0, 0.15], [x * 0.935, 0.505, -0.12, 0.17], [x, 0.515, -0.3, 0.165], [x * 0.95 + 0.002, 0.47, -0.36, 0.15]], lap: [[0.32, 0.16, 0.36], [0, 0.5, -0.15]] });
gown('plum', '#7b3454', '#3a2430', -0.12);
crossed('crossed', '#1d1c21', '#2b2a30');
apart('apart', '#1d1c21');
