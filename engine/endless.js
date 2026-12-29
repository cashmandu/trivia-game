// A street that never ends, for as long as somebody needs to drive on: while
// they talk, or while the player thinks. Part of a room is built of equal
// blocks. Whoever cruises along it is put back a block just in time, and all
// that "passes", such as the houses and the parked cars, goes back along with
// them. So nothing that can be seen has changed, and the houses don't repeat.
// The move "cruise" sets somebody off, and the next "drive" takes over from
// there. stage.js calls it once a frame.

import { toRadians } from './camera.js';
import { facingOf } from './mounts.js';

const STEERS = 1.5; // degrees a steering wheel goes to and fro on a straight road; no hand is ever quite still
const TAKING_UP = 40; // metres until it does all of that
const SWINGS = [23, 61]; // metres between two of these small corrections, of two kinds, so that they don't repeat

const add = (at, [x, y, z]) => [at[0] + x, at[1] + y, at[2] + z];

/** The first thing that carries something, or that it is a part of. */
function rootOf(thing) {
  let root = thing;
  while (root.mount || root.carried) root = root.mount?.by ?? root.carried.by;
  return root;
}

/** Which way the blocks go on, as [east, north], and how many metres of them there are. */
function wayAlong({ from, to }) {
  const [east, north] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(east, north);
  return { way: [east / length, north / length], length };
}

/** Everything that cruises goes on by a slice of time. */
export function cruiseOn(stage, seconds) {
  for (const vehicle of stage.things.values()) {
    const { cruises } = vehicle;
    if (!cruises) continue;
    const yaw = toRadians(facingOf(vehicle) + 180); // things face south, and headings start at north
    const metres = cruises.speed * seconds;
    vehicle.at = add(vehicle.at, [Math.sin(yaw) * metres, 0, Math.cos(yaw) * metres]);
    cruises.gone += metres;
    for (const part of stage.things.values()) if (part.part === 'steering wheel' && part.mount?.by === vehicle) part.roll = steersAt(cruises.gone);
    if (cruises.ahead !== null) startOver(stage, vehicle, [Math.sin(yaw), Math.cos(yaw)]);
  }
}

/** Degrees a steering wheel is turned after so many metres straight on. */
const steersAt = (gone) => STEERS * Math.min(1, gone / TAKING_UP) * SWINGS.reduce((sum, metres) => sum + Math.sin((gone / metres) * Math.PI * 2) / SWINGS.length, 0);

/** Put somebody back a block who gets too close to the end of them, with all that is around. heads: the way they go. */
function startOver(stage, vehicle, heads) {
  const { endless } = stage.room;
  const { way, length } = wayAlong(endless);
  const along = (at) => (at[0] - endless.from[0]) * way[0] + (at[2] - endless.from[1]) * way[1];
  const onward = heads[0] * way[0] + heads[1] * way[1] > 0; // from the first block to the last, or the other way
  const left = onward ? length - along(vehicle.at) : along(vehicle.at);
  if (left >= vehicle.cruises.ahead) return;
  const back = onward ? -endless.every : endless.every;
  const step = (metres) => [way[0] * metres, 0, way[1] * metres];
  for (const thing of stage.things.values()) {
    if (thing.passes) {
      const now = along(thing.at) + back;
      put(thing, step(back + (now < 0 ? length : now >= length ? -length : 0)));
    } else if (rootOf(thing) === vehicle) put(thing, step(back));
  }
  const { camera } = stage;
  if (!camera.carried || rootOf(camera) !== vehicle) return;
  put(camera, step(back));
  for (const thing of stage.things.values()) if (thing.shape === 'arm') put(thing, step(back)); // or the next reach would have a whole block to go
}

/** Put something somewhere else, together with all it remembers about where it was, so that it doesn't notice. */
function put(thing, by) {
  thing.at = add(thing.at, by);
  if (thing.before) thing.before = add(thing.before, by);
  if (thing.ride?.was) thing.ride.was = add(thing.ride.was, by);
  if (thing.carried) thing.carried.at = add(thing.carried.at, by);
  if (thing.felt?.was) thing.felt.was = add(thing.felt.was, by);
  if (thing.felt?.light.at) thing.felt.light.at = add(thing.felt.light.at, by);
  if (thing.reach) for (const end of [thing.reach.from, thing.reach.to]) if (end.at && !end.on) end.at = add(end.at, by);
}

/** What is wrong with the endless part of a room, as a list of sentences. */
export function problemsWithEndless({ endless, things = {} }) {
  const passing = Object.entries(things).filter(([, { passes }]) => passes);
  if (!endless) return passing.map(([name]) => `the thing "${name}" passes, but the room has no "endless"`);
  const isPlace = (place) => Array.isArray(place) && place.length === 2 && place.every(Number.isFinite);
  const { from, to, every, ...more } = endless;
  const problems = Object.keys(more).map((key) => `"endless" has an unknown setting "${key}"; use from, to, every`);
  if (!isPlace(from) || !isPlace(to)) return [...problems, '"endless" needs "from" and "to", each [east, north]'];
  const { way, length } = wayAlong(endless);
  const blocks = length / every;
  if (!(every > 0) || Math.abs(blocks - Math.round(blocks)) > 1e-6 || blocks < 2) return [...problems, '"endless" needs "every" to be the metres of one block, and at least two whole blocks between "from" and "to"'];
  for (const [name, { at }] of passing) {
    const along = (at[0] - from[0]) * way[0] + (at.at(-1) - from[1]) * way[1];
    if (along < 0 || along >= length) problems.push(`the thing "${name}" passes, but stands outside the endless part`);
  }
  return problems;
}
