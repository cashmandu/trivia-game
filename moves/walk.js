import { toDegrees, turnBetween } from '../engine/camera.js';
import { between, betweenPoints } from './ease.js';

const TURN_PER_LEG = 0.35; // part of each leg spent turning to face it, or to "look" at the end

export default {
  name: 'walk',
  about: 'The person on the feed walks to a place. No bob, steady pace.',
  settings: {
    to: { type: 'place', required: true, about: 'where to stop' },
    via: { type: 'places', default: [], about: 'places to pass through on the way' },
    look: { type: 'place', about: 'what to be facing on arrival' },
    lookOver: { type: 'number', default: TURN_PER_LEG, about: 'how much of the last stretch is spent turning to "look": 1 is all of it' },
    seconds: { type: 'seconds', default: 3 },
  },
  start(stage, { to, via, look, lookOver }) {
    const { camera } = stage;
    const flat = (target) => {
      const [x, , z] = stage.place(target);
      return [x, camera.at[1], z];
    };
    const route = [[...camera.at], ...via.map(flat), flat(to)];
    const lengths = route.slice(1).map((point, i) => Math.hypot(point[0] - route[i][0], point[2] - route[i][2]));
    const total = lengths.reduce((sum, length) => sum + length, 0) || 1;

    let leg = -1;
    let from;
    let heading;
    return (t) => {
      let walked = t * total;
      let current = 0;
      while (current < lengths.length - 1 && walked > lengths[current]) walked -= lengths[current++];
      if (current !== leg) {
        leg = current;
        from = { yaw: camera.yaw, pitch: camera.pitch };
        const [a, b] = [route[leg], route[leg + 1]];
        heading = lengths[leg] > 0.01 ? toDegrees(Math.atan2(b[0] - a[0], b[2] - a[2])) : camera.yaw;
      }
      const part = lengths[leg] ? Math.min(1, walked / lengths[leg]) : 1;
      camera.at = betweenPoints(route[leg], route[leg + 1], part);
      const turned = Math.min(1, part / TURN_PER_LEG);
      camera.yaw = turnBetween(from.yaw, heading, turned);
      camera.pitch = between(from.pitch, 0, turned);
      if (look && leg === lengths.length - 1 && part > 1 - lookOver) {
        const target = camera.anglesTo(stage.place(look));
        const settle = (part - 1 + lookOver) / lookOver;
        camera.yaw = turnBetween(camera.yaw, target.yaw, settle);
        camera.pitch = between(camera.pitch, target.pitch, settle);
      }
    };
  },
};
