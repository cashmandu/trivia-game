import { between, gravity } from './ease.js';

export default {
  name: 'sink',
  about: 'A thing, or the person on the feed, drops straight down: collapsing bridges, trapdoors, quicksand.',
  settings: {
    thing: { type: 'thing', about: 'leave out to sink the person on the feed' },
    metres: { type: 'number', default: 1 },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, metres }) {
    const target = name ? stage.thing(name) : stage.camera;
    const from = target.at[1];
    return (t) => {
      target.at = [target.at[0], between(from, from - metres, gravity(t)), target.at[2]];
    };
  },
};
