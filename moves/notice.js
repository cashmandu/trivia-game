import { scatter } from '../engine/lens.js';
import { seedOf } from '../engine/body.js';

const LATEST = 0.5; // seconds after which everyone has heard

export default {
  name: 'notice',
  about: 'Someone looks round at the person on the feed, or at something else, for a while: heads that turn after a loud voice. Eyes first, then the head, each in their own time. It goes on by itself, so nothing waits for it.',
  settings: {
    thing: { type: 'thing', required: true },
    at: { type: 'place', about: 'what they look at; leave out for the person on the feed' },
    stay: { type: 'number', default: 2.5, about: 'for how many seconds' },
    seconds: { type: 'seconds', default: 0 },
  },
  start(stage, { thing: name, at, stay }) {
    const thing = stage.thing(name);
    const from = stage.time + scatter(seedOf(name), 18) * LATEST;
    thing.looking = { at: at ? stage.place(at) : 'camera', from, until: from + stay };
    return () => {};
  },
};
