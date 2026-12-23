import { betweenPoints, gravity } from './ease.js';

export default {
  name: 'fall',
  about: 'A thing drops, faster and faster. Aim it at "camera" to land on the lens.',
  settings: {
    thing: { type: 'thing', required: true },
    onto: { type: 'place', about: 'where it lands; straight down to the floor if left out' },
    turns: { type: 'number', default: 0, about: 'full tumbles on the way down' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, onto, turns }) {
    const thing = stage.thing(name);
    thing.carried = null; // whoever held it lets go
    const from = [...thing.at];
    const roll = thing.roll;
    const to = onto ? landing(stage, thing, onto) : [from[0], 0, from[2]];
    return (t) => {
      thing.at = betweenPoints(from, to, gravity(t));
      thing.roll = roll + turns * 360 * t;
    };
  },
};

/** The base position that puts a thing's middle on a target. */
export function landing(stage, thing, target) {
  const [x, y, z] = stage.place(target);
  if (target !== 'camera') return [x, y, z];
  // Stop just short of the lens, where the thing still fills it.
  const yaw = (stage.camera.yaw * Math.PI) / 180;
  const pitch = (stage.camera.pitch * Math.PI) / 180;
  const gap = 0.35 * Math.min(thing.size[0], thing.size[1]) + (thing.shape === 'box' ? thing.size[2] / 2 : 0);
  const ahead = Math.cos(pitch) * gap;
  return [x + Math.sin(yaw) * ahead, y + Math.sin(pitch) * gap - thing.size[1] / 2, z + Math.cos(yaw) * ahead];
}
