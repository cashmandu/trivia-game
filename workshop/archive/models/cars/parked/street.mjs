// Which cars are in the mix, in which colors, and where along the street they stand.

import { readFileSync, writeFileSync } from 'node:fs';
import { modelOf } from './model.mjs';

const EAST = 46; // where the city begins, as in lot-13/street/beyond.py
const COLORS = {
  taxi: null,
  hatchback: ['#a3281f', '#d9d6cc', '#2f5d8c', '#8b9095', '#26282d'],
  van: ['#dedbd2', '#d9b52a', '#3c6ea3', '#b9bcc0'],
  camper: ['#3f8f94', '#c4552f', '#7c9a4a', '#c79a2c'],
  coupe: ['#c9a013', '#b3201c', '#33363c', '#d8d6d0', '#1f5e4a'],
  saloon: ['#3f6a58', '#b98a3a', '#8a2f28', '#7f98a8', '#d8cfb4'],
  crossover: ['#d2cec4', '#31506e', '#8c3a22', '#5c6167'],
  scooters: ['#a3281f', '#2f7f8c', '#d0a21c', '#6e8f5a'],
  estate: ['#5d7183', '#26282d', '#6d2a30', '#a9adb0'],
  towncar: ['#86b3a6', '#c5483a', '#d9cfae', '#6f9cc0', '#d9a63a'],
  roadster: ['#23457a', '#b3201c', '#d8d6d0', '#2c4a38'],
  offroader: ['#4b5a41', '#8f7a4e', '#3a5a74'],
  microcar: ['#d8d5cc', '#c7a21a', '#b8402c', '#7d8b95'],
};
const GAP_AFTER = 'crossover'; // somebody has just left

// Along the street in metres from EAST. Nobody parks on a crossing, at a corner or in front of the museum.
// From EAST on there are blocks, all with their cars in the same places: see PITCH in lot-13/street/beyond.py.
const BLOCKS = [0, 48, 96, 144, 192];
const along = (places) => BLOCKS.flatMap((block) => places.map((u) => block + u));
const NORTH = [...along([8.2, 13.8, 19.4, 25, 30.6]), -4.6, -61.2];
const SOUTH = [...along([8.5, 14.1, 19.7, 25.3, 30.9]), -4.6, -10.2, -15.8, -36.5, -60];
const [NORTH_Z, SOUTH_Z] = [-5.6, -14.95];

const short = (value) => JSON.stringify(value);

/** Write the mix and the places into a stage.json. Everything else in it stays as it is. */
export function park(file) {
  const kinds = Object.entries(COLORS).flatMap(([name, colors]) => {
    const { size, covers } = modelOf(name);
    const kind = { model: `models/parked-${name}.json`, size, covers, ...(colors && { colors }) };
    return name === GAP_AFTER ? [kind, { gone: true }] : [kind];
  });
  const mixes = `      "mixes": {\n        "parked cars": {\n          "off": [0.22,0.07,1.2],\n          "kinds": [\n${kinds.map((kind) => `            ${short(kind)}`).join(',\n')}\n          ]\n        }\n      },\n`;
  const places = [...NORTH.map((u) => [u, NORTH_Z, 'west']), ...SOUTH.map((u) => [u, SOUTH_Z, 'east'])].sort(([a], [b]) => b - a);
  const things = places.map(([u, z, facing], i) => `        "parked car ${i + 1}": ${short({ label: 'Car', shape: 'model', mix: 'parked cars', at: [Math.round((EAST + u) * 100) / 100, -0.13, z], facing, ...(u > 0 && { passes: true }) })},\n`).join('');

  let text = readFileSync(file, 'utf8');
  const start = text.indexOf('\n    "lobby": {');
  let [before, room] = [text.slice(0, start), text.slice(start)];
  room = room.replace(/ {6}"mixes": \{\n[\s\S]*?\n {6}\},\n/, '').replace(/ {8}"parked car \d+": .*\n/g, '');
  for (const old of ['car ahead', 'car across', 'second car across']) room = room.replace(new RegExp(` {8}"${old}": (\\{.*\\},\\n|\\{\\n[\\s\\S]*?\\n {8}\\},\\n)`), '');
  room = room.replace('      "things": {\n', `${mixes}      "things": {\n${things}`);
  text = before + room;
  JSON.parse(text);
  writeFileSync(file, text);
  return `${places.length} places, ${kinds.length} kinds`;
}
