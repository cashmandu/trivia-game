import { between, smooth } from './ease.js';

export default {
  name: 'open',
  about: 'A door or lid swings open.',
  settings: {
    thing: { type: 'thing', required: true },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name }) {
    const thing = stage.thing(name);
    const from = thing.open;
    return (t) => {
      thing.open = between(from, 1, smooth(t));
    };
  },
};
