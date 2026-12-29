import { turnBetween } from '../engine/camera.js';
import { between, smooth, steady } from './ease.js';
import { headIn } from './head.js';
import { heelsFiles, heelsFor } from './heels.js';
import { bobTime, rampOf, walkTime } from './pace.js';
import { pathThrough } from './path.js';

const LOOK_OVER = 0.35; // part of the last stretch spent turning to "look"
const SIDEWAYS = 45; // degrees someone looks away from where they walk; the rest is turned standing still
const FEW_STEPS = 2; // metres; on a walk this short nobody looks at the way there
const BOB = 0.025; // metres the eyes go up and down from their usual height
const RUNNING_BOB = 0.035; // the same when they run
const TOO_NEAR = 0.5; // metres; whoever walks up to something this close no longer keeps their eyes on it
const TURNING_TO_SIGHT = 0.6; // most of the time for a sight that goes on slowly turning to it

export default {
  name: 'walk',
  about: 'The person on the feed walks to a place, looking where they go. Steady pace, with a slight bob.',
  settings: {
    to: { type: 'place', required: true, about: 'where to stop' },
    via: { type: 'places', default: [], about: 'places to pass through on the way; corners are rounded off' },
    look: { type: 'place', about: 'what to be facing on arrival, where it is as the walk begins' },
    lookOver: { type: 'number', default: LOOK_OVER, about: 'how much of the last stretch is spent turning to "look": 1 is all of it' },
    sights: { type: 'places', default: [], about: 'things to look at on the way there, one after the other, all for equally long; never further aside than 45 degrees' },
    heels: { type: 'flag', about: 'true for the sound of heels, in time with the walk; there are none for a hurry yet' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace: (stage, settings) => plan(stage, settings).seconds,
  recordings: ({ heels, hurry }) => (heels && !hurry ? heelsFiles : []),
  sounds(stage, settings) {
    if (!settings.heels || settings.hurry) return [];
    const { off, arrive, seconds, path } = plan(stage, settings);
    const slower = (settings.seconds ?? seconds) / seconds;
    return path.length ? heelsFor(off * slower, arrive * slower) : [];
  },
  start(stage, settings) {
    const { camera } = stage;
    const { path, seconds, off, arrive, away, aside, glances, from, target, eyesOn } = plan(stage, settings);
    const head = headIn(stage.room);
    // Taking longer than usual slows all of it down alike, except the footsteps.
    const slower = (settings.seconds ?? seconds) / seconds;
    return (t) => {
      const now = t * seconds;
      const walked = part(now, off, arrive);
      const along = steady(walked, rampOf(path.length, arrive - off, settings.hurry)) * path.length;
      camera.at = path.length ? path.at(along) : [...from.at];
      camera.bob = path.length ? bobAt(now * slower, off * slower, arrive * slower, settings.hurry) : 0;
      const heading = path.heading ? path.heading(along) : from.yaw;
      const turning = (time, start, seconds, degrees) => head.amount(part(time, start, start + seconds), degrees);
      const [left, turned] = [1 - turning(now, 0, away.seconds, Math.abs(away.yaw)), turning(now, aside.start, aside.seconds, Math.hypot(aside.yaw, target.pitch - from.pitch))];
      let glance = { yaw: 0, pitch: 0 };
      for (const { sight, start, seconds: takes } of glances) {
        if (now <= start) break;
        const next = glanceAt(camera, camera.at, heading, stage.place(sight));
        glance = betweenAngles(glance, next, turning(now, start, takes, Math.hypot(next.yaw - glance.yaw, next.pitch - glance.pitch)));
      }
      camera.yaw = heading + away.yaw * left + between(glance.yaw, aside.yaw, turned);
      camera.pitch = from.pitch * left + between(glance.pitch, target.pitch, turned);
      if (path.heading) return;
      const seen = eyesOn && lookingAt(camera, eyesOn, target);
      if (seen) camera.yaw = from.yaw + turnBetween(0, seen.yaw - from.yaw, 1) * turned;
      camera.pitch = between(from.pitch, (seen ?? target).pitch, turned);
    };
  },
};

/**
 * What happens when, in seconds at the usual pace. A turn at the start (away)
 * goes from the way they were looking to the way they walk, and one at the end
 * (aside) goes from there to "look". Each is one movement, part of it standing
 * still if it is a big one. The sights share the time until then.
 */
function plan(stage, { to, via, look, lookOver, sights = [], hurry, seconds: given }) {
  const { camera } = stage;
  const head = headIn(stage.room);
  let height = camera.at[1];
  const stops = [[...camera.at], ...[...via, to].map((target) => {
    const [x, , z] = stage.place(target);
    height = stage.room.spots?.[target]?.floor ?? height;
    return [x, height, z];
  })];
  const route = pathThrough(stops, head.ahead?.(hurry));
  const from = { at: [...camera.at], yaw: camera.yaw, pitch: camera.pitch };
  const seen = look && anglesFrom(camera, stops.at(-1), stage.place(look));

  // Without a way to look along: they stay put, or take a few steps toward
  // something while looking at it. With a head that turns by itself, their eyes
  // are on it before they get there, and stay on it.
  const still = route.length < 0.01;
  if (still || (look && route.length < FEW_STEPS)) {
    const target = seen ?? from;
    const yaw = turnBetween(0, target.yaw - from.yaw, 1);
    const turning = head.seconds(Math.hypot(yaw, target.pitch - from.pitch), hurry);
    const walking = still ? 0 : walkTime(route.length, hurry);
    const takes = Math.max(turning, head.own ? 0 : walking);
    return {
      path: { length: still ? 0 : route.length, at: route.at },
      seconds: Math.max(turning, walking),
      off: 0, arrive: walking, from, target, eyesOn: head.own && !still && look ? stage.place(look) : null,
      away: { yaw: 0, seconds: 0 },
      aside: { yaw, start: 0, seconds: takes },
      glances: [],
    };
  }

  const away = turnBetween(0, from.yaw - route.heading(0), 1);
  const leaving = head.seconds(Math.hypot(away, from.pitch), hurry);
  const off = Math.abs(away) > SIDEWAYS ? leaving * head.when(1 - SIDEWAYS / Math.abs(away)) : 0;
  const arrive = off + walkTime(route.length, hurry);

  const target = seen ?? { yaw: route.heading(route.length), pitch: 0 };
  const aside = turnBetween(0, target.yaw - route.heading(route.length), 1);
  const seeing = (i, along) => (i < 0 ? { yaw: 0, pitch: 0 } : glanceAt(camera, route.at(along), route.heading(along), stage.place(sights[i])));
  const last = seeing(sights.length - 1, route.length); // the way they look before they turn to "look"
  const usual = head.seconds(Math.hypot(aside - last.yaw, target.pitch - last.pitch), hurry);
  const settling = ((lookOver * route.last) / route.length) * (arrive - off);
  let turning = Math.min(head.slowest * usual, Math.max(usual, settling));
  const before = Math.abs(aside) > SIDEWAYS ? head.when((Math.sign(aside) * SIDEWAYS - last.yaw) / (aside - last.yaw)) : 1; // part of the turn done while walking
  let start = Math.max(off, arrive - before * turning);
  const seconds = Math.max(arrive, leaving, start + turning);

  const slower = (given ?? seconds) / seconds;
  if (head.own && slower > 1) {
    turning /= slower;
    start = Math.max(off, arrive - before * turning);
  }
  const share = start / sights.length;
  const glances = sights.map((sight, i) => {
    const along = steady(part(i * share, off, arrive), rampOf(route.length, arrive - off, hurry)) * route.length;
    const [now, next] = [seeing(i - 1, along), seeing(i, along)];
    const needed = head.seconds(Math.hypot(next.yaw - now.yaw, next.pitch - now.pitch), hurry) / slower;
    return { sight, start: i * share, seconds: Math.min(share, Math.max(needed, Math.min(head.slowest * needed, TURNING_TO_SIGHT * share))) };
  });
  return {
    path: route,
    seconds, off, arrive, from, target, glances,
    away: { yaw: away, seconds: off || !head.own ? leaving : leaving / Math.max(1, slower) },
    aside: { yaw: aside, start, seconds: turning },
  };
}

/** How far aside and up they look to see a point on their way, in degrees from the way they walk. */
function glanceAt(camera, at, heading, point) {
  const { yaw, pitch } = anglesFrom(camera, at, point);
  return { yaw: Math.max(-SIDEWAYS, Math.min(SIDEWAYS, turnBetween(0, yaw - heading, 1))), pitch };
}

const betweenAngles = (from, to, amount) => ({ yaw: between(from.yaw, to.yaw, amount), pitch: between(from.pitch, to.pitch, amount) });

/**
 * How far the eyes are above their usual height, in metres, some seconds into a
 * walk. They are lowest as every other foot lands, counted from the first step,
 * and the bob comes and goes gently as the walk starts and stops.
 */
export function bobAt(time, off, arrive, hurry) {
  const dips = bobTime(hurry);
  const fade = Math.min(dips, arrive - off) / 2;
  const amount = smooth(part(time, off, off + fade)) * (1 - smooth(part(time, arrive - fade, arrive)));
  return -(hurry ? RUNNING_BOB : BOB) * amount * Math.cos(((time - off) / dips) * Math.PI * 2);
}

/** How far a time is from start to end, 0 to 1. */
const part = (time, start, end) => (end > start ? Math.min(1, Math.max(0, (time - start) / (end - start))) : Number(time >= end));

/** The way to look to see something from where they are now, or the way they will look in the end if they are right beside it. */
function lookingAt(camera, point, target) {
  const [x, , z] = camera.at;
  return Math.hypot(point[0] - x, point[2] - z) < TOO_NEAR ? target : camera.anglesTo(point);
}

/** The yaw and pitch to see a point from somewhere the camera has yet to reach. */
function anglesFrom(camera, at, point) {
  const { at: now } = camera;
  camera.at = at;
  const angles = camera.anglesTo(point);
  camera.at = now;
  return angles;
}
