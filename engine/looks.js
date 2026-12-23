// Which picture of a thing to show. A thing has one everyday picture, its
// "art", and can have others in "looks" for when it is doing something. Any
// that are missing fall back to the next best, and in the end to "art".

import { POSES } from '../moves/pose.js';
import { toDegrees, turnBetween } from './camera.js';

const WALKING = 0.2; // metres per second; slower than this is standing still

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

/** A look is a path, or { art, frames, framesPerSecond } for an animation. */
export const lookOf = (look) => (typeof look === 'string' ? { art: look } : look);

/**
 * The loaded art to draw a thing with now, or undefined if it has none.
 * mirrored: "cross" is drawn heading right and flipped to go left.
 * eye and time: where it is seen from and when, for people with "views" and
 * "gestures". Without them they show their front.
 */
export function artFor(thing, art, eye, time) {
  const { walk, pose, talking, looks, views } = thing;
  const view = eye ? viewOf(thing, eye, (name) => art.get(views[name])) : { name: 'front', mirrored: false };
  const wanted = [];
  if (walk.speed > WALKING) {
    if (walk.away > 0.6) wanted.push('leave');
    else if (Math.abs(walk.across) > 0.6) wanted.push('cross');
    wanted.push('walk');
  }
  wanted.push(pose);
  if (talking && view.name === 'front') wanted.push('talk'); // nobody sees a mouth from behind
  for (const name of wanted) {
    const picture = looks[name] && art.get(lookOf(looks[name]).art);
    if (picture) return { picture, mirrored: name === 'cross' && walk.across < 0 };
  }
  const usual = view.name === 'front' ? thing.art : views[view.name];
  return { picture: art.get(gesturing(thing, view.name, time)) ?? art.get(usual), mirrored: view.mirrored };
}
