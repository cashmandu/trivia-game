// Writes the parked cars, one model each, and parks them along the street in
// stage.json. Most of their paint is "own": the mix in stage.json has the colors.
//
//   node workshop/archive/models/cars/parked/build.mjs scenarios/lot-13

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ABOUT, modelOf } from './model.mjs';
import { park } from './street.mjs';

const folder = process.argv[2];
if (!folder) throw new Error('Usage: node workshop/archive/models/cars/parked/build.mjs scenarios/lot-13');
for (const name of Object.keys(ABOUT)) {
  const { about, size, parts } = modelOf(name);
  const lines = parts.map((part) => `    ${JSON.stringify(part)}`).join(',\n');
  writeFileSync(join(folder, `models/parked-${name}.json`), `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(size)},\n  "simpler": true,\n  "parts": [\n${lines}\n  ]\n}\n`);
}
console.log(park(join(folder, 'stage.json')));
