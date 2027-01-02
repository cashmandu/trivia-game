// Finds the fine-tuning a scene still lacks, by what turned out to matter in
// the scenes that are done: walks nobody hears, people who talk with a still
// mouth, never blink or are still in a take that is over, things that jump, pop up or vanish in plain sight,
// doors that open by themselves, hands that stop short of what they reach for,
// that bob while he points or gestures, stay up too long or only come up when the words are over, gestures that come later than their words,
// faces in the dark, people who turn into another drawing as they begin to
// talk, towers that shrink at once at the end of an endless street, cars that
// stand still for one picture between two drives, steering wheels that jump or
// first swing the wrong way, 3D things where Carter only holds something, and
// replies that give the answer away.
// Plays every scene and draws it only to see how lit a face is and what shows
// at the end of an endless street.
//
//   node workshop/tools/tuning.mjs <scenario> [--scenes "arrival,bust"] [--short] [--game <folder>]
//
// What engine/finish.js fills in by itself is not on the list, and neither is
// what angles, steps, flash and clashes find. ready.mjs runs them all. Look at
// the second it names with film.mjs before you change anything: some of it is
// meant. --short puts everything on one line, as ready.mjs needs it.

import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open, options, playEveryScene } from './game.mjs';

const { words: [name], game: folder, scenes: only, short } = options(process.argv.slice(2), ['short']);
if (!name) throw new Error('Usage: node workshop/tools/tuning.mjs <scenario> [--scenes "one,another"]');
const world = await open(name, folder);
const { root, scenario, project, config: { FEED, FRAMES_PER_SECOND } } = world;
const part = (file) => import(pathToFileURL(join(root, file)));
const [{ place }, { isShown }, { allBeats }, { Stage }, { shortOf }] = await Promise.all(['renderer', 'mounts', 'assets', 'stage', 'arms'].map((file) => part(`engine/${file}.js`)));
const wanted = only?.split(',').map((scene) => scene.trim());

const SILENT = 1; // metres Carter may walk without a sound; less is only a step aside
const RINGS_ON = 0.6; // seconds from the last step in a recording to where the next one would be
const PASSING = 6; // metres a second; faster than this nobody is on foot
const SMALL = 0.6; // metres; things up to this size are handled, not driven or hung
const CLOSE = 3; // metres from Carter; from further away nobody sees where a small thing goes
const JUMP = 0.15; // metres in one picture for a thing that rests before and after
const SWAPS = 0.3; // metres between two things of which one takes the other's place
const PIECES = 10; // loose bits that fly up around a thing as it goes; then it broke, and nobody wonders where it is
const REACH = 1.6; // metres from a door to somebody who could have opened it
const SHORT = 0.03; // metres between the fingers and what they are on; from this on one sees the gap
const IN_HAND = 0.35; // metres from the middle of a small thing to a hand that holds it
const GESTURES = ['point', 'drop', 'cup', 'pinch']; // what a hand does that goes with the words: it goes up, keeps still, and comes down
const BOBS = [0.005, 0.1]; // metres from one spot in front of them to the next; further than that it does something else
const LONG = 4; // seconds that such a hand may stay up
const NEARLY_UP = 0.9; // how far on its way up such a hand has to be to be up
const WITH_WORDS = 0.4; // seconds that it has to be up while the words are heard
const JUST_SAID = 1.5; // seconds after the last word in which a hand still seems to belong to it
const JUST_BEGUN = 0.3; // seconds of a scene in which things are put in their places
const EDGE = 6; // pixels at the edge of the picture where things may come and go
const FACE = 0.91; // of someone's height, where the middle of the face is
const HALF_A_FACE = 0.03; // of their height
const FACING_US = 2.5; // metres; whoever is this near is looked at, also when they say nothing
const DARK = 0.55; // of its colours; a face that shows less than this is hard to read
const MARGIN = 0.08; // metres around a thing that count as being behind it
const HOUSE = 4; // metres; what is bigger, such as the front of a house or a car, has openings that one looks through
const COVERED = 1; // seconds that somebody may speak from behind a thing; less is walking past it
const SAME_DRAWING = 0.01; // of a figure; if more changes as they begin to talk, it is another drawing
const SHRINKS = 2.5; // pixels in height that nobody notices something far away to lose at once
const SPECK = 8; // pixels of something far away; whoever sees fewer doesn't see it change
const HITCH = 0.6; // of its way in the picture before; a car that goes less for one picture seems to stop
const DRIVING = 0.25; // metres in a picture; slower than that nobody sees it
const PUT_BACK = 10; // metres in a picture; that is no driving, but being put somewhere
const SWERVES = 25; // degrees in one picture that nobody turns a steering wheel
const [CORNER, WRONG_WAY] = [60, 12]; // degrees that a steering wheel turns for a corner, and the other way right before or after it
const VERDICT = /^(yes|no|nope|right|wrong|correct|exactly)\b/i;

const found = new Map(); // by scene, then by what it is
function note(scene, what, seconds) {
  if (!found.has(scene)) found.set(scene, new Map());
  const list = found.get(scene);
  if (!list.has(what)) list.set(what, seconds);
}

/** How many seconds of footsteps a recording has, by its name. */
function footstepsIn(file) {
  const [, running, steps] = /heels-(running-)?(\d+)-steps/.exec(file) ?? [];
  if (steps) return steps * (running ? 0.27 : 0.5);
  return /heels|footstep|steps/.test(file) ? 3 : 0;
}

const art = await world.loadArt();
const inDaylight = Object.fromEntries(Object.entries(world.rooms).map(([id, room]) => [id, { ...room, ambient: '#ffffff' }]));
const sides = [world.rooms, inDaylight].map((rooms) => ({ stage: new Stage(rooms), painter: new world.SmoothRenderer(FEED.width, FEED.height) }));
const lookedAt = new Set();
const behind = new Map(); // who speaks behind what, each with when it began and for how many pictures
const stopsShort = new Map(); // hands, each with the moment when it is furthest from what it is on
const heldUp = new Map(); // hands, each with since when it has been held up for a gesture, how long the words were heard while it was up, and whether it still is when they are over
const lastWord = {}; // when the person on the feed last spoke

/** How much of the paint of a face is to be seen in the light it is in, from 0 to 1. */
function lightOnFace({ state, roomName }, { x, y }, half) {
  const [now, full] = sides.map(({ stage, painter }) => {
    stage.receive(structuredClone({ state, roomName }));
    const { pixels } = painter.draw(stage, art, { standIns: false });
    let sum = 0;
    for (let row = Math.round(y - half); row <= y + half; row++) {
      for (let column = Math.round(x - half); column <= x + half; column++) sum += [0, 8, 16].reduce((all, shift) => all + ((pixels[row * FEED.width + column] >> shift) & 255), 0);
    }
    return sum;
  });
  return full ? now / full : 1; // nothing to see: the picture is dark on purpose
}

/** Whether someone has a picture for talking, in general or for the pose they are in, such as with an arm up. */
const movesMouth = ({ looks, views, pose }) => [looks, ...Object.values(views ?? {}).map((view) => view?.looks)].some((all) => all?.talk || all?.[pose]?.talk);

/** Everything small and near that can be seen now, with where it is in the room. */
function handled({ camera, things }) {
  const view = camera.view(FEED.width, FEED.height);
  const near = new Map();
  for (const thing of things.values()) {
    if (!['box', 'model'].includes(thing.shape) || thing.shard || thing.piece != null || thing.line || thing.glow || Math.max(...thing.size) > SMALL || !isShown(thing)) continue;
    if (thing.mount && !thing.carried && isShown(thing.mount.by)) continue; // a part of something else
    const at = place(thing, [0, thing.size[1] / 2, 0], camera);
    if (Math.hypot(...at.map((value, k) => value - camera.eye[k])) > CLOSE) continue;
    const spot = project(view, at);
    if (spot && spot.x > EDGE && spot.x < FEED.width - EDGE && spot.y > EDGE && spot.y < FEED.height - EDGE) near.set(thing.name, at);
  }
  return near;
}

const far = (a, b) => Math.hypot(...a.map((value, k) => value - b[k]));
const played = playEveryScene(world, {
  only: wanted,
  settings: (run) => {
    Object.assign(run, { audible: 0, walking: 0, silent: 0, heading: '', acting: 0 });
    return { sound: { lengthOf: () => 0, play: (file) => hear(file, run), loop() {}, stop() {}, fade() {}, stopAll() {} }, onMove: (move) => begin(move, run) };
  },
  eachFrame({ stage, player }, scene, seconds, run) {
    if (run.scene !== scene) Object.assign(run, { scene, before: [] });
    if (!stage.roomName) return;
    listen(stage, player, seconds, run);
    faces(stage, player, seconds, scene);
    hidden(stage, player, seconds, scene);
    hands(stage, player, seconds, scene);
    horizon(stage, seconds, scene, run);
    drives(stage, seconds, scene, run);
    run.before = watch(stage, seconds, run);
  },
});

/** Seconds since a run began. */
function clock(run) {
  return run.picture / FRAMES_PER_SECOND;
}

function hear(file, run) {
  if (footstepsIn(file)) run.audible = Math.max(run.audible, clock(run) + footstepsIn(file) + RINGS_ON);
}

/** A move begins. */
function begin({ beat, seconds }, run) {
  if (beat.move === 'walk') Object.assign(run, { walking: clock(run) + seconds, heading: typeof beat.to === 'string' ? ` to "${beat.to}"` : '', silent: 0 });
  if (beat.move === 'act') run.acting = clock(run) + seconds;
  const moment = run.moment();
  if (beat.move !== 'open' || !seconds || !moment) return;
  const { things, camera: { eye } } = run.game.stage;
  const door = things.get(beat.thing);
  const handle = [...things.values()].find((thing) => thing.mount?.by === door && /handle|knob/.test(thing.name));
  if (handle && isShown(door) && far(place(handle, [0, 0, 0]), eye) < REACH) note(moment.scene, `"${door.name}" opens by itself with Carter in front of it: "through" opens it by hand`, moment.seconds);
}

/** What there is to hear: footsteps, and mouths that go along with a line. */
function listen({ camera, things, roomName }, { show: { subtitle } }, seconds, run) {
  const { scene, before: [last] } = run;
  const went = last?.roomName === roomName ? Math.hypot(camera.at[0] - last.at[0], camera.at[2] - last.at[2]) : 0;
  if (went < 0.01 || run.audible > clock(run)) run.silent = 0;
  else if (!camera.carried && run.walking >= clock(run) && went * FRAMES_PER_SECOND < PASSING) {
    run.silent += went;
    if (run.silent > SILENT) note(scene, `Carter walks${run.heading} without a sound: "heels": true on the walk`, seconds);
  }
  const speaker = subtitle && things.get(subtitle.speaker);
  if (!speaker || speaker.shape !== 'card' || !(speaker.art || speaker.strip) || !isShown(speaker)) return;
  const spot = project(camera.view(FEED.width, FEED.height), speaker.at);
  if (!spot || spot.x < 0 || spot.x > FEED.width) return;
  if (!movesMouth(speaker)) note(scene, `${speaker.name} speaks with a still mouth: a "talk" picture is missing`, seconds);
  if (speaker.piece != null && run.acting < clock(run)) note(scene, `${speaker.name} speaks while the last picture of a take still shows: a "pose" ends it`, seconds);
  if (!speaker.eyes && !speaker.blink) note(scene, `${speaker.name} never blinks: "eyes" or a "blink" picture is missing`, seconds);
}

/** Whether the face of whoever speaks or stands close by can be made out. Each is looked at once in each place. */
function faces(stage, { show: { subtitle } }, seconds, scene) {
  const { camera, things, roomName } = stage;
  const view = camera.view(FEED.width, FEED.height);
  for (const person of things.values()) {
    if (person.shape !== 'card' || !(person.views || movesMouth(person)) || !isShown(person)) continue;
    const [x, y, z] = person.at;
    const speaks = subtitle?.speaker === person.name;
    if (!speaks && Math.hypot(x - camera.eye[0], z - camera.eye[2]) > FACING_US) continue;
    const key = [roomName, person.name, Math.round(x), Math.round(z)].join();
    const [, height] = person.size;
    const spot = project(view, [x, y + height * FACE, z]);
    const half = spot && Math.max(1, height * HALF_A_FACE * spot.scale);
    if (lookedAt.has(key) || !spot || spot.x < EDGE + half || spot.x > FEED.width - EDGE - half || spot.y < EDGE + half || spot.y > FEED.height - EDGE - half) continue;
    lookedAt.add(key);
    const light = lightOnFace(stage, spot, half);
    if (light < DARK) note(scene, `${person.name}'s face is in the dark: it shows ${Math.round(light * 100)}% of its colours`, seconds);
  }
}

/** Whatever stands between Carter's eyes and the face of whoever speaks, by the box it fits in. What she holds up herself doesn't count. */
function hidden({ camera, things }, { show: { subtitle } }, seconds, scene) {
  const speaker = subtitle && things.get(subtitle.speaker);
  if (speaker?.shape !== 'card' || !isShown(speaker)) return;
  const face = [speaker.at[0], speaker.at[1] + speaker.size[1] * FACE, speaker.at[2]];
  const spot = project(camera.view(FEED.width, FEED.height), face);
  if (!spot || spot.x < 0 || spot.x > FEED.width || spot.y < 0 || spot.y > FEED.height) return;
  for (const thing of things.values()) {
    if (!['box', 'model'].includes(thing.shape) || !isShown(thing) || thing.shard || thing.held != null || Math.max(...thing.size) > HOUSE) continue;
    if (bearers(thing).some((one) => one === speaker || one.shape === 'arm')) continue;
    if (!isBetween(thing, camera, face)) continue;
    const key = [scene, speaker.name, thing.name].join();
    if (!behind.has(key)) behind.set(key, { scene, speaker: speaker.name, thing: thing.name, seconds, pictures: 0 });
    behind.get(key).pictures++;
  }
}

/** What a thing is on, what that is on, and so on. */
function bearers({ mount }) {
  return mount ? [mount.by, ...bearers(mount.by)] : [];
}

/** Whether the way from her eyes to a place goes through the box around a thing, a little of it at each end aside. */
function isBetween(thing, camera, to) {
  const [corner, ...ends] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map((point) => place(thing, point, camera));
  const own = (point) => ends.map((end) => end.reduce((sum, value, k) => sum + (point[k] - corner[k]) * (value - corner[k]), 0)); // across, up and deep, as the thing sees it
  const [from, way] = [own(camera.eye), own(to).map((value, k) => value - own(camera.eye)[k])];
  const [width, height, deep = 0] = thing.size;
  const [low, high] = [[-width / 2, 0, -deep / 2].map((value) => value - MARGIN), [width / 2, height, deep / 2].map((value) => value + MARGIN)];
  if (from.every((value, k) => value > low[k] && value < high[k])) return false; // she is in it: a car, or the sky
  let [start, end] = [0, 0.97];
  for (const k of [0, 1, 2]) {
    if (Math.abs(way[k]) < 1e-9) {
      if (from[k] < low[k] || from[k] > high[k]) return false;
      continue;
    }
    const [near, last] = [(low[k] - from[k]) / way[k], (high[k] - from[k]) / way[k]].sort((a, b) => a - b);
    [start, end] = [Math.max(start, near), Math.min(end, last)];
  }
  return start < end;
}

/** Hands that bob while they point or gesture, or stay up for too long. Hands that have got as far as they go, and yet are not where they should be: what such a hand holds hangs in the air. */
function hands({ camera, things }, { show: { subtitle } }, seconds, scene) {
  if (subtitle?.speaker === scenario.onFeed) Object.assign(lastWord, { scene, seconds });
  for (const arm of things.values()) {
    gestures(arm, { camera, things }, seconds, scene);
    if (arm.shape !== 'arm' || !arm.visible || arm.piece != null || arm.reach.amount < 1 || arm.grasp.amount < 1) {
      continue;
    }
    const { at, on } = arm.reach.to;
    const short = at ? shortOf(arm, camera) : 0;
    if (short < SHORT) continue;
    const goal = on ? `"${on.name}"` : `[${at.map((value) => Number(value.toFixed(2))).join(', ')}]`;
    const key = [scene, arm.name, goal].join();
    if (short > (stopsShort.get(key)?.short ?? 0)) stopsShort.set(key, { scene, arm: arm.name, goal, short, seconds });
  }
}

/** A hand that points or goes with the words goes up, keeps quite still, and comes down again. */
function gestures(arm, { camera, things }, seconds, scene) {
  if (arm.shape !== 'arm') return;
  const { from, to } = arm.reach;
  const holds = () => [...things.values()].some((thing) => thing.visible && (thing.mount?.by === arm || (['box', 'model'].includes(thing.shape) && Math.max(...thing.size) < SMALL && far(place(thing, [0, thing.size[1] / 2, 0], camera), arm.at) < IN_HAND)));
  if (!arm.visible || arm.piece != null || !to.inFront || !GESTURES.includes(arm.grasp.to) || holds()) {
    const { scene: where, seconds: since, heard, late } = heldUp.get(arm) ?? {};
    if (late && heard < WITH_WORDS) note(where, `the ${arm.name} is only up when the words are over: let it start with them`, since);
    heldUp.delete(arm);
    return;
  }
  const bobs = from.inFront ? far(from.inFront, to.inFront) : 0;
  if (bobs > BOBS[0] && bobs < BOBS[1] && arm.grasp.from === arm.grasp.to) note(scene, `the ${arm.name} bobs while it is held up: let it go up, keep still and come down`, seconds);
  if (heldUp.get(arm)?.scene !== scene) heldUp.set(arm, { scene, seconds, heard: 0, late: false });
  const gesture = heldUp.get(arm);
  const since = gesture.seconds;
  const quiet = lastWord.scene === scene ? seconds - lastWord.seconds : Infinity;
  if (arm.reach.amount > NEARLY_UP && quiet === 0) gesture.heard += 1 / FRAMES_PER_SECOND;
  gesture.late ||= arm.reach.amount > NEARLY_UP && quiet > 0 && quiet < JUST_SAID;
  if (seconds - since >= LONG) note(scene, `the ${arm.name} is up for ${LONG} s: put it away once the words are said`, since);
}

/** Small things that go from one place to another without a way in between. Returns the last three pictures, newest first. */
function watch(stage, seconds, { scene, before: [one, two, three] }) {
  const things = handled(stage);
  const shown = new Set([...stage.things.values()].filter(isShown).map((thing) => thing.name));
  if (seconds > JUST_BEGUN && one?.roomName === stage.roomName) {
    const [came, went] = [[...things].filter(([thing]) => !one.shown.has(thing)), [...one.things].filter(([thing]) => !shown.has(thing))];
    const swapped = ([, at], others) => others.some(([, other]) => far(at, other) < SWAPS); // one takes the place of another
    for (const one of came) if (!swapped(one, went)) note(scene, `${one[0]} pops up in plain sight`, seconds);
    for (const one of went) if (!swapped(one, came) && !broke(stage, one[0])) note(scene, `${one[0]} vanishes in plain sight`, seconds);
  }
  for (const [thing, at] of three ? things : []) {
    const [a, b, c] = [one, two, three].map((earlier) => earlier.things.get(thing));
    if (a && b && c && far(a, b) > JUMP && far(at, a) < JUMP / 3 && far(b, c) < JUMP / 3) note(scene, `${thing} jumps ${Math.round(far(a, b) * 100)} cm in one picture`, seconds - 1 / FRAMES_PER_SECOND);
  }
  return [{ roomName: stage.roomName, at: [...stage.camera.at], things, shown }, one, two];
}

/** Whether a thing that has just gone flew to pieces, in a `burst` where it was. */
function broke(stage, name) {
  const at = place(stage.things.get(name), [0, 0, 0]);
  return stage.bits.filter((bit) => !bit.landed && far(bit.at, at) < 2 * SWAPS).length >= PIECES;
}

/** Past the end of an endless street, what is large has to keep its distance, or it is suddenly smaller whenever the car is put back. What houses hide may do so. */
function horizon(stage, seconds, scene, run) {
  const { vista, room: { endless }, camera, things } = stage;
  const kept = vista?.kept ?? 0;
  const wasPutBack = endless && kept > (run.kept ?? 0) + endless.every / 2;
  run.kept = kept;
  if (!wasPutBack) return;
  const [end, start] = vista.onward ? [endless.to, endless.from] : [endless.from, endless.to];
  const length = far(end, start);
  const { focal } = camera.view(FEED.width, FEED.height);
  const shrinks = [];
  for (const thing of things.values()) {
    if (thing.beyond || thing.mount || thing.carried || !['box', 'model'].includes(thing.shape) || !isShown(thing)) continue;
    const past = end.reduce((sum, value, i) => sum + ((thing.at[i * 2] - value) * (value - start[i])) / length, vista.ahead); // metres from the car as it is put back
    if (past <= vista.ahead) continue;
    const loses = thing.size[1] * focal * (1 / past - 1 / (past + endless.every));
    if (loses > SHRINKS) shrinks.push([thing.name, loses]);
  }
  const pixels = shrinks.length ? inThePicture(stage) : null;
  for (const [thing, loses] of shrinks) if (pixels(thing) >= SPECK) note(scene, `"${thing}" is ${Math.round(loses)} pixels smaller at once whenever the car is put back on the endless street: "beyond": true`, seconds);
}

/** Cars that stop for a picture where one drive ends and the next begins, and steering wheels that jump, or that turn the wrong way beside a corner. */
function drives({ things, roomName }, seconds, scene, run) {
  const was = run.drives?.picture === run.picture - 1 && run.drives.roomName === roomName ? run.drives : { cars: new Map(), wheels: new Map() };
  const now = { picture: run.picture, roomName, cars: new Map(), wheels: new Map() };
  const onWheels = new Set([...things.values()].filter(({ part }) => /wheel$/.test(part ?? '')).map(({ mount }) => mount?.by));
  for (const thing of things.values()) {
    if (!isShown(thing)) continue;
    if (onWheels.has(thing)) {
      const last = was.cars.get(thing.name);
      const went = last ? far(last.at, thing.at) : null;
      now.cars.set(thing.name, { at: [...thing.at], went, before: last?.went ?? null });
      const { went: short, before } = last ?? {};
      if (before > DRIVING && before < PUT_BACK && short < before * HITCH && went < PUT_BACK && went > before * (1 + HITCH) * 0.5) note(scene, `${thing.name} stands still for a picture as it drives on: "rollingOut" on one drive and "rollingIn" on the next`, seconds - 1 / FRAMES_PER_SECOND);
    }
    if (thing.part === 'steering wheel') now.wheels.set(thing.name, steering(was.wheels.get(thing.name), thing, seconds, scene));
  }
  run.drives = now;
}

/** What a steering wheel has done so far: how far it has gone this way, and before that the other way. */
function steering(was, { name, roll }, seconds, scene) {
  if (!was) return { roll, side: Math.sign(roll), peak: Math.abs(roll), other: 0 };
  if (Math.abs(roll - was.roll) > SWERVES) note(scene, `the ${name} turns ${Math.round(Math.abs(roll - was.roll))} degrees in one picture`, seconds);
  const side = Math.sign(roll) || was.side;
  if (side === was.side) return { ...was, roll, peak: Math.max(was.peak, Math.abs(roll)), other: Math.abs(roll) < 1 && was.peak < 1 ? 0 : was.other };
  const [less, more] = [was.other, was.peak].sort((a, b) => a - b);
  if (more > CORNER && less > WRONG_WAY && less < more / 2) note(scene, `the ${name} turns ${Math.round(less)} degrees the wrong way beside a corner: plan its "via" with workshop/tools/bend.mjs`, seconds);
  return { roll, side, peak: Math.abs(roll), other: was.peak };
}

/** How many pixels of a thing are to be seen, by its name. */
function inThePicture({ state, roomName }) {
  const [{ stage, painter }] = sides;
  stage.receive(structuredClone({ state, roomName }));
  painter.draw(stage, art, { standIns: false });
  const pixels = new Map();
  for (const id of painter.over.owner) pixels.set(id, (pixels.get(id) ?? 0) + 1);
  return (thing) => pixels.get(painter.fine.ids.get(stage.things.get(thing))) ?? 0;
}

/** Everyone's still pictures that have one with a moving mouth, side by side with its first picture. */
function mouthsOn({ art: still, looks, views }) {
  const own = [...Object.values(looks ?? {}), ...Object.values(views ?? {}).flatMap((view) => [{ art: view.art, talk: view.looks?.talk }, ...Object.values(view.looks ?? {})])];
  return [{ art: still, talk: looks?.talk }, ...own].filter((look) => look?.art && look.talk).map((look) => [look.art, look.talk.art ?? look.talk]);
}

/** How much of a figure is different in two pictures of it, from 0 to 1. */
function changed(one, other) {
  if (one.width !== other.width || one.height !== other.height) return 1;
  let [figure, off] = [0, 0];
  one.pixels.forEach((pixel, i) => {
    if (pixel || other.pixels[i]) figure++;
    if (pixel !== other.pixels[i]) off++;
  });
  return off / figure;
}

for (const { scene, arm, goal, short: metres, seconds } of stopsShort.values()) note(scene, `the ${arm} stops ${Math.round(metres * 100)} cm short of ${goal}: let Carter go closer, or put the hand nearer`, seconds);

for (const { scene, speaker, thing, seconds, pictures } of behind.values()) {
  if (pictures >= COVERED * FRAMES_PER_SECOND) note(scene, `${speaker} speaks from behind "${thing}": move it, or let Carter stand elsewhere`, seconds);
}

// Whoever begins to talk stays the very same person.
const compared = new Set();
if (!wanted) for (const { things = {} } of Object.values(world.rooms)) for (const [name, thing] of Object.entries(things)) {
  for (const [still, talk] of mouthsOn(thing)) {
    const [one, other] = [still, talk].map((path) => art.get(path)?.frame?.(0));
    if (!one || !other || compared.has(still + talk)) continue;
    compared.add(still + talk);
    const off = changed(one, other);
    if (off > SAME_DRAWING) note('pictures of people', `${name} turns into another drawing on beginning to talk: ${Math.max(1, Math.round(off * 100))}% of ${talk} is not as in ${still}`);
  }
}

// What Carter only holds is a flat picture, as her hands are.
if (!wanted) for (const { things = {} } of Object.values(world.rooms)) for (const [name, { on, shape }] of Object.entries(things)) {
  if (things[on]?.shape === 'arm' && ['model', 'box'].includes(shape)) note('what Carter holds', `${name} is a 3D thing on her ${things[on].hand} hand: let it be a flat picture there, and 3D only where it lies or stands in the room`);
}

// What people say, as it is written.
for (const [id, { question }] of Object.entries(scenario.scenes)) {
  if (wanted && !wanted.includes(id)) continue;
  const verdicts = (question?.options ?? []).filter(({ reply }) => VERDICT.test(reply ?? ''));
  if (verdicts.length && verdicts.length < question.options.length) note(id, `only ${verdicts.length === 1 ? 'one reply begins' : 'some replies begin'} with a yes or a no, which can give the answer away: “${verdicts[0].reply}”`);
}
// a gesture that begins with the words is only there when they are half said, as the feed also shows two or three pictures late
for (const [id, scene] of Object.entries(scenario.scenes)) {
  if (wanted && !wanted.includes(id)) continue;
  for (const { together = [] } of allBeats({ scenes: { [id]: scene } })) {
    for (const { thing, pose } of together.filter(({ move }) => move === 'pose')) {
      const said = together.find(({ speaker }) => speaker === thing);
      if (said) note(id, `${thing} gets to "${pose}" about half a second after “${said.line}” shows: begin the pose 0.5 s before the words, in a "together" with what comes before them`);
    }
  }
}

if (!wanted) for (const { line } of allBeats(scenario)) if (line?.includes('...')) note('what people say', `three dots instead of “…”: “${line}”`);

let many = 0;
for (const [scene, list] of found) {
  many += list.size;
  if (!short) console.log(`\n${scene}`);
  for (const [what, seconds] of list) {
    const when = seconds === undefined ? '' : `${seconds.toFixed(1)} s`;
    console.log(short ? `${scene}: ${when && `${when}, `}${what}` : `   ${when && `${when}  `}${what}`);
  }
}
if (!short) console.log(`\n${many} things to look at in ${played.length} scenes of ${name}`);
