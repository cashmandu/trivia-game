import { smooth } from './ease.js';

export default {
  name: 'swing',
  about: 'A thing swings side to side and settles. Set "hangs" on the thing to swing it from its top.',
  settings: {
    thing: { type: 'thing', required: true },
    degrees: { type: 'number', default: 35, about: 'how far the first swing goes' },
    times: { type: 'number', default: 2, about: 'full swings, there and back' },
    seconds: { type: 'seconds', default: 2 },
  },
  start(stage, { thing: name, degrees, times }) {
    const thing = stage.thing(name);
    const from = thing.roll;
    return (t) => {
      thing.roll = from + Math.sin(t * times * Math.PI * 2) * degrees * (1 - t) * smooth(Math.min(1, t * times * 4)); // full by the first turn back
    };
  },
};
