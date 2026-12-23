import { between, smooth } from './ease.js';

export default {
  name: 'spin',
  about: 'A thing starts spinning like a wheel and keeps going until something stops it.',
  settings: {
    thing: { type: 'thing', required: true },
    speed: { type: 'number', default: 180, about: 'degrees per second; 0 stops it' },
    seconds: { type: 'seconds', default: 0.5, about: 'time to reach that speed' },
  },
  start(stage, { thing: name, speed }) {
    const thing = stage.thing(name);
    const from = thing.spin;
    return (t) => {
      thing.spin = between(from, speed, smooth(t));
    };
  },
};
