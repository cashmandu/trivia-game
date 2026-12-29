// How fast the person on the feed turns their head, and how that speeds up and
// slows down. There are two kinds. In a "lifelike" room they turn as real people
// do: off at once, slower towards the end, a hair too far and back. In any other
// room they turn evenly and take about twice as long.

import { smooth } from './ease.js';

const STEADY = {
  starting: 0.35, // seconds that starting and stopping add to a turn
  turning: 100, // degrees a second in a long turn
  hurry: 2, // times as fast in a hurry
  slowest: 2, // times the usual time for a turn, if there is a long way to do it in
  fastest: 160, // degrees a second a view may turn at any moment
  sharpest: 60, // and the most that may change by from one picture to the next
};

// Someone who looks round without any haste turns 90 degrees in half a second to
// three quarters, at 280 degrees a second in the middle of it (Anastasopoulos and
// others, "Fast gaze reorientations", 2015).
const LIFELIKE = {
  starting: 0.22,
  turning: 200,
  hurry: 1.4,
  slowest: 1.3,
  fastest: 360,
  sharpest: 200,
  ahead: (hurry) => (hurry ? 5 : 3), // metres along their way that they look as they go; so they go into a bend with one turn
  own: true, // whether it keeps to its own time: a slow stroll is no reason to turn it slowly
};

const ARRIVES = 0.85; // part of the time after which they have got there
const [FROM, BEYOND, MOST] = [0.55, 0.025, 1.2]; // when they start to go too far, by which part of the turn, and by how many degrees at most

/** How heads turn in a room: seconds(degrees, hurry), amount(t, degrees), which goes from 0 to 1, and when(amount), the t for that. */
export const headIn = ({ lifelike }) => (lifelike ? lively : steady);

const secondsFor = ({ starting, turning, hurry: faster }) => (degrees, hurry) => (degrees > 0.5 ? starting + degrees / turning : 0) / (hurry ? faster : 1);

const steady = {
  ...STEADY,
  seconds: secondsFor(STEADY),
  amount: (t) => smooth(t),
  when: (amount) => 0.5 - Math.sin(Math.asin(1 - 2 * amount) / 3),
};

const lively = {
  ...LIFELIKE,
  seconds: secondsFor(LIFELIKE),
  amount: (t, degrees) => turned(t) + (degrees > 0 ? Math.min(BEYOND, MOST / degrees) * tooFar(t) : 0),
  when: (amount) => {
    let [low, high] = [0, ARRIVES];
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) / 2;
      if (turned(middle) < amount) low = middle;
      else high = middle;
    }
    return high;
  },
};

/** Quickest after a third of the way there, and then slower and slower. */
function turned(t) {
  const left = 1 - Math.min(1, t / ARRIVES);
  return 1 - left ** 3 * (4 - 3 * left);
}

const tooFar = (t) => (t > FROM && t < 1 ? Math.sin((Math.PI * (t - FROM)) / (1 - FROM)) ** 2 : 0);

/**
 * How far a turn has got that is given a time of its own. A real head doesn't
 * get slower by that: it is there as soon as usual, and the eyes stay on what
 * they look at for the rest, wherever it goes. If they look at it already, that
 * is no turn and takes no time, but whatever it is may be about to move.
 */
export function turnIn(head, usual, seconds) {
  const takes = usual || head.starting;
  return head.own && seconds > takes ? (t, degrees) => head.amount(Math.min(1, (t * seconds) / takes), degrees) : head.amount;
}
