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
const times = {};
const looks = {};
const renderer = new world.SmoothRenderer(width, height);
for (let round = 0; round < Number(process.env.ROUNDS ?? 4); round++) {
  for (const file of files) {
    const name = file.slice(0, -6);
    const stage = new Stage(world.rooms);
    const hash = createHash('md5');
    deserialize(readFileSync(`${folder}/${file}`)).forEach((state, n) => {
      stage.receive(deserialize(state));
      const start = performance.now();
      const { pixels } = renderer.draw(stage, art, { standIns: false });
      const taken = performance.now() - start;
      if (round && n) (times[name] ??= []).push(taken);
      hash.update(new Uint8Array(pixels.buffer));
    });
    looks[name] = hash.digest('hex').slice(0, 8);
  }
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
console.log(Object.entries(times).map(([name, list]) => `${name} ${middle(list).toFixed(1)}`).join('  '));
console.log('sum', Object.values(times).reduce((sum, list) => sum + middle(list), 0).toFixed(1), ' looks', Object.values(looks).join(' '));
