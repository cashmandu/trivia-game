// Makes the sculpture on the floor of the lobby: a sphere of pale stone, peeled in one go like an orange,
// with gold inside. Also the small ceiling spot that lights it. To change them, edit the numbers and run
//
//   node sculpture.mjs <folder for the models>

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const PLINTH = { wide: 1.7, high: 0.24 };
const RADIUS = 0.76;
const THICK = 0.05; // of the peel
const TURNS = 3.25;
const TOP = 0.2, BOTTOM = 2.86; // where the peel begins and ends: radians from the top of the sphere
const BAND = 0.255; // half the width of the peel, also in radians
const LIFT = 0.5; // metres by which the top is pulled up, so that the turns come apart
const STEPS = 66;
const STONE = { color: '#c6bca8', shine: 0.35 };
const GOLD = { color: '#dba23c', shine: 0.6, mirror: 0.15 };
const BLACK = { color: '#241d19', shine: 0.5 };
const BRASS = { color: '#b98a3c', shine: 0.6 };

const { sin, cos, PI, min } = Math;
const TAU = PI * 2;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const mix = (a, b, t) => a + (b - a) * t;
const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === 'number' ? Number(v.toFixed(3)) : v);

/** One edge of the peel, from its lower end to its tip. side is -1 for the lower edge and 1 for the upper one. */
const edge = (side, radius) => range(STEPS + 1).map((i) => {
  const share = i / STEPS; // 0 at the lower end
  const half = BAND * min(1, ((1 - share) * 4.5) ** 0.75 + 0.05) * min(1, share * 9 + 0.35);
  const down = mix(BOTTOM, TOP, share) - side * half;
  const angle = 2.2 - share * TURNS * TAU;
  return [sin(down) * cos(angle) * radius, PLINTH.high + 0.05 + RADIUS + cos(down) * radius + LIFT * share ** 1.6, sin(down) * sin(angle) * radius];
});
const [low, high, lowIn, highIn] = [edge(-1, RADIUS), edge(1, RADIUS), edge(-1, RADIUS - THICK), edge(1, RADIUS - THICK)];
const closing = (at) => [[lowIn.at(at), low.at(at)], [highIn.at(at), high.at(at)]];
const flip = (rows) => rows.map((row) => row.toReversed());
const peel = [
  { name: 'peel', skin: flip([low, high]), ...STONE },
  { name: 'inside of the peel', skin: [lowIn, highIn], ...GOLD },
  { name: 'upper edge', skin: flip([high, highIn]), ...GOLD },
  { name: 'lower edge', skin: flip([lowIn, low]), ...GOLD },
  { name: 'lower end', skin: closing(0), ...GOLD }, { name: 'lower end', skin: flip(closing(0)), ...GOLD },
  { name: 'tip', skin: closing(-1), ...GOLD }, { name: 'tip', skin: flip(closing(-1)), ...GOLD },
];
const { wide, high: tall } = PLINTH;
const base = [
  { name: 'plinth', block: [wide - 0.1, 0.05, wide - 0.1], ...BLACK, shine: 0.1 },
  { name: 'plinth', block: [wide, tall - 0.05, wide], at: [0, 0.05, 0], ...BLACK },
  { name: 'foot', loft: [[tall, 0.44, 0.44], [tall + 0.1, 0.36, 0.36]], round: 16, steps: 1, ...BRASS },
];
const spot = [
  { name: 'housing', loft: [[0.02, 0.17, 0.17], [0.2, 0.17, 0.17], [0.26, 0.09, 0.09]], round: 10, steps: 1, color: '#2a2421', shine: 0.3 },
  { name: 'lens', loft: [[0, 0.13, 0.13], [0.03, 0.15, 0.15]], round: 10, steps: 1, color: '#fff0d2', glow: true },
];
const write = (name, about, parts) => {
  const tidy = parts.map((part) => Object.fromEntries(Object.entries(part).map(([key, value]) => [key, round(value)])));
  writeFileSync(join(OUT, name), `{\n  "about": ${JSON.stringify(about)},\n  "parts": [\n${tidy.map((part) => `    ${JSON.stringify(part)}`).join(',\n')}\n  ]\n}\n`);
  console.log(join(OUT, name), 'is ready');
};
write('lobby-peeled-sphere.json', 'A sphere of pale stone, peeled in one go like an orange, with gold inside, on a low black plinth.', [...base, ...peel]);
write('lobby-ceiling-spot.json', 'A small black spot for the ceiling, with a lit lens.', spot);
