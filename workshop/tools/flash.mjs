// Finds pictures of people that show for a single moment between two others,
// which looks like a twitch, and people who flip from front to back at once.
// Plays every scene without drawing it.
//
//   node workshop/tools/flash.mjs <scenario> [--game <folder>]
//
// Steps of a walk and blinks are left out. Whatever else is on the list, look
// at it with film.mjs before you change anything: a fast fight may be right.

import { open, options } from './game.mjs';

const { words: [name], game: folder } = options(process.argv.slice(2));
if (!name) throw new Error('Usage: node workshop/tools/flash.mjs <scenario>');
const world = await open(name, folder);
const { scenario, rooms, looks, project, routes, autoplay, newGame } = world;
const { width, height } = world.config.FEED;
const FLIP = 100; // degrees that nobody turns in one picture

// Names instead of pictures are enough to see who shows what.
const art = new Map();
const angles = new Map(); // of each picture: 0 from the front, 180 from the back
for (const { things = {} } of Object.values(rooms)) {
  for (const thing of Object.values(things)) {
    for (const look of [thing, ...looks.otherPictures(thing)]) {
      if (look?.art) art.set(look.art, { name: look.art, piece() {} });
    }
    for (const [view, degrees] of Object.entries(looks.VIEWS)) {
      const sides = looks.lookOf(thing.views?.[view] ?? {});
      for (const look of [sides, ...looks.otherPictures(sides)]) for (const path of [look?.art, look?.left]) if (path) angles.set(path, degrees);
    }
    for (const [look, degrees] of [['approach', 45], ['cross', 90], ['run', 90], ['depart', 135], ['leave', 180]]) {
      const own = thing.looks?.[look];
      if (own) for (const path of [looks.lookOf(own).art, looks.lookOf(own).left]) if (path) angles.set(path, degrees);
    }
  }
}
const steps = new Set();
for (const { things = {} } of Object.values(rooms)) {
  for (const thing of Object.values(things)) {
    for (const look of ['walk', 'approach', 'cross', 'depart', 'leave', 'run']) if (thing.looks?.[look]) steps.add(looks.lookOf(thing.looks[look]).art);
  }
}

const moments = new Map();
const flips = new Map();
const count = (list, key) => list.set(key, (list.get(key) ?? 0) + 1);
const seen = new Set();
for (const [id, answers] of routes(scenario)) {
  if (!scenario.scenes[id].result) continue;
  const game = newGame({ art });
  const now = new Set();
  const shown = new Map(); // the last three pictures of each person, with their first and last frame
  let n = 0;
  autoplay(game, answers, ({ player }) => player.phase === 'ending', () => {
    const { stage, player: { sceneId: scene } } = game;
    n++;
    if (seen.has(scene)) return;
    now.add(scene);
    const view = stage.camera.view(width, height);
    const eye = stage.camera.eye ?? stage.camera.at;
    for (const [who, thing] of stage.things) {
      if (!thing.visible || thing.hidden || !(thing.views || Object.keys(thing.looks ?? {}).length)) continue;
      const at = project(view, thing.at);
      if (!at || at.x < 0 || at.x > width) continue;
      const it = looks.artFor(thing, art, eye, stage.time);
      const picture = it?.picture?.name;
      if (!picture || /blink/.test(picture)) continue;
      const list = shown.get(who) ?? shown.set(who, []).get(who);
      const before = list.at(-1);
      if (before?.picture === picture && before.last === n - 1) {
        before.last = n;
        continue;
      }
      if (before?.last === n - 1 && Math.abs((angles.get(picture) ?? 0) - (angles.get(before.picture) ?? 0)) > FLIP) {
        count(flips, `${scene}: ${who} turns round at once, ${before.picture} > ${picture}`);
      }
      list.push({ picture, first: n, last: n });
      if (list.length > 3) list.shift();
      const [a, b, c] = list;
      const single = c && b.first === b.last && a.last === b.first - 1 && c.first === b.last + 1;
      if (single && ![a, b, c].every((one) => steps.has(one.picture))) count(moments, `${scene}: ${who}, ${a.picture} > ${b.picture} for a moment > ${c.picture}`);
    }
  });
  for (const scene of now) seen.add(scene);
}

for (const [what, list] of [['pictures that show for one moment', moments], ['people who flip', flips]]) {
  console.log(`${list.size} ${what}, in ${seen.size} scenes`);
  for (const [key, times] of list) console.log(`   ${times} x  ${key}`);
}
