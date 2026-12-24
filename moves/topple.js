import { between, gravity } from './ease.js';

export default {
  name: 'topple',
  about: 'A thing tips over from its base, toward whoever is in front of it.',
  settings: {
    thing: { type: 'thing', required: true },
    degrees: { type: 'number', default: 85, about: '90 is flat on the floor; negative tips it away' },
    seconds: { type: 'seconds', default: 1 },
  },
  start(stage, { thing: name, degrees }) {
    const thing = stage.thing(name);
    const from = thing.tip;
    return (t) => {
      thing.tip = between(from, degrees, gravity(t));
      if (t >= 1) stage.startle(thing.at, Math.min(1, 0.3 + thing.size[1] / 2));
    };
  },
};
