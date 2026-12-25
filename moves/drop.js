import { facingOf } from '../engine/mounts.js';
import { place } from '../engine/renderer.js';
import { between } from './ease.js';

const GRAVITY = 9.8;
const SOFTEST = 0.35; // metres a second; it doesn't bounce from less
const KEEPS = 0.55; // how much of its way along the ground is left at each bounce
const LANDS = { least: 2, most: 11, each: 2.2 }; // degrees it is still off when it hits the ground, more the faster it falls
const ROCKS = 0.55; // how much of that is left each time it rocks over
const ROCKING = 0.17; // seconds the first rock on the ground takes
const FLAT = 0.6; // degrees; less than this is lying still

export default {
  name: 'drop',
  about: 'A thing is let go of, or knocked off something. It falls with its own weight, bounces, rocks a little and lies still. What was on a hand or a shelf comes off it, still swinging the way it hung.',
  settings: {
    thing: { type: 'thing', required: true },
    to: { type: 'place', about: 'where its middle comes to lie, and how high the ground is there; straight down to the floor if left out' },
    lean: { type: 'number', default: 0, about: 'degrees it tips forward by the time it lies still: 90 is on its front, -90 on its back' },
    turn: { type: 'number', default: 0, about: 'degrees it turns round on the way, as seen from above' },
    up: { type: 'number', default: 0, about: 'metres it goes up first, when something throws it' },
    bounce: { type: 'number', default: 0.3, about: 'how much of its speed is left after it hits the ground: 0.1 for a sack, 0.3 for wood, 0.5 for a coin' },
    seconds: { type: 'seconds', about: 'leave out for how long it really takes; it hits the ground after 0.3 seconds from 45 cm, 0.45 from 1 m and 0.64 from 2 m' },
  },
  pace: (stage, settings) => plan(stage, settings).total,
  start(stage, settings) {
    const { total, legs, thing, from, target, ground, start, end, hits } = plan(stage, settings);
    letGo(stage.thing(settings.thing), stage.camera);
    const moving = stage.thing(settings.thing);
    let banged = false;
    return (t) => {
      const passed = t * total;
      const leg = legs.find(({ until }) => passed < until) ?? legs.at(-1);
      const share = Math.min(1, (passed - leg.since) / (leg.until - leg.since));
      const gone = between(leg.along[0], leg.along[1], share);
      const off = leg.rocks ? rocking(leg.off, share) : between(leg.off[0], leg.off[1], share);
      moving.tip = t < 1 ? end.tip + off : end.tip;
      moving.roll = between(start.roll, end.roll, leg.first ? share : 1);
      moving.yaw = between(start.yaw, end.yaw, gone);
      const air = leg.rocks ? 0 : Math.max(0, leg.high + leg.speed * (passed - leg.since) - (GRAVITY * (passed - leg.since) ** 2) / 2);
      const { lowest, middle } = shapeOf(moving, stage.camera);
      moving.at = [between(from[0], target[0], gone) - middle[0], ground + air - lowest, between(from[2], target[2], gone) - middle[2]];
      if (banged || passed < legs[0].until) return;
      banged = true;
      stage.ripple(moving.at, 1);
      stage.startle(moving.at, Math.min(1, hits / 6) * Math.min(1, 0.2 + thing.size[1]));
    };
  },
};

/** Work out the whole fall: through the air, a few bounces, and then rocking on the ground. */
function plan(stage, { thing: name, to, lean, turn, up, bounce }) {
  const thing = letGo({ ...stage.thing(name) }, stage.camera);
  const { lowest, middle } = shapeOf(thing, stage.camera);
  const from = thing.at.map((value, i) => value + middle[i]);
  const target = to ? stage.place(to) : [from[0], stage.groundUnder(from) ?? 0, from[2]];
  const ground = target[1];
  const start = { tip: thing.tip, roll: thing.roll, yaw: thing.yaw };
  const before = stage.thing(name);
  const end = { tip: before.tip + lean, roll: before.roll, yaw: thing.yaw + turn };

  let high = Math.max(0, thing.at[1] + lowest - ground);
  let speed = Math.sqrt(2 * GRAVITY * up);
  const hits = Math.sqrt(speed * speed + 2 * GRAVITY * high);
  const way = Math.sign(end.tip - start.tip) || 1;
  let off = [start.tip - end.tip, -way * Math.min(LANDS.most, LANDS.least + hits * LANDS.each) * (hits > SOFTEST ? 1 : 0)];
  const legs = [];
  let [since, pace] = [0, 1];
  // Through the air, over and over, lower each time.
  for (let land = hits; legs.length === 0 || land > SOFTEST; ) {
    const seconds = Math.max(0.01, (speed + land) / GRAVITY);
    legs.push({ first: legs.length === 0, since, until: since + seconds, high, speed, off, far: seconds * pace });
    since += seconds;
    pace *= KEEPS;
    high = 0;
    land *= bounce;
    speed = land;
    off = [off[1], -off[1] * ROCKS];
  }
  // And then it rocks from one edge to the other.
  for (let long = ROCKING; Math.abs(off[0]) > FLAT; long *= Math.sqrt(ROCKS)) {
    legs.push({ rocks: true, since, until: since + long, off, far: 0 });
    since += long;
    off = [off[1], -off[1] * ROCKS];
  }
  const all = legs.reduce((sum, { far }) => sum + far, 0);
  let gone = 0;
  for (const leg of legs) leg.along = [gone / all, (gone += leg.far) / all];
  return { total: since, legs, thing, from, target, ground, start, end, hits };
}

/** Take a thing off what holds it, where it is now. If it was swinging, it stays the way it hung. */
function letGo(thing, camera) {
  const middle = [0, thing.size[1] / 2, 0];
  const before = place(thing, middle, camera);
  thing.carried = null;
  thing.yaw = facingOf(thing);
  thing.mount = null;
  if (thing.ride?.kind === 'dangles') {
    thing.tip -= thing.ride.pitch;
    thing.roll -= thing.ride.roll;
    thing.ride = null;
  }
  const after = place(thing, middle, camera);
  thing.at = thing.at.map((value, i) => value + before[i] - after[i]);
  return thing;
}

/** From one edge over to the other: faster until it is flat, and then up on the other side, slower and slower. */
const rocking = ([from, to], t) => (t < 0.5 ? from * (1 - 4 * t * t) : to * (1 - 4 * (1 - t) ** 2));

/** The lowest point and the middle of a thing as it is turned now, measured from its base. */
function shapeOf(thing, camera) {
  const alone = { ...thing, at: [0, 0, 0], mount: null, ride: null };
  const [x, high, z] = [thing.size[0] / 2, thing.size[1], (thing.size[2] ?? 0) / 2];
  let lowest = Infinity;
  for (const right of [-x, x]) for (const up of [0, high]) for (const back of [-z, z]) lowest = Math.min(lowest, place(alone, [right, up, back], camera)[1]);
  return { lowest, middle: place(alone, [0, high / 2, 0], camera) };
}
