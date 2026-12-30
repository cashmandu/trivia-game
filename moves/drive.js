import { toDegrees, toRadians, turnBetween } from '../engine/camera.js';
import { facingOf } from '../engine/mounts.js';
import { between, journey, smooth } from './ease.js';
import { bendThrough } from './bend.js';
import { tempo } from './tempo.js';

export const VEHICLE_PARTS = ['wheel', 'front wheel', 'steering wheel', 'needle'];

const SPEED = 7; // metres a second in town
const BRAKING = 2; // metres a second lost each second, and gained when pulling away
const FIRMLY = 3.5; // the same for someone who was told how fast to go: the brakes of a driver who knows the car, not of one who panics
const LONGEST_RAMP = 0.8; // most of a drive that goes on braking
const STEERING = 6; // degrees the steering wheel turns for each degree of the front wheels; less than in a real car, so nobody has to let go of it
const TAKING_HOLD = 0.6; // seconds until the wheel has caught up with the first bend
const NEEDLE = 7; // degrees the needle of a dial turns for each metre a second
const FULL = 200; // and the furthest it goes
const DIAL = 270; // degrees from one end of a dial to the other, for a needle that says how fast the far end is
const REVS = 90; // degrees the needle of a rev counter climbs from where it idles until the car changes gear
const CHANGING = 2.5; // kilometres an hour it gains or loses while it changes gear
const INSTANT = 0.01; // part of a drive over which its speed is measured
const WHEELBASE = 0.6; // the front wheels to the back ones, for a vehicle without wheels of its own, out of its length
const CLIMBS = 4.5; // metres of road, at the end, over which it goes up a curb: a wheelbase and the slope of the curb
const CRUSH = 0.7; // metres it still goes once it has hit something

export default {
  name: 'drive',
  about: 'A vehicle drives to a place in smooth bends, its nose along the road. Its parts that are a "wheel" or "front wheel" roll and steer with it, a "steering wheel" turns to match, and a "needle" shows the speed or how fast the engine turns.',
  settings: {
    thing: { type: 'thing', required: true },
    via: { type: 'places', default: [], about: 'places to pass through on the way' },
    to: { type: 'place', required: true },
    facing: { type: 'number', about: 'degrees it faces in the end, as in "facing"; leave out to end up along the road' },
    rollingIn: { type: 'flag', about: 'true if it is already driving when this starts, such as at the start of a scene' },
    rollingOut: { type: 'flag', about: 'true if it drives on at the end, out of sight' },
    crashes: { type: 'flag', about: 'true if something stops it at the end, all at once: a wall, a gate, a street that gets too narrow' },
    engine: { type: 'recording', about: 'a recording that loops while it is driving; it dies away as the vehicle brakes' },
    brakes: { type: 'recording', about: 'the recording of it coming to a stop, or slowing down for a bend; it begins as it brakes' },
    speed: { type: 'number', about: 'how fast it goes, in kilometres an hour, for a car that is not at the usual 25; it brakes harder then, too' },
    bends: { type: 'number', about: 'how fast it goes in the tightest bend on the way, in kilometres an hour: it slows down before that and speeds up behind it. Leave it out for one speed all the way' },
    up: { type: 'number', about: 'metres it goes up at the end, such as over a curb: 0.13 for one of the usual height; less than 0 is down' },
    onward: { type: 'number', about: 'with "rollingOut", how fast it still goes at the end, in kilometres an hour, for a bend that comes next. The next "drive" with "bends" or "onward" goes on from there' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual speed in town, or the one in "speed"' },
  },
  pace: (stage, settings) => {
    const road = route(stage, settings);
    if (varies(settings)) return tempoOf(stage, road, settings).seconds / (settings.hurry ? 2 : 1);
    const { length } = road;
    const { top, braking } = goingAt(settings);
    const ramps = (settings.rollingIn ? 0 : 1) + (settings.rollingOut || settings.crashes ? 0 : 1);
    const full = (ramps * top ** 2) / braking / 2; // metres it takes to get up to speed and to stop
    const usual = length >= full ? length / top + (ramps * top) / braking / 2 : ramps * Math.sqrt((2 * length) / braking / ramps); // or it never gets up to speed
    return usual / (settings.hurry ? 2 : 1);
  },
  recordings: ({ engine, brakes }) => [engine, brakes].filter(Boolean),
  sounds(stage, settings) {
    const { engine, brakes, seconds, hurry } = settings;
    const { top, braking } = goingAt(settings);
    const stops = (!settings.rollingOut && !settings.crashes) || (brakes && varies(settings));
    const slows = () => {
      const pace = tempoOf(stage, route(stage, settings), settings);
      return (seconds * pace.slows) / pace.seconds;
    };
    const from = !stops ? seconds : varies(settings) ? slows() : Math.max(0, seconds - top / braking / (hurry ? 2 : 1));
    return [...(engine ? [[0, engine, true]] : []), ...(engine && stops ? [[from, engine, false]] : []), ...(brakes ? [[from, brakes]] : [])];
  },
  start(stage, settings) {
    const { seconds, hurry } = settings;
    const vehicle = stage.thing(settings.thing);
    const bend = route(stage, settings);
    const { top, braking } = goingAt(settings);
    const parts = partsOf(stage, vehicle);
    const cruised = Boolean(vehicle.cruises); // it goes on from there
    const steered = cruised || vehicle.going !== null; // and the driver has the wheel in hand already
    const ends = (settings.rollingIn ? 0 : 1) + (settings.rollingOut || settings.crashes ? 0 : 1);
    const ramp = ends ? Math.min(LONGEST_RAMP / ends, top / braking / Math.max(seconds * (hurry ? 2 : 1), 0.01)) : 0;
    const stopping = settings.crashes ? Math.min(0.5, (2 * CRUSH) / bend.length) : settings.rollingOut ? 0 : ramp;
    const base = wheelbase(vehicle, parts);
    const from = parts.map(({ mount, roll }) => ({ roll, yaw: mount.yaw }));
    const straight = parts.map(({ mount }, i) => (mount.straight ??= from[i].yaw));
    parts.forEach((part) => {
      part.rests ??= part.roll;
      if (cruised) part.spin = 0;
    });
    const pace = varies(settings) ? tempoOf(stage, bend, settings) : null;
    const metres = (t) => (pace ? pace.metres(t * pace.seconds) : journey(t, settings.rollingIn ? 0 : ramp, stopping) * bend.length);
    vehicle.cruises = null;
    vehicle.going = null;
    vehicle.lampsOn = true;
    let { yaw } = vehicle;
    // late: the seconds of a frame that are left when it gets there. A car that drives on uses them, or it would stand still for that long.
    return (t, late = 0) => {
      const [before, after] = [Math.max(0, t - INSTANT), Math.min(1, t + INSTANT)];
      const speed = (metres(after) - metres(before)) / Math.max((after - before) * seconds, 0.001);
      const further = settings.rollingOut ? speed * late : 0;
      const along = metres(t) + further;
      const way = toRadians(bend.heading(along));
      const [x, y, z] = bend.at(along).map((value, i) => value + further * [Math.sin(way), 0, Math.cos(way)][i]);
      vehicle.at = [x, y + (settings.up ?? 0) * smooth(Math.max(0, 1 - (bend.length - along) / CLIMBS)), z];
      const shown = t < 1 || settings.rollingOut ? speed * 3.6 : 0; // kilometres an hour
      yaw = turnBetween(yaw, bend.heading(along) + 180, 1); // things face south, and headings start at north
      vehicle.yaw = yaw;
      const held = settings.rollingIn && !steered ? 1 : smooth(Math.min(1, (t * seconds) / TAKING_HOLD));
      const steer = toDegrees(Math.atan(base * bend.curve(along))); // more than 0 is to the right
      parts.forEach((part, i) => {
        if (part.part === 'steering wheel') {
          part.roll = between(from[i].roll, -steer * STEERING, held);
          return;
        }
        if (part.part === 'needle') {
          part.roll = needleAt(part, shown, speed);
          return;
        }
        part.roll = from[i].roll + sideOf(part) * toDegrees(along / (part.size[1] / 2));
        if (part.part === 'front wheel') part.mount.yaw = between(from[i].yaw, straight[i] + steer, held);
      });
      if (settings.rollingOut && t >= 1) vehicle.going = speed;
      if (settings.crashes && t >= 1) stage.startle(noseOf(vehicle), 1);
    };
  },
};

/** How fast it goes once it is up to speed, in metres a second, and how much of that it gains or loses each second. */
const goingAt = ({ speed }) => (speed ? { top: speed / 3.6, braking: FIRMLY } : { top: SPEED, braking: BRAKING });

/** Whether it changes its speed on the way, apart from setting off and stopping. */
const varies = ({ bends, onward }) => Boolean(bends || onward);

/** The same for a road along which it slows down for the bends. If it is driving already, it goes on at the speed it has. */
function tempoOf(stage, road, settings) {
  const { top, braking } = goingAt(settings);
  const { cruises, going } = stage.thing(settings.thing);
  return tempo(road, { top, braking, bends: settings.bends ? settings.bends / 3.6 : top, from: settings.rollingIn ? cruises?.speed ?? going ?? top : 0, to: !settings.rollingOut && !settings.crashes ? 0 : settings.onward ? settings.onward / 3.6 : top });
}

/** How far the needle of a dial is turned at a speed in kilometres an hour. speed: the same in metres a second, for a needle that doesn't know its dial. */
export function needleAt(part, shown, speed = shown / 3.6) {
  part.rests ??= part.roll;
  return part.rests - (climbOf(part, shown) ?? Math.min(FULL, speed * NEEDLE));
}

/** Which way round a wheel turns, as seen from its own side: on the left of a car the other way. */
export const sideOf = ({ mount }) => (Math.sin(toRadians(mount.straight ??= mount.yaw)) > 0 ? -1 : 1);

/** Degrees the needle of a dial has gone up from where it rests, at a speed in kilometres an hour, or null if it doesn't know its dial. */
function climbOf({ fastest, gears }, speed) {
  if (gears) return revsAt(speed, gears) * REVS;
  return fastest ? Math.min(1, speed / fastest) * DIAL : null;
}

/** How fast the engine turns at a speed, from 0 when it idles to 1 when it is time for the next gear. */
const revsAt = (speed, gears) =>
  Math.min(1, gears.reduce((revs, top, i) => between(revs, speed / top, i && smooth(Math.max(0, Math.min(1, (speed - gears[i - 1]) / CHANGING + 0.5)))), speed / gears[0]));

/** The wheels, the steering wheel and the needles of a vehicle. */
export const partsOf = (stage, vehicle) => [...stage.things.values()].filter(({ part, mount }) => part && mount?.by === vehicle);

/** The place in the room of the front of a vehicle. */
function noseOf({ at, yaw, size }) {
  const long = (size[2] ?? 0) / 2;
  return [at[0] - Math.sin(toRadians(yaw)) * long, at[1], at[2] - Math.cos(toRadians(yaw)) * long];
}

/** Metres from the front wheels to the back ones. */
function wheelbase(vehicle, parts) {
  const front = parts.find(({ part }) => part === 'front wheel');
  const back = parts.find(({ part }) => part === 'wheel');
  if (front && back) return Math.abs(front.mount.at[2] - back.mount.at[2]);
  return (vehicle.size[2] ?? vehicle.size[0]) * WHEELBASE;
}

function route(stage, { thing: name, via, to, facing }) {
  const vehicle = stage.thing(name);
  const height = vehicle.at[1];
  const stops = [vehicle.at, ...[...via, to].map((place) => stage.place(place))].map(([x, , z]) => [x, height, z]);
  return bendThrough(stops, facingOf(vehicle) + 180, facing === undefined ? null : facing + 180);
}
