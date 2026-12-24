// Which picture of a thing to show. A thing has one everyday picture, its
// "art", and can have others in "looks" for when it is doing something. Any
// that are missing fall back to the next best, and in the end to "art".

import { POSES } from '../moves/pose.js';
import { toDegrees, turnBetween } from './camera.js';

const WALKING = 0.2; // metres per second; slower than this is standing still

const ONE_SIDE = 60; // degrees; a bigger step than this skips a side

/** Every name "looks" can use. */
export const LOOKS = ['walk', 'cross', 'leave', 'talk', ...POSES.filter((pose) => pose !== 'stand')];

/** Every name "views" can use, and how far round from the front it is seen from. */
export const VIEWS = { quarter: 45, side: 90, quarterBack: 135, back: 180 };

/**
 * The side of someone that faces the eye, as the name of a view or "front", and
 * whether to flip it. One that is missing falls back to the nearest there is.
 * Views are drawn heading right.
 */
export function viewOf({ at, yaw, views, glance = 0 }, eye, has = (name) => views[name]) {
  if (!views) return { name: 'front', mirrored: false };
  const bearing = toDegrees(Math.atan2(eye[0] - at[0], eye[2] - at[2]));
  const round = turnBetween(0, bearing - (yaw + glance + 180), 1); // yaw 0 faces south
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
  const lefts = doing.flatMap((look) => (look?.left ? [{ ...look, art: look.left }] : []));
  const held = gestures.flatMap(({ steps = [] }) => steps.map(([path]) => ({ art: path })));
  const bare = limb ? [{ art: limb }] : []; // of an arm
  return [...doing, ...lefts, ...mouths, ...sides, ...held, ...eyes, ...bare, ...changes.map(({ art, frames = 4 }) => ({ art, frames }))];
}

/** The side of someone that shows, with what they can do on that side. Without looks of its own, someone turns to the front to do something. */
const sideOf = ({ art, blink, views }, name) => (name === 'front' ? { art, blink } : lookOf(views[name]));

/** What someone is doing that has a picture of its own: the name of the look and the look itself, or undefined. */
function doing({ walk, pose, talking, hushing, looks }, side, view, has) {
  const wanted = [];
  if (walk.speed > WALKING) {
    if (walk.way === 'away') wanted.push('leave');
    else if (walk.way === 'across') wanted.push('cross');
    wanted.push('walk');
  }
  wanted.push(pose);
  if ((talking || hushing) && (view === 'front' || side.looks?.talk)) wanted.push('talk'); // nobody sees a mouth from behind
  for (const name of wanted) {
    const own = side.looks?.[name];
    const look = lookOf(own ?? looks[name]);
    const mouth = talking && name === pose && look?.talk && has(lookOf(look.talk).art) ? lookOf(look.talk) : null;
    if (mouth || (look && has(look.art))) return { name, own: Boolean(own), art: look.art, shows: (mouth ?? look).art, left: look.left };
  }
}

/** The picture of what someone is up to, leaving out mouths and eyes. */
function poseOf(thing, time) {
  const view = thing.shown?.name ?? 'front';
  const side = sideOf(thing, view);
  return doing(thing, side, view, () => true)?.art ?? gesturing(thing, view, time) ?? side.art;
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
    return { art: found.art, frames: found.frames ?? 4, back: found.to !== now, since: time, seconds, amount: 0 };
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
 * mirrored: "cross" is drawn heading right and flipped to go left, unless it
 * has a picture for the "left".
 * head: the side their head shows, if that has turned before the rest.
 * eyes: which way they look, -1 left and 1 right, if they only do that.
 * eye and time: where it is seen from and when, for people with "views" and
 * "gestures". Without them they show their front.
 */
export function artFor(thing, art, eye, time) {
  const { views, shown } = thing;
  const has = (name) => art.get(lookOf(views[name])?.art);
  const kept = shown && (shown.name === 'front' || has(shown.name)) ? shown : null;
  const view = eye ? (kept ?? viewOf(thing, eye, has)) : { name: 'front', mirrored: false };
  const side = sideOf(thing, view.name);
  const now = doing(thing, side, view.name, (path) => art.get(path));
  const mirrored = now && !now.own ? now.name === 'cross' && thing.walk.across < 0 : view.mirrored;
  const changing = eye && between(thing, art);
  if (changing) return { picture: changing, mirrored };
  const left = now && mirrored && !now.own && art.get(now.left);
  if (left) return { picture: left, mirrored: false };
  if (now) return { picture: art.get(now.shows), mirrored };
  const gesture = art.get(gesturing(thing, view.name, time));
  if (gesture) return { picture: gesture, mirrored };
  const shut = thing.blinking && side.blink && art.get(lookOf(side.blink).art);
  const seen = { picture: shut || art.get(side.art), mirrored };
  if (!eye || !seen.picture) return seen;
  const { head } = thing;
  const turned = head && art.get(sideOf(thing, head.name)?.art);
  if (turned) return { ...seen, head: { picture: turned, mirrored: head.mirrored } };
  return thing.eyesTo && view.name === 'front' && !shut ? { ...seen, eyes: thing.eyesTo } : seen;
}
