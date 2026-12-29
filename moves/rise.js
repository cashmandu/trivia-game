import { turnBetween } from '../engine/camera.js';
import { between, smooth } from './ease.js';
import { headIn } from './head.js';

const LOW = 0.62; // metres above lying that the eyes are once they sit or kneel
const PUSHES_UP = 0.9; // seconds until then, at least
const STANDS_UP = 1.3; // seconds from there until they stand, at least
const FLOWS = 0.25; // how much of the first half is still to come when the second one starts, so that they never stop on the way
const FEET = 24; // degrees down they look half way, to see where they put their hands and feet

export default {
  name: 'rise',
  about: 'The person on the feed gets up again after "tumble", "keel", "sink" or anything else that left them low: they push themselves up, look where they put their feet, and stand.',
  settings: {
    to: { type: 'place', about: 'where they stand then, a step away at most; on the spot if left out' },
    look: { type: 'place', about: 'what they look at once they stand; straight ahead if left out' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace: (stage, settings) => plan(stage, settings).seconds,
  start(stage, settings) {
    const { camera } = stage;
    const { from, to, target, first, second, seconds } = plan(stage, settings);
    const kneeling = Math.min(to[1], from.at[1] + LOW);
    const begins = first * (1 - FLOWS);
    return (t) => {
      const now = t * seconds;
      const [up, over] = [smooth(Math.min(1, now / first)), smooth(Math.min(1, Math.max(0, now - begins) / second))];
      camera.at = [
        between(from.at[0], to[0], over),
        from.at[1] + (kneeling - from.at[1]) * up + (to[1] - kneeling) * over,
        between(from.at[2], to[2], over),
      ];
      camera.lean = from.lean * (1 - up);
      camera.yaw = from.yaw + turnBetween(0, target.yaw - from.yaw, 1) * over;
      camera.pitch = from.pitch + (-FEET - from.pitch) * up + (target.pitch + FEET) * over;
    };
  },
};

function plan(stage, { to: place, look, hurry }) {
  const { camera } = stage;
  const head = headIn(stage.room);
  const from = { at: [...camera.at], yaw: camera.yaw, pitch: camera.pitch, lean: camera.lean };
  const [x, , z] = place ? stage.place(place) : from.at;
  const to = [x, stage.room.spots?.[place]?.floor ?? stage.groundUnder([x, 0, z]) ?? 0, z];
  camera.at = to;
  const target = look ? camera.anglesTo(stage.place(look)) : { yaw: from.yaw, pitch: 0 };
  camera.at = from.at;
  const first = Math.max(PUSHES_UP, head.seconds(Math.hypot(FEET + from.pitch, from.lean))) / (hurry ? 2 : 1);
  const second = Math.max(STANDS_UP, head.seconds(Math.hypot(turnBetween(0, target.yaw - from.yaw, 1), target.pitch + FEET))) / (hurry ? 2 : 1);
  return { from, to, target, first, second, seconds: first * (1 - FLOWS) + second };
}
