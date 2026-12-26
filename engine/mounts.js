// Parts that belong to something else: the wheels, doors and steering wheel of
// a car, a lamp on a desk. A part is a thing of its own, so any move can turn
// it, but its place is measured from what it is on, and it goes, turns, tips
// and disappears along with it. What is "with" another thing, such as the
// houses of a street, only comes and goes with it. Walls and floors can too.

import { toRadians } from './camera.js';
import { unswayed } from './ride.js';

const ON_THE_ROAD = ['wheel', 'front wheel']; // they do not lean along with what they are on

/** Tie every thing that is "on" or "with" another one to it. */
export function mount(things, defs) {
  const find = (name, how, other) => {
    if (!things.has(other)) throw new Error(`"${name}" is ${how} "${other}", which is not in the room`);
    return things.get(other);
  };
  for (const [name, { on, with: other, upright = 0 }] of Object.entries(defs)) {
    const thing = things.get(name);
    if (on) thing.mount = { by: find(name, 'on', on), at: [...thing.at], yaw: thing.yaw, upright };
    if (other) thing.with = find(name, 'with', other);
  }
}

/** Is it to be seen? It never is without what it is on or with. */
export const isShown = (thing) => thing.visible && (!thing.mount || isShown(thing.mount.by)) && (!thing.with || (isShown(thing.with) && (!thing.during || isIn(thing.with, thing.during))));

/** Does someone hold a pose, with the pictures on the way to it behind them? Their hands on a table are only there then. */
const isIn = ({ pose, change }, wanted) => pose === wanted && !change;

const SURFACES = ['floors', 'ceilings', 'walls', 'puddles'];
const changing = new WeakMap(); // by room: the things its walls and floors are with, and how it looks without some of them

/**
 * A room as it is now, without the walls and floors that are "with" something
 * hidden. The same ones are gone in many pictures in a row, and then this is
 * the very same room, so that nothing about it has to be worked out again.
 */
export function roomNow(room, things) {
  if (!changing.has(room)) {
    const others = SURFACES.flatMap((kind) => room[kind] ?? []).map((surface) => surface.with);
    changing.set(room, { others: [...new Set(others.filter(Boolean))], without: new Map() });
  }
  const { others, without } = changing.get(room);
  if (!others.length) return room;
  const gone = others.filter((name) => !things.has(name) || !isShown(things.get(name)));
  if (!gone.length) return room;
  const key = gone.join('\n');
  if (!without.has(key)) {
    const kept = SURFACES.filter((kind) => room[kind]).map((kind) => [kind, room[kind].filter((surface) => !gone.includes(surface.with))]);
    without.set(key, { ...room, ...Object.fromEntries(kept) });
  }
  return without.get(key);
}

/** Which way a thing faces, in degrees, everything it is on included. */
export const facingOf = (thing) => (thing.mount ? thing.mount.yaw + facingOf(thing.mount.by) : thing.yaw);

/** What the speedometer of a vehicle shows, for the vehicle or any part of it: kilometres an hour. */
export function speedometer(thing) {
  while (thing.mount) thing = thing.mount.by;
  return thing.speed * 3.6;
}

/**
 * How far a flat picture on something is turned like a wheel. `upright` is how
 * much it stays the right way up while that turns: a hand on a steering wheel.
 */
export const rollOf = (thing) => (thing.mount ? thing.roll + rollOf(thing.mount.by) * (1 - thing.mount.upright) : thing.roll);

/** Turn a point on a part into a point on what it is on. */
export function ontoCarrier({ part, mount: { by, at, yaw } }, [x, y, z]) {
  const [sin, cos] = [Math.sin(toRadians(yaw)), Math.cos(toRadians(yaw))];
  const point = [at[0] + x * cos + z * sin, at[1] + y, at[2] - x * sin + z * cos];
  return by.ride && !by.ride.hangs && ON_THE_ROAD.includes(part) ? unswayed(by.ride, point, by.size[1]) : point;
}
