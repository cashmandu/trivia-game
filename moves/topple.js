import { toDegrees, toRadians } from '../engine/camera.js';
import { between, gravity } from './ease.js';

const GRAVITY = 9.8;
const NUDGED = 4; // degrees it is over when it begins to go by itself
const REBOUND = 0.18; // how much of its speed is left when it hits the ground
const SETTLED = 12; // degrees a second; it doesn't bounce from less
const NUDGE = 0.3; // seconds the push takes
const STEP = 1 / 240;

export default {
  name: 'topple',
  about: 'A thing tips over from its base, toward whoever is in front of it.',
  settings: {
    thing: { type: 'thing', required: true },
    degrees: { type: 'number', default: 85, about: '90 is flat on the floor; negative tips it away' },
    falls: { type: 'flag', about: 'true for something tall and heavy that goes over by itself after a push: hardly at first, then all at once, and it bounces a little. Leave out "seconds" with it' },
    tall: { type: 'number', about: 'with "falls": metres; how tall it is taken to be, for something small that goes over together with something tall. Its own height if left out' },
    seconds: { type: 'seconds', about: 'leave out for 1, or with "falls" for how long it really takes' },
  },
  pace: (stage, { thing, degrees, falls, tall }) => (falls ? falling(stage.thing(thing), degrees, tall).seconds : 1),
  start(stage, { thing: name, degrees, falls, tall }) {
    const thing = stage.thing(name);
    const from = thing.tip;
    const way = falls ? falling(thing, degrees, tall).way : gravity;
    return (t) => {
      thing.tip = between(from, degrees, way(t));
      if (t >= 1) stage.startle(thing.at, Math.min(1, 0.3 + thing.size[1] / 2));
    };
  },
};

/** The way something tall goes over, as a share of the whole, for 0 to 1 of the time. Worked out ahead, a small step at a time. */
function falling({ tip, size }, degrees, tall = size[1]) {
  const all = Math.abs(degrees - tip);
  const nudged = Math.min(NUDGED, all / 2);
  let angle = nudged;
  let speed = (2 * nudged) / NUDGE;
  const fall = [];
  for (let i = 0; i * STEP < NUDGE; i++) fall.push(nudged * gravity((i * STEP) / NUDGE));
  while (fall.length * STEP < 6) {
    speed += toDegrees((1.5 * GRAVITY * Math.sin(toRadians(Math.min(90, angle)))) / tall) * STEP;
    angle += speed * STEP;
    if (angle >= all) {
      if (speed < SETTLED) break;
      [angle, speed] = [all, -speed * REBOUND];
    }
    fall.push(angle);
  }
  return { seconds: fall.length * STEP, way: (t) => (t < 1 ? fall[Math.min(fall.length - 1, Math.floor(t * fall.length))] / all : 1) };
}
