import { between, smooth } from './ease.js';

const SMALLEST = 0.004; // an end that is still too far off to see

export default {
  name: 'fly',
  about: 'The flight through a tunnel gets faster or slower, its ribs twist more or less, or its end comes nearer. Whatever is left out stays as it is.',
  settings: {
    speed: { type: 'number', about: 'metres a second' },
    twist: { type: 'number', about: 'degrees the ribs turn for each metre; less than 0 is the other way' },
    end: { type: 'number', about: 'how big the light at the end is: 0 is out of sight, 1 fills the picture' },
    seconds: { type: 'seconds', default: 2 },
  },
  start(stage, { speed, twist, end }) {
    const { flight } = stage;
    if (!flight) throw new Error('There is no tunnel to fly through; go to a room with a "tunnel", or open one with "warp"');
    const from = { ...flight };
    return (t) => {
      const now = smooth(t);
      if (speed !== undefined) flight.speed = between(from.speed, speed, now);
      if (twist !== undefined) flight.twist = between(from.twist, twist, now);
      // Something twice as near looks twice as big, so it is the distance that changes evenly.
      if (end !== undefined) flight.end = now >= 1 ? end : 1 / between(1 / Math.max(from.end, SMALLEST), 1 / Math.max(end, SMALLEST), now);
    };
  },
};
