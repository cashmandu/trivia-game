// Something solid that breaks: which part of it each piece is, and how the
// pieces fly, bounce off boxes and the floor, and come to rest.

import { seedOf } from './body.js';
import { toRadians } from './camera.js';
import { scatter } from './lens.js';

const GRAVITY = 9.8; // metres a second, gained each second
const BOUNCE = 0.3; // how much of its speed a piece keeps when it bounces
const GRIP = 0.55; // how much of its speed along the ground it keeps then
const RESTING = 0.4; // metres a second; slower than this after a bounce, it stays put
const DRAG = 3.5; // share of its speed that water takes away each second
const RIGHTS = 12; // how strongly water turns something flat that lies on it
const STEADIES = 4; // share of its turning that this takes away each second, so that it rocks once or twice and lies still
const DRIFTS = 170; // degrees a second at most that something turns to one side or the other on hitting water, until that slows it down
const STEPS = 6; // for each frame, so that nothing flies through a table between two
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** The middle of each piece: spread evenly over an egg that fills the thing, then nudged about. Across and deep -0.5 to 0.5, up 0 to 1. */
export function middles(count) {
  if (count === 1) return [[0, 0.5, 0]]; // it only came loose
  return Array.from({ length: count }, (_, i) => {
    const up = 1 - (2 * (i + 0.5)) / count;
    const round = GOLDEN * i + (scatter(i, 11) - 0.5) * 0.9;
    const wide = Math.sqrt(1 - up * up);
    const out = 0.3 + scatter(i, 12) * 0.12;
    return [Math.cos(round) * wide * out, 0.5 + up * 0.4 + (scatter(i, 13) - 0.5) * 0.08, Math.sin(round) * wide * out];
  });
}

/** Turn a point some degrees round a line through 0. */
export function turned([x, y, z], [ax, ay, az], degrees) {
  const [sin, cos] = [Math.sin(toRadians(degrees)), Math.cos(toRadians(degrees))];
  const along = (x * ax + y * ay + z * az) * (1 - cos);
  return [x * cos + (ay * z - az * y) * sin + ax * along, y * cos + (az * x - ax * z) * sin + ay * along, z * cos + (ax * y - ay * x) * sin + az * along];
}

/**
 * How something that came loose whole, such as a plank, comes to lie on water:
 * the line it turns round, and how far. A panel that stood upright, such as a
 * railing, ends up on its side, and anything else the way it lay before. Each
 * drifts round to a side of its own. Null for what doesn't do that.
 */
function flatOnWater({ name, floats, size: [, height, deep = 0], yaw = 0 }, count, axis) {
  if (floats !== 'flat' || count > 1) return null;
  const stood = deep < height / 3;
  return { axis: stood ? [Math.cos(toRadians(yaw)), 0, -Math.sin(toRadians(yaw))] : axis, level: stood ? 90 : 0, drift: (scatter(seedOf(name), 19) - 0.5) * 2 * DRIFTS };
}

/**
 * Pieces of a thing, as things of their own. centre(point) is where a point on
 * the thing is in the room, `from` is where it was struck, and `along` is how
 * fast it was going, all in metres.
 */
export function piecesOf(thing, { count, centre, from, along, speed }) {
  const around = Math.cbrt((thing.size[0] * thing.size[1] * (thing.size[2] ?? thing.size[0])) / count) / 2;
  return middles(count).map((middle, index) => {
    const at = centre(middle);
    const away = at.map((value, i) => value - from[i]);
    const far = Math.hypot(...away) || 1;
    const push = speed * (0.5 + scatter(index, 14));
    const axis = [15, 16, 17].map((salt) => scatter(index, salt) - 0.5);
    const long = Math.hypot(...axis) || 1;
    return {
      ...thing,
      name: `${thing.name} piece ${index + 1}`,
      shape: 'model',
      visible: true,
      light: null,
      carried: null,
      spin: 0,
      at,
      velocity: null,
      before: [...at],
      shard: {
        index,
        count,
        middle,
        around, // metres from its middle to the outside
        axis: axis.map((value) => value / long),
        angle: 0,
        turning: (scatter(index, 18) - 0.5) * 900, // degrees a second
        ...flatOnWater(thing, count, axis.map((value) => value / long)),
        velocity: away.map((value, i) => (value / far) * push + along[i]),
        resting: false,
        within: [], // names of what it was already inside, such as the room's vaults, which cannot stop it
      },
    };
  });
}

/**
 * Move every loose piece on. boxes: the space each solid thing takes up, by
 * name. ground(at) and water(at) are how high the floor and the surface of any
 * water are there.
 */
export function flyOn(pieces, boxes, seconds, { ground = () => 0, water = () => null } = {}) {
  const step = seconds / STEPS;
  for (const piece of pieces) {
    const { at, shard, floats } = piece;
    const [floor, surface] = [ground(at), water(at)];
    for (let i = 0; i < STEPS && !shard.resting; i++) {
      const under = surface === null ? 0 : Math.min(1, Math.max(0, (surface + shard.around * 0.5 - at[1]) / shard.around));
      shard.velocity[1] -= GRAVITY * step * (1 - under * (floats ? 2 : 0.8));
      if (under) {
        const slowed = 1 - Math.min(1, under * DRAG * step);
        for (let k = 0; k < 3; k++) shard.velocity[k] *= slowed;
        shard.turning *= slowed;
        if (shard.level !== undefined) {
          const off = shard.level - shard.angle;
          shard.turning += (off - 360 * Math.round(off / 360)) * RIGHTS * under * step;
          shard.turning *= 1 - STEADIES * under * step;
          const aside = shard.drift * under * step;
          piece.yaw += aside;
          shard.axis = turned(shard.axis, [0, 1, 0], aside);
          shard.drift *= slowed;
        }
      }
      for (let k = 0; k < 3; k++) at[k] += shard.velocity[k] * step;
      shard.angle += shard.turning * step;
      const low = floor + shard.around * 0.6; // it lies on a flat side
      if (at[1] < low) hit(at, shard, 1, low);
      for (const box of boxes) if (!shard.within.includes(box.name)) bump(at, shard, box, shard.around * 0.6);
    }
  }
}

/** It ran into something flat that is square to one direction. */
function hit(at, shard, k, stop) {
  at[k] = stop;
  const { velocity } = shard;
  velocity[k] *= -BOUNCE;
  for (let i = 0; i < 3; i++) if (i !== k) velocity[i] *= GRIP;
  shard.turning *= GRIP;
  if (k === 1 && Math.hypot(...velocity) < RESTING) shard.resting = true;
}

function bump(at, shard, { low, high }, room) {
  let nearest = Infinity; // the way out that is shortest
  let way = null;
  for (let k = 0; k < 3; k++) {
    const [under, over] = [at[k] - (low[k] - room), high[k] + room - at[k]];
    if (under <= 0 || over <= 0) return; // it is not in there
    if (under < nearest) [nearest, way] = [under, [k, low[k] - room]];
    if (over < nearest) [nearest, way] = [over, [k, high[k] + room]];
  }
  const [k, stop] = way;
  const into = stop < (low[k] + high[k]) / 2 ? 1 : -1;
  if (shard.velocity[k] * into > 0) hit(at, shard, k, stop);
  else at[k] = stop;
}

/** The space a thing standing square in the room takes up, as its lowest and highest corners. */
export function spaceOf({ name, at, size, yaw }) {
  const aside = Math.abs(Math.sin(toRadians(yaw))) > 0.7;
  const [width, deep] = aside ? [size[2] ?? 0, size[0]] : [size[0], size[2] ?? 0];
  return {
    name,
    low: [at[0] - width / 2, at[1], at[2] - deep / 2],
    high: [at[0] + width / 2, at[1] + size[1], at[2] + deep / 2],
  };
}

/** Is a point in there? */
export const isWithin = (at, { low, high }) => at.every((value, k) => value > low[k] && value < high[k]);
