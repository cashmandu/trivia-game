import { between, betweenPoints, smooth } from './ease.js';

const SINKS = 0.95; // metres a second
const SWING = 1.1; // seconds from one side to the other and back
const DIPS = 0.4; // how much higher it is at the end of a swing than in the middle, for each metre it goes to the side
const FLAT = 0.25; // part of the way down in which the last swing gets smaller and smaller

export default {
  name: 'flutter',
  about: 'Something flat and light sinks like a sheet of paper: it glides from side to side, higher at each end of a swing, and lies down where you want it.',
  settings: {
    thing: { type: 'thing', required: true, about: 'a thin box that lies flat, or a model' },
    to: { type: 'place', required: true, about: 'where the middle of its underside comes to lie' },
    swing: { type: 'number', default: 0.3, about: 'metres it goes to each side; negative sets off to its left first' },
    bank: { type: 'number', default: 24, about: 'degrees it leans at the end of a swing' },
    lean: { type: 'number', default: 0, about: 'degrees it ends up tipped forward, to lie against something' },
    seconds: { type: 'seconds', about: 'leave out for how long a sheet of paper takes, about a second for each metre' },
  },
  pace: (stage, { thing, to }) => Math.max(0.6, (stage.thing(thing).at[1] - stage.place(to)[1]) / SINKS),
  start(stage, { thing: name, to, swing, bank, lean, seconds }) {
    const thing = stage.thing(name);
    thing.carried = null;
    const from = [...thing.at];
    const target = stage.place(to);
    const { roll, tip, yaw } = thing;
    const swings = Math.max(1, Math.round(seconds / SWING)); // whole ones, so that it ends in the middle
    const side = [Math.cos((yaw * Math.PI) / 180), -Math.sin((yaw * Math.PI) / 180)]; // to its own right
    return (t) => {
      const left = Math.min(1, t / FLAT, (1 - t) / FLAT);
      const share = smooth(Math.max(0, left)) * Math.sin(t * swings * Math.PI * 2);
      const middle = betweenPoints(from, target, t);
      const aside = swing * share;
      thing.at = [middle[0] + side[0] * aside, middle[1] + DIPS * Math.abs(swing) * share * share, middle[2] + side[1] * aside];
      thing.roll = between(roll, 0, t) + bank * share * Math.sign(swing);
      thing.tip = between(tip, lean, smooth(t));
    };
  },
};
