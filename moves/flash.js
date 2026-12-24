import { betweenPoints } from './ease.js';

export default {
  name: 'flash',
  about: 'A burst of light in the room that fades away: gunshots, lightning, cameras, explosions. Give it a "to" and it sweeps, like headlights.',
  settings: {
    at: { type: 'place', required: true },
    to: { type: 'place', about: 'where the light travels to, if it moves' },
    color: { type: 'color', default: '#fff1cc' },
    reach: { type: 'number', default: 8, about: 'how far the light gets, in metres' },
    seconds: { type: 'seconds', default: 0.4 },
  },
  start(stage, { at, to, color, reach }) {
    const from = stage.place(at);
    const end = to ? stage.place(to) : from;
    const light = { at: from, color, reach, strength: 1 };
    stage.flashes.add(light);
    if (!to) stage.startle(from, 0.9);
    return (t) => {
      light.at = betweenPoints(from, end, t);
      // A sweep stays bright for most of its way.
      light.strength = to ? Math.min(1, (1 - t) * 4) : 1 - t;
      if (t >= 1) stage.flashes.delete(light);
    };
  },
};
