// How long the pictures of a scenario take to draw, and how much it loads.
// Run it for the old and the new version in turn, twice each, on a computer
// that does nothing else, and compare the numbers. One picture may take about
// 166 ms on the player's computer, because three are drawn at once.
//
//   node workshop/tools/speed.mjs <scenario> [--game <folder>] [--every 60] [--scenes "bust,lilies"]

import { existsSync, statSync } from 'node:fs';
import { open, options } from './game.mjs';

const { words: [name], game: folder, every = 60, scenes } = options(process.argv.slice(2));
if (!name) throw new Error('Usage: node workshop/tools/speed.mjs <scenario>');
const world = await open(name, folder);
const { scenario, rooms, routes, autoplay, newGame, SmoothRenderer, place } = world;
const { width, height } = world.config.FEED;
const only = scenes?.split(',');

const began = performance.now();
const art = await world.loadArt();
const loading = performance.now() - began;

const files = [...art.keys()].map(place).filter(existsSync);
const bytes = files.reduce((sum, file) => sum + statSync(file).size, 0);

const [end, answers] = [...routes(scenario)].reduce((a, b) => (b[1].length > a[1].length ? b : a));
const game = newGame({ art });
const renderer = new SmoothRenderer(width, height);
const drawing = [];
const perScene = {};
let n = 0;
autoplay(game, answers, ({ player }) => player.phase === 'ending' || (player.sceneId === end && player.phase === 'black'), () => {
  const { stage, player } = game;
  n++;
  if (n % every > 1 || !stage.roomName || player.phase === 'black' || (only && !only.includes(player.sceneId))) return;
  const start = performance.now();
  renderer.draw(stage, art, { standIns: false });
  // Two pictures in a row, and the second one counts: the first has more to prepare.
  if (n % every === 1) {
    const taken = performance.now() - start;
    drawing.push(taken);
    (perScene[player.sceneId] ??= []).push(taken);
  }
});

const at = (list, part) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))]?.toFixed(0) ?? '-';
console.log(`${name}: ${drawing.length} pictures on the way to "${end}"`);
console.log(`   drawing     ${at(drawing, 0.5)} ms in the middle, ${at(drawing, 0.95)} ms for the slowest one in twenty`);
console.log(`   files       ${files.length}, ${(bytes / 1e6).toFixed(1)} MB, ready in ${loading.toFixed(0)} ms`);
console.log('   slowest scenes');
for (const [scene, times] of Object.entries(perScene).sort((a, b) => at(b[1], 0.5) - at(a[1], 0.5)).slice(0, 5)) {
  console.log(`      ${at(times, 0.5).padStart(4)} ms  ${scene}`);
}
