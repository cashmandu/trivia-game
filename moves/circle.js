import { between, steady } from './ease.js';

const RAMP = 0.2; // of the time, to get going and again to stop

export default {
  name: 'circle',
  about: 'A thing goes round and round a place, closing in if asked: rollers, sharks, vultures, wrapping someone up.',
  settings: {
    thing: { type: 'thing', required: true },
    around: { type: 'place', default: 'camera' },
    turns: { type: 'number', default: 1, about: 'times round; negative goes the other way' },
    closeTo: { type: 'number', about: 'metres from the middle at the end; stays the same distance if left out' },
    seconds: { type: 'seconds', default: 2 },
  },
  start(stage, { thing: name, around, turns, closeTo }) {
    const thing = stage.thing(name);
    const [x, , z] = stage.place(around);
    const [east, north] = [thing.at[0] - x, thing.at[2] - z];
    const angle = Math.atan2(east, north);
    const distance = Math.hypot(east, north);
    return (time) => {
      const t = steady(time, RAMP);
      const now = angle + turns * t * Math.PI * 2;
      const away = between(distance, closeTo ?? distance, t);
      thing.at = [x + Math.sin(now) * away, thing.at[1], z + Math.cos(now) * away];
    };
  },
};
