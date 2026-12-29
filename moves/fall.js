import { betweenPoints, gravity } from './ease.js';

export default {
  name: 'fall',
  about: 'A thing drops, faster and faster. Aim it at "camera" to land on the lens.',
  settings: {
    thing: { type: 'thing', required: true },
    onto: { type: 'place', about: 'where it lands; straight down to the floor if left out' },
    turns: { type: 'number', default: 0, about: 'full tumbles on the way down' },
    lean: { type: 'number', default: 0, about: 'degrees it tips forward on the way, to land face first' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, onto, turns, lean }) {
    const thing = stage.thing(name);
    thing.carried = null; // whoever held it lets go
    const from = [...thing.at];
    const { roll, tip } = thing;
    const to = onto ? landing(stage, thing, onto, tip + lean) : [from[0], 0, from[2]];
    return (t) => {
      thing.at = betweenPoints(from, to, gravity(t));
      thing.roll = roll + turns * 360 * gravity(t);
      thing.tip = tip + lean * gravity(t);
      if (t < 1) return;
      const jolts = Math.min(1, Math.max(...thing.size)); // a key on the floor shakes nobody
      stage.startle(thing.at, Math.min(1, 0.3 + thing.size[1] / 2), { jolts });
      stage.ripple(thing.at, 1);
    };
  },
};

/** The base position that puts a thing's middle on a target, once it leans this many degrees. */
export function landing(stage, thing, target, lean = thing.tip) {
  const [x, y, z] = stage.place(target);
  if (target !== 'camera') return [x, y, z];
  // Stop just short of the lens, where the thing still fills it.
  const yaw = (stage.camera.yaw * Math.PI) / 180;
  const pitch = (stage.camera.pitch * Math.PI) / 180;
  const gap = 0.35 * Math.min(thing.size[0], thing.size[1]) + (thing.size[2] ?? 0) / 2;
  const ahead = Math.cos(pitch) * gap;
  // Leaning tips the middle forward, off the base.
  const [tip, turn, half] = [(lean * Math.PI) / 180, (thing.shape === 'card' ? yaw : (thing.yaw * Math.PI) / 180), thing.size[1] / 2];
  const forward = Math.sin(tip) * half;
  return [
    x + Math.sin(yaw) * ahead + Math.sin(turn) * forward,
    y + Math.sin(pitch) * gap - Math.cos(tip) * half,
    z + Math.cos(yaw) * ahead + Math.cos(turn) * forward,
  ];
}
