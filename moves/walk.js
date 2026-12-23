import { toDegrees, turnBetween } from '../engine/camera.js';
import { between, betweenPoints, smooth } from './ease.js';

const LOOK_OVER = 0.35; // part of the last stretch spent turning to "look"
const CORNER = 2.5; // metres before and after a corner over which it is rounded off
const AHEAD = 2; // metres; people look this far along their path, so they turn into a bend
const TURNING = 120; // degrees a second someone can comfortably turn
const SIDEWAYS = 45; // degrees someone looks away from where they walk; the rest waits until they stop
const LONGEST_STOP = 0.3; // most of a walk's time that can go on turning at the end
const PIECES = 12; // straight pieces in a rounded corner

export default {
  name: 'walk',
  about: 'The person on the feed walks to a place, looking where they go. No bob, steady pace.',
  settings: {
    to: { type: 'place', required: true, about: 'where to stop' },
    via: { type: 'places', default: [], about: 'places to pass through on the way; corners are rounded off' },
    look: { type: 'place', about: 'what to be facing on arrival' },
    lookOver: { type: 'number', default: LOOK_OVER, about: 'how much of the last stretch is spent turning to "look": 1 is all of it' },
    seconds: { type: 'seconds', default: 3 },
  },
  start(stage, { to, via, look, lookOver, seconds }) {
    const { camera } = stage;
    const flat = (target) => {
      const [x, , z] = stage.place(target);
      return [x, camera.at[1], z];
    };
    const stops = [[...camera.at], ...via.map(flat), flat(to)];
    const path = pathThrough(rounded(stops));
    const from = { yaw: camera.yaw, pitch: camera.pitch };
    const settling = lookOver * distance(stops.at(-2), stops.at(-1)); // metres

    const setOff = path.length > 0.01 ? path.heading(0) : from.yaw;
    const starting = Math.min(0.35, Math.max(apart(from.yaw, setOff), Math.abs(from.pitch)) / TURNING / seconds);

    // Worked out where the walk ends, so nobody has to walk sideways to see it.
    const arriving = path.length > 0.01 ? path.heading(path.length) : from.yaw;
    const target = look && anglesFrom(camera, stops.at(-1), stage.place(look));
    const left = target ? Math.max(0, apart(arriving, target.yaw) - SIDEWAYS) : 0;
    const stopping = Math.min(LONGEST_STOP, left / TURNING / seconds);

    return (t) => {
      const along = Math.min(1, t / (1 - stopping)) * path.length;
      camera.at = path.at(along);
      const turned = starting ? smooth(Math.min(1, t / starting)) : 1;
      const heading = path.length > 0.01 ? path.heading(along) : from.yaw;
      camera.yaw = turnBetween(from.yaw, heading, turned);
      camera.pitch = between(from.pitch, 0, turned);
      if (!look) return;
      const seen = t < 1 ? camera.anglesTo(stage.place(look)) : target;
      const settled = settling ? Math.max(0, 1 - (path.length - along) / settling) : t;
      const wanted = turnBetween(camera.yaw, seen.yaw, smooth(settled));
      const stopped = stopping ? Math.max(0, (t - 1 + stopping) / stopping) : 0;
      const most = between(SIDEWAYS, 180, smooth(stopped));
      const aside = turnBetween(0, wanted - camera.yaw, 1);
      camera.yaw += t < 1 ? Math.min(most, Math.max(-most, aside)) : aside;
      camera.pitch = between(camera.pitch, seen.pitch, smooth(settled));
    };
  },
};

const distance = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]);

/** Degrees between two headings, the short way round. */
const apart = (a, b) => Math.abs(turnBetween(0, b - a, 1));

/** The yaw and pitch to see a point from somewhere the camera has yet to reach. */
function anglesFrom(camera, at, point) {
  const { at: now } = camera;
  camera.at = at;
  const angles = camera.anglesTo(point);
  camera.at = now;
  return angles;
}

/** The same route with its corners rounded off. */
function rounded(stops) {
  const route = [stops[0]];
  for (let i = 1; i < stops.length - 1; i++) {
    const [before, corner, after] = [stops[i - 1], stops[i], stops[i + 1]];
    const [into, out] = [distance(before, corner), distance(corner, after)];
    if (into < 0.01 || out < 0.01) continue;
    const reach = Math.min(CORNER, into / 2, out / 2);
    const [enter, leave] = [betweenPoints(corner, before, reach / into), betweenPoints(corner, after, reach / out)];
    for (let piece = 0; piece <= PIECES; piece++) {
      const t = piece / PIECES;
      route.push(betweenPoints(betweenPoints(enter, corner, t), betweenPoints(corner, leave, t), t));
    }
  }
  return [...route, stops.at(-1)];
}

/** Where a route is, and which way it leads, some metres along it. */
function pathThrough(points) {
  const starts = [0]; // how far along each point is
  for (let i = 1; i < points.length; i++) starts.push(starts[i - 1] + distance(points[i - 1], points[i]));
  const length = starts.at(-1);
  const at = (along) => {
    if (along >= length) return [...points.at(-1)];
    let i = 1;
    while (starts[i] <= along) i++;
    return betweenPoints(points[i - 1], points[i], (along - starts[i - 1]) / (starts[i] - starts[i - 1]));
  };
  const heading = (along) => {
    const [back, front] = [at(Math.max(0, Math.min(along, length - AHEAD))), at(along + AHEAD)];
    return toDegrees(Math.atan2(front[0] - back[0], front[2] - back[2]));
  };
  return { length, at, heading };
}
