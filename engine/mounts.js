// Parts that belong to something else: the wheels, doors and steering wheel of
// a car, a lamp on a desk. A part is a thing of its own, so any move can turn
// it, but its place is measured from what it is on, and it goes, turns, tips
// and disappears along with it.

import { toRadians } from './camera.js';
import { unswayed } from './ride.js';

const ON_THE_ROAD = ['wheel', 'front wheel']; // they do not lean along with what they are on

/** Tie every thing that is "on" another one to it. */
export function mount(things, defs) {
  for (const [name, { on, upright = 0 }] of Object.entries(defs)) {
    if (!on) continue;
    const thing = things.get(name);
    const by = things.get(on);
    if (!by) throw new Error(`"${name}" is on "${on}", which is not in the room`);
    thing.mount = { by, at: [...thing.at], yaw: thing.yaw, upright };
  }
}

/** Is it to be seen? A part never is without what it is on. */
export const isShown = (thing) => thing.visible && (!thing.mount || isShown(thing.mount.by));

/** Which way a thing faces, in degrees, everything it is on included. */
export const facingOf = (thing) => (thing.mount ? thing.mount.yaw + facingOf(thing.mount.by) : thing.yaw);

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
