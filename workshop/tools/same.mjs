// Does a scenario still look the way it does in another version of the game?
// For a change to the engine that should not show. It plays every scene, draws
// the same moments with both versions and names the scenes that differ. Get the
// other version with: git archive origin/main | tar -x -C <an empty folder>
//
//   node workshop/tools/same.mjs <scenario> --than <folder> [--every 20] [--scenes "bust,lilies"] [--without cinematic]
//
// "--without" leaves a setting out of all rooms, to see whether all the rest is the same.

import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { open, options, playScene } from './game.mjs';

const { words: [name], than, every = 20, scenes, without } = options(process.argv.slice(2));
if (!name || !than) throw new Error('Usage: node workshop/tools/same.mjs <scenario> --than <folder>');
const PARTS = Math.max(1, Math.min(6, cpus().length - 4)); // side by side

if (process.env.PART === undefined) {
  const runs = Array.from({ length: PARTS }, (_, i) => new Promise((done, failed) => {
    let text = '';
    const run = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { env: { ...process.env, PART: i }, stdio: ['ignore', 'pipe', 'inherit'] });
    run.stdout.on('data', (more) => (text += more));
    run.on('close', (code) => (code ? failed(new Error('a part of it stopped')) : done(JSON.parse(text))));
  }));
  const all = (await Promise.all(runs)).flat();
  const off = all.filter(({ differing }) => differing);
  console.log(`${name}: ${all.reduce((sum, { pictures }) => sum + pictures, 0)} pictures from ${all.length} scenes, ${off.length ? 'and some differ' : 'all of them the same'}`);
  for (const { scene, pictures, differing, most, share } of off) console.log(`   ${scene}: ${differing} of ${pictures} pictures, by up to ${most} out of 255, on up to ${(share * 100).toFixed(2)}% of the picture`);
} else {
  const [now, other] = [await open(name), await open(name, than)];
  if (without) for (const room of Object.values(now.rooms)) delete room[without];
  const [{ Stage }, { Stage: OtherStage }] = await Promise.all([now, other].map(({ root }) => import(`file://${root}/engine/stage.js`)));
  const { width, height } = now.config.FEED;
  const sides = [[now, Stage], [other, OtherStage]].map(([world, Kind]) => ({ world, stage: new Kind(world.rooms), painter: new world.SmoothRenderer(width, height) }));
  for (const side of sides) side.art = await side.world.loadArt();
  const ids = [...now.routes(now.scenario).keys()].filter((id) => !scenes || scenes.split(',').includes(id));
  const found = [];
  for (const scene of ids.filter((_, i) => i % PARTS === Number(process.env.PART))) {
    const line = { scene, pictures: 0, differing: 0, most: 0, share: 0 };
    playScene(now, scene, {
      eachFrame: ({ stage, player }, n) => {
        // Two in a row, because a lot is remembered from one picture to the next.
        if (n % every > 1 || !stage.roomName || player.phase === 'black') return;
        const [a, b] = sides.map((side) => {
          side.stage.receive(structuredClone({ state: stage.state, roomName: stage.roomName }));
          return side.painter.draw(side.stage, side.art, { standIns: false }).pixels;
        });
        let count = 0;
        for (let i = 0; i < a.length; i++) {
          if (a[i] === b[i]) continue;
          count++;
          for (const shift of [0, 8, 16]) line.most = Math.max(line.most, Math.abs(((a[i] >> shift) & 255) - ((b[i] >> shift) & 255)));
        }
        line.pictures++;
        if (count) line.differing++;
        line.share = Math.max(line.share, count / a.length);
      },
    });
    found.push(line);
  }
  process.stdout.write(JSON.stringify(found));
}
