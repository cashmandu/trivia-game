// Small signs of life in people who just stand or sit about: they breathe, shift
// their weight, glance at each other and, now and then, make a gesture. Everyone
// keeps their own time, and their feet stay where they are.

import { CLEAR } from './surface.js';
import { project } from './camera.js';
import { scatter } from './lens.js';
import { changeOf, sideShown, viewOf } from './looks.js';
import { BREATH_IN, bodyOf, carryWeight, isSomeone, lookRound, makeWay, NECK, seedOf, settle, turnHead, turnRound } from './body.js';

const BREATH = 0.012; // metres the chest and head rise
const DEEP = 1 / 14; // how many of a seated person's breaths show; rows of heads bobbing at once look restless
const FEET = 0.08; // how much of someone's height never moves
const SEAT = 0.7; // the same on a chair: its back is part of their picture, so only what shows over it moves
const CHEST = 0.55; // what is above this rises with a breath
const SWAY = 0.022; // metres the body moves over one foot or the other
const LATE = 0.35; // seconds that long clothes swing behind
const GLANCE = 35; // degrees someone turns to look at the person beside them
const CALM = 4; // how many times longer someone on a chair looks the same way
const AT_ONCE = 2; // gestures in one room
const BETWEEN = [6, 14]; // seconds from one gesture to the next, shortest and longest
export const FIRST = 3; // seconds in a room before the first gesture
const REST = 40; // seconds before the same person makes another
const BLINK = 0.17; // seconds, two pictures
const OPEN = 4; // seconds from one blink to the next, more or less
const CLOSE = 2.2; // metres between people in one group
const NEAREST = 1.5; // metres; closer than this a gesture would be in the way
const FURTHEST = 14; // further than this nobody would notice it

/**
 * Where someone has got to in moving between places they rest in, -1 to 1.
 * They stay in each for `stay` seconds, and take `move` seconds to the next.
 */
function resting(seed, salt, time, stay, move) {
  const at = time / stay + scatter(seed, salt);
  const turn = Math.floor(at);
  const place = (n) => scatter(seed + n * 13, salt + 1) * 2 - 1;
  const t = Math.min(1, ((at - turn) * stay) / move);
  return place(turn - 1) + (place(turn) - place(turn - 1)) * t * t * (3 - 2 * t);
}

const isAtEase = (thing) => thing.idle && thing.visible && thing.held === null && thing.pose === 'stand' && !thing.talking && thing.walk.speed === 0;

/**
 * How someone's body moves now, in metres: chest and head raised, weight over
 * one foot or the other, and what body.js adds. still is how much of them, from
 * the ground up, stays put. late is where the weight was a moment ago, for
 * clothes that follow it. Null for things that aren't alive.
 */
export function lifeOf(thing, time) {
  if (!isSomeone(thing) || thing.held !== null) return null;
  const { ease } = thing.body; // someone who starts to speak doesn't snap upright
  const seed = seedOf(thing.name);
  const seated = thing.idle === 'seated';
  const breaths = time / (3.2 + scatter(seed, 1) * 1.4) + scatter(seed, 2);
  const shows = thing.idle && (!seated || scatter(seed + Math.floor(breaths) * 17, 9) < DEEP);
  const rise = shows ? BREATH * Math.max(0, Math.sin(breaths * Math.PI * 2)) * ease : 0;
  const stay = seated ? 18 + scatter(seed, 5) * 22 : 5 + scatter(seed, 5) * 6;
  const weight = (when) => (thing.idle ? SWAY * ease * resting(seed, 3, when, stay, 0.9) : 0);
  const body = bodyOf(thing, time);
  const [sway, late] = [weight(time), thing.loose ? weight(time - LATE) : 0];
  return { still: seated ? SEAT : FEET, chest: seated ? SEAT : CHEST, ...body, rise: rise + body.rise, sway, late, loose: thing.loose };
}

const within = (value) => Math.min(1, Math.max(0, value));
const FINE = 2; // rows worked out for each row of pixels, so that people close by move by less than one

/**
 * The paint for a picture of someone alive. Whole rows of pixels move, so every
 * colour stays as it was. small is the picture at its size on screen, and tall
 * is how many metres that is.
 */
export function alive(small, mirrored, { rise = 0, sway = 0, late = 0, loose, lean = 0, dip = 0, nod = 0, turn = 0, still, chest }, tall) {
  const { width, height, pixels } = small;
  const pixel = tall / height; // metres
  if (Math.max(...[rise, sway, late, lean, dip, nod, turn].map(Math.abs)) < pixel * 0.3) return null; // too far away to show
  const up = Math.max(0, Math.ceil(rise / pixel - 0.001)); // rows above the picture
  const count = (height + up) * FINE;
  const rows = new Float32Array(count).fill(-1); // which row of the picture each shows
  const over = new Float32Array(count); // how many pixels that has moved to the right
  let most = 0;
  for (let i = height * FINE - 1; i >= 0; i--) {
    const from = (i + 0.5) / FINE;
    const above = 1 - from / height; // 0 at the feet, 1 at the top of the head
    const bends = within((above - still) / (1 - still));
    const lift = (above > chest ? rise : 0) - dip * within((above - still) / 0.3) - (above > NECK ? nod : 0);
    const weight = within((above - still) / Math.min(0.4, 1 - still)) - 0.25 * Math.max(0, above - 0.6);
    const hem = loose ? (late - sway) * within((0.5 - above) / 0.35) * within((above - 0.02) / 0.03) : 0;
    const to = Math.floor((from - lift / pixel + up) * FINE);
    if (to < 0 || to >= count) continue;
    rows[to] = from;
    over[to] = (sway * weight + hem + lean * bends ** 1.3 + (above > NECK ? turn : 0)) / pixel;
    most = Math.max(most, Math.abs(over[to]));
  }
  // Rows that nothing moved to show the one below them.
  let first = 0;
  while (first < count && rows[first] < 0) first++;
  for (let i = count - 2; i > first; i--) if (rows[i] < 0) [rows[i], over[i]] = [rows[i + 1], over[i + 1]];
  const side = Math.ceil(most - 0.001);
  const paint = (u, v) => {
    const i = Math.min(count - 1, Math.max(0, Math.floor((v * height + up) * FINE)));
    if (rows[i] < 0) return CLEAR;
    const x = Math.floor(u * width - over[i] + 0.001);
    if (x < 0 || x >= width) return CLEAR;
    return pixels[Math.floor(rows[i]) * width + (mirrored ? width - 1 - x : x)];
  };
  return { paint, above: up / height, beside: side / width }; // how much more room it needs
}

/** Is any of someone in the picture? People in front of them don't count. */
function isInSight(thing, view) {
  const spot = thing.visible && project(view, thing.at);
  return Boolean(spot) && Math.abs(spot.x - view.centerX) < view.centerX + thing.size[0] * spot.scale;
}

/** Everyone blinks in their own time, never quite evenly. */
export function blinksAt(name, time) {
  const seed = seedOf(name);
  const at = time / OPEN + scatter(seed, 10);
  const turn = Math.floor(at);
  const since = (at - turn - scatter(seed + turn * 19, 11) * 0.7) * OPEN;
  return since >= 0 && since < BLINK;
}

/** Once a frame: who blinks, looks round or shifts their weight, which side of them shows, and whether someone starts or ends a gesture. */
export function liven(stage, seconds) {
  const { time, things } = stage;
  const people = [...things.values()].filter(isSomeone);
  makeWay(stage, people);
  lookAbout(stage, people);
  const view = stage.camera.view(320, 180);
  for (const thing of people) {
    if (thing.blink || thing.views) thing.blinking = blinksAt(thing.name, time);
    if (thing.views) showSide(thing, stage.camera.eye, isInSight(thing, view), time);
    carryWeight(thing, seconds, isAtEase(thing));
    // Moving pictures of someone run on a clock of their own: from the breath
    // before their first word, or else never quite together with anyone's.
    thing.clock = thing.talking && thing.saying ? Math.max(0, time - thing.saying.since - BREATH_IN) : time + scatter(seedOf(thing.name), 16) * 7;
    const changing = Boolean(thing.change);
    thing.change = changeOf(thing, time);
    if (changing && !thing.change) settle(thing);
  }
}

function showSide(thing, eye, inSight, time) {
  if (thing.idle !== 'seated') return turnRound(thing, sideShown(thing, eye, inSight), inSight, time);
  const side = sideShown({ ...thing, glance: 0 }, eye, inSight);
  turnHead(thing, side, sideShown({ ...thing, shown: side }, eye, inSight), inSight, time);
}

function lookAbout(stage, people) {
  const { camera, time } = stage;
  let busy = 0;
  const willing = [];
  for (const thing of people) {
    const looks = lookRound(stage, thing);
    if (!thing.idle) continue;
    const ease = isAtEase(thing);
    if (thing.gesture) {
      const { steps } = thing.gestures[thing.gesture.which];
      const over = time - thing.gesture.since >= steps.reduce((sum, [, seconds]) => sum + seconds, 0);
      if (over || !ease) thing.gesture = null;
      else busy++;
      continue; // no looking away in the middle of it
    }
    if (!ease) {
      if (!looks) thing.glance = 0; // eyes on whoever they speak to
      continue;
    }
    const seed = seedOf(thing.name);
    const aside = thing.views && !looks ? resting(seed, 6, time, (4 + scatter(seed, 8) * 6) * (thing.idle === 'seated' ? CALM : 1), 0.01) : 0;
    if (!looks) thing.glance = Math.abs(aside) > 0.6 ? Math.sign(aside) * GLANCE : 0;
    if (thing.gestures.length && time >= thing.restUntil) willing.push(thing);
  }
  joinIn(stage, people, willing);
  if (time < stage.nextGesture || busy >= AT_ONCE || !willing.length) return;
  stage.gestureCount++;
  const chance = (salt) => scatter(stage.gestureCount, salt);
  stage.nextGesture = time + BETWEEN[0] + chance(1) * (BETWEEN[1] - BETWEEN[0]);
  const view = camera.view(320, 180);
  const ready = willing.flatMap((thing) => {
    const spot = project(view, thing.at);
    const far = spot && 1 / spot.depth;
    if (!spot || spot.x < 0 || spot.x > 320 || far < NEAREST || far > FURTHEST) return [];
    const seen = (thing.shown ?? viewOf(thing, camera.eye)).name;
    const which = thing.gestures.flatMap((gesture, i) => (gesture.view === seen ? [i] : []));
    return which.length ? [{ thing, which }] : [];
  });
  if (!ready.length) return;
  const { thing, which } = ready[Math.floor(chance(2) * ready.length)];
  start(thing, which[Math.floor(chance(3) * which.length)], time);
}

function start(thing, which, time) {
  thing.gesture = { which, since: time };
  thing.restUntil = time + REST;
}

/** Laughing is catching: whoever stands close joins in, each a moment after the last. */
function joinIn(stage, people, willing) {
  const { time, camera } = stage;
  for (const thing of willing) {
    if (thing.gesture) continue;
    const laughter = people.find(
      (other) => other !== thing && other.gesture && other.gestures[other.gesture.which].laugh && !other.gesture.caught && Math.hypot(other.at[0] - thing.at[0], other.at[2] - thing.at[2]) < CLOSE,
    );
    if (!laughter || time - laughter.gesture.since < 0.25 + scatter(seedOf(thing.name), 17) * 0.6) continue;
    const seen = (thing.shown ?? viewOf(thing, camera.eye)).name;
    const which = thing.gestures.findIndex((gesture) => gesture.laugh && gesture.view === seen);
    if (which < 0) continue;
    start(thing, which, time);
    thing.gesture.caught = true; // it goes no further than that
  }
}
