// A street that never ends, for as long as somebody needs to drive on: while
// they talk, or while the player thinks. Part of a room is built of equal
// blocks. Whoever cruises along it is put back a block just in time, and all
// that "passes", such as the houses and the parked cars, goes back along with
// them. So nothing near them has changed. What is left behind comes round to
// the far end in front of them, and what belongs to a mix is something else by
// then, so the street doesn't repeat.
//
// Further on two things see to that. What stands "beyond" the end, such as a
// tower, comes along with whoever cruises, so that it is always as far away as
// when they are put back. And of what passes, nothing shows that is further away
// than the blocks reach just then: a new house comes in sight bit by bit, there
// where the street ends.
//
// The move "cruise" sets somebody off, and the next "drive" takes over from
// there. stage.js calls it once a frame.

import { toRadians } from './camera.js';
import { facingOf } from './mounts.js';

const STEERS = 1.5; // degrees a steering wheel goes to and fro on a straight road; no hand is ever quite still
const TAKING_UP = 40; // metres until it does all of that
const SWINGS = [23, 61]; // metres between two of these small corrections, of two kinds, so that they don't repeat

const DAWNS = 14; // metres; so far before the end for the eye, a lamp on the street shines in full
const smooth = (t) => t * t * (3 - 2 * t);
const NOWHERE = [0, 0, 0];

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
    if (cruises.ahead === null) continue;
    const { way } = wayAlong(stage.room.endless);
    stage.vista = { of: vehicle, ahead: cruises.ahead, onward: Math.sin(yaw) * way[0] + Math.cos(yaw) * way[1] > 0, kept: stage.vista?.kept ?? 0 };
    startOver(stage, vehicle, stage.vista.onward);
  }
  if (stage.vista) keepAway(stage);
}

/** How many metres are left between somebody and the end of the blocks that they are on the way to. */
function leftOf({ from, to }, { of, onward }) {
  const { way, length } = wayAlong({ from, to });
  const gone = (of.at[0] - from[0]) * way[0] + (of.at[2] - from[1]) * way[1];
  return onward ? length - gone : gone;
}

/** What stands beyond the blocks stays as far away as it is at the moment when somebody is put back. Once they drive on for good, they come to that place, and from there on it stands still. */
function keepAway(stage) {
  const { vista, room: { endless } } = stage;
  const was = keptBy(stage);
  vista.kept = Math.max(0, Math.min(endless.every, leftOf(endless, vista) - vista.ahead));
  const by = keptBy(stage).map((value, i) => value - was[i]);
  for (const thing of stage.things.values()) if (thing.beyond) put(thing, by);
  if (!vista.kept && !vista.of.cruises) stage.vista = null;
}

/** How far what stands beyond the blocks has come along for now, as [east, up, north]. */
export function keptBy({ vista, room }) {
  if (!vista?.kept) return NOWHERE;
  const { way } = wayAlong(room.endless);
  const metres = vista.onward ? -vista.kept : vista.kept;
  return [way[0] * metres, 0, way[1] * metres];
}

/**
 * Where the blocks end for the eye, or null if that is where they really end:
 * a place there and the way on from it, both as [east, north].
 */
export function endInSight({ vista, room }) {
  if (!vista?.kept) return null;
  const { from, to } = room.endless;
  const { way } = wayAlong(room.endless);
  const [end, metres] = vista.onward ? [to, -vista.kept] : [from, vista.kept];
  return { at: [end[0] + way[0] * metres, end[1] + way[1] * metres], on: vista.onward ? way : way.map((value) => -value) };
}

/** How much of its light a lamp on the street gives, 0 to 1, by where it is: none past the end for the eye, or what stands there would light up at once. Null if there is no such end now. */
export function dawning(stage) {
  const end = endInSight(stage);
  if (!end) return null;
  return ({ at, beyond }) => (beyond ? 1 : smooth(Math.max(0, Math.min(1, ((end.at[0] - at[0]) * end.on[0] + (end.at[1] - at[2]) * end.on[1]) / DAWNS))));
}

/** Degrees a steering wheel is turned after so many metres straight on. */
const steersAt = (gone) => STEERS * Math.min(1, gone / TAKING_UP) * SWINGS.reduce((sum, metres) => sum + Math.sin((gone / metres) * Math.PI * 2) / SWINGS.length, 0);

/** Put somebody back a block who gets too close to the end of them, with all that is around. */
function startOver(stage, vehicle, onward) {
  const { endless } = stage.room;
  const { way, length } = wayAlong(endless);
  if (leftOf(endless, stage.vista) >= vehicle.cruises.ahead) return;
  const along = (at) => (at[0] - endless.from[0]) * way[0] + (at[2] - endless.from[1]) * way[1];
  const back = onward ? -endless.every : endless.every;
  const step = (metres) => [way[0] * metres, 0, way[1] * metres];
  for (const thing of [...stage.things.values()]) {
    if (thing.passes) {
      const now = along(thing.at) + back;
      const round = now < 0 ? length : now >= length ? -length : 0; // it goes from one end to the other
      put(thing, step(back + round));
      if (round) stage.dealAgain(thing);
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
  const beyond = Object.entries(things).filter(([, thing]) => thing.beyond);
  if (!endless) return [...passing.map(([name]) => `the thing "${name}" passes`), ...beyond.map(([name]) => `the thing "${name}" is "beyond"`)].map((what) => `${what}, but the room has no "endless"`);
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
  for (const [name, { passes, on }] of beyond) if (passes || on) problems.push(`the thing "${name}" is "beyond", but ${passes ? 'passes too' : 'is on another thing, which takes it along anyway'}`);
  return problems;
}
