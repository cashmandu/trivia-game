// Plans the places in "via" for a "drive", so that the driver turns the wheel
// one way and back, once, the way people do. Places picked by hand nearly
// always cut a corner or overshoot it, and then the wheel first swings the
// wrong way.
//
//   node workshop/tools/bend.mjs <from> <corner> <to> <before>
//   node workshop/tools/bend.mjs <from> <to> [<start> <end>]
//
// The first is for a corner: where the car comes from, where the two streets
// cross, where it goes, and how many metres before the corner it begins to
// turn. The second is for changing lanes, or pulling in at the curb, along the
// longer way of the two: it goes aside from the start to the end, in metres
// after <from> along that way. Places are east,north without a space:
//
//   node workshop/tools/bend.mjs 54.4,14 54.4,-8.4 38,-8.4 13.4
//   node workshop/tools/bend.mjs 38,-8.4 3.4,-5.65 2 33.6
//
// Prints the "via" to copy and how far the wheel turns. More than an eighth of
// a turn is a lot on an open road, and a third of a turn is right for a street corner.

import { bendThrough } from '../../moves/bend.js';

const AXLES = 3.4; // metres between the axles of a car
const STEERING = 6; // as in moves/drive.js
const EASES = 0.35; // of a corner, in which the wheel goes round, and again as much in which it comes back
const POINTS = 6; // how many pieces a bend is cut into
const FINE = 4000; // steps in which it is worked out

const words = process.argv.slice(2);
const places = words.filter((word) => word.includes(',')).map((word) => word.split(',').map(Number));
const metres = words.filter((word) => !word.includes(',')).map(Number);
const tidy = (value) => Math.round(value * 100) / 100;
const less = (a, b) => [a[0] - b[0], a[1] - b[1]];
const along = (from, way, far, aside = 0) => [from[0] + way[0] * far + way[1] * aside, from[1] + way[1] * far - way[0] * aside]; // aside is to the right
const unit = ([x, z]) => [x / Math.hypot(x, z), z / Math.hypot(x, z)];

/** Through a corner: the wheel goes round, stays there and comes back. */
function corner(from, at, to, before) {
  const [comes, goes] = [unit(less(at, from)), unit(less(to, at))];
  const right = comes[1] * goes[0] - comes[0] * goes[1];
  const turn = Math.atan2(right, comes[0] * goes[0] + comes[1] * goes[1]);
  let [heading, ahead, aside] = [0, 0, 0];
  const track = [];
  for (let i = 0; i < FINE; i++) {
    const share = (i + 0.5) / FINE;
    heading += (turn * Math.min(1, share / EASES, (1 - share) / EASES)) / (1 - EASES) / FINE;
    ahead += Math.cos(heading) / FINE;
    aside += Math.sin(heading) / FINE;
    track.push([ahead, aside]);
  }
  const scale = before / (ahead - aside / Math.tan(turn)); // so that it ends on the second street
  const starts = along(at, comes, -before);
  const via = [along(starts, comes, -4), starts];
  for (let i = 1; i <= POINTS; i++) via.push(along(starts, comes, ...track[Math.round((i / POINTS) * FINE) - 1].map((value) => value * scale)));
  return { via, sets: comes, ends: goes };
}

/** From one lane into another beside it. */
function aside(from, to, start, end) {
  const way = less(to, from);
  const straight = Math.abs(way[0]) > Math.abs(way[1]) ? [Math.sign(way[0]), 0] : [0, Math.sign(way[1])];
  const [length, off] = [way[0] * straight[0] + way[1] * straight[1], way[0] * straight[1] - way[1] * straight[0]];
  const [first, last] = [start ?? length * 0.05, end ?? length * 0.95];
  const eased = (t) => t ** 3 * (10 - 15 * t + 6 * t * t);
  const via = Array.from({ length: POINTS }, (_, i) => i / (POINTS - 1)).map((t) => along(from, straight, first + (last - first) * t, off * eased(t)));
  return { via, sets: straight, ends: straight };
}

if (places.length < 2 || places.length > 3 || (places.length === 3 && !(metres[0] > 0))) throw new Error('Usage: node workshop/tools/bend.mjs <from> <corner> <to> <metres before the corner>, or <from> <to> [<start> <end>], each place as east,north');
const [from, to] = [places[0], places.at(-1)];
const { via, sets, ends } = places.length === 3 ? corner(...places, metres[0]) : aside(from, to, ...metres);
const heading = ([x, z]) => (Math.atan2(x, z) * 180) / Math.PI;
const round = via.map((place) => place.map(tidy));
const road = bendThrough([from, ...round, to].map(([x, z]) => [x, 0, z]), heading(sets), heading(ends));
let [right, left] = [0, 0];
for (let s = 0; s <= road.length; s += 0.1) {
  const wheel = ((Math.atan(AXLES * road.curve(s)) * 180) / Math.PI) * STEERING;
  [right, left] = [Math.max(right, wheel), Math.min(left, wheel)];
}
console.log(`"via":${JSON.stringify(round)},"to":${JSON.stringify(to)}`);
console.log(`${road.length.toFixed(1)} metres. The steering wheel turns up to ${Math.round(right)} degrees to the right and ${Math.round(-left)} to the left.`);
