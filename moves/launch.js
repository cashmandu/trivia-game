import { toRadians } from '../engine/camera.js';
import { between } from './ease.js';

const GRAVITY = 9.8; // metres a second, gained each second
const TOUCHING = 0.12; // metres from the eye to the thing as it hits

export default {
  name: 'launch',
  about: 'A thing is thrown up by a spring, a kick or a blast and comes down as a real one would. The longer it takes, the higher it goes.',
  settings: {
    thing: { type: 'thing', required: true },
    onto: { type: 'place', default: 'camera', about: 'where it comes down; "camera" to hit the lens' },
    lean: { type: 'number', default: 0, about: 'degrees it tips forward on the way, to land face first' },
    seconds: { type: 'seconds', default: 1.1 },
  },
  start(stage, { thing: name, onto, lean, seconds }) {
    const thing = stage.thing(name);
    thing.carried = null;
    const { tip } = thing;
    const from = middleOf(thing);
    const to = onto === 'camera' ? touching(stage.camera.eye, thing, from, tip + lean, seconds) : onPlace(stage, thing, onto);
    const up = (to[1] - from[1]) / seconds + (GRAVITY * seconds) / 2; // metres a second as it leaves
    return (t) => {
      const passed = t * seconds;
      const middle = from.map((value, i) => between(value, to[i], t));
      middle[1] = from[1] + up * passed - (GRAVITY * passed * passed) / 2;
      thing.tip = tip + lean * t; // turning evenly about its middle, as anything in the air does
      const base = middleOf({ ...thing, at: [0, 0, 0] });
      thing.at = middle.map((value, i) => value - base[i]);
      thing.velocity = [(to[0] - from[0]) / seconds, up - GRAVITY * passed, (to[2] - from[2]) / seconds]; // for what happens when it hits
    };
  },
};

/** Where the middle of a thing is, which tips about its base. */
export function middleOf({ at, size, tip, yaw }) {
  const [lean, turn, half] = [toRadians(tip), toRadians(yaw), size[1] / 2];
  const forward = -Math.sin(lean) * half;
  return [at[0] + Math.sin(turn) * forward, at[1] + Math.cos(lean) * half, at[2] + Math.cos(turn) * forward];
}

function onPlace(stage, thing, onto) {
  const [x, y, z] = stage.place(onto);
  return [x, y + thing.size[1] / 2, z];
}

/** Where its middle is when its outside reaches the eye, on the way it comes down. */
function touching(eye, thing, from, tip, seconds) {
  let to = eye;
  for (let i = 0; i < 4; i++) {
    const going = [(to[0] - from[0]) / seconds, (to[1] - from[1]) / seconds - (GRAVITY * seconds) / 2, (to[2] - from[2]) / seconds];
    const speed = Math.hypot(...going);
    const way = going.map((value) => value / speed);
    const gap = reachOf(thing, tip, way) + TOUCHING;
    to = eye.map((value, k) => value - way[k] * gap);
  }
  return to;
}

/** From the middle of something egg-shaped to its outside, going one way. */
function reachOf({ size, yaw }, tip, [x, y, z]) {
  const [sinYaw, cosYaw, sinTip, cosTip] = [Math.sin(toRadians(yaw)), Math.cos(toRadians(yaw)), Math.sin(toRadians(tip)), Math.cos(toRadians(tip))];
  const across = x * cosYaw - z * sinYaw;
  const ahead = x * sinYaw + z * cosYaw;
  const own = [across, y * cosTip - ahead * sinTip, ahead * cosTip + y * sinTip];
  return 1 / Math.hypot(...own.map((value, i) => value / ((size[i] ?? size[0]) / 2)));
}
