import { toRadians } from '../engine/camera.js';
import { between, smooth } from './ease.js';

export default {
  name: 'swell',
  about: 'A thing grows or shrinks about its own middle, and its light with it: a balloon, a flame, something coming to life.',
  settings: {
    thing: { type: 'thing', required: true },
    from: { type: 'number', about: 'how big it starts, compared with now; leave out for as it is' },
    times: { type: 'number', default: 1, about: 'how big it ends up, compared with now: 2 is twice as big' },
    hits: { type: 'flag', about: 'true for something that hits the person on the feed as it opens, such as an airbag: their head is knocked back' },
    evenly: { type: 'flag', about: 'true for something that does not start or stop, such as a ring that spreads over water' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, from, times, evenly, hits }) {
    const thing = stage.thing(name);
    const holder = thing.mount ?? thing; // a part's place is where it is on what it belongs to
    const { size, light } = thing;
    const at = [...holder.at];
    // Its middle is half its height up from its base, whichever way it is tipped over.
    const [tip, yaw] = [thing.tip, holder.yaw].map((degrees) => toRadians(degrees ?? 0));
    const up = [-Math.sin(tip) * Math.sin(yaw), Math.cos(tip), -Math.sin(tip) * Math.cos(yaw)];
    const middle = at.map((value, i) => value + (up[i] * size[1]) / 2);
    return (t) => {
      const now = between(from ?? 1, times, evenly ? t : smooth(t));
      thing.size = size.map((metres) => metres * Math.max(now, 0.001));
      if (light) thing.light = { ...light, strength: (light.strength ?? 1) * now };
      holder.at = middle.map((value, i) => value - (up[i] * thing.size[1]) / 2);
      if (hits && t >= 1) stage.jolt(stage.place(name), 1);
    };
  },
};
