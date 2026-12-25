import { toDegrees, toRadians } from '../engine/camera.js';
import { between } from './ease.js';

const GRAVITY = 9.8;
const ROLLING = 0.55; // how much of the time it rolls along; the rest it spends going round on its rim
const SLOWS = 0.8; // how much of its speed is gone when it begins to
const CURLS = 300; // degrees it has turned aside by then, nearly all of them at the end
const LATE = 5; // how late that comes: 1 would be a circle
const LEANS = 38; // degrees it leans over by then
const FASTEST = 1080; // degrees a second it goes round at most; any quicker cannot be seen
const POINTS = 240;

export default {
  name: 'roll',
  about: 'Something round and flat rolls to a place on its edge, such as a hubcap, a coin or a plate. It slows down, leans over, and goes round and round on its rim, faster and lower, until it lies flat.',
  settings: {
    thing: { type: 'thing', required: true },
    to: { type: 'place', required: true, about: 'where it ends up' },
    left: { type: 'flag', about: 'true if it curls away to the left at the end instead of the right' },
    seconds: { type: 'seconds', default: 3 },
  },
  start(stage, { thing: name, to, left, seconds }) {
    const thing = stage.thing(name);
    thing.carried = null;
    const from = [...thing.at];
    const target = stage.place(to);
    const [radius, thick] = [thing.size[1] / 2, thing.size[2] ?? 0];
    const side = left ? -1 : 1;
    const { roll } = thing;
    const lean = (t) => LEANS * side * t ** 3;
    // It goes round beside where it stops rolling. So aim beside the place, by as much as it was off.
    let way = curl(from, target, side);
    let middle;
    for (let tries = 0, aim = target; tries < 5; tries++) {
      middle = offRim(way.points.at(-1), way.heading(1) - 90, lean(1), radius, -1);
      aim = aim.map((value, i) => value + target[i] - middle[i]);
      if (tries < 4) way = curl(from, aim, side);
    }
    const { points, heading, long } = way;
    // Going round on its rim: how far round it has got, for even steps of time.
    const wobbling = seconds * (1 - ROLLING);
    const round = [0];
    for (let i = 1; i <= POINTS; i++) {
      const flat = toRadians(Math.max(1, (90 - LEANS) * lying(i / POINTS)));
      const speed = Math.min(FASTEST, toDegrees(2 * Math.sqrt(GRAVITY / radius / Math.sin(flat)) * 0.7));
      round.push(round[i - 1] + (speed * wobbling) / POINTS);
    }
    const last = heading(1) - 90;
    return (t) => {
      if (t < ROLLING) {
        const passed = t / ROLLING;
        const gone = (passed * (1 - (SLOWS * passed) / 2)) / (1 - SLOWS / 2); // slower and slower
        thing.at = along(points, gone);
        thing.yaw = heading(gone) - 90; // its edge is along the way it goes
        thing.tip = lean(gone);
        thing.roll = roll - toDegrees((gone * long) / radius);
        return;
      }
      const passed = (t - ROLLING) / (1 - ROLLING);
      thing.yaw = last + side * between(round[Math.floor(passed * POINTS)], round[Math.min(POINTS, Math.floor(passed * POINTS) + 1)], (passed * POINTS) % 1);
      thing.tip = side * (90 - (90 - LEANS) * lying(passed));
      thing.at = offRim(middle, thing.yaw, thing.tip, radius, 1);
      thing.at[1] = middle[1] + (thick / 2) * Math.abs(Math.sin(toRadians(thing.tip)));
    };
  },
};

/** How much is left of how far it is off the ground as it goes round: it drops slowly at first and then all at once. */
const lying = (t) => (1 - t) ** 0.6;

/** From the middle of a round thing that leans to where it touches the ground, or back with a way of -1. */
function offRim([x, y, z], yaw, tip, radius, way) {
  const out = radius * Math.sin(toRadians(tip)) * way;
  return [x + out * Math.sin(toRadians(yaw)), y, z + out * Math.cos(toRadians(yaw))];
}

/** A way that is nearly straight and curls up at its end, as points from one place to another. */
function curl(from, to, side) {
  const turned = (t) => CURLS * side * t ** LATE;
  const points = [[0, 0]];
  for (let i = 1; i <= POINTS; i++) {
    const way = toRadians(turned((i - 0.5) / POINTS));
    points.push([points[i - 1][0] + Math.sin(way) / POINTS, points[i - 1][1] + Math.cos(way) / POINTS]);
  }
  // Turn and stretch it until it ends in the right place.
  const [endX, endZ] = points[POINTS];
  const [x, z] = [to[0] - from[0], to[2] - from[2]];
  const long = Math.hypot(x, z) / Math.hypot(endX, endZ);
  const first = toDegrees(Math.atan2(x, z) - Math.atan2(endX, endZ));
  const [sin, cos] = [Math.sin(toRadians(first)), Math.cos(toRadians(first))];
  return {
    long,
    heading: (t) => first + turned(t),
    points: points.map(([px, pz], i) => [from[0] + (px * cos + pz * sin) * long, between(from[1], to[1], i / POINTS), from[2] + (pz * cos - px * sin) * long]),
  };
}

function along(points, t) {
  const at = Math.min(1, Math.max(0, t)) * POINTS;
  const i = Math.min(POINTS - 1, Math.floor(at));
  return points[i].map((value, k) => between(value, points[i + 1][k], at - i));
}
