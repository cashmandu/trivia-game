// Makes the city outside the windows of Lot 13, and the clear glass in them.
// To change the view, edit views.mjs. Then run this from the game's folder:
//
//   node workshop/archive/models/lot-13/city/build.mjs
//
// It writes the models and prints the things for stage.json, room by room.

import { readFileSync, writeFileSync } from 'node:fs';
import { auction, museum } from './views.mjs';
import { casement, clearModel } from './windows.mjs';

const MODELS = 'scenarios/lot-13/';
const SKY = 'night sky'; // everything else outside comes and goes with it

/** One part to a line, as in the other models. */
const text = ({ parts, ...rest }) => {
  const head = Object.entries(rest).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},\n`).join('');
  return `{\n${head}  "parts": [\n${parts.map((part) => `    ${JSON.stringify(part)}`).join(',\n')}\n  ]\n}\n`;
};
const read = (path) => JSON.parse(readFileSync(MODELS + path));

const windows = [
  ['models/arched-window.json', 'models/arched-window.json'],
  ['models/great-window.json', 'models/great-window.json'],
  ['models/hallway-window.json', 'models/hallway-window-clear.json'], // the coatroom's side of the hallway keeps the painted one
];
for (const [from, to] of windows) writeFileSync(MODELS + to, text(clearModel(read(from))));
writeFileSync(MODELS + 'models/casement.json', text(casement()));

const rooms = { museum: museum(), auction: auction() };
const night = rooms.museum.find(({ path }) => path.endsWith('city-sky.json'));
const turned = { ...night.thing, at: [-53.5, night.thing.at[1], 24.5], facing: 79 }; // the moon hangs where people look
rooms.auction.unshift({ ...night, thing: turned });
let bytes = 0;
for (const [room, blocks] of Object.entries(rooms)) {
  const things = {};
  for (const { path, model, thing } of blocks) {
    writeFileSync(MODELS + path, text(model));
    bytes += text(model).length;
    const name = path.slice('models/city-'.length, -'.json'.length).replaceAll('-', ' ');
    things[name === 'sky' ? SKY : name] = { ...thing, ...(room === 'museum' && (name === 'sky' ? { hidden: true } : { with: SKY })) };
  }
  console.log(JSON.stringify({ [room]: things }, null, 1));
}
console.error(`${Math.round(bytes / 1024)} KB of models`);
