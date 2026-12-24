// The small live portrait of the person on the feed: which picture of their
// face to show now. Without "faces" it is always their one "portrait".

import { FACES } from '../moves/face.js';

const BLINK_EVERY = 4; // seconds, one blink in each
const BLINK = 0.17; // seconds with the eyes shut

/** Every name "faces" can use. */
export const FACE_PICTURES = ['blink', 'talk', ...FACES.filter((face) => face !== 'calm')];

/** They blink in every stretch of four seconds, at a different moment in each. */
function isBlinking(time) {
  const stretch = Math.floor(time / BLINK_EVERY);
  const at = ((stretch * 0.618) % 1) * (BLINK_EVERY - BLINK);
  const now = time - stretch * BLINK_EVERY;
  return now >= at && now < at + BLINK;
}

/** Talking comes before a mood, and a mood before a blink. Any that are missing show the portrait. */
export function faceOf({ portrait, faces = {} }, { talking = false, face = 'calm', time = 0 }) {
  return (talking && faces.talk) || faces[face] || (face === 'calm' && isBlinking(time) && faces.blink) || portrait;
}
