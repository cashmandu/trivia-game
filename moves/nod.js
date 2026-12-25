import { smooth } from './ease.js';

const DOWN = 0.35; // part of the time in which the head goes down
const UP = 0.45; // after which it comes back up, slower

export default {
  name: 'nod',
  about: 'Someone nods, once: their head goes down a little and comes back up, and only their head. For a greeting, thanks or a yes. Never while they talk.',
  settings: {
    thing: { type: 'thing', required: true },
    metres: { type: 'number', default: 0.035, about: 'how far down their chin goes' },
    seconds: { type: 'seconds', default: 0.75 },
  },
  start(stage, { thing: name, metres }) {
    const thing = stage.thing(name);
    if (!thing.eyes) throw new Error(`"${name}" has no "eyes", so nobody knows where their head ends and they can't nod`);
    return (t) => {
      thing.nod = metres * (t < DOWN ? smooth(t / DOWN) : t < UP ? 1 : 1 - smooth((t - UP) / (1 - UP)));
    };
  },
};
