import { turnBetween } from '../engine/camera.js';
import { between, smooth } from './ease.js';

export default {
  name: 'look',
  about: 'The person on the feed turns to look at something without moving.',
  settings: {
    at: { type: 'place', required: true, about: 'what to look at' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { at }) {
    const { camera } = stage;
    const from = { yaw: camera.yaw, pitch: camera.pitch };
    return (t) => {
      const target = camera.anglesTo(stage.place(at));
      camera.yaw = turnBetween(from.yaw, target.yaw, smooth(t));
      camera.pitch = between(from.pitch, target.pitch, smooth(t));
    };
  },
};
