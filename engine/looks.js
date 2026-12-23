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
 * The picture of someone standing still that fits where the eye is. A view
 * that is missing falls back to the nearest one there is. Views are drawn
 * heading right, and flipped for the other side.
 */
function viewFrom(eye, { at, yaw, views }, art) {
  const bearing = toDegrees(Math.atan2(eye[0] - at[0], eye[2] - at[2]));
  const round = turnBetween(0, bearing - (yaw + 180), 1); // yaw 0 faces south
  let nearest = null;
  let least = Math.abs(round); // how badly the front fits
  for (const [name, degrees] of Object.entries(VIEWS)) {
    const picture = views[name] && art.get(views[name]);
    const off = Math.abs(Math.abs(round) - degrees);
    if (picture && off < least) [nearest, least] = [picture, off];
  }
  return nearest && { picture: nearest, mirrored: round < 0 };
}

/** A look is a path, or { art, frames, framesPerSecond } for an animation. */
export const lookOf = (look) => (typeof look === 'string' ? { art: look } : look);

/**
 * The loaded art to draw a thing with now, or undefined if it has none.
 * mirrored: "cross" is drawn heading right and flipped to go left.
 * eye: where it is seen from, for things with "views".
 */
export function artFor(thing, art, eye) {
  const { walk, pose, talking, looks, views } = thing;
  const view = views && eye ? viewFrom(eye, thing, art) : null;
  const wanted = [];
  if (walk.speed > WALKING) {
    if (walk.away > 0.6) wanted.push('leave');
    else if (Math.abs(walk.across) > 0.6) wanted.push('cross');
    wanted.push('walk');
  }
  wanted.push(pose);
  if (talking && !view) wanted.push('talk'); // nobody sees a mouth from behind
  for (const name of wanted) {
    const picture = looks[name] && art.get(lookOf(looks[name]).art);
    if (picture) return { picture, mirrored: name === 'cross' && walk.across < 0 };
  }
  return view ?? { picture: art.get(thing.art), mirrored: false };
}
