// Compares everyone who walks with the picture that shows: the angle of their
// path as Carter sees it, and the angle that picture is drawn from.
// Plays every scene without drawing it.
//
//   node workshop/tools/angles.mjs <scenario> [--scenes "arrival,the admirer"] [--all] [--short] [--game <folder>]
//
// 0 degrees is straight at her, 90 across her view and 180 straight away.
// Lists what is more than 30 degrees off for two pictures or longer, and with
// --all every walk. --short puts everything on one line, as ready.mjs needs it. Pushing is left out, because hands have to be seen on the rail,
// and so are takes, which bring pictures of their own.

import { open, options, playEveryScene } from './game.mjs';

const { words: [name], game: folder, scenes: only, all, short } = options(process.argv.slice(2), ['all', 'short']);
if (!name) throw new Error('Usage: node workshop/tools/angles.mjs <scenario> [--scenes "one,another"] [--all]');
const world = await open(name, folder);
const { rooms, looks, project, config: { FEED, FRAMES_PER_SECOND } } = world;
const MOST = 30; // degrees off that nobody notices: half way between two of the five sides is 22.5
const SLOWEST = 0.3; // metres a second; slower than that somebody is setting off or stopping
const DRAWN = { walk: 0, approach: 45, cross: 90, run: 90, lookBack: 90, depart: 135, leave: 180, leap: 180 };
const wanted = only?.split(',').map((scene) => scene.trim());

// Names instead of pictures are enough to see who shows what.
const art = new Map();
for (const { things = {} } of Object.values(rooms)) {
  for (const thing of Object.values(things)) {
    for (const look of [thing, ...looks.otherPictures(thing)]) if (look?.art) art.set(look.art, { name: look.art, piece() {} });
  }
}

/** The angle someone's picture is drawn from. Whatever is no side and no walk is a front. */
function drawnFrom({ looks: own = {}, views }, path) {
  for (const [list, degrees] of [[own, DRAWN], [views ?? {}, looks.VIEWS]]) {
    for (const [key, of] of Object.entries(degrees)) {
      const { art: usual, left } = looks.lookOf(list[key] ?? {});
      if (path === usual || path === left) return of;
    }
  }
  return 0;
}

const walks = new Map();
const played = playEveryScene(world, {
  only: wanted,
  settings: () => ({ art }),
  eachFrame({ stage }, scene, seconds, run) {
    if (run.scene !== scene) Object.assign(run, { scene, before: new Map() });
    const { eye } = stage.camera;
    for (const thing of stage.things.values()) {
      const was = run.before.get(thing);
      run.before.set(thing, [...thing.at]);
      if (!was || !thing.visible || thing.shape !== 'card' || thing.mount || thing.pushing || thing.held != null || thing.piece != null) continue;
      if (!Object.keys(DRAWN).some((look) => thing.looks?.[look])) continue;
      const [east, north] = [thing.at[0] - was[0], thing.at[2] - was[2]];
      const speed = Math.hypot(east, north) * FRAMES_PER_SECOND;
      const spot = project(stage.camera.view(FEED.width, FEED.height), thing.at);
      if (speed < SLOWEST || speed > 8 || !spot || spot.x < -10 || spot.x > FEED.width + 10) continue;
      const [x, z] = [eye[0] - thing.at[0], eye[2] - thing.at[2]];
      const angle = Math.abs(Math.atan2(east * z - north * x, east * x + north * z)) * (180 / Math.PI);
      const path = looks.artFor(thing, art, eye, stage.time).picture?.name;
      if (!path) continue;
      const key = `${scene}: ${thing.name}`;
      if (!walks.has(key)) walks.set(key, []);
      const parts = walks.get(key);
      const off = Math.abs(angle - drawnFrom(thing, path));
      const part = parts.at(-1);
      if (part?.path === path && seconds - part.to < 0.2) Object.assign(part, { to: seconds, low: Math.min(part.low, angle), high: Math.max(part.high, angle), wrong: part.wrong + (off > MOST), off: Math.max(part.off, off) });
      else parts.push({ path, from: seconds, to: seconds, low: angle, high: angle, wrong: Number(off > MOST), off });
    }
  },
});

let wrong = 0;
for (const [who, parts] of walks) {
  const listed = parts.filter((part) => all || part.wrong > 1);
  wrong += parts.filter((part) => part.wrong > 1).length;
  if (short) {
    for (const { path, from, off } of listed) console.log(`${who.replace(': ', `: ${from.toFixed(1)} s, `)}, ${path}: up to ${off.toFixed(0)} degrees off`);
    continue;
  }
  if (listed.length) console.log(`\n${who}`);
  for (const { path, from, to, low, high, off, wrong: many } of listed) {
    console.log(`   ${from.toFixed(1)} to ${to.toFixed(1)} s  ${path.padEnd(36)} walks at ${low.toFixed(0)} to ${high.toFixed(0)} degrees${many > 1 ? `, up to ${off.toFixed(0)} off` : ''}`);
  }
}
if (!short) console.log(`\n${walks.size} walks in ${played.length} scenes, ${wrong} pictures that don't fit the way someone walks`);
