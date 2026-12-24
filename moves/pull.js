import { between, smooth } from './ease.js';

export default {
  name: 'pull',
  about: 'Everything loose is dragged to one place, harder and harder: leaves, dust and drops fly there and are gone, and what "dangles" or "slips" leans that way. A broken window high up, a drain, a hole in time. It goes on until it is 0 again or the scene moves to another room.',
  settings: {
    at: { type: 'place', required: true, about: 'where it all goes' },
    strength: { type: 'number', default: 12, about: 'how hard: 5 lifts leaves close by, 20 clears a yard, 0 ends it' },
    seconds: { type: 'seconds', default: 1.5, about: 'time to reach that' },
  },
  start(stage, { at, strength }) {
    const from = stage.pull?.strength ?? 0;
    const place = stage.place(at);
    return (t) => {
      const now = between(from, strength, smooth(t));
      stage.pull = now > 0 ? { at: place, strength: now } : null;
    };
  },
};
