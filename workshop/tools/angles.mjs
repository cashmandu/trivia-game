// Compares everyone who walks with the picture that shows: the angle of their
// path as Carter sees it, and the angle that picture is drawn from.
// Plays every scene without drawing it.
//
//   node workshop/tools/angles.mjs <scenario> [--scenes "arrival,the admirer"] [--all] [--game <folder>]
//
// 0 degrees is straight at her, 90 across her view and 180 straight away.
// Lists what is more than 30 degrees off for two pictures or longer, and with
// --all every walk. Pushing is left out, because hands have to be seen on the rail,
// and so are takes, which bring pictures of their own.

import { open, options } from './game.mjs';

const { words: [name], game: folder, scenes: only, all } = options(process.argv.slice(2), ['all']);
if (!name) throw new Error('Usage: node workshop/tools/angles.mjs <scenario> [--scenes "one,another"] [--all]');
const world = await open(name, folder);
const { scenario, rooms, looks, project, routes, autoplay, newGame, config: { FEED, FRAMES_PER_SECOND } } = world;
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

const seen = new Set();
const walks = new Map();
const played = new Set();
const isEnding = ([id]) => Boolean(scenario.scenes[id].result);
for (const [id, answers] of [...routes(scenario)].sort((a, b) => isEnding(b) - isEnding(a))) {
  if (wanted ? !wanted.includes(id) : played.has(id)) continue; // the ways to the endings go through almost everything
  const game = newGame({ art });
  const now = new Set();
  const before = new Map();
  let [reached, last, seconds] = [false, null, 0];
  const done = ({ player }) => player.phase === 'ending' || Boolean(reached && (wanted ? player.sceneId !== id || player.question : !isEnding([id]) && player.sceneId !== id));
  autoplay(game, answers, done, () => {
    const { stage, player: { sceneId: scene } } = game;
    if (scene !== last) [last, seconds] = [scene, 0];
    seconds += 1 / FRAMES_PER_SECOND;
    reached ||= scene === id;
    played.add(scene);
    const { eye } = stage.camera;
    for (const thing of stage.things.values()) {
      const was = before.get(thing);
      before.set(thing, [...thing.at]);
      if (!was || seen.has(scene) || !thing.visible || thing.shape !== 'card' || thing.mount || thing.pushing || thing.held != null || thing.piece != null) continue;
      if (!Object.keys(DRAWN).some((look) => thing.looks?.[look])) continue;
      const [east, north] = [thing.at[0] - was[0], thing.at[2] - was[2]];
      const speed = Math.hypot(east, north) * FRAMES_PER_SECOND;
      const spot = project(stage.camera.view(FEED.width, FEED.height), thing.at);
      if (speed < SLOWEST || speed > 8 || !spot || spot.x < -10 || spot.x > FEED.width + 10) continue;
      const [x, z] = [eye[0] - thing.at[0], eye[2] - thing.at[2]];
      const angle = Math.abs(Math.atan2(east * z - north * x, east * x + north * z)) * (180 / Math.PI);
      const path = looks.artFor(thing, art, eye, stage.time).picture?.name;
      if (!path) continue;
      now.add(scene);
      const key = `${scene}: ${thing.name}`;
      if (!walks.has(key)) walks.set(key, []);
      const parts = walks.get(key);
      const off = Math.abs(angle - drawnFrom(thing, path));
      const part = parts.at(-1);
      if (part?.path === path && seconds - part.to < 0.2) Object.assign(part, { to: seconds, low: Math.min(part.low, angle), high: Math.max(part.high, angle), wrong: part.wrong + (off > MOST), off: Math.max(part.off, off) });
      else parts.push({ path, from: seconds, to: seconds, low: angle, high: angle, wrong: Number(off > MOST), off });
    }
  });
  for (const scene of now) seen.add(scene);
}

let wrong = 0;
for (const [who, parts] of walks) {
  const listed = parts.filter((part) => all || part.wrong > 1);
  wrong += parts.filter((part) => part.wrong > 1).length;
  if (listed.length) console.log(`\n${who}`);
  for (const { path, from, to, low, high, off, wrong: many } of listed) {
    console.log(`   ${from.toFixed(1)} to ${to.toFixed(1)} s  ${path.padEnd(36)} walks at ${low.toFixed(0)} to ${high.toFixed(0)} degrees${many > 1 ? `, up to ${off.toFixed(0)} off` : ''}`);
  }
}
console.log(`\n${walks.size} walks in ${played.size} scenes, ${wrong} pictures that don't fit the way someone walks`);
