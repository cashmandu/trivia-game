import { betweenPoints, smooth } from './ease.js';

export default {
  name: 'slide',
  about: 'A thing or a person glides to a place: guests strolling, a crate being pushed.',
  settings: {
    thing: { type: 'thing', required: true },
    to: { type: 'place', required: true },
    seconds: { type: 'seconds', default: 2 },
  },
  start(stage, { thing: name, to }) {
    const thing = stage.thing(name);
    const from = [...thing.at];
    const target = stage.place(to);
    return (t) => {
      thing.at = betweenPoints(from, target, smooth(t));
    };
  },
};
