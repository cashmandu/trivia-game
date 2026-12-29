// What happens in a scene, second by second: every move, line and sound with
// the moment it starts. Copy the timing of a scene that works from here.
//
//   node workshop/tools/timeline.mjs <scenario> <scene> [--game <folder>]

import { open, options, playScene } from './game.mjs';

const { words: [name, scene], game: folder } = options(process.argv.slice(2));
if (!scene) throw new Error('Usage: node workshop/tools/timeline.mjs <scenario> <scene>');
const world = await open(name, folder);
const { FRAMES_PER_SECOND } = world.config;

const rows = [];
let n = 0;
let there = false;
const add = (what, seconds) => rows.push([n, what, seconds]);
const short = (value) => (typeof value === 'object' ? JSON.stringify(value) : String(value));
const plain = ({ move, seconds, art, color, ...rest }) => Object.entries(rest).map(([key, value]) => `${key} ${short(value)}`).join(', ');

let line = null;
const last = playScene(world, scene, {
  sound: { lengthOf: () => 0, play: (file) => there && add(`sound     ${file}`), loop() {}, stop() {}, fade() {}, stopAll() {} },
  onMove({ beat, seconds }) {
    there = true;
    add(`${beat.move.padEnd(9)} ${plain(beat)}`, seconds);
  },
  eachFrame({ player }) {
    there = true;
    const { subtitle } = player.show;
    if (subtitle && subtitle !== line) add(`line      ${subtitle.speaker}: ${subtitle.line}`);
    line = subtitle;
    n++;
  },
});

console.log(`${name}, "${scene}": ${(last / FRAMES_PER_SECOND).toFixed(1)} seconds\n\nstarts   lasts`);
for (const [at, what, seconds] of rows) {
  console.log(`${(at / FRAMES_PER_SECOND).toFixed(2).padStart(6)} ${(seconds === undefined ? '' : seconds.toFixed(2)).padStart(7)}   ${what}`);
}
