import { between, gravity, smooth } from './ease.js';
import { toRadians, turnBetween } from '../engine/camera.js';

const EYES_WHEN_LYING = 0.24; // metres above the ground, on their side
const SLIPPING = 0.42; // how much of the time they slide before they tip

export default {
  name: 'keel',
  about: 'The person on the feed slides off to one side, then tips over and lands lying on that side.',
  settings: {
    to: { type: 'place', required: true, about: 'where their head lands' },
    look: { type: 'place', about: 'what they end up looking at' },
    slip: { type: 'number', default: 0.35, about: 'metres they slide sideways first; negative is to their left' },
    seconds: { type: 'seconds', default: 1.9 },
  },
  start(stage, { to, look, slip }) {
    const { camera } = stage;
    const from = [...camera.at];
    const { yaw, pitch, lean } = camera;
    const [x, ground, z] = stage.place(to);
    const aside = [from[0] + Math.cos(toRadians(yaw)) * slip, from[1], from[2] - Math.sin(toRadians(yaw)) * slip];
    const down = [x, ground + EYES_WHEN_LYING - camera.eyeHeight, z];
    camera.at = down;
    const end = look ? camera.anglesTo(stage.place(look)) : { yaw, pitch: 0 };
    camera.at = from;
    return (t) => {
      const slid = smooth(Math.min(1, t / SLIPPING));
      const tipped = gravity(Math.max(0, (t - SLIPPING) / (1 - SLIPPING)));
      camera.at = from.map((value, i) => between(between(value, aside[i], slid), down[i], tipped));
      camera.yaw = turnBetween(yaw, end.yaw, tipped);
      camera.pitch = between(pitch, end.pitch, tipped);
      camera.lean = between(lean, slip < 0 ? -90 : 90, tipped);
      if (t >= 1) stage.hitGround();
    };
  },
};
