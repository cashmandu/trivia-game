// How someone's body carries their movement: leaning into a walk and settling
// after it, nodding, looking round eyes first, listening, and flinching. None
// of it needs pictures of its own. idle.js calls this once a frame, and the
// renderer bends their picture to match.

import { toDegrees, toRadians, turnBetween } from './camera.js';
import { scatter } from './lens.js';

const SPRING = 90; // how hard a body pulls itself upright again
const DAMPING = 9; // how soon it is still; less than critical, so it swings past once
const LEAN = 0.03; // metres the head goes for each metre a second gained in a second
const FURTHEST_LEAN = 0.09;
const SINK = 0.02; // metres the knees give at the hardest start or stop
const PUT = 9; // metres a second; faster than this is being put somewhere, not walking
const SETTLE = 0.16; // metres a second the body drops at the end of a gesture
export const BREATH_IN = 0.17; // seconds of breath before the first word
const BREATH = 0.014; // metres the chest rises with it
const NOD = 0.026; // metres the head drops
const [DOWN, UP] = [0.15, 0.35]; // seconds a nod takes
const APART = 0.55; // seconds between nods, at least
const HEARING = 3.5; // metres
const OVERHEARS = 0.25; // how many of those who aren't in the conversation look round
const EYES = 0.17; // seconds the eyes turn before the head does
const HEAD = 0.25; // seconds the head turns before the shoulders do
const FURTHEST_LOOK = 50; // degrees
const NOTICES = 2.6; // metres from the lens at which someone looks up at who is passing
const FORGETS = 4.5;
const FRIGHT = 11; // metres; further away nobody flinches
const RUSH = 3.8; // metres a second; people make way for someone faster than this
const BRUSH = 2.6; // metres from them at which they do
const DUCK = 0.08; // metres
const FLINCH = 0.09; // metres they lean away
const SHAKE = 0.012; // metres a laughing chest goes up and down
export const NECK = 0.865; // how far up someone their head begins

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

export const newBody = () => ({ lean: 0, leaning: 0, dip: 0, dipping: 0, turn: 0, ease: 1, across: 0 });

const clamp = (value, most) => Math.max(-most, Math.min(most, value));

/** One step of something on a spring: where it is and how fast it goes. */
function spring(at, speed, goal, seconds) {
  const parts = 4;
  for (let i = 0; i < parts; i++) {
    speed += ((goal - at) * SPRING - speed * DAMPING) * (seconds / parts);
    at += speed * (seconds / parts);
  }
  return [at, speed];
}

/** Move everyone's weight on by a frame. */
export function carryWeight(thing, seconds, atEase) {
  const { body, walk } = thing;
  const across = walk.speed > PUT ? 0 : walk.speed * walk.across;
  const push = Math.abs(across - body.across) > PUT ? 0 : (across - body.across) / seconds;
  body.across = across;
  [body.lean, body.leaning] = spring(body.lean, body.leaning, clamp(push * LEAN, FURTHEST_LEAN), seconds);
  [body.dip, body.dipping] = spring(body.dip, body.dipping, SINK * Math.min(1, Math.abs(push) / 8), seconds);
  body.ease += clamp((atEase ? 1 : 0) - body.ease, seconds * 2.5);
  body.turn += clamp(thing.eyesTo * (thing.head || thing.views ? 0 : 1) - body.turn, seconds * 6);
}

/** Their arms have just stopped moving, and the rest of them follows. */
export const settle = (thing) => (thing.body.dipping += SETTLE);

/** How far into a nod someone is, 0 to 1. */
function nodding(nods, time) {
  let most = 0;
  for (const at of nods) {
    const since = time - at;
    if (since <= 0 || since >= DOWN + UP) continue;
    most = Math.max(most, since < DOWN ? Math.sin((since / DOWN) * (Math.PI / 2)) : 0.5 + 0.5 * Math.cos(((since - DOWN) / UP) * Math.PI));
  }
  return most;
}

/** How badly someone is startled now, 0 to 1. */
function fright({ scare }, time) {
  const since = scare ? time - scare.at : -1;
  if (since < 0) return 0;
  return scare.power * (since < 0.12 ? since / 0.12 : Math.exp(-(since - 0.12) * 2.6));
}

/** What someone's body is doing now, in metres: leaning over, sunk at the knees, chest raised, head dropped and head to one side. */
export function bodyOf(thing, time) {
  const { body, saying, nods } = thing;
  const afraid = fright(thing, time);
  const breath = saying ? time - saying.since : -1;
  const laughing = isLaughing(thing) ? Math.abs(Math.sin(time * 11 + seedOf(thing.name))) * SHAKE : 0;
  return {
    lean: body.lean + (afraid ? afraid * FLINCH * thing.scare.away : 0),
    dip: Math.max(0, body.dip) + afraid * DUCK,
    rise: (breath >= 0 && breath < 0.6 ? BREATH * Math.sin((breath / 0.6) * Math.PI) : 0) + laughing,
    nod: NOD * nodding(nods, time),
    turn: body.turn * 0.012,
  };
}

const isLaughing = ({ gesture, gestures, pose, looks }) => Boolean(gesture ? gestures[gesture.which].laugh : looks[pose]?.laugh);

/** When someone nods while they say a line: on the long and the loud words, and on the last of a sentence. */
export function stresses(line, seconds) {
  const words = line.split(/\s+/).filter(Boolean);
  const all = words.reduce((sum, word) => sum + word.length + 1, 0);
  const found = [];
  let gone = 0;
  for (const word of words) {
    const at = (gone / all) * seconds;
    gone += word.length + 1;
    const letters = word.replace(/[^\p{L}]/gu, '');
    const loud = letters.length > 2 && letters === letters.toUpperCase();
    if ((loud || letters.length > 5 || /[.!?…]\W*$/.test(word)) && at - (found.at(-1) ?? -APART) >= APART) found.push(at);
  }
  return found;
}

/**
 * Someone says something. They nod on the words that matter, and whoever stands
 * near looks at them, and nods if they are in the conversation. line, seconds
 * and at (where it is said) are optional; without at nobody is there to look at.
 */
export function speak(stage, name, { line = '', seconds = 0, at }) {
  const { time } = stage;
  const speaker = stage.things.get(name);
  if (speaker) {
    speaker.saying = { since: time };
    speaker.clock = 0;
    speaker.nods = stresses(line, seconds).map((when) => time + BREATH_IN + when);
    speaker.looking = null;
  }
  if (!at) return;
  stage.linesSaid++;
  for (const thing of stage.things.values()) {
    if (thing === speaker || !isSomeone(thing) || !thing.visible || thing.idle === 'seated' || thing.walk.speed > 0) continue;
    if (Math.hypot(thing.at[0] - at[0], thing.at[2] - at[2]) > HEARING) continue;
    const own = (salt) => scatter(seedOf(thing.name) + stage.linesSaid * 7, salt);
    const takesPart = canTalk(thing);
    if (!takesPart && own(1) > OVERHEARS) continue;
    thing.looking = { at: speaker ? speaker.name : 'camera', from: time + 0.1 + own(2) * 0.45, until: time + seconds + own(3) * 0.8 };
    if (takesPart && seconds > 1 && own(4) < 0.7) thing.nods = [time + seconds * (0.5 + own(5) * 0.45)];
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
export function lookRound(stage, thing) {
  notice(stage, thing);
  const goal = lookedAt(stage, thing);
  thing.eyesTo = 0;
  if (!goal) return false;
  const [east, north] = [goal[0] - thing.at[0], goal[2] - thing.at[2]];
  if (thing.views) {
    const off = turnBetween(0, toDegrees(Math.atan2(east, north)) - (thing.yaw + 180), 1); // yaw 0 faces south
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
  if (own < 0.6 && !thing.looking) thing.looking = { at: 'camera', from: stage.time + own * 0.4, until: stage.time + 1.3 + own * 2 };
}

/**
 * Turn someone to the side they want to show, the way people do: eyes, then
 * head, then the rest. If they only look round, the shoulders stay. An unseen
 * person turns at once.
 */
export function turnRound(thing, wanted, inSight, time) {
  const { shown } = thing;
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
 * where they are seen from. If they look round, their head does it alone.
 */
export function turnHead(thing, side, wanted, inSight, time) {
  [thing.shown, thing.head] = [side, null];
  if (!inSight || side.round === wanted.round) {
    thing.turning = null;
    return;
  }
  thing.turning ??= time;
  thing.eyesTo = Math.sign(turnBetween(0, wanted.round - side.round, 1));
  if (time - thing.turning >= EYES - 0.001) thing.head = wanted;
}
