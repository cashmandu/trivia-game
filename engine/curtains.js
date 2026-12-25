// Curtains. A panel that "gathers" doesn't swing round like a door when it
// opens: its rings run along the rail and it is drawn aside into a bunch. Its
// folds are squeezed too narrow to see one by one by then, so they lie flat
// and share one colour, in a few wide pleats that catch the light instead.
// Nobody holds the hem, so that comes after, swings past and settles.

import { mix, pack } from './surface.js';

const GATHERED = 0.2; // part of its width it still takes up once it is drawn aside
const FLATTER = 0.3; // how deep its folds still are by then
const PLEAT = 0.13; // metres from one wide pleat of the bunch to the next
const PLEATED = 0.045; // metres they stand out, and lie back in between
const BULGE = 0.1; // metres the middle of the bunch stands out further than its edges
const SHADE = 0.5; // how much darker it is deep between two pleats than on top of them
const BUNCHES = [0.35, 0.9]; // how far it is open when its folds begin to go into the pleats, and when all have
const LOOSE = 1.4; // how the cloth hangs from the rail: 1 is straight down to the hem, more is steepest near the hem
const AIR = 0.35; // how soon the hem stops swinging: 0 is never, 1 is without swinging back at all
const GRAVITY = 9.8;
const STEP = 1 / 48; // seconds
const RESTING = 0.002; // metres
const AT_ONCE = 0.5; // opened by this much from one picture to the next, it was put there and not drawn

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Metres a curtain still covers. */
export const coverOf = ({ size: [width], open }) => width * (1 - open * (1 - GATHERED));

/** What a curtain covers, from its left edge as seen from its front. */
export function coveredBy(thing) {
  const [width] = thing.size;
  const cover = coverOf(thing);
  return thing.gathers === 'right' ? [width - cover, width] : [0, cover];
}

/** The hem goes after the rings, as anything does that hangs. */
export function sway(thing, seconds) {
  const { hem, size: [width, height] } = thing;
  const drawn = width - coverOf(thing); // metres the free edge has gone along the rail
  if (Math.abs(thing.open - hem.open) > AT_ONCE) Object.assign(hem, { drawn, speed: 0 });
  hem.open = thing.open;
  if (hem.drawn === drawn) return;
  const pull = (1.5 * GRAVITY) / height;
  for (let left = seconds; left > 1e-6; left -= STEP) {
    const step = Math.min(STEP, left);
    hem.speed += ((drawn - hem.drawn) * pull - 2 * AIR * Math.sqrt(pull) * hem.speed) * step;
    hem.drawn += hem.speed * step;
  }
  if (Math.abs(drawn - hem.drawn) < RESTING && Math.abs(hem.speed) < RESTING) Object.assign(hem, { drawn, speed: 0 });
}

/** How far forward the bunch stands at a place along a curtain, in metres, how fast that grows there, and how deep between two pleats that is, 0 to 1. */
function bunchAt(along, wide) {
  const pleats = Math.max(1, Math.round((wide * GATHERED) / PLEAT));
  const turn = 2 * Math.PI * pleats;
  return [
    BULGE * 4 * along * (1 - along) - PLEATED * Math.cos(turn * along),
    BULGE * 4 * (1 - 2 * along) + PLEATED * turn * Math.sin(turn * along),
    (1 + Math.cos(turn * along)) / 2,
  ];
}

/** The colour of each triangle, once all folds in front are the same and only the pleats still have shadows. */
function paintsOf({ corners, normals, places, paints }, side, wide, gathered) {
  const front = (face) => normals[corners[face * 3] * 3 + 2] < 0;
  const all = [0, 0, 0, 0];
  paints.forEach((paint, face) => {
    if (front(face)) [paint & 255, (paint >> 8) & 255, (paint >> 16) & 255, 1].forEach((value, i) => (all[i] += value));
  });
  const [red, green, blue] = all.map((value) => value / (all[3] || 1));
  return paints.map((paint, face) => {
    if (!front(face)) return paint;
    const along = [0, 1, 2].reduce((sum, i) => sum + side * places[corners[face * 3 + i] * 3], 0) / 3 + 0.5;
    const light = 1 - SHADE * bunchAt(along, wide)[2];
    return mix(paint, pack(red * light, green * light, blue * light), gathered);
  });
}

const hung = new Map(); // by the name of the curtain: how it hung last, which is how it mostly still does

/** The shape of a curtain as it hangs now. */
export function hanging(solid, thing) {
  if (!solid) return null; // not loaded yet
  const { name, open, hem, size: [width, , depth = 0], gathers } = thing;
  const lag = Math.abs(open - hem.open) > AT_ONCE ? 0 : width - coverOf(thing) - hem.drawn; // metres the hem is behind the rings
  if (!open && !lag) return solid;
  const last = hung.get(name);
  if (last && last.solid === solid && last.open === open && last.lag === lag) return last.shape;
  const side = gathers === 'right' ? -1 : 1;
  const [narrow, trailing] = [coverOf(thing) / width, lag / width];
  const gathered = smooth((open - BUNCHES[0]) / (BUNCHES[1] - BUNCHES[0]));
  const flat = 1 - gathered * (1 - FLATTER);
  const places = solid.places.slice();
  const normals = solid.normals.slice();
  for (let i = 0; i < places.length; i += 3) {
    const along = side * places[i] + 0.5;
    const across = narrow + trailing * (1 - places[i + 1]) ** LOOSE;
    const [forward, grows] = bunchAt(along, width);
    const slope = (-side * gathered * grows) / width; // the front is where z gets less
    places[i] = side * (along * across - 0.5);
    places[i + 2] = places[i + 2] * flat - (gathered * forward) / (depth || 1);
    const [x, y, z] = [(normals[i] * (1 - gathered) - slope * normals[i + 2]) / Math.max(across, 0.05), normals[i + 1], normals[i + 2]];
    const length = Math.hypot(x, y, z) || 1;
    normals[i] = x / length;
    normals[i + 1] = y / length;
    normals[i + 2] = z / length;
  }
  const shape = { ...solid, places, normals, paints: paintsOf(solid, side, width, gathered) };
  hung.set(name, { solid, open, lag, shape });
  return shape;
}
