import { toRadians, turnBetween } from '../engine/camera.js';
import { between, gravity, settle, smooth } from './ease.js';

const LYING = 0.11; // metres from the ground to the eyes of a head on its ear
const [SLID, LANDED, BOUNCED] = [0.24, 0.51, 0.64]; // when it has slid off, hits the ground, and is down for good
const [TIPPED, ON_AN_EAR, OVER, ON_THE_OTHER] = [14, 100, 140, 270]; // how far it leans at each of those, and at the end
const HOP = 0.1; // metres it bounces
const [FIRST, SECOND] = [0.6, 0.76]; // how much of its way it has gone when it lands, and lands again
const [THROWN_UP, SPUN] = [0.09, 24]; // metres it goes up, and degrees it leans by then, when one sees the blade hit

export default {
  name: 'behead',
  about: 'The head of the person on the feed comes off: it slides to one side, drops, bounces once and rolls over from one ear to the other. For a sword or a guillotine. Leave a pause before it, so that nobody has noticed yet, or make it "struck".',
  settings: {
    to: { type: 'place', required: true, about: 'where the head comes to rest' },
    look: { type: 'place', about: 'what it ends up looking at. Never the body it came from' },
    slip: { type: 'number', default: 0.13, about: 'metres it slides to the right before it drops; negative is to the left' },
    struck: { type: 'flag', about: 'true when one sees the blade hit: it comes off at that very moment, knocked up and aside. Give it 3 to 4 seconds then, and it falls in slow motion, with time to say something' },
    seconds: { type: 'seconds', default: 2.1 },
  },
  start(stage, { to, look, slip, struck }) {
    const { camera } = stage;
    const from = [...camera.at];
    const { yaw, pitch } = camera;
    const [x, ground, z] = stage.place(to);
    const floor = ground + LYING - camera.eyeHeight;
    const side = slip < 0 ? -1 : 1;
    camera.at = [x, floor, z];
    const end = look ? camera.anglesTo(stage.place(look)) : { yaw, pitch: 0 };
    camera.at = from;
    const off = [from[0] + Math.cos(toRadians(yaw)) * slip, from[1] + (struck ? THROWN_UP : -0.03), from[2] - Math.sin(toRadians(yaw)) * slip];
    const tipped = struck ? SPUN : TIPPED;
    const onTheWay = (share, height) => [between(off[0], x, share), height, between(off[2], z, share)];
    let down = false;
    return (t) => {
      if (t < SLID) {
        const part = struck ? settle(settle(t / SLID)) : gravity(t / SLID); // else slowly at first: nothing holds it any more
        camera.at = from.map((value, i) => between(value, off[i], part));
        camera.lean = between(0, tipped, struck ? (part + t / SLID) / 2 : part) * side; // what was hit goes on turning
        return;
      }
      const turned = smooth(Math.min(1, (t - SLID) / (LANDED - SLID)));
      camera.yaw = turnBetween(yaw, end.yaw, turned);
      camera.pitch = between(pitch, end.pitch, turned);
      if (t < LANDED) {
        const part = (t - SLID) / (LANDED - SLID);
        camera.at = onTheWay(between(0, FIRST, part), between(off[1], floor, gravity(part)));
        camera.lean = between(tipped, ON_AN_EAR, part) * side;
        return;
      }
      if (!down) stage.hitGround();
      down = true;
      if (t < BOUNCED) {
        const part = (t - LANDED) / (BOUNCED - LANDED);
        camera.at = onTheWay(between(FIRST, SECOND, part), floor + HOP * 4 * part * (1 - part));
        camera.lean = between(ON_AN_EAR, OVER, part) * side;
        return;
      }
      const left = 1 - (t - BOUNCED) / (1 - BOUNCED); // it rolls out, slower and slower
      camera.at = onTheWay(between(1, SECOND, left * left), floor);
      camera.lean = between(ON_THE_OTHER, OVER, left * left) * side;
    };
  },
};
