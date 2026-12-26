// Looks at a moment of a scene from anywhere in the room, not only from where
// Carter stands: from the side, from above, from close by. For a lamp that may
// hang in the air, a gap between two walls, or a hand that may not touch.
//
//   node workshop/tools/peek.mjs <scenario> <scene> <second> out.png "2,1.6,4 > 0,1,8" [more views]
//
// Each view goes from one place to another, as [east, up, north] in metres.
// Several stand below each other. --larger 3 makes every pixel three times as large.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open, options, playScene, writePng } from './game.mjs';

const { words: [name, scene, second, out, ...views], larger = 2, game: folder } = options(process.argv.slice(2));
if (!views.length || !out.endsWith('.png')) throw new Error('Usage: node workshop/tools/peek.mjs <scenario> <scene> <second> <file.png> "x,y,z > x,y,z"');
const world = await open(name, folder);
const { Stage } = await import(pathToFileURL(join(world.root, 'engine/stage.js')));
const { FEED, FRAMES_PER_SECOND } = world.config;
const { width, height } = FEED;
const art = await world.loadArt();
const sheet = new Uint8Array(width * larger * height * larger * views.length * 4).fill(255);
let isThere = false;

playScene(world, scene, {
  art,
  eachFrame({ stage }, n) {
    if (n !== Math.round(second * FRAMES_PER_SECOND)) return;
    isThere = true;
    views.forEach((view, i) => draw(stage, view.split('>').map((place) => place.split(',').map(Number)), i));
  },
});
if (!isThere) throw new Error(`"${scene}" is over before ${second} seconds`);
writeFileSync(out, writePng({ width: width * larger, height: height * larger * views.length, rgba: sheet }));

/** Draw the room as it is now with other eyes, on a stage of its own. */
function draw({ state, roomName }, [from, to], i) {
  const copy = new Stage(world.rooms);
  copy.receive(structuredClone({ state, roomName }));
  const { camera } = copy;
  const eyes = camera.eye.map((value, k) => value - camera.at[k]);
  camera.at = from.map((value, k) => value - eyes[k]);
  camera.lean = 0;
  Object.assign(camera, camera.anglesTo(to));
  const { pixels } = new world.SmoothRenderer(width, height).draw(copy, art);
  for (let y = 0; y < height * larger; y++) {
    for (let x = 0; x < width * larger; x++) {
      const pixel = pixels[Math.floor(y / larger) * width + Math.floor(x / larger)];
      sheet.set([pixel & 255, (pixel >> 8) & 255, (pixel >> 16) & 255], ((i * height * larger + y) * width * larger + x) * 4);
    }
  }
}
