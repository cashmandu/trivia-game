import { steady } from './ease.js';
import { rampOf, walkTime } from './pace.js';
import { pathThrough } from './path.js';

export default {
  name: 'slide',
  about: 'A thing or a person glides to a place: guests strolling, a crate being pushed.',
  settings: {
    thing: { type: 'thing', required: true },
    via: { type: 'places', default: [], about: 'places to pass through on the way; corners are rounded off' },
    to: { type: 'place', required: true },
    hurry: { type: 'flag', about: 'true for twice the usual pace: someone running' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace of someone walking' },
  },
  pace: (stage, settings) => walkTime(route(stage, settings).length, settings.hurry),
  start(stage, settings) {
    const thing = stage.thing(settings.thing);
    const path = route(stage, settings);
    const ramp = rampOf(path.length, settings.seconds ?? walkTime(path.length, settings.hurry), settings.hurry);
    if (path.length < 0.001) return () => {};
    return (t) => {
      thing.at = path.at(steady(t, ramp) * path.length);
    };
  },
};

const route = (stage, { thing, via, to }) => pathThrough([stage.thing(thing).at, ...via.map((place) => stage.place(place)), stage.place(to)]);
