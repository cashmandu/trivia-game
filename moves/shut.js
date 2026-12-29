import { between, gravity } from './ease.js';

export default {
  name: 'shut',
  about: 'A door or lid slams shut.',
  settings: {
    thing: { type: 'thing', required: true },
    seconds: { type: 'seconds', default: 0.4 },
    rocks: { type: 'number', default: 1, about: 'how much the car it belongs to rocks: 1 is a slam, 0.1 is a soft click, 0 not at all' },
  },
  start(stage, { thing: name, rocks }) {
    const thing = stage.thing(name);
    const from = thing.open;
    return (t) => {
      thing.open = between(from, 0, gravity(t));
      if (t >= 1) stage.startle(thing.at, 0.4, { rocks });
    };
  },
};
