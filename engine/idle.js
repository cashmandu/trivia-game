// Small signs of life in people who just stand or sit about: they breathe, shift
// their weight, glance at each other and, now and then, make a gesture. Everyone
// keeps their own time, and their feet stay where they are.

import { CLEAR } from './surface.js';
import { project } from './camera.js';
import { scatter } from './lens.js';
import { sideShown, viewOf } from './looks.js';

const BREATH = 0.012; // metres the chest and head rise
const DEEP = 1 / 14; // how many of a seated person's breaths show; rows of heads bobbing at once look restless
const FEET = 0.08; // how much of someone's height never moves
const SEAT = 0.7; // the same on a chair: its back is part of their picture, so only what shows over it moves
const CHEST = 0.55; // what is above this rises with a breath
const SWAY = 0.022; // metres the body moves over one foot or the other
const GLANCE = 35; // degrees someone turns to look at the person beside them
const AT_ONCE = 2; // gestures in one room
const BETWEEN = [6, 14]; // seconds from one gesture to the next, shortest and longest
export const FIRST = 3; // seconds in a room before the first gesture
const REST = 40; // seconds before the same person makes another
const BLINK = 0.17; // seconds, two pictures
const OPEN = 4; // seconds from one blink to the next, more or less
const NEAREST = 1.5; // metres; closer than this a gesture would be in the way
const FURTHEST = 14; // further than this nobody would notice it

/** A number of someone's own, from their name, so that a crowd never moves as one. */
function seedOf(name) {
  let seed = 7;
  for (const letter of name) seed = (seed * 31 + letter.charCodeAt(0)) % 9973;
  return seed;
}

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

/** How far someone's chest has risen and their weight has shifted, in metres, and how much of them, from the ground up, stays put. */
export function lifeOf(thing, time) {
  if (!isAtEase(thing)) return null;
  const seed = seedOf(thing.name);
  const seated = thing.idle === 'seated';
  const breaths = time / (3.2 + scatter(seed, 1) * 1.4) + scatter(seed, 2);
  const shows = !seated || scatter(seed + Math.floor(breaths) * 17, 9) < DEEP;
  const rise = shows ? BREATH * Math.max(0, Math.sin(breaths * Math.PI * 2)) : 0;
  const stay = seated ? 18 + scatter(seed, 5) * 22 : 5 + scatter(seed, 5) * 6;
  return { still: seated ? SEAT : FEET, chest: seated ? SEAT : CHEST, rise, sway: SWAY * resting(seed, 3, time, stay, 0.9) };
}

/**
 * The paint for a picture of someone alive. Whole rows of pixels move by whole
 * pixels, so it stays as crisp as it was. small is the picture at its size on
 * screen, and tall is how many metres that is.
 */
export function alive(small, mirrored, { rise, sway, still, chest }, tall) {
  const { width, height, pixels } = small;
  const up = Math.round((rise * height) / tall);
  const shift = (sway * height) / tall;
  if (!up && Math.abs(shift) < 0.5) return null; // too far away to show
  const rows = Array.from({ length: height + up }, (_, i) => {
    const above = 1 - (i - up + 0.5) / height; // 0 at the feet, 1 at the top of the head
    const over = Math.min(1, Math.max(0, (above - still) / Math.min(0.4, 1 - still))) - 0.25 * Math.max(0, above - 0.6);
    return { from: above > chest ? i : i - up, over: Math.round(shift * over) };
  });
  const side = Math.ceil(Math.abs(shift));
  const paint = (u, v) => {
    const row = rows[Math.min(rows.length - 1, Math.max(0, Math.floor(v * height) + up))];
    const x = Math.floor(u * width) - row.over;
    if (x < 0 || x >= width || row.from < 0 || row.from >= height) return CLEAR;
    return pixels[row.from * width + (mirrored ? width - 1 - x : x)];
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

/** Once a frame: who blinks or glances aside, which side of them shows, and whether someone starts or ends a gesture. */
export function liven(stage) {
  lookAbout(stage);
  for (const thing of stage.things.values()) if (thing.blink || thing.views) thing.blinking = blinksAt(thing.name, stage.time);
  const view = stage.camera.view(320, 180);
  for (const thing of stage.things.values()) if (thing.views) thing.shown = sideShown(thing, stage.camera.eye, isInSight(thing, view));
}

function lookAbout(stage) {
  const { things, camera, time } = stage;
  let busy = 0;
  const willing = [];
  for (const thing of things.values()) {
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
      thing.glance = 0; // eyes on whoever they speak to
      continue;
    }
    const seed = seedOf(thing.name);
    const aside = thing.views ? resting(seed, 6, time, 4 + scatter(seed, 8) * 6, 0.01) : 0;
    thing.glance = Math.abs(aside) > 0.6 ? Math.sign(aside) * GLANCE : 0;
    if (thing.gestures.length && time >= thing.restUntil) willing.push(thing);
  }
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
  thing.gesture = { which: which[Math.floor(chance(3) * which.length)], since: time };
  thing.restUntil = time + REST;
}
