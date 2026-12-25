import { turnBetween } from '../engine/camera.js';
import { between, smooth } from './ease.js';

export default {
  name: 'recline',
  about: 'The person on the feed, sitting, lies back until their head is at rest, or sits up again: a bed, a sofa, the grass.',
  settings: {
    to: { type: 'place', required: true, about: 'where their head comes to rest; the "floor" of the spot is 1.6 m under their eyes, so less than 0 for a bed' },
    look: { type: 'place', about: 'what they end up looking at; leave out to go on looking the same way' },
    seconds: { type: 'seconds', default: 1.8 },
  },
  start(stage, { to: target, look }) {
    const { camera } = stage;
    const from = [...camera.at];
    const { yaw, pitch } = camera;
    const [x, , z] = stage.place(target);
    const to = [x, stage.room.spots?.[target]?.floor ?? 0, z];
    camera.at = to;
    const end = look ? camera.anglesTo(stage.place(look)) : { yaw, pitch };
    camera.at = from;
    const rises = to[1] > from[1];
    return (t) => {
      // The back turns about the hips, so the head goes round in a quarter of a circle: back first, and then down.
      const angle = (smooth(t) * Math.PI) / 2;
      const [aside, low] = rises ? [1 - Math.cos(angle), Math.sin(angle)] : [Math.sin(angle), 1 - Math.cos(angle)];
      camera.at = [between(from[0], to[0], aside), between(from[1], to[1], low), between(from[2], to[2], aside)];
      camera.yaw = turnBetween(yaw, end.yaw, smooth(t));
      camera.pitch = between(pitch, end.pitch, smooth(t));
    };
  },
};
