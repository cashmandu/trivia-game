import { betweenPoints } from './ease.js';
import { landing } from './fall.js';

export default {
  name: 'throw',
  about: 'A thing hurtles in an arc. Aim it at "camera" to hit the lens.',
  settings: {
    thing: { type: 'thing', required: true },
    at: { type: 'place', default: 'camera', about: 'the target' },
    arc: { type: 'number', default: 0.4, about: 'how high it curves, in metres' },
    turns: { type: 'number', default: 1, about: 'full spins on the way' },
    seconds: { type: 'seconds', default: 0.8 },
  },
  start(stage, { thing: name, at, arc, turns }) {
    const thing = stage.thing(name);
    thing.carried = null; // whoever held it lets go
    const from = [...thing.at];
    const to = landing(stage, thing, at);
    const roll = thing.roll;
    thing.spin = 0;
    return (t) => {
      thing.at = betweenPoints(from, to, t);
      thing.at[1] += Math.sin(Math.PI * t) * arc;
      thing.roll = roll + turns * 360 * t;
    };
  },
};
