import { turnBetween } from '../engine/camera.js';
import { between } from './ease.js';
import { headIn, turnIn } from './head.js';

const OVERHEAD = 0.5; // metres to the side; nearer than this, straight up or down has no left or right

export default {
  name: 'look',
  about: 'The person on the feed turns to look at something without moving.',
  settings: {
    at: { type: 'place', required: true, about: 'what to look at' },
    lean: { type: 'number', about: 'degrees their head ends up tilted to the right; 90 is on its side, and less than 0 is to the left' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace: (stage, { at, hurry, lean }) => headIn(stage.room).seconds(degreesTo(stage, at, lean), hurry),
  start(stage, { at, hurry, seconds, lean }) {
    const { camera } = stage;
    const head = headIn(stage.room);
    const degrees = degreesTo(stage, at, lean);
    const amount = turnIn(head, head.seconds(degrees, hurry), seconds);
    const from = { yaw: camera.yaw, pitch: camera.pitch, lean: camera.lean };
    let { yaw } = from; // of the target, which may move
    return (t) => {
      const target = facing(camera, stage.place(at), yaw);
      yaw = turnBetween(yaw, target.yaw, 1);
      const turned = amount(t, degrees);
      camera.yaw = between(from.yaw, yaw, turned);
      camera.pitch = between(from.pitch, target.pitch, turned);
      if (lean !== undefined) camera.lean = between(from.lean, lean, turned);
    };
  },
};

/** How far they have to turn from where they look now. */
function degreesTo(stage, at, lean) {
  const { camera } = stage;
  const { yaw, pitch } = facing(camera, stage.place(at), camera.yaw);
  return Math.hypot(turnBetween(0, yaw - camera.yaw, 1), pitch - camera.pitch, (lean ?? camera.lean) - camera.lean);
}

/** The way to look to see a point, keeping to the same yaw for one straight above or below. */
function facing(camera, point, yaw) {
  const [x, , z] = camera.eye;
  const angles = camera.anglesTo(point);
  return Math.hypot(point[0] - x, point[2] - z) < OVERHEAD ? { ...angles, yaw } : angles;
}
