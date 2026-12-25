// How long stretches that snap.mjs kept take to draw, and a number for what they look like, to see that it stays the same.
//   MISSION=lot-13 node workshop/lighting/bench.mjs <folder> [<folder of another version of the game>]
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deserialize } from 'node:v8';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { open } from '../tools/game.mjs';

const [folder, game] = process.argv.slice(2);
const world = await open(process.env.MISSION ?? 'lot-13', game);
if (process.env.CINEMATIC) for (const room of Object.values(world.rooms)) room.cinematic = process.env.CINEMATIC === 'yes';
const { Stage } = await import(pathToFileURL(resolve(world.root, 'engine/stage.js')));
const { width, height } = world.config.FEED;
const art = await world.loadArt();
const files = readdirSync(folder).filter((file) => file.endsWith('.stage')).sort();
const best = {}; // the quickest of all rounds for each picture, which other work on the computer disturbs least
const looks = {};
const renderer = new world.SmoothRenderer(width, height);
for (let round = 0; round < Number(process.env.ROUNDS ?? 4); round++) {
  for (const file of files) {
    const name = file.slice(0, -6);
    const stage = new Stage(world.rooms);
    const hash = createHash('md5');
    deserialize(readFileSync(`${folder}/${file}`)).slice(0, Number(process.env.PICTURES ?? 7)).forEach((state, n) => {
      stage.receive(deserialize(state));
      const start = performance.now();
      const { pixels } = renderer.draw(stage, art, { standIns: false });
      const taken = performance.now() - start;
      const all = (best[name] ??= []);
      if (n) all[n - 1] = Math.min(all[n - 1] ?? Infinity, taken);
      hash.update(new Uint8Array(pixels.buffer));
    });
    looks[name] = hash.digest('hex').slice(0, 8);
  }
}
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
console.log(Object.entries(best).map(([name, list]) => `${name} ${mean(list).toFixed(1)}`).join('  '));
console.log('sum', Object.values(best).reduce((sum, list) => sum + mean(list), 0).toFixed(1), ' looks', Object.values(looks).join(' '));
