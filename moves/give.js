import { toRadians } from '../engine/camera.js';

const LOWEST = 0.15; // part of the time after which it is as low as it gets

export default {
  name: 'give',
  about: 'What is held up gives way under a weight that lands in it, and comes back up. Use it at once for both hands and for what they caught.',
  settings: {
    thing: { type: 'thing', required: true },
    metres: { type: 'number', default: 0.06, about: 'how far down it goes' },
    seconds: { type: 'seconds', default: 0.7 },
  },
  start(stage, { thing: name, metres }) {
    const thing = stage.thing(name);
    const held = thing.shape === 'arm' && thing.reach.to;
    if (held && !held.inFront) throw new Error(`"${name}" is not held up, so nothing can land in it; "reach" with "inFront" first`);
    let low = 0;
    return (t) => {
      const more = metres * giving(t) - low;
      low += more;
      if (held) held.inFront = lower(held.inFront, more, toRadians(stage.camera.pitch));
      else thing.at = [thing.at[0], thing.at[1] - more, thing.at[2]];
    };
  },
};

/** Down at once, and back up slower and slower, from 0 to 1 and back to 0. */
function giving(t) {
  const along = t / LOWEST;
  return along * Math.exp(1 - along) * (1 - t ** 4);
}

/** A point in front of the eyes, [right, up, ahead], moved straight down in the room, wherever the eyes look. */
const lower = ([right, up, ahead], metres, pitch) => [right, up - metres * Math.cos(pitch), ahead - metres * Math.sin(pitch)];
