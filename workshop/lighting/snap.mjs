// MOCKUP ONLY, not part of the game. Plays Lot 13 up to some moments and keeps how the stage stands there,
// so that a lighting look can be tried on them again and again without playing.
//   node workshop/lighting/snap.mjs <folder> <name>=<scene>@<seconds>[+<pictures>] ...
import { writeFileSync } from 'node:fs';
import { serialize } from 'node:v8';
import { open, playScene } from '../tools/game.mjs';

const [folder, ...wanted] = process.argv.slice(2);
const world = await open(process.env.MISSION ?? 'lot-13');
const moments = wanted.map((word) => {
  const [, name, scene, seconds, more = 1] = /^(.+?)=(.+)@([\d.]+)(?:\+(\d+))?$/.exec(word);
  return { name, scene, first: Math.round(seconds * 12), more: Number(more) };
});
for (const scene of new Set(moments.map((one) => one.scene))) {
  const here = moments.filter((one) => one.scene === scene).map((one) => ({ ...one, kept: [] }));
  playScene(world, scene, {
    eachFrame({ stage }, n) {
      for (const one of here) if (n >= one.first && n < one.first + one.more) one.kept.push(serialize({ state: stage.state, roomName: stage.roomName }));
    },
  });
  for (const { name, kept } of here) {
    writeFileSync(`${folder}/${name}.stage`, serialize(kept));
    console.log(name, kept.length);
  }
}
