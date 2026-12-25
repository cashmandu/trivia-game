// Compares how fast everyone's legs go with how fast and how far they go.
// Plays every scene without drawing it.
//
//   node workshop/tools/steps.mjs <scenario> [--all] [--game <folder>]
//
// A real person takes about 2 steps a second when they walk and 3 when they
// run. Lists whoever takes many more, whose steps are too short for the ground
// they cover, so that their feet slide, and who glides along in one picture.
// With --all it lists every walk. Takes bring pictures of their own and are left out.

import { open, options } from './game.mjs';

const { words: [name], game: folder, all } = options(process.argv.slice(2), ['all']);
if (!name) throw new Error('Usage: node workshop/tools/steps.mjs <scenario> [--all]');
const world = await open(name, folder);
const { rooms, scenario, looks, project, routes, autoplay, newGame, config: { FEED, FRAMES_PER_SECOND } } = world;
const { strideOf, lookOf } = looks;
const WALK = 2.5; // steps a second, the most that still looks like walking
const RUN = 3.5; // and like running
const RUNNING = 1.6; // metres a second; faster than this somebody runs, or nearly
const SLIDES = 0.15; // of the ground, the most that feet may slide
const SLOWEST = 0.3; // metres a second; slower than that somebody is setting off or stopping
const FURTHEST = 1; // metres between two pictures; more is being put somewhere
const SHORTEST = 0.4; // seconds; nobody sees what the legs do in less

// Names instead of pictures are enough to see who shows what.
const art = new Map();
for (const { things = {} } of Object.values(rooms)) {
  for (const thing of Object.values(things)) {
    for (const look of [thing, ...looks.otherPictures(thing)]) if (look?.art) art.set(look.art, { name: look.art, piece() {}, steps: lookOf(look).steps });
  }
}

const seen = new Set();
const walks = [];
const played = new Set();
const isEnding = ([id]) => Boolean(scenario.scenes[id].result);
for (const [id, answers] of [...routes(scenario)].sort((a, b) => isEnding(b) - isEnding(a))) {
  if (played.has(id)) continue; // the ways to the endings go through almost everything
  const game = newGame({ art });
  const now = new Set();
  const before = new Map();
  let [last, seconds] = [null, 0];
  const done = ({ player }) => player.phase === 'ending' || (played.has(id) && player.sceneId !== id);
  autoplay(game, answers, done, () => {
    const { stage, player: { sceneId: scene } } = game;
    if (scene !== last) [last, seconds] = [scene, 0];
    seconds += 1 / FRAMES_PER_SECOND;
    played.add(scene);
    for (const thing of stage.things.values()) {
      const was = before.get(thing);
      before.set(thing, { at: [...thing.at], steps: thing.steps });
      if (!was || seen.has(scene) || !thing.visible || thing.shape !== 'card' || thing.mount || thing.leaping || thing.held != null || thing.piece != null) continue;
      if (!thing.looks?.walk && !thing.looks?.cross && !thing.looks?.leave) continue;
      const metres = Math.hypot(thing.at[0] - was.at[0], thing.at[2] - was.at[2]);
      if (metres * FRAMES_PER_SECOND < SLOWEST || metres > FURTHEST) continue;
      const spot = project(stage.camera.view(FEED.width, FEED.height), thing.at);
      if (!spot || spot.x < -10 || spot.x > FEED.width + 10) continue;
      const picture = looks.artFor(thing, art, stage.camera.eye, stage.time).picture;
      if (!picture) continue;
      now.add(scene);
      const steps = thing.steps - was.steps;
      const walk = walks.findLast((one) => one.scene === scene && one.who === thing.name && one.path === picture.name);
      const part = { metres, steps, stride: strideOf(thing) };
      if (walk && seconds - walk.to < 0.2) Object.assign(walk, { to: seconds, parts: [...walk.parts, part] });
      else walks.push({ scene, who: thing.name, path: picture.name, moves: picture.steps > 0, from: seconds, to: seconds, parts: [part] });
    }
  });
  for (const scene of now) seen.add(scene);
}

const middle = (values) => values.sort((a, b) => a - b)[values.length >> 1];
let wrong = 0;
for (const { scene, who, path, moves, from, to, parts } of walks) {
  if (parts.length < SHORTEST * FRAMES_PER_SECOND) continue;
  const speed = middle(parts.map(({ metres }) => metres * FRAMES_PER_SECOND));
  const rate = middle(parts.map(({ steps }) => steps * FRAMES_PER_SECOND));
  const { stride } = parts[0];
  const slides = stride ? 1 - (rate * stride) / speed : 0;
  const said = [
    !moves && 'glides along in one picture',
    moves && rate > (speed > RUNNING ? RUN : WALK) && 'legs go too fast: a slower "pace" suits these steps',
    moves && !stride && 'no "stride", so nobody knows if the feet slide',
    moves && Math.abs(slides) > SLIDES && `feet slide ${Math.round(slides * 100)}% of the way`,
  ].filter(Boolean);
  if (said.length) wrong += 1;
  if (!said.length && !all) continue;
  console.log(`${scene}: ${who}, ${from.toFixed(1)} to ${to.toFixed(1)} s, ${path}\n   ${speed.toFixed(1)} metres and ${rate.toFixed(1)} steps a second${said.length ? `  <  ${said.join(', ')}` : ''}`);
}
console.log(`\n${walks.length} walks in ${played.size} scenes, ${wrong} with legs that don't fit`);
