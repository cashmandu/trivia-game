import { toDegrees, toRadians } from '../engine/camera.js';
import { between, gravity, smooth } from './ease.js';

const GRAVITY = 9.8;
const LETS_GO = 82; // degrees up at which a lid no longer needs a hand
const REBOUND = 0.22; // how much of its speed it keeps when it reaches the end of its hinge
const PRESSED = 0.45; // how much of the time a spring takes to get there
const LIFTING = 0.6; // how much of the time lifting it takes; the rest is for the fall
const HEAVE = 1.9; // how it is lifted: slow at first, and still going when it is let go
const FOLLOWS = 25; // degrees a second; a hand sees it past the top
const SETTLED = 10; // degrees a second; it doesn't bounce from less
const LONGEST = 1.5; // seconds
const STEP = 1 / 240;

export default {
  name: 'open',
  about: 'A door or lid swings open.',
  settings: {
    thing: { type: 'thing', required: true },
    amount: { type: 'number', default: 1, about: 'how far: 1 is all the way, 0.1 is on the latch' },
    falls: { type: 'flag', about: 'true for a heavy lid that goes past the top: from there it falls open by itself, and bounces a little' },
    springs: { type: 'flag', about: 'true for something with a spring in it, that flies open and quivers' },
    hits: { type: 'flag', about: 'true if something is in its way: it goes faster and faster and stops dead' },
    evenly: { type: 'flag', about: 'true for a door that closes or opens by itself: it neither starts nor stops gently' },
    seconds: { type: 'seconds', default: 0.8, about: 'until it is open; anything it does after that takes a little longer' },
  },
  start(stage, { thing: name, amount, falls, springs, hits, evenly, seconds }) {
    const thing = stage.thing(name);
    const from = thing.open;
    const way = falls ? falling(thing, from, amount, seconds) : springs ? sprung : hits ? gravity : evenly ? (t) => t : smooth;
    return (t) => {
      thing.open = between(from, amount, way(t));
      if (hits && t >= 1) stage.startle(thing.at, 0.3);
    };
  },
};

/** Flies open, hits the end of its hinge and comes back twice, less and less. */
function sprung(t) {
  if (t < PRESSED) return Math.sin((t / PRESSED) * (Math.PI / 2)) ** 1.5;
  const after = (t - PRESSED) / (1 - PRESSED);
  return 1 - 0.07 * Math.abs(Math.sin(after * Math.PI * 2)) * (1 - after) ** 1.5;
}

/**
 * A lid that is lifted until it is nearly upright, and then falls the way a
 * real one does. The fall is worked out ahead, a small step at a time.
 */
function falling({ swing, size }, from, amount, seconds) {
  const [start, end] = [from * swing, amount * swing];
  if (end <= 90 || start >= LETS_GO) return smooth;
  const lifting = seconds * LIFTING;
  const long = (size[2] ?? size[1]) * 0.67; // it is as heavy at its hinge as at its edge
  let speed = ((LETS_GO - start) / lifting) * (2 * HEAVE - 3 * (HEAVE - 1)); // degrees a second when it is let go
  let angle = LETS_GO;
  const fall = [angle];
  while (fall.length < LONGEST / STEP) {
    speed += toDegrees((-Math.cos(toRadians(angle)) * GRAVITY) / long) * STEP;
    speed = angle < 90 ? Math.max(speed, FOLLOWS) : speed;
    angle += speed * STEP;
    if (angle >= end) {
      if (speed < SETTLED) break;
      [angle, speed] = [end, -speed * REBOUND];
    }
    fall.push(angle);
  }
  return (t) => {
    const lift = Math.min(1, t / LIFTING);
    const at = lift < 1 ? between(start, LETS_GO, lift * lift * (HEAVE - (HEAVE - 1) * lift)) : fall[Math.floor(((t - LIFTING) / (1 - LIFTING)) * fall.length)] ?? end;
    return (at - start) / (end - start);
  };
}
