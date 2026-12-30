import { toDegrees, turnBetween } from '../engine/camera.js';
import { between, smooth } from './ease.js';
import { turnTime } from './pace.js';

const THROUGH = 1.7; // seconds to climb through at the usual pace
const TURNED_ENOUGH = 0.6; // how far they have turned to the opening when they start to go through it
const SITTING = 0.62; // how much of the way through is spent standing up, or sitting down
const FEET = 16; // degrees down they look on the way, to see where they step

export default {
  name: 'duck',
  about: 'The person on the feed climbs out of something low, or into it: a car, a tent, a hatch. They turn to the opening, go through it with their head down, and stand up or sit down.',
  settings: {
    to: { type: 'place', required: true, about: 'where they end up; the "floor" of a spot is lower for a seat' },
    down: { type: 'number', default: 0.12, about: 'metres the head goes down to get under the edge' },
    look: { type: 'place', about: 'what they turn to once through; leave out to keep looking ahead' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace: (stage, settings) => plan(stage, settings).seconds,
  start(stage, settings) {
    const { camera } = stage;
    const { from, to, ahead, turn, aside, seconds, first, leave, arrive, last } = plan(stage, settings);
    const rises = to[1] > from.at[1];
    return (t) => {
      const now = t * seconds;
      const through = part(now, leave, arrive);
      const moved = smooth(through);
      // Out: lean out first and then stand up. In: sit down first and then settle.
      const raised = smooth(rises ? part(through, 1 - SITTING, 1) : part(through, 0, SITTING));
      const low = Math.sin(Math.PI * through) ** 2;
      camera.at = [between(from.at[0], to[0], moved), between(from.at[1], to[1], raised) - settings.down * low, between(from.at[2], to[2], moved)];
      const [turned, over] = [smooth(part(now, 0, first)), smooth(part(now, last, seconds))];
      camera.yaw = from.yaw + turn * turned + aside.yaw * over;
      if (!stage.room.lifelike) camera.pitch = between(from.pitch, 0, turned) + aside.pitch * over - FEET * low;
      else camera.pitch = between(between(from.pitch, -FEET, turned), aside.pitch, over); // from whatever they looked at down to their step, and only then up, not up in between
    };
  },
};

/** What happens when, in seconds at the usual pace. */
function plan(stage, { to: target, look, hurry }) {
  const { camera } = stage;
  const from = { at: [...camera.at], yaw: camera.yaw, pitch: camera.pitch };
  const [x, , z] = stage.place(target);
  const to = [x, stage.room.spots?.[target]?.floor ?? 0, z];
  const ahead = toDegrees(Math.atan2(to[0] - from.at[0], to[2] - from.at[2]));
  const turn = turnBetween(0, ahead - from.yaw, 1);
  const first = Math.max(turnTime(Math.hypot(turn, from.pitch), hurry), 0.01);
  const leave = first * TURNED_ENOUGH;
  const arrive = leave + THROUGH / (hurry ? 2 : 1);
  const aside = { yaw: 0, pitch: 0 };
  if (look) {
    camera.at = to;
    const { yaw, pitch } = camera.anglesTo(stage.place(look));
    camera.at = from.at;
    Object.assign(aside, { yaw: turnBetween(0, yaw - ahead, 1), pitch });
  }
  const turning = look ? turnTime(Math.hypot(aside.yaw, aside.pitch), hurry) : 0;
  const last = Math.max(first, between(leave, arrive, 0.55));
  return { from, to, ahead, turn, aside, first, leave, arrive, last, seconds: Math.max(arrive, first, last + turning) };
}

/** How far a time is from start to end, 0 to 1. */
const part = (time, start, end) => (end > start ? Math.min(1, Math.max(0, (time - start) / (end - start))) : Number(time >= end));
