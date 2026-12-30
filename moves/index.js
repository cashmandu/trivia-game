// Every move a scenario can name. To add one: write moves/<name>.js, list it
// here, and it works in every scenario, the checker and the previewer.

import act from './act.js';
import appear from './appear.js';
import bag from './bag.js';
import behead from './behead.js';
import bundle from './bundle.js';
import burst from './burst.js';
import carry from './carry.js';
import charge from './charge.js';
import circle from './circle.js';
import cover from './cover.js';
import cruise from './cruise.js';
import drive from './drive.js';
import drop from './drop.js';
import duck from './duck.js';
import face from './face.js';
import fall from './fall.js';
import flash from './flash.js';
import flutter from './flutter.js';
import fly from './fly.js';
import gesture from './gesture.js';
import give from './give.js';
import hang from './hang.js';
import hide from './hide.js';
import hold from './hold.js';
import keel from './keel.js';
import launch from './launch.js';
import look from './look.js';
import nod from './nod.js';
import notice from './notice.js';
import open from './open.js';
import pose from './pose.js';
import pull from './pull.js';
import push from './push.js';
import reach from './reach.js';
import ricochet from './ricochet.js';
import rise from './rise.js';
import roll from './roll.js';
import shatter from './shatter.js';
import shower from './shower.js';
import shut from './shut.js';
import sink from './sink.js';
import slide from './slide.js';
import spill from './spill.js';
import spin from './spin.js';
import steam from './steam.js';
import swallow from './swallow.js';
import swarm from './swarm.js';
import swell from './swell.js';
import swing from './swing.js';
import throwMove from './throw.js';
import tilt from './tilt.js';
import topple from './topple.js';
import tumble from './tumble.js';
import unlatch from './unlatch.js';
import walk from './walk.js';
import warp from './warp.js';
import recline from './recline.js';

const all = [
  act, appear, bag, behead, bundle, burst, carry, charge, circle, cover, cruise, drive, drop, duck, face, fall, flash, flutter, fly, gesture, give, hang, hide, hold, keel,
  launch, look, nod, notice, open, pose, pull, push, reach, ricochet, rise, roll, shatter, shower, shut, sink, slide, spill, spin, steam, swallow,
  swarm, swell, swing, throwMove, tilt, topple, tumble, unlatch, walk, warp, recline,
];

export const moves = Object.fromEntries(all.map((move) => [move.name, move]));

/** Fill in the settings a beat left out. */
export function withDefaults(move, beat) {
  const settings = {};
  for (const [key, spec] of Object.entries(move.settings)) settings[key] = beat[key] ?? spec.default;
  return settings;
}
