// Which picture of a thing to show. A thing has one everyday picture, its
// "art", and can have others in "looks" for when it is doing something. Any
// that are missing fall back to the next best, and in the end to "art".

import { POSES } from '../moves/pose.js';

const WALKING = 0.2; // metres per second; slower than this is standing still

/** Every name "looks" can use. */
export const LOOKS = ['walk', 'cross', 'leave', 'talk', ...POSES.filter((pose) => pose !== 'stand')];

/** A look is a path, or { art, frames, framesPerSecond } for an animation. */
export const lookOf = (look) => (typeof look === 'string' ? { art: look } : look);

/**
 * The loaded art to draw a thing with now, or undefined if it has none.
 * mirrored: "cross" is drawn heading right and flipped to go left.
 */
export function artFor(thing, art) {
  const { walk, pose, talking, looks } = thing;
  const wanted = [];
  if (walk.speed > WALKING) {
    if (walk.away > 0.6) wanted.push('leave');
    else if (Math.abs(walk.across) > 0.6) wanted.push('cross');
    wanted.push('walk');
  }
  wanted.push(pose);
  if (talking) wanted.push('talk');
  for (const name of wanted) {
    const picture = looks[name] && art.get(lookOf(looks[name]).art);
    if (picture) return { picture, mirrored: name === 'cross' && walk.across < 0 };
  }
  return { picture: art.get(thing.art), mirrored: false };
}
