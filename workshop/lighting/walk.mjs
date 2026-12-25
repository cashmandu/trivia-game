// MOCKUP ONLY, not part of the game. Draws every picture of a stretch that snap.mjs kept, as it is now and with a
// look, to see whether the look holds still while Carter walks, and to time it the way the painters work.
//   node workshop/lighting/walk.mjs <file.stage> <mix> [<folder for pictures>]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deserialize } from 'node:v8';
import { open, writePng } from '../tools/game.mjs';
import { lampsIn } from '../../engine/lighting.js';
import { Stage } from '../../engine/stage.js';
import { DEFAULTS, Look, STRONG } from './treat.js';

const [file, mix, to] = process.argv.slice(2);
const world = await open('lot-13');
const { width, height } = world.config.FEED;
const art = await world.loadArt();
const look = new Look(width, height);
const plain = new world.SmoothRenderer(width, height);
const dressed = new world.SmoothRenderer(width, height);
let spent = 0;
const parts = {};
const { over } = dressed;
const drawOver = over.drawOver;
const set = mix === mix.toLowerCase() ? DEFAULTS : STRONG;
const has = (letter, what) => (mix.toLowerCase().includes(letter) ? set[what] : null);
const chosen = { shade: has('s', 'shade'), glow: has('g', 'glow'), film: has('f', 'film') };
over.drawOver = function (stage, pictures, options) {
  const start = performance.now();
  look.cards = new Uint8Array(stage.things.size + 1);
  let id = 0;
  for (const thing of stage.things.values()) look.cards[++id] = thing.shape === 'card' ? 1 : 0;
  look.draw(dressed.fine, over, stage, lampsIn(stage), chosen);
  spent = performance.now() - start;
  for (const [k, v] of Object.entries(look.took)) if (k !== 'lamps') (parts[k] ??= []).push(v);
  return drawOver.call(this, stage, pictures, options);
};
const states = deserialize(readFileSync(file));
if (to) for (const one of ['now', mix]) mkdirSync(`${to}/${one}`, { recursive: true });
const stages = [new Stage(world.rooms), new Stage(world.rooms)];
const times = { now: [], look: [], extra: [] };
const kept = { now: [], look: [] };
for (const [n, state] of states.entries()) {
  const drawn = [plain, dressed].map((renderer, i) => {
    stages[i].receive(deserialize(state));
    const start = performance.now();
    const { pixels } = renderer.draw(stages[i], art, { standIns: false });
    times[i ? 'look' : 'now'].push(performance.now() - start);
    return pixels.slice();
  });
  times.extra.push(spent);
  drawn.forEach((pixels, i) => {
    const list = kept[i ? 'look' : 'now'];
    list.push(Float32Array.from(pixels, (p) => (p & 255) * 0.3 + ((p >> 8) & 255) * 0.55 + ((p >> 16) & 255) * 0.15));
    if (list.length > 3) list.shift();
    if (to) writeFileSync(`${to}/${i ? mix : 'now'}/${String(n).padStart(4, '0')}.png`, writePng({ width, height, rgba: new Uint8Array(pixels.buffer) }));
  });
  if (kept.now.length === 3) {
    // Flicker is what goes there and back again between three pictures in a row.
    for (const which of ['now', 'look']) {
      const [a, b, c] = kept[which];
      let sum = 0;
      for (let i = 0; i < a.length; i++) sum += Math.max(0, Math.min(Math.abs(b[i] - a[i]), Math.abs(b[i] - c[i])) * ((b[i] - a[i]) * (b[i] - c[i]) > 0 ? 1 : 0));
      (times[`flicker ${which}`] ??= []).push(sum / a.length);
    }
  }
}
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const late = Math.min(8, states.length >> 1); // the first pictures are slow while the code warms up
console.log(
  file.split('/').pop().padEnd(16), mix.padEnd(4), `${states.length} pictures`,
  `| now ${middle(times.now.slice(late)).toFixed(0)} ms, look ${middle(times.look.slice(late)).toFixed(0)} ms, of which added ${middle(times.extra.slice(late)).toFixed(1)} ms`,
  `(${Object.entries(parts).map(([k, v]) => `${k} ${middle(v.slice(late)).toFixed(1)}`).join(', ')})`,
  `| flicker now ${mean(times['flicker now']).toFixed(2)}, look ${mean(times['flicker look']).toFixed(2)}`,
);
