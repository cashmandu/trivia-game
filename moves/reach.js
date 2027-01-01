import { HANDS, shortOf } from '../engine/arms.js';
import { between, reaching, smooth } from './ease.js';

const SETTING_OFF = 0.3; // seconds that getting going and stopping add
const SPEED = 1.5; // metres a second
const WITH_THE_WORDS = 0.1; // metres within which a hand held up only goes up and down with what they say
const AN_ARM = 0.8; // metres a hand usually goes to something it takes along
const CLOSING = 0.35; // when the fingers start to change, as part of the time
const TAKES_HOLD = ['grip', 'pinch', 'take', 'steer', 'cup']; // for these the hand opens on its way and closes on the thing
const WIDEST = 0.66; // part of the time after which the hand is widest open
const RELAXED = 0.45; // how far the fingers of a hand that does nothing are bent
const OVER = { grip: 0.05, take: 0.03 }; // metres a hand comes over what it takes hold of
const TRAILS = 14; // degrees the hand hangs back at the wrist while the arm is quickest
const FINGERS = 0.42; // seconds they take when the hand stays where it is
const BROUGHT = 2; // times as quickly a hand gets there when the walk brings it nearer
const CLOSE = 0.35; // metres from it at which the hand of someone who walks up to a thing begins to close

export default {
  name: 'reach',
  about: 'A hand of the person on the feed goes to something, takes hold of it, or goes away again, with the whole arm behind it. The thing has "shape": "arm".',
  settings: {
    thing: { type: 'thing', required: true },
    to: { type: 'place', about: 'what it reaches for' },
    on: { type: 'thing', about: 'the thing that "to" is measured on, as [x, y, z] in metres from the middle of its foot; the hand then goes along with it, as on a door handle' },
    inFront: { type: 'point', about: 'instead of "to": hold the hand up, as [right, up, ahead] in metres from the eyes; it then goes along with the view' },
    away: { type: 'flag', about: 'true to let go and bring the hand back down, out of sight' },
    down: { type: 'flag', about: 'true to let the arm hang down, with whatever is in the hand; it swings while they walk, and shows when they look down' },
    pose: { type: 'choice', choices: HANDS, about: 'what the fingers do on the way there' },
    over: { type: 'number', about: 'metres the hand comes over the thing before it lands on it; less than 0 comes from underneath' },
    turn: { type: 'number', about: 'degrees the hand is bent at the wrist, clockwise' },
    onward: { type: 'flag', about: 'true when they are still walking up to it: the walk brings the hand nearer, so it takes less time, and it closes once it is there' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace(stage, { thing: name, to, on, inFront, away, down, onward, hurry }) {
    const { eye } = stage.camera;
    const { visible, at, reach } = stage.thing(name);
    const beside = [eye[0], eye[1] - 0.75, eye[2]];
    const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
    const metres = () => {
      if (on && visible && reach.to.on === stage.thing(on)) return far(to, reach.to.at);
      if (on) return AN_ARM;
      if (inFront && visible && reach.to.inFront && far(inFront, reach.to.inFront) < WITH_THE_WORDS) return far(inFront, reach.to.inFront);
      const end = away || down ? beside : inFront ? [eye[0], eye[1] + inFront[1], eye[2] + inFront[2]] : stage.place(to);
      return far(end, visible ? at : beside);
    };
    const usual = to || inFront || away || down ? SETTING_OFF + metres() / (onward ? SPEED * BROUGHT : SPEED) : FINGERS;
    return usual / (hurry ? 2 : 1);
  },
  start(stage, { thing: name, to, on, inFront, away, down, pose, over, turn, onward }) {
    const arm = stage.thing(name);
    if (arm.shape !== 'arm') throw new Error(`"${name}" cannot reach for anything; only a thing with "shape": "arm" can`);
    const goes = Boolean(to || inFront || away || down);
    if (goes) {
      // From where it is now: along with what it held, if it was there.
      const { reach } = arm;
      const from = !arm.visible ? {} : reach.amount >= 1 ? reach.to : { at: arm.at };
      const end = away || down ? {} : inFront ? { inFront } : on ? { at: to, on: stage.thing(on), rolled: stage.thing(on).roll } : { at: stage.place(to) };
      arm.reach = { from, to: end, amount: 0, over: to ? (over ?? OVER[pose] ?? 0) : 0 };
    }
    if (pose) arm.piece = null; // no longer a picture from a take
    const fresh = !arm.visible;
    const held = arm.grasp.to;
    const wanted = pose ?? (away ? 'open' : held);
    const still = !fresh && held === wanted;
    const takes = Boolean(to) && TAKES_HOLD.includes(wanted) && !still;
    arm.grasp = { from: fresh ? wanted : held, to: wanted, amount: still ? 1 : 0 };
    const bent = fresh ? (turn ?? 0) : arm.turn + (goes ? arm.follows : 0);
    const trails = !goes ? 0 : arm.hand === 'left' ? -TRAILS : TRAILS;
    arm.visible = true;
    stage.settle();
    const journey = arm.reach;
    const fingers = (t) => {
      if (takes) return t < WIDEST ? between(fresh ? RELAXED : 0, fresh ? 0 : 0.5, smooth(t / WIDEST)) : between(fresh ? 0 : 0.5, 1, smooth((t - WIDEST) / (1 - WIDEST)));
      if (away) return (1 - RELAXED) * smooth(Math.min(1, t / 0.5));
      return smooth(goes ? Math.max(0, (t - CLOSING) / (1 - CLOSING)) : t);
    };
    const near = () => {
      stage.settle();
      return 1 - Math.min(1, shortOf(arm, stage.camera) / CLOSE);
    };
    return (t) => {
      if (goes && arm.reach !== journey) return; // it set off for something else before it got there
      // Letting go is reaching the other way round: the hand is slow to leave.
      if (goes) arm.reach.amount = away ? 1 - reaching(1 - t) : reaching(t);
      if (!still) arm.grasp.amount = fingers(t) * (onward && t > WIDEST && t < 1 ? near() : 1);
      arm.turn = between(bent, turn ?? (away ? 0 : bent), smooth(t)) + trails * Math.sin(Math.PI * smooth(t));
      if (t >= 1 && away) arm.visible = false;
    };
  },
};
