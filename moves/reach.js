import { HANDS } from '../engine/arms.js';
import { between, smooth } from './ease.js';

const SETTING_OFF = 0.3; // seconds that getting going and stopping add
const SPEED = 1.5; // metres a second
const AN_ARM = 0.8; // metres a hand usually goes to something it takes along
const CLOSING = 0.35; // how much of the way a hand has gone when its fingers start to close
const FINGERS = 0.42; // seconds they take when the hand stays where it is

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
    turn: { type: 'number', about: 'degrees the hand is bent at the wrist, clockwise' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace' },
  },
  pace(stage, { thing: name, to, on, inFront, away, down, hurry }) {
    const { eye } = stage.camera;
    const { visible, at, reach } = stage.thing(name);
    const beside = [eye[0], eye[1] - 0.75, eye[2]];
    const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
    const metres = () => {
      if (on && visible && reach.to.on === stage.thing(on)) return far(to, reach.to.at);
      if (on) return AN_ARM;
      const end = away || down ? beside : inFront ? [eye[0], eye[1] + inFront[1], eye[2] + inFront[2]] : stage.place(to);
      return far(end, visible ? at : beside);
    };
    const usual = to || inFront || away || down ? SETTING_OFF + metres() / SPEED : FINGERS;
    return usual / (hurry ? 2 : 1);
  },
  start(stage, { thing: name, to, on, inFront, away, down, pose, turn }) {
    const arm = stage.thing(name);
    if (arm.shape !== 'arm') throw new Error(`"${name}" cannot reach for anything; only a thing with "shape": "arm" can`);
    const goes = Boolean(to || inFront || away || down);
    if (goes) {
      // From where it is now: along with what it held, if it was there.
      const { reach } = arm;
      const from = !arm.visible ? {} : reach.amount >= 1 ? reach.to : { at: arm.at };
      arm.reach = { from, to: away || down ? {} : inFront ? { inFront } : { at: on ? to : stage.place(to), on: on && stage.thing(on) }, amount: 0 };
    }
    const fresh = !arm.visible;
    const wanted = pose ?? (away ? 'open' : arm.grasp.to);
    const still = !fresh && arm.grasp.to === wanted;
    arm.grasp = { from: fresh ? wanted : arm.grasp.to, to: wanted, amount: still ? 1 : 0 };
    const bent = fresh ? (turn ?? 0) : arm.turn;
    arm.visible = true;
    stage.settle();
    return (t) => {
      if (goes) arm.reach.amount = smooth(t);
      const fingers = !goes ? t : away ? t / 0.5 : (t - CLOSING) / (1 - CLOSING);
      if (!still) arm.grasp.amount = smooth(Math.min(1, Math.max(0, fingers)));
      arm.turn = between(bent, turn ?? (away ? 0 : bent), smooth(t));
      if (t >= 1 && away) arm.visible = false;
    };
  },
};
