import { between, betweenPoints, smooth } from './ease.js';
import { middleOf } from './launch.js';

export default {
  name: 'tilt',
  about: 'Something in the air turns over about its own middle, and can drift to a place as it does: a wheel laying itself flat, a drone banking.',
  settings: {
    thing: { type: 'thing', required: true },
    degrees: { type: 'number', default: 90, about: 'how far it ends up tipped forward; 90 is flat, face down' },
    to: { type: 'place', about: 'where its middle ends up; where it was if left out' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, degrees, to }) {
    const thing = stage.thing(name);
    const tip = thing.tip;
    const from = middleOf(thing);
    const target = to ? stage.place(to) : from;
    return (t) => {
      thing.tip = between(tip, degrees, smooth(t));
      const base = middleOf({ ...thing, at: [0, 0, 0] });
      thing.at = betweenPoints(from, target, smooth(t)).map((value, i) => value - base[i]);
    };
  },
};
