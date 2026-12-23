import { betweenPoints, gravity } from './ease.js';

const GAP = 0.3; // metres left between it and the target

export default {
  name: 'charge',
  about: 'A thing rushes along the ground, faster and faster, and stops right up against its target: cars, bulls, guards.',
  settings: {
    thing: { type: 'thing', required: true },
    at: { type: 'place', default: 'camera', about: 'the target' },
    seconds: { type: 'seconds', default: 1 },
  },
  start(stage, { thing: name, at }) {
    const thing = stage.thing(name);
    const from = [...thing.at];
    const [x, , z] = stage.place(at);
    const distance = Math.hypot(x - from[0], z - from[2]);
    const reach = Math.max(0, distance - GAP - halfDepth(thing, x - from[0], z - from[2])) / (distance || 1);
    const to = [from[0] + (x - from[0]) * reach, from[1], from[2] + (z - from[2]) * reach];
    return (t) => {
      thing.at = betweenPoints(from, to, gravity(t));
    };
  },
};

/** How far something solid sticks out from its middle in the direction it is heading. */
function halfDepth(thing, east, north) {
  if (!thing.size[2]) return 0;
  const angle = Math.atan2(east, north) - (thing.yaw * Math.PI) / 180;
  const [width, , depth] = thing.size;
  const toSide = width / 2 / Math.abs(Math.sin(angle));
  const toFront = depth / 2 / Math.abs(Math.cos(angle));
  return Math.min(toSide, toFront);
}
