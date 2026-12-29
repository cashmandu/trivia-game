// Makes the artwork that hangs in the middle of the lobby: blown-glass globes on thin rods, winding
// down in one spiral from a dark round plate at the ceiling. Two of the globes come off their rods in
// the story, so each of those is a model of its own. To change it, edit the numbers and run
//
//   node hanging-art.mjs <folder for the model>

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const SIZE = [5, 3.2, 5]; // metres; the thing in stage.json has the same size, and its top is the ceiling
const TURNS = 2.4;
const START = 215; // degrees: where the outer end of the spiral is, close to the ceiling
const OUTER = { out: 2.2, up: 2.74, wide: 0.46 }; // metres from the middle, above the lowest globe, and across
const INNER = { out: 0.42, up: 0.12, wide: 0.22 };
const GAP = 1.36; // from one globe to the next, in globes
const LOOSE = [0, 10]; // the globes that come off, counted from the outer end
const PLATE = { color: '#33261c', shine: 0.4 };
const BRASS = { color: '#b98a3c', shine: 0.6 };
// The glass from below to above. The light sits low in each globe, and thick glass is darker at its rim.
// It goes from milky white at the outer end to deep amber at the lowest one, so that it stands out from the
// dark plate above as well as from the pale ceiling behind its tail.
const GLASSES = [
  [0, ['#fffaec', '#fff0cc', '#ffd996', '#dda158']],
  [0.38, ['#ffeab8', '#ffd486', '#f5b155', '#c07a2c']],
  [0.7, ['#ffc46c', '#f79d38', '#d5741e', '#8a4412']],
  [1, ['#ff9f45', '#e2701f', '#b34c12', '#6a270b']],
];

const { sin, cos, PI } = Math;
const TAU = PI * 2;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const mix = (a, b, t) => a + (b - a) * t;
const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === 'number' ? Number(v.toFixed(3)) : v);

/** One globe: four bands of colour from below to above. */
function globe([x, y, z], wide, glass) {
  const sides = wide > 0.33 ? 10 : 8;
  const rows = [0, 0.21, 0.43, 0.68, 1].map((share) => range(sides + 1).map((i) => {
    const [a, up] = [(-i / sides) * TAU, share * PI];
    return [x - (sin(a) * sin(up) * wide) / 2, y - (cos(up) * wide) / 2, z - (cos(a) * sin(up) * wide) / 2];
  }));
  return glass.map((color, i) => ({ name: 'globe', skin: rows.slice(i, i + 2), color, glow: true }));
}

const blend = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
function glassAt(share) {
  const next = GLASSES.findIndex(([at], i) => i && at >= share);
  const [[from, one], [to, other]] = [GLASSES[next - 1], GLASSES[next]];
  return one.map((color, i) => blend(color, other[i], (share - from) / (to - from)));
}

/** A place on the spiral, from 0 at its outer end to 1 at its lowest. */
function along(share) {
  const angle = (START / 360 + TURNS * share) * TAU;
  const out = mix(OUTER.out, INNER.out, share);
  return { at: [sin(angle) * out, mix(OUTER.up, INNER.up, share ** 1.1), cos(angle) * out], wide: mix(OUTER.wide, INNER.wide, share), glass: glassAt(share) };
}
const spiral = [along(0)];
for (let share = 0; share < 1; share += 0.0005) {
  const [last, next] = [spiral.at(-1), along(share)];
  if (Math.hypot(...next.at.map((v, i) => v - last.at[i])) >= (GAP * (last.wide + next.wide)) / 2) spiral.push(next);
}
/** Points all round, at some height. */
const circle = (radius, up) => range(33).map((i) => [sin((i / 32) * TAU) * radius, up, cos((i / 32) * TAU) * radius]);
const parts = [
  { name: 'plate', skin: [circle(2.42, SIZE[1] - 0.08), circle(0.001, SIZE[1] - 0.08)], ...PLATE }, // only its underside: the rest is in the ceiling
  { name: 'edge', tube: circle(2.42, SIZE[1] - 0.07).slice(1).map((point) => [...point, 0.14]), round: 4, steps: 1, closed: true, ...BRASS },
  ...spiral.flatMap(({ at: [x, y, z], wide, glass }, i) => [
    ...(LOOSE.includes(i) ? [] : globe([x, y, z], wide, glass)),
    { name: 'rod', tube: [[x, y + wide / 2 - 0.02, z, 0.008], [x, SIZE[1] - 0.09, z, 0.008]], round: 3, steps: 1, thin: true, ...BRASS, shine: 0.2 },
  ]),
];
const file = join(OUT, 'lobby-hanging-art.json');
write(file, 'Blown-glass globes on thin brass rods, winding down in one spiral from a dark round plate at the ceiling.', SIZE, parts);
console.log(file, spiral.length, 'globes', parts.length, 'parts');
LOOSE.forEach((i, n) => {
  const { at: [x, y, z], wide, glass } = spiral[i];
  write(join(OUT, `lobby-loose-globe-${n + 1}.json`), 'One of the glass globes of the artwork in the lobby.', [wide, wide, wide], globe([0, wide / 2, 0], wide, glass));
  console.log(`   the loose globe ${n + 1}: ${round(wide)} m across, "on" the artwork "at"`, round([x, y - wide / 2, z]));
});

function write(file, about, size, parts) {
  const rounded = parts.map((part) => Object.fromEntries(Object.entries(part).map(([key, value]) => [key, round(value)])));
  writeFileSync(file, `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(round(size))},\n  "parts": [\n${rounded.map((part) => `    ${JSON.stringify(part)}`).join(',\n')}\n  ]\n}\n`);
}
