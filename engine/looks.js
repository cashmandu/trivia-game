// Which picture of a thing to show. A thing has one everyday picture, its
// "art", and can have others in "looks" for when it is doing something. Any
// that are missing fall back to the next best, and in the end to "art".

import { speedOf } from '../moves/pace.js';
import { POSES } from '../moves/pose.js';
import { isFrightened } from './body.js';
import { toDegrees, turnBetween } from './camera.js';

const WALKING = 0.2; // metres per second; slower than this is standing still

const RUNNING = 2 / 3; // of how fast they hurry, well above a walk

const ONE_SIDE = 60; // degrees; a bigger step than this skips a side
const STEP = 1 / 12; // seconds each side shows while someone turns to set off
const ROUND = 7; // steps from one look over the shoulder to the next
const [LOOKS_BACK, LOOKS_AHEAD] = [2, 4.5]; // when in those it begins and ends

/** Every name "looks" can use. */
export const LOOKS = ['walk', 'approach', 'cross', 'run', 'lookBack', 'push', 'depart', 'leave', 'leap', 'pushAway', 'talk', 'startled', ...POSES.filter((pose) => pose !== 'stand')];

/** Every name "views" can use, and how far round from the front it is seen from. */
export const VIEWS = { quarter: 45, side: 90, quarterBack: 135, back: 180 };

/** Which way someone goes who shows one of these sides. */
const WAYS = { front: 'toward', quarter: 'approach', side: 'across', quarterBack: 'depart', back: 'away' };

/** And how far round from straight at the eye each way is, in degrees. Half way between two, one gives way to the next. */
const ROUTES = { toward: 0, approach: 45, across: 90, depart: 135, away: 180 };

/** The same for someone who pushes. They show their side from 30 to 140 degrees, because from ahead and behind nobody sees that they hold on. */
const PUSHING = { toward: 0, across: 60, away: 220 };

/** The ways that nobody shows without a look of that name. */
const SLANTWISE = ['approach', 'depart'];

/** Who can't be seen walking straight at the eye or away from it, but can slantwise, does that instead of gliding. */
const STRAIGHT = { toward: ['walk', 'approach'], away: ['leave', 'depart'] };

const KEEPS = 4; // degrees past half way for which someone keeps the side they show, or they would flip to and fro round a corner

/** The side each look for someone on the move is drawn from. The rest show the front. */
const SIDES = { approach: 'quarter', cross: 'side', run: 'side', lookBack: 'side', push: 'side', depart: 'quarterBack', leave: 'back', leap: 'back', pushAway: 'back' };

/** The looks that are drawn heading right, and flipped to go left. */
export const FLIPPED = Object.keys(SIDES).filter((look) => SIDES[look] !== 'back');

/**
 * Which way someone goes, as the eye sees it: "toward" it, "across" its view or
 * "away", and slantwise, "approach" and "depart", if they have a look for that.
 * degrees is the angle between their path and the line from them to the eye, 0
 * to 180, and last the way they went a moment ago.
 */
export function wayOf({ looks, pushing }, degrees, last) {
  const routes = pushing ? PUSHING : ROUTES;
  const off = (way) => Math.abs(degrees - routes[way]) - (way === last ? 2 * KEEPS : 0);
  const glides = (way) => !pushing && STRAIGHT[way] && !looks[STRAIGHT[way][0]] && looks[STRAIGHT[way][1]];
  return Object.keys(routes)
    .filter((way) => (!SLANTWISE.includes(way) || looks[way]) && !glides(way))
    .reduce((best, way) => (off(way) < off(best) ? way : best));
}

/** Which way someone faces, in degrees. Whoever faces the camera turns with it. */
export function headingOf({ facesCamera, yaw, at }, eye) {
  return facesCamera ? toDegrees(Math.atan2(eye[0] - at[0], eye[2] - at[2])) - 180 : yaw;
}

/**
 * The side of someone that faces the eye, as the name of a view or "front", and
 * whether to flip it. One that is missing falls back to the nearest there is.
 * Views are drawn heading right.
 */
export function viewOf(thing, eye, has = (name) => thing.views[name]) {
  const { at, views, glance = 0 } = thing;
  if (!views) return { name: 'front', mirrored: false };
  const bearing = toDegrees(Math.atan2(eye[0] - at[0], eye[2] - at[2]));
  const round = turnBetween(0, bearing - (headingOf(thing, eye) + glance + 180), 1); // 0 faces south
  let nearest = 'front';
  let least = Math.abs(round); // how badly the front fits
  for (const [name, degrees] of Object.entries(VIEWS)) {
    const off = Math.abs(Math.abs(round) - degrees);
    if (off < least && has(name)) [nearest, least] = [name, off];
  }
  return { name: nearest, mirrored: nearest !== 'front' && round < 0 };
}

/**
 * The side of someone to show now. Pictures of the sides between two others may
 * be missing, and then someone seen from further and further round would flip
 * from one to the other in a single picture. So as long as they are in sight
 * they keep the side they show, and only change to one next to it.
 */
export function sideShown(thing, eye, inSight) {
  const view = viewOf(thing, eye);
  const round = (VIEWS[view.name] ?? 0) * (view.mirrored ? -1 : 1);
  const { shown } = thing;
  if (shown && inSight && Math.abs(turnBetween(0, round - shown.round, 1)) > ONE_SIDE) return shown;
  return { ...view, round };
}

/** The look for the way someone is going now, or null while they stand. The next best are left to doing(). */
const goingAs = (thing, way) => (thing.walk.speed > WALKING || thing.pushing ? lookFor(thing, way) : null);

/** The same, and also for someone who is only just setting off. */
const headedAs = (thing) => goingAs(thing) ?? (thing.headed ? lookFor(thing) : null);

function lookFor(thing, way = thing.walk.way) {
  const { walk, looks, steps, leaping, pushing } = thing;
  if (SLANTWISE.includes(way)) return looks[way] ? way : lookFor(thing);
  if (way === 'away' && looks.leap && leaping) return 'leap';
  if (way === 'away' && looks.pushAway && pushing) return 'pushAway';
  if (way === 'away' && looks.leave) return 'leave';
  if (way === 'across' && looks.push && pushing) return 'push';
  if (way !== 'across' || !looks.cross) return 'walk';
  if (walk.speed < RUNNING * speedOf(thing, true)) return 'cross';
  const step = steps % ROUND;
  if (looks.lookBack && step >= LOOKS_BACK && step < LOOKS_AHEAD) return 'lookBack';
  return looks.run ? 'run' : 'cross';
}

/** How much ground a step of theirs covers now, in metres. A run can have longer ones. */
export const strideOf = (thing) => lookOf(thing.looks[goingAs(thing)])?.stride ?? thing.usualStride;

const FRONT = { name: 'front', mirrored: false, round: 0 };

/** The side that shows of someone who turns to where they go, and stands facing the camera or their own way. */
function wantedSide(thing, eye, time) {
  const going = headedAs(thing);
  const side = SIDES[going];
  if (side === 'back') return { name: 'back', mirrored: false, round: (thing.shown?.round || thing.walk.across) < 0 ? -180 : 180 };
  if (side) return { name: side, mirrored: thing.walk.across < 0, round: VIEWS[side] * (thing.walk.across < 0 ? -1 : 1) };
  const busy = thing.facesCamera && (thing.talking || thing.hushing || thing.pose !== 'stand' || isStartled(thing, time));
  if (going || busy) return FRONT;
  const view = viewOf(thing, eye);
  return { ...view, round: VIEWS[view.name] ? VIEWS[view.name] * (view.mirrored ? -1 : 1) : 0 };
}

/** The side next to the one that shows, on the way to another. Sides without a picture are left out. */
function nextSide({ views, shown }, wanted) {
  const way = Math.sign(wanted.round - shown.round);
  const between = Object.keys(VIEWS)
    .filter((name) => views[name])
    .flatMap((name) => [1, -1].map((hand) => ({ name, mirrored: hand < 0, round: VIEWS[name] * hand })));
  const onTheWay = [FRONT, ...between].filter(({ round }) => (round - shown.round) * way > 0 && (wanted.round - round) * way > 0);
  return onTheWay.sort((a, b) => (a.round - b.round) * way)[0] ?? wanted;
}

/** Is someone walking, or turning to set off or after they stopped? */
export const isUnderWay = (thing) => Boolean(headedAs(thing)) || thing.strides || thing.settingOff != null;

/**
 * Someone sets off to one side or away, or stops again.
 * They turn through every side there is a picture of, one each frame. If they
 * only look round where they stand, answers the side, for turnRound to turn to.
 */
export function setOff(thing, eye, inSight, time) {
  const wanted = wantedSide(thing, eye, time);
  if (Math.abs(thing.shown?.round) === 180 && thing.shown.round * wanted.round < 0) thing.shown.round *= -1; // the back is the same from either side
  const { shown } = thing;
  const going = headedAs(thing);
  const looksRound = !going && wanted.round !== 0 && Math.abs(shown?.round ?? 0) <= VIEWS.quarter;
  const back = wanted.round === 0 && (thing.head || Math.abs(shown?.round ?? 0) === VIEWS.quarter) && !thing.settingOff && thing.pose === 'stand' && !thing.talking && !thing.hushing && !going;
  if (looksRound || back) {
    thing.settingOff = null;
    return wanted;
  }
  const ahead = thing.head; // it had turned already, so the rest follows at once
  [thing.turning, thing.head] = [null, null];
  if (!shown || !inSight || shown.round === wanted.round) {
    [thing.shown, thing.settingOff, thing.strides] = [wanted, null, Boolean(goingAs(thing))];
    return null;
  }
  const unseen = shown.name !== 'front' && !thing.views[shown.name]; // there is no picture of them standing that way, so they can't wait like that
  if (thing.settingOff === null && !ahead && !unseen) thing.settingOff = time;
  else if (ahead || unseen || time - thing.settingOff > STEP * 0.9) {
    const next = nextSide(thing, wanted);
    if (going && !goingAs(thing) && next.name !== 'front' && !thing.views[next.name]) return null; // nobody can see them stand like that, so they wait for the first step
    thing.shown = next;
    thing.settingOff = thing.shown.round === wanted.round ? null : time;
  }
  return null;
}

/** Is someone throwing their hands up? Only whoever has a picture of that does. They let go of whatever pose they were in. */
const isStartled = (thing, time) => Boolean(thing.looks.startled) && !thing.talking && thing.walk.speed <= WALKING && isFrightened(thing, time);

/** The picture someone's gesture has got to, if it suits the side that shows. */
function gesturing({ gesture, gestures }, view, time) {
  if (!gesture || gestures[gesture.which].view !== view) return null;
  let left = time - gesture.since;
  for (const [path, seconds] of gestures[gesture.which].steps) {
    if (left < seconds) return path;
    left -= seconds;
  }
  return null;
}

/** A look is a path, or { art, frames, framesPerSecond or steps, talk, left } for an animation. */
export const lookOf = (look) => (typeof look === 'string' ? { art: look } : look);

/** Every picture of someone besides their everyday one, each as { art, frames, ... }. */
export function otherPictures({ looks = {}, views = {}, gestures = [], blink, limb, changes = [] }) {
  const sides = Object.values(views ?? {}).map(lookOf);
  const doing = [looks, ...sides.map((side) => side?.looks)].flatMap((some) => Object.values(some ?? {}).map(lookOf));
  const eyes = [blink, ...sides.map((side) => side?.blink)].filter(Boolean).map(lookOf);
  const mouths = doing.flatMap((look) => (look?.talk ? [lookOf(look.talk)] : []));
  const lefts = [...doing, ...sides].flatMap((look) => (look?.left ? [{ ...look, art: look.left }] : []));
  const held = gestures.flatMap(({ steps = [] }) => steps.map(([path]) => ({ art: path })));
  const bare = limb ? [{ art: limb }] : []; // of an arm
  return [...doing, ...lefts, ...mouths, ...sides, ...held, ...eyes, ...bare, ...changes.map(({ art, frames = 4 }) => ({ art, frames }))];
}

/** The side of someone that shows, with what they can do on that side. Without looks of its own, someone turns to the front to do something. */
const sideOf = ({ art, blink, views }, name) => (name === 'front' ? { art, blink } : (lookOf(views[name]) ?? { art }));

/** Does someone who turns to where they go still show another side than the one a look is drawn from? */
function isTurnedFrom(thing, look) {
  const { facesCamera, shown } = thing;
  return Boolean((facesCamera || isUnderWay(thing)) && shown) && shown.name !== (SIDES[look] ?? 'front');
}

/** On the way to another side they still head the way they did. */
const headsLeft = ({ shown, walk }, look) => (shown?.name === SIDES[look] ? shown.mirrored : walk.across < 0);

/** What someone is doing that has a picture of its own: the name of the look and the look itself, or undefined. */
function doing(thing, side, view, has, time) {
  const { pose, talking, hushing, looks } = thing;
  const turning = thing.settingOff != null;
  let going = goingAs(thing);
  if (turning && !(going && thing.strides)) return undefined; // first they turn
  if (turning) going = goingAs(thing, WAYS[view]); // on the move they stride on for as long as that side shows
  const wanted = [];
  if (going) wanted.push(going, ...(SIDES[going] === 'side' ? ['cross'] : []), 'walk');
  if (isStartled(thing, time)) wanted.push('startled');
  wanted.push(pose);
  if ((talking || hushing) && (view === 'front' || side.looks?.talk)) wanted.push('talk'); // nobody sees a mouth from behind
  for (const name of wanted) {
    const own = side.looks?.[name];
    const look = lookOf(own ?? looks[name]);
    const mouth = talking && name === pose && look?.talk && has(lookOf(look.talk).art) ? lookOf(look.talk) : null;
    if (!own && isTurnedFrom(thing, name)) return undefined; // the same, one picture before they start to
    if (mouth || (look && has(look.art))) return { name, own: Boolean(own), art: look.art, shows: (mouth ?? look).art, left: look.left };
  }
}

/** The picture of what someone is up to, leaving out mouths and eyes. */
function poseOf(thing, time) {
  const view = thing.shown?.name ?? 'front';
  const side = sideOf(thing, view);
  return doing(thing, side, view, () => true, time)?.art ?? gesturing(thing, view, time) ?? side.art;
}

const USUAL = 1 / 3; // seconds to change from one pose to another

/**
 * How far someone is in moving from one picture to another, if there are
 * pictures in between: { art, back, amount } or null. Asked once a frame.
 */
export function changeOf(thing, time) {
  const now = poseOf(thing, time);
  if (now !== thing.showing) {
    const found = thing.showing && thing.changes.find(({ from, to }) => (from === thing.showing && to === now) || (from === now && to === thing.showing));
    const seconds = thing.hurried ?? USUAL;
    thing.showing = now;
    thing.hurried = null;
    if (!found || seconds < 0.05) return null;
    return { art: found.art, frames: found.frames ?? 4, keeps: found.keeps ?? false, back: found.to !== now, since: time, seconds, amount: 0 };
  }
  const { change } = thing;
  if (!change) return null;
  const amount = (time - change.since) / change.seconds;
  return amount < 0.999 ? { ...change, amount } : null;
}

/** The picture in between that someone has got to. */
function between({ change }, art) {
  const strip = change && art.get(change.art);
  if (!strip) return null;
  const at = Math.floor(change.amount * change.frames + 0.01); // the clock's rounding must not hold a picture twice
  return { frame: () => strip.piece(change.back ? change.frames - 1 - at : at) };
}

/**
 * The loaded art to draw a thing with now, or undefined if it has none.
 * mirrored: sides, and looks such as "cross" and "run", are drawn heading right and flipped to go
 * left, unless they have a picture for the "left".
 * head: the side their head shows, if that has turned before the rest.
 * eyes: which way they look, -1 left and 1 right, if they only do that.
 * eye and time: where it is seen from and when, for people with "views" and
 * "gestures". Without them they show their front.
 */
export function artFor(thing, art, eye, time) {
  const { views, shown, strip, piece } = thing;
  const pieces = piece !== null && piece !== undefined && art.get(strip.art);
  if (pieces) return { picture: { frame: () => pieces.piece(piece) }, mirrored: false }; // in a take
  const has = (name) => art.get(lookOf(views[name])?.art);
  const kept = shown && (shown.name === 'front' || has(shown.name)) ? shown : null;
  const view = eye ? (kept ?? viewOf(thing, eye, has)) : { name: 'front', mirrored: false };
  const side = sideOf(thing, view.name);
  const now = doing(thing, side, view.name, (path) => art.get(path), time);
  const mirrored = now && !now.own ? FLIPPED.includes(now.name) && headsLeft(thing, now.name) : view.mirrored;
  const changing = eye && between(thing, art);
  if (changing) return { picture: changing, mirrored };
  const left = now && mirrored && !now.own && art.get(now.left);
  if (left) return { picture: left, mirrored: false };
  if (now) return { picture: art.get(now.shows), mirrored };
  const gesture = art.get(gesturing(thing, view.name, time));
  if (gesture) return { picture: gesture, mirrored };
  const shut = thing.blinking && side.blink && art.get(lookOf(side.blink).art);
  const turnedLeft = mirrored && art.get(side.left);
  const seen = turnedLeft ? { picture: turnedLeft, mirrored: false } : { picture: shut || art.get(side.art), mirrored };
  if (!eye || !seen.picture) return seen;
  const { head } = thing;
  const turned = head && art.get(sideOf(thing, head.name)?.art);
  if (turned) return { ...seen, head: { picture: turned, mirrored: head.mirrored } };
  return thing.eyesTo && view.name === 'front' && !shut ? { ...seen, eyes: thing.eyesTo } : seen;
}
