import { between, smooth } from './ease.js';

export default {
  name: 'spin',
  about: 'A thing starts spinning like a wheel and keeps going until something stops it, or turns so many degrees and stops by itself.',
  settings: {
    thing: { type: 'thing', required: true },
    speed: { type: 'number', default: 180, about: 'degrees per second; 0 stops it' },
    degrees: { type: 'number', about: 'instead of "speed": it turns just so far in "seconds" and stands still again, as gently as a look that takes as long, so that the two stay together' },
    seconds: { type: 'seconds', default: 0.5, about: 'time to reach that speed' },
  },
  start(stage, { thing: name, speed, degrees }) {
    const thing = stage.thing(name);
    if (degrees !== undefined) {
      const { roll } = thing;
      thing.spin = 0;
      return (t) => {
        thing.roll = between(roll, roll + degrees, smooth(t));
      };
    }
    const from = thing.spin;
    return (t) => {
      thing.spin = between(from, speed, smooth(t));
    };
  },
};
