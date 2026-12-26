// The footsteps of the person on the feed, from recordings of a few steps each.

import { FOOTSTEP } from './pace.js';

const RECORDINGS = [16, 12, 10, 7, 6, 5, 2]; // steps in each
const FIRST = 0.25; // seconds into a walk until the first heel comes down
const LAST = 0.1; // and at least so long before its end the last one does

const fileOf = (steps) => `shared/sounds/heels-${steps}-steps.mp3`;

/** Every recording that a walk may need. */
export const heelsFiles = RECORDINGS.map(fileOf);

/** Which recordings to play for a walk from one second to another, each with the second it starts. */
export function heelsFor(from, until) {
  const start = from + FIRST;
  const steps = Math.floor((until - LAST - start) / FOOTSTEP) + 1;
  let taken = 0;
  return fewest(steps).map((some) => {
    const second = start + taken * FOOTSTEP;
    taken += some;
    return [second, fileOf(some)];
  });
}

/** As few recordings as add up to so many steps, or to one less if none do. The longest comes first. */
function fewest(steps) {
  if (steps < Math.min(...RECORDINGS)) return [];
  const best = [[]]; // for each number of steps
  for (let n = 1; n <= steps; n++) {
    const ways = RECORDINGS.filter((some) => best[n - some]).map((some) => [some, ...best[n - some]]);
    best[n] = ways.reduce((a, b) => (a && a.length <= b.length ? a : b), null);
  }
  return best[steps] ?? best[steps - 1];
}
