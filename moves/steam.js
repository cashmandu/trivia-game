import { color as paintOf } from '../engine/surface.js';
import { puffOf } from '../engine/steam.js';
import { scatter } from '../engine/lens.js';

export default {
  name: 'steam',
  about: 'Steam or smoke shoots out of something, slows down, swells, drifts up and thins out. It rolls along a floor or a ceiling it hits, and keeps coming from wherever the thing goes.',
  settings: {
    from: { type: 'place', required: true, about: 'where it comes out' },
    toward: { type: 'point', default: [0, 1, 0], about: 'which way, as [east, up, north]; its length does not matter' },
    speed: { type: 'number', default: 3, about: 'metres a second as it comes out; 0.3 only seeps out' },
    count: { type: 'number', default: 24, about: 'how many puffs in all' },
    size: { type: 'number', default: 0.1, about: 'metres across as it comes out' },
    wide: { type: 'number', default: 0.05, about: 'metres round the place that it comes from, for something that leaks all over' },
    spread: { type: 'number', default: 0.2, about: 'how far it fans out: 0 is a straight jet, 1 is all round' },
    rise: { type: 'number', default: 0.6, about: 'metres a second it ends up drifting upward; less than 0 sinks, like cold fog' },
    lasts: { type: 'number', default: 1.8, about: 'seconds a puff takes to be gone' },
    thick: { type: 'number', default: 0.8, about: 'how much of what is behind it is hidden, 0 to 1' },
    color: { type: 'color', default: '#f1f0ec' },
    seconds: { type: 'seconds', default: 1 },
  },
  start(stage, { from, toward, speed, count, size, wide, spread, rise, lasts, thick, color, seconds }) {
    const long = Math.hypot(...toward) || 1;
    const way = toward.map((value) => value / long);
    let out = 0;
    let before = null; // where it came out a picture ago, and when
    return (t) => {
      const at = stage.place(from);
      const due = Math.round(count * t);
      const passed = before ? (t - before.t) * seconds : 0;
      const along = passed > 0 ? at.map((value, k) => (value - before.at[k]) / passed) : [0, 0, 0];
      for (let i = out; i < due; i++) {
        const seed = Math.round(stage.time * 600) + i * 37;
        const some = (salt) => scatter(seed, salt) * 2 - 1;
        const push = speed * (0.75 + scatter(seed, 24) * 0.5);
        // Those of one picture left one after the other, so they do not come out as one lump.
        const since = passed * ((due - i - 0.5) / (due - out));
        const velocity = way.map((value, k) => (value + some(21 + k) * spread) * push + along[k] * 0.5);
        const start = at.map((value, k) => value + some(25 + k) * wide - along[k] * since + velocity[k] * since);
        stage.puffs.push(puffOf({ at: start, velocity, size: size * (0.7 + scatter(seed, 28) * 0.6), color: paintOf(color), lasts: lasts * (0.7 + scatter(seed, 29) * 0.6), rise, thick, seed }));
      }
      out = due;
      before = { at, t };
    };
  },
};
