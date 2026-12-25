import { between, betweenPoints, smooth } from './ease.js';
import { middleOf } from './launch.js';

export default {
  name: 'tilt',
  about: 'Something in the air turns over about its own middle, and can drift to a place as it does: a wheel laying itself flat, a drone banking.',
  settings: {
    thing: { type: 'thing', required: true },
    degrees: { type: 'number', default: 90, about: 'how far it ends up tipped forward; 90 is flat, face down' },
    to: { type: 'place', about: 'where its middle ends up; where it was if left out' },
    evenly: { type: 'flag', about: 'true for something that was already moving and does not stop, such as what floats about where nothing weighs anything' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, degrees, to, evenly }) {
    const thing = stage.thing(name);
    const holder = thing.mount ?? thing; // a part's place is where it is on what it belongs to
    const { tip } = thing;
    const standing = (at) => middleOf({ at, size: thing.size, tip: thing.tip, yaw: holder.yaw });
    const from = standing(holder.at);
    const target = to ? stage.place(to) : from;
    return (passed) => {
      const t = evenly ? passed : smooth(passed);
      thing.tip = between(tip, degrees, t);
      const base = standing([0, 0, 0]);
      holder.at = betweenPoints(from, target, t).map((value, i) => value - base[i]);
    };
  },
};
