// Makes the three big vases in the arched niches of the lobby. To change them, edit the numbers and run
//
//   node vases.mjs <folder for the models>

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const GOLD = { color: '#c8923a', shine: 0.7 };

/** Slices from the bottom up: height, width, and how deep in shares of the width. */
const body = (color, shine, flat, slices) => ({ name: 'body', loft: slices.map(([high, wide]) => [high, wide, Number((wide * flat).toFixed(3))]), round: 14, color, shine });
const ring = (low, high, wide, flat) => ({ name: 'ring', loft: [[low, wide, Number((wide * flat).toFixed(3))], [high, wide, Number((wide * flat).toFixed(3))]], round: 14, steps: 1, ...GOLD });

const vases = {
  'lobby-vase-tall': ['A tall dark green vase with a long neck and gold at the foot and the mouth.', [
    ring(0, 0.05, 0.24, 1), body('#24493b', 0.7, 1, [[0.05, 0.2], [0.3, 0.34], [0.62, 0.4], [0.88, 0.28], [1.1, 0.12], [1.4, 0.1], [1.52, 0.17]]), ring(1.52, 1.56, 0.19, 1)]],
  'lobby-vase-flat': ['A wide, flat, almost white vase, round like the moon, with a short gold neck.', [
    ring(0, 0.06, 0.34, 0.6), body('#e9e2d3', 0.5, 0.42, [[0.06, 0.3], [0.2, 0.66], [0.52, 0.92], [0.84, 0.66], [0.98, 0.24]]), ring(0.98, 1.1, 0.2, 0.8)]],
  'lobby-vase-waist': ['A vase like a gourd, amber as the hanging glass, with a gold ring around its waist.', [
    body('#b8571f', 0.65, 0.68, [[0, 0.26], [0.1, 0.42], [0.36, 0.58], [0.64, 0.34], [0.72, 0.24]]), ring(0.7, 0.74, 0.27, 0.68), body('#b8571f', 0.65, 0.68, [[0.72, 0.22], [0.92, 0.38], [1.1, 0.3], [1.24, 0.14], [1.3, 0.17]])]],
};
for (const [name, [about, parts]] of Object.entries(vases)) {
  writeFileSync(join(OUT, `${name}.json`), `{\n  "about": ${JSON.stringify(about)},\n  "parts": [\n${parts.map((part) => `    ${JSON.stringify(part)}`).join(',\n')}\n  ]\n}\n`);
  console.log(name, 'is ready');
}
