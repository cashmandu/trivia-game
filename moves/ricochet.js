import { toRadians } from '../engine/camera.js';
import { between, betweenPoints } from './ease.js';
import { middleOf } from './launch.js';

const GRAVITY = 9.8; // metres a second, gained each second
const KEPT = 0.85; // of its spin that is left after the bounce
const WOBBLES = 0.75; // swings past the angle it ends at, dying out on the way

export default {
  name: 'ricochet',
  about: 'A spinning thing drops under real gravity, strikes the floor with its edge, and the bounce sends it flying somewhere: a saw blade, a wheel, a plate.',
  settings: {
    thing: { type: 'thing', required: true },
    to: { type: 'place', required: true, about: 'where its middle is at the end' },
    over: { type: 'place', required: true, about: 'the spot on the floor that its middle is above when it bounces' },
    lean: { type: 'number', default: 28, about: 'degrees it has tipped forward by the time it strikes the floor' },
    degrees: { type: 'number', default: 90, about: 'how far the bounce tips it in all; 90 is flat' },
    speed: { type: 'number', default: 1600, about: 'how fast it spins like a wheel, in degrees a second' },
    seconds: { type: 'seconds', default: 0.85, about: 'from letting go to the end; the drop takes what gravity gives it' },
  },
  start(stage, { thing: name, to, over, lean, degrees, speed, seconds }) {
    const thing = stage.thing(name);
    thing.carried = null; // whoever held it lets go
    thing.spin = 0;
    const { roll, tip } = thing;
    const from = middleOf(thing);
    const target = stage.place(to);
    const [x, floor, z] = stage.place(over);
    const strike = [x, floor + Math.abs(Math.cos(toRadians(lean))) * (thing.size[1] / 2), z];
    const dropping = Math.min(seconds * 0.8, Math.sqrt((2 * Math.max(0, from[1] - strike[1])) / GRAVITY));
    const flying = seconds - dropping;
    const up = (target[1] - strike[1]) / flying + (GRAVITY * flying) / 2; // metres a second as it leaves the floor
    const pull = dropping ? (2 * (from[1] - strike[1])) / dropping ** 2 : 0; // gravity, unless there is no time for it
    return (t) => {
      const passed = t * seconds;
      const air = passed - dropping; // time since the bounce
      let middle;
      if (air < 0) {
        middle = betweenPoints(from, strike, passed / dropping);
        middle[1] = from[1] - (pull * passed * passed) / 2;
        thing.tip = between(tip, lean, (passed / dropping) ** 2); // it starts to topple as it comes off
        thing.roll = roll + speed * passed;
      } else {
        middle = betweenPoints(strike, target, air / flying);
        middle[1] = strike[1] + up * air - (GRAVITY * air * air) / 2;
        // The floor kicks its edge up, and a fast spin holds it at its new angle after a wobble.
        const share = air / flying;
        thing.tip = degrees + (lean - degrees) * Math.exp(-4 * share) * Math.cos(share * WOBBLES * 2 * Math.PI);
        thing.roll = roll + speed * (dropping + air * KEPT);
      }
      if (t >= 1) stage.jolt(target, 1);
      const base = middleOf({ ...thing, at: [0, 0, 0] });
      thing.at = middle.map((value, i) => value - base[i]);
    };
  },
};
