import { toDegrees } from '../engine/camera.js';
import { steady } from './ease.js';
import { rampOf, speedOf, walkTime } from './pace.js';
import { pathThrough } from './path.js';

const GRAVITY = 9.8; // metres a second, gained each second
const FIRST_STEP = 0.25; // metres that are still setting off

export default {
  name: 'slide',
  about: 'A thing or a person glides to a place: guests strolling, a crate being pushed.',
  settings: {
    thing: { type: 'thing', required: true },
    via: { type: 'places', default: [], about: 'places to pass through on the way; corners are rounded off' },
    to: { type: 'place', required: true },
    hurry: { type: 'flag', about: 'true for twice the usual pace: someone running' },
    leap: { type: 'places', default: [], about: 'two places on the way, such as the edge of a stage and the floor before it, in metres with their heights: they jump from one to the other without stopping' },
    stayTurned: { type: 'flag', about: 'true for someone who walks off and has nothing more to say to us: they go on facing the way they went once they are there, instead of turning back to us' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace of someone walking' },
  },
  pace: (stage, settings) => usual(stage, settings, route(stage, settings)),
  start(stage, settings) {
    const moving = placed(stage, settings.thing);
    const path = route(stage, settings);
    const seconds = settings.seconds ?? usual(stage, settings, path);
    const ramp = rampOf(path.length, seconds, settings.hurry);
    if (path.length < 0.001) return () => {};
    const along = (t) => steady(t, ramp) * path.length;
    const first = path.length > 2 * FIRST_STEP && seconds > 0 && direction(path.at(0), path.at(FIRST_STEP));
    const facing = settings.stayTurned && facingAlong(direction(path.at(Math.max(0, path.length - FIRST_STEP)), path.at(path.length)));
    const leap = settings.leap.length === 2 && leaping(path, along, seconds, settings.leap.map((place) => stage.place(place)));
    return (t) => {
      moving.at = path.at(along(t));
      moving.headed = first && along(t) < FIRST_STEP ? first : null; // they turn that way with the first step, not after it
      if (settings.stayTurned) [moving.facesCamera, moving.yaw] = [false, facing];
      if (!leap) return;
      moving.at[1] = leap.height(t);
      moving.leaping = leap.isUp(t); // their legs keep the stride they left the ground with
    };
  },
};

/** Which way it is from one place to another, as [east, north]. */
function direction(from, to) {
  const [east, north] = [to[0] - from[0], to[2] - from[2]];
  const far = Math.hypot(east, north) || 1;
  return [east / far, north / far];
}

/** The "facing" of someone who looks where they go, in degrees. */
const facingAlong = ([east, north]) => toDegrees(Math.atan2(east, north)) - 180;

/** A jump on the way, from one place to another, each [x, y, z]: when it is, and how high they are at any time. */
function leaping(path, along, seconds, [from, to]) {
  const PIECES = 400;
  const nearest = (place) => {
    const far = (t) => Math.hypot(path.at(along(t))[0] - place[0], path.at(along(t))[2] - place[2]);
    let best = 0;
    for (let i = 1; i <= PIECES; i++) if (far(i / PIECES) < far(best)) best = i / PIECES;
    return best;
  };
  const [off, down] = [nearest(from), nearest(to)];
  const air = (down - off) * seconds;
  const up = air > 0 ? (to[1] - from[1]) / air + (GRAVITY * air) / 2 : 0; // metres a second as they leave the ground
  const isUp = (t) => t > off && t < down;
  const height = (t) => {
    if (!isUp(t)) return t <= off ? from[1] : to[1];
    const since = (t - off) * seconds;
    return from[1] + up * since - (GRAVITY * since * since) / 2;
  };
  return { isUp, height };
}

/** How long it takes at their own pace. */
const usual = (stage, { thing, hurry }, { length }) => walkTime(length, hurry, speedOf(stage.thing(thing), hurry));

/** What holds a thing's place: a part's is where it is on what it belongs to. */
const placed = (stage, name) => stage.thing(name).mount ?? stage.thing(name);

const route = (stage, { thing, via, to }) => pathThrough([placed(stage, thing).at, ...via.map((place) => stage.place(place)), stage.place(to)]);
