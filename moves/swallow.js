import { between } from './ease.js';
import { middleOf } from './launch.js';

const SMALLEST = 0.02; // of its size, as it goes
const BEFORE = 0.05; // metres from the place, towards the viewer, so that it is seen going in

export default {
  name: 'swallow',
  about: 'A thing comes loose and is sucked into a place, turning over and faster and faster. It gets smaller as it goes in, and is gone: a drain, a vacuum cleaner, a hole in time.',
  settings: {
    thing: { type: 'thing', required: true },
    into: { type: 'place', required: true },
    turns: { type: 'number', default: 0.5, about: 'how often it goes round like a wheel on the way' },
    lean: { type: 'number', default: 60, about: 'degrees it tips over on the way' },
    round: { type: 'number', default: 0.15, about: 'metres it swings out to the right on the way; less than 0 is to the left' },
    seconds: { type: 'seconds', default: 0.9 },
  },
  start(stage, { thing: name, into, turns, lean, round }) {
    const thing = stage.thing(name);
    thing.carried = null;
    const { size, tip, roll } = thing;
    const from = middleOf(thing);
    const place = stage.place(into);
    const { eye } = stage.camera;
    const far = Math.hypot(...eye.map((value, i) => value - place[i])) || 1;
    const to = place.map((value, i) => value + ((eye[i] - value) / far) * Math.min(BEFORE, far / 2));
    const yaw = (stage.camera.yaw * Math.PI) / 180;
    return (t) => {
      const gone = t ** 2.4; // the nearer it is, the harder it is pulled
      const out = round * Math.sin(Math.PI * gone ** 0.7);
      const middle = from.map((value, i) => between(value, to[i], gone));
      middle[0] += Math.cos(yaw) * out;
      middle[2] -= Math.sin(yaw) * out;
      thing.size = size.map((metres) => metres * between(1, SMALLEST, gone ** 1.5));
      thing.tip = tip + lean * gone;
      thing.roll = roll + turns * 360 * gone;
      const base = middleOf({ ...thing, at: [0, 0, 0] });
      thing.at = middle.map((value, i) => value - base[i]);
      if (t >= 1) thing.visible = false;
    };
  },
};
