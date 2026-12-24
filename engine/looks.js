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

/** A look is a path, or { art, frames, framesPerSecond or steps, talk } for an animation. */
export const lookOf = (look) => (typeof look === 'string' ? { art: look } : look);

/** Every picture of someone besides their everyday one, each as { art, frames, ... }. */
export function otherPictures({ looks = {}, views = {}, gestures = [], blink, limb }) {
  const sides = Object.values(views ?? {}).map(lookOf);
  const doing = [looks, ...sides.map((side) => side?.looks)].flatMap((some) => Object.values(some ?? {}).map(lookOf));
  const eyes = [blink, ...sides.map((side) => side?.blink)].filter(Boolean).map(lookOf);
  const mouths = doing.flatMap((look) => (look?.talk ? [lookOf(look.talk)] : []));
  const held = gestures.flatMap(({ steps = [] }) => steps.map(([path]) => ({ art: path })));
  const bare = limb ? [{ art: limb }] : []; // of an arm
  return [...doing, ...mouths, ...sides, ...held, ...eyes, ...bare];
}

/**
 * The loaded art to draw a thing with now, or undefined if it has none.
 * mirrored: "cross" is drawn heading right and flipped to go left.
 * eye and time: where it is seen from and when, for people with "views" and
 * "gestures". Without them they show their front.
 */
export function artFor(thing, art, eye, time) {
  const { walk, pose, talking, looks, views } = thing;
  const has = (name) => art.get(lookOf(views[name])?.art);
  const { shown } = thing;
  const kept = shown && (shown.name === 'front' || has(shown.name)) ? shown : null;
  const view = eye ? (kept ?? viewOf(thing, eye, has)) : { name: 'front', mirrored: false };
  // The side that shows, with what they can do on that side. Without looks of
  // its own, someone turns to the front to do something.
  const side = view.name === 'front' ? { art: thing.art, blink: thing.blink } : lookOf(views[view.name]);
  const wanted = [];
  if (walk.speed > WALKING) {
    if (walk.away > 0.6) wanted.push('leave');
    else if (Math.abs(walk.across) > 0.6) wanted.push('cross');
    wanted.push('walk');
  }
  wanted.push(pose);
  if (talking && (view.name === 'front' || side.looks?.talk)) wanted.push('talk'); // nobody sees a mouth from behind
  for (const name of wanted) {
    const here = side.looks?.[name];
    const look = lookOf(here ?? looks[name]);
    const speaking = talking && name === pose && look?.talk && art.get(lookOf(look.talk).art);
    const picture = speaking || (look && art.get(look.art));
    if (picture) return { picture, mirrored: here ? view.mirrored : name === 'cross' && walk.across < 0 };
  }
  const shut = thing.blinking && side.blink && art.get(lookOf(side.blink).art);
  return { picture: art.get(gesturing(thing, view.name, time)) ?? (shut || art.get(side.art)), mirrored: view.mirrored };
}
