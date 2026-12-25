// MOCKUP ONLY, not part of the game. Draws the moments that snap.mjs kept, with every mix of the three layers.
//   node workshop/lighting/render.mjs <folder with .stage files> <folder for pictures> [name,name] [mix,mix]
// A mix is letters: s shade, g glow, f film, and - for none.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { deserialize } from 'node:v8';
import { open, writePng } from '../tools/game.mjs';
import { lampsIn } from '../../engine/lighting.js';
import { Stage } from '../../engine/stage.js';
import { DEFAULTS, Look, STRONG } from './treat.js';

const [from, to, names, mixes = '-,s,g,f,sg,sf,gf,sgf,SGF'] = process.argv.slice(2);
mkdirSync(to, { recursive: true });
const world = await open('lot-13');
const { width, height } = world.config.FEED;
const art = await world.loadArt();
const renderer = new world.SmoothRenderer(width, height);
const look = new Look(width, height);
let mix = '-';
const over = renderer.over;
const drawOver = over.drawOver;
over.drawOver = function (stage, art, options) {
  look.cards = new Uint8Array(stage.things.size + 1);
  let id = 0;
  for (const thing of stage.things.values()) look.cards[++id] = thing.shape === 'card' ? 1 : 0;
  const has = (letter, what) => (mix.toLowerCase().includes(letter) ? (mix === mix.toLowerCase() ? DEFAULTS : STRONG)[what] : null);
  const chosen = { shade: has('s', 'shade'), glow: has('g', 'glow'), film: has('f', 'film') };
  if (mix !== '-') look.draw(renderer.fine, over, stage, lampsIn(stage), chosen);
  return drawOver.call(this, stage, art, options);
};
const brightness = (pixels) => pixels.reduce((sum, p) => sum + (p & 255) * 0.3 + ((p >> 8) & 255) * 0.55 + ((p >> 16) & 255) * 0.15, 0) / pixels.length;
for (const file of readdirSync(from).filter((one) => one.endsWith('.stage') && (!names || names.split(',').includes(one.slice(0, -6))))) {
  const name = file.slice(0, -6);
  const states = deserialize(readFileSync(`${from}/${file}`));
  const stage = new Stage(world.rooms);
  const line = [];
  for (const one of mixes.split(',')) {
    mix = one;
    stage.receive(deserialize(states[0]));
    look.took = {};
    const { pixels } = renderer.draw(stage, art, { standIns: false });
    writeFileSync(`${to}/${name}.${one === '-' ? 'now' : one === 'SGF' ? 'strong' : one}.png`, writePng({ width, height, rgba: new Uint8Array(pixels.slice().buffer) }));
    line.push(`${one} ${brightness(pixels).toFixed(0)} ${Object.entries(look.took).map(([k, v]) => `${k}:${v.toFixed(1)}`).join(' ')}`);
  }
  console.log(name.padEnd(12), line.join(' | '));
}
