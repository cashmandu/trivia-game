// What someone's body does by itself: looking round eyes first, listening, and
// flinching. Apart from that people keep still: their outline only changes when
// they walk, take up a pose or get a fright. idle.js calls this once a frame.

import { toDegrees, toRadians, turnBetween } from './camera.js';
import { scatter } from './lens.js';

export const BREATH_IN = 0.17; // seconds from a line to its first word, with the mouth shut
export const HUSH = 0.8; // seconds after a line before their hands come down, in case they go on
const PUT = 9; // metres a second; faster than this is being put somewhere, not walking
const HEARING = 3.5; // metres
const EYES = 1 / 6; // seconds the eyes turn before the head does
const HEAD = 1 / 6; // seconds the head turns before the shoulders do
const HELD = 0.6; // seconds a head stays turned at least, even if there is nothing to see after all
const NEXT_SIDE = 60; // degrees a head on still shoulders turns at most
const FURTHEST_LOOK = 50; // degrees
const NOTICES = 2.6; // metres from the lens at which someone looks up at who is passing
const FORGETS = 4.5;
const FRIGHT = 11; // metres; further away nobody flinches
const RUSH = 3.8; // metres a second; people make way for someone faster than this
const BRUSH = 2.6; // metres from them at which they do
const DUCK = 0.05; // metres
const FLINCH = 0.06; // metres they lean away
const HORROR = 0.3; // how badly startled someone must be to throw their hands up
const GASP = 1.3; // seconds they stay up

/** A number of someone's own, from their name, so that a crowd never moves as one. */
export function seedOf(name) {
  let seed = 7;
  for (const letter of name) seed = (seed * 31 + letter.charCodeAt(0)) % 9973;
  return seed;
}

/** Is it a person, or an animal, rather than an object? */
export const isSomeone = ({ shape, idle, views, looks }) => shape === 'card' && Boolean(idle || views || looks.talk || looks.walk || looks.cross);

/** Can they take part in a conversation? */
const canTalk = ({ looks, views }) => Boolean(looks.talk) || Object.values(views ?? {}).some((side) => side?.looks?.talk);

const clamp = (value, most) => Math.max(-most, Math.min(most, value));

/** How badly someone is startled now, 0 to 1. */
function fright({ scare }, time) {
  const since = scare ? time - scare.at : -1;
  if (since < 0) return 0;
  return scare.power * (since < 0.12 ? since / 0.12 : Math.exp(-(since - 0.12) * 2.6));
}

/** Was someone badly startled, a moment ago? */
export const isFrightened = ({ scare }, time) => Boolean(scare) && scare.power > HORROR && time >= scare.at && time < scare.at + GASP;

/** How far someone flinches now, in metres: leaning away, and sunk at the knees. */
export function flinchOf(thing, time) {
  const afraid = fright(thing, time);
  return { lean: afraid ? afraid * FLINCH * thing.scare.away : 0, dip: afraid * DUCK };
}

/**
 * Someone says something. Whoever stands near and has a part in the
 * conversation looks at them until they have finished. seconds and at (where it
 * is said) are optional; without at nobody is there to look at.
 */
export function speak(stage, name, { seconds = 0, at }) {
  const { time } = stage;
  const speaker = stage.things.get(name);
  if (speaker) {
    speaker.saying = { since: time };
    speaker.clock = 0;
    speaker.looking = null;
  }
  if (!at) return;
  stage.linesSaid++;
  for (const thing of stage.things.values()) {
    if (thing === speaker || !isSomeone(thing) || !canTalk(thing) || !thing.visible || thing.idle === 'seated' || thing.walk.speed > 0) continue;
    if (Math.hypot(thing.at[0] - at[0], thing.at[2] - at[2]) > HEARING) continue;
    const own = (salt) => scatter(seedOf(thing.name) + stage.linesSaid * 7, salt);
    thing.looking = { at: speaker ? speaker.name : 'camera', from: time + 0.1 + own(2) * 0.45, until: time + seconds + own(3) * 0.8 };
  }
}

/** Someone, or a crocodile, comes rushing past. Whoever is in the way recoils. */
export function makeWay(stage, people) {
  for (const { walk, visible, at } of people) {
    if (visible && walk.speed > RUSH && walk.speed < PUT) startle(stage, at, 0.7, BRUSH);
  }
}

/** Something hits the floor, breaks or goes off. Everyone within reach, in metres, flinches, each a moment after the last. */
export function startle(stage, at, power = 1, reach = FRIGHT) {
  const right = [Math.cos(toRadians(stage.camera.yaw)), -Math.sin(toRadians(stage.camera.yaw))];
  for (const thing of stage.things.values()) {
    if (!isSomeone(thing) || !thing.visible || thing.walk.speed > 0) continue;
    if ((thing.piece ?? null) !== null) continue; // whoever acts in a take saw it coming
    const [east, north] = [thing.at[0] - at[0], thing.at[2] - at[2]];
    const far = Math.hypot(east, north);
    if (far > reach || (thing.scare && stage.time - thing.scare.at < 1.5)) continue;
    const own = scatter(seedOf(thing.name), 14);
    const since = stage.time + 0.04 + far * 0.015 + own * 0.16;
    thing.scare = { at: since, power: power * (1 - far / FRIGHT) * (0.7 + own * 0.3), away: east * right[0] + north * right[1] < 0 ? -1 : 1 };
    thing.looking = { at: [...at], from: since + 0.15, until: since + 1.6 + own * 1.8, whole: true };
  }
}

/** Where someone looks now that isn't straight ahead: a place, or null. */
function lookedAt(stage, thing) {
  const { looking } = thing;
  if (!looking || stage.time < looking.from) return null;
  if (stage.time > looking.until) return (thing.looking = null);
  if (looking.at === 'camera') return stage.camera.eye;
  if (typeof looking.at === 'string') return stage.things.get(looking.at)?.at ?? null;
  return looking.at;
}

/**
 * Turn someone's eyes to what they look at. Those with views turn that way too:
 * glance is how many degrees. Answers whether they look at anything.
 */
export function lookRound(stage, thing, facing = thing.yaw) {
  notice(stage, thing);
  const goal = lookedAt(stage, thing);
  thing.eyesTo = 0;
  if (!goal) return false;
  const [east, north] = [goal[0] - thing.at[0], goal[2] - thing.at[2]];
  if (thing.views) {
    const off = turnBetween(0, toDegrees(Math.atan2(east, north)) - (facing + 180), 1); // 0 faces south
    thing.glance = Math.abs(off) > 130 ? 0 : clamp(off, FURTHEST_LOOK);
    return true;
  }
  // Someone without views always faces the lens, so they only glance aside.
  const yaw = toRadians(stage.camera.yaw);
  const [across, away] = [east * Math.cos(yaw) - north * Math.sin(yaw), east * Math.sin(yaw) + north * Math.cos(yaw)];
  if (thing.looking.at !== 'camera' && Math.abs(across) > Math.abs(away) * 0.3) thing.eyesTo = Math.sign(across);
  return true;
}

/** Some people look up when whoever is on the feed walks close by, once. */
function notice(stage, thing) {
  if (!thing.views || thing.idle === 'seated') return;
  const { eye } = stage.camera;
  const far = Math.hypot(eye[0] - thing.at[0], eye[2] - thing.at[2]);
  if (far > FORGETS) thing.noticed = false;
  if (far > NOTICES || thing.noticed) return;
  thing.noticed = true;
  const own = scatter(seedOf(thing.name), 15);
  if (own < 0.3 && !thing.looking) thing.looking = { at: 'camera', from: stage.time + own * 0.4, until: stage.time + 1.3 + own * 2 };
}

/**
 * Turn someone to the side they want to show, the way people do: eyes, then
 * head, then the rest. If they only look round, the shoulders stay. An unseen
 * person turns at once.
 */
export function turnRound(thing, wanted, inSight, time) {
  const { shown, head } = thing;
  if (head && inSight && shown.round === wanted.round && time - thing.turning < EYES + HELD - 0.001) return;
  thing.head = null;
  if (!shown || !inSight || shown.round === wanted.round) {
    [thing.shown, thing.turning] = [wanted, null];
    return;
  }
  thing.turning ??= time;
  const since = time - thing.turning;
  thing.eyesTo = Math.sign(turnBetween(0, wanted.round - shown.round, 1));
  if (since >= EYES - 0.001) thing.head = wanted;
  const stays = thing.looking && !thing.looking.whole && thing.glance;
  if (since >= EYES + HEAD - 0.001 && !stays) [thing.shown, thing.turning, thing.head, thing.eyesTo] = [wanted, null, null, 0];
}

/**
 * Someone on a chair stays as they sit: which side of them shows depends only on
 * where they are seen from. If they look round, their head does it alone, and
 * stays turned as long as anyone's.
 */
export function turnHead(thing, side, wanted, inSight, time) {
  const { head } = thing;
  const between = (a, b) => Math.abs(turnBetween(0, a.round - b.round, 1)); // the back is the same from either side
  const stays = head && time - thing.turning < EYES + HELD - 0.001 && between(side, head) <= NEXT_SIDE;
  const to = stays ? head : wanted;
  [thing.shown, thing.head] = [side, null];
  if (!inSight || between(side, to) === 0) {
    thing.turning = null;
    return;
  }
  thing.turning ??= time;
  if (head && between(head, to) > 0) thing.turning = time - EYES; // turned on, or back a little
  thing.eyesTo = Math.sign(turnBetween(0, to.round - side.round, 1));
  if (time - thing.turning >= EYES - 0.001) thing.head = to;
}
