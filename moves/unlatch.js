import { shortOf } from '../engine/arms.js';
import { between, journey, smooth } from './ease.js';

// Timed from films of people who open doors, seen from their own eyes.
const PRESSING = [0.04, 0.42]; // seconds in which the handle goes down, once the hand is on it
const COMES_FREE = 0.36; // seconds until the door gives, just before the handle is all the way down
const SETTING_OFF = 0.35; // seconds that getting going and stopping add to a door
const SWINGING = 75; // degrees a second
const HEAVY = [0.35, 0.6]; // how much of its time a door takes to get going, and to slow down once it is let go
const LETS_GO = 0.42; // part of the way the door has gone when the hand leaves it, if the arm is long enough
const TOO_SHORT = 0.03; // metres; when an arm is this much too short to go on, the hand lets go
const LEAVING = 0.75; // seconds the hand takes to come away
const SPRINGS_BACK = 0.2; // seconds the handle takes to come up again
const OPENS = 0.2; // seconds in which the fingers let go: half of them before the hand leaves, half after
const RELAXED = 0.45; // how far the fingers of a hand that does nothing are bent
const GIVES = 0.28; // seconds in which the wrist comes back once the handle is let go
const FURTHEST = 0.3; // metres the body goes along at most
const BRISK = 1.3; // times the usual pace for someone who is walking and goes straight on

export default {
  name: 'unlatch',
  about: 'A hand of the person on the feed opens a door by its handle: it presses the handle, pushes or pulls until the door comes free, goes along with it and lets go. Let the hand "reach" for the handle first.',
  settings: {
    thing: { type: 'thing', required: true, about: 'the door or the lid' },
    by: { type: 'thing', required: true, about: 'the arm whose hand is on the handle' },
    handle: { type: 'thing', about: 'the handle, if it is a thing of its own that turns' },
    degrees: { type: 'number', about: 'how far the handle turns about its middle; leave out for one that opens on a hinge, by its "swing"' },
    lean: { type: 'number', default: 0, about: 'how much of the way of the hand the body goes along, 0 to 1; leave out if they walk through while the door opens' },
    onward: { type: 'flag', about: 'true when they come walking and go straight on through the door: a little brisker, so that it is out of their way' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace: (stage, settings) => plan(stage, settings).seconds / (settings.hurry ? 2 : settings.onward ? BRISK : 1),
  start(stage, settings) {
    const { by, handle: name, degrees = 0, lean } = settings;
    const { camera } = stage;
    const door = stage.thing(settings.thing);
    const arm = stage.thing(by);
    if (arm.shape !== 'arm' || !arm.visible) throw new Error(`"${by}" has nothing to open "${settings.thing}" with; let it "reach" for the handle first`);
    const handle = name && stage.thing(name);
    const { swings, leaves: latest, seconds } = plan(stage, settings);
    const from = { open: door.open, roll: handle?.roll, handle: handle?.open, turn: arm.turn, at: [...arm.at], eyes: camera.at };
    const pose = arm.grasp.to;
    const short = shortOf(arm, camera);
    let { eyes } = from;
    let leaves = latest;
    let last = from.at; // where the hand could still hold on
    let bent = 0; // degrees at the wrist when it let go
    const goAlong = () => {
      stage.settle();
      const way = [0, 2].map((i) => (arm.at[i] - from.at[i]) * lean);
      const far = Math.hypot(...way);
      const share = far > 0.001 ? (FURTHEST * (1 - Math.exp(-far / FURTHEST))) / far : 0;
      eyes = camera.at = [from.eyes[0] + way[0] * share, from.eyes[1], from.eyes[2] + way[1] * share];
    };
    return (t) => {
      const now = t * seconds;
      const pressed = smooth(part(now, ...PRESSING)) * (1 - smooth(part(now, leaves, leaves + SPRINGS_BACK)));
      door.open = between(from.open, 1, journey(part(now, COMES_FREE, COMES_FREE + swings), ...HEAVY));
      if (degrees) handle.roll = from.roll + degrees * pressed;
      else if (handle) handle.open = between(from.handle, 1, pressed);
      if (now < leaves) {
        if (lean && camera.at === eyes) goAlong(); // until they walk on
        stage.settle();
        // A door that gets away from someone goes on without them.
        if (shortOf(arm, camera) > short + TOO_SHORT) leaves = now;
        else [last, bent] = [[...arm.at], arm.follows];
      }
      const left = part(now, leaves, leaves + LEAVING);
      arm.turn = from.turn + (now < leaves ? 0 : bent * (1 - smooth(part(now, leaves, leaves + GIVES))));
      if (now >= leaves) {
        arm.reach = { from: { at: last }, to: {}, amount: smooth(left), over: 0 };
      }
      const opened = part(now, leaves - OPENS / 2, leaves + OPENS / 2);
      if (opened > 0) arm.grasp = { from: pose, to: 'open', amount: (1 - RELAXED) * smooth(opened) };
      if (t >= 1) arm.visible = false;
    };
  },
};

/** What happens when, in seconds at the usual pace. */
function plan(stage, { thing }) {
  const { swing } = stage.thing(thing);
  const swings = SETTING_OFF + Math.abs(swing) / SWINGING;
  let gone = 0;
  while (journey(gone, ...HEAVY) < LETS_GO) gone += 0.01;
  const leaves = COMES_FREE + gone * swings;
  return { swings, leaves, seconds: Math.max(COMES_FREE + swings, leaves + LEAVING) };
}

/** How far a time is from start to end, 0 to 1. */
const part = (time, start, end) => Math.min(1, Math.max(0, (time - start) / (end - start)));
