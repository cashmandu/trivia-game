import { between, gravity, smooth } from './ease.js';

export default {
  name: 'sink',
  about: 'A thing, or the person on the feed, drops straight down: collapsing bridges, trapdoors, quicksand. Upward, it climbs.',
  settings: {
    thing: { type: 'thing', about: 'leave out to sink the person on the feed' },
    metres: { type: 'number', default: 1, about: 'negative goes up, such as onto a step' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, metres }) {
    const target = name ? stage.thing(name) : stage.camera;
    const from = target.at[1];
    const ease = metres < 0 ? smooth : gravity;
    return (t) => {
      target.at = [target.at[0], between(from, from - metres, ease(t)), target.at[2]];
    };
  },
};
