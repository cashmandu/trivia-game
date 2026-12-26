// node take.mjs <repo>: the take in which the guard tapes up the banana that Carter gave him
import fs from 'node:fs';
import { G, FACE, ROLL, BANANA, onPicture, inRoom, onBanana, tape, local } from './geom.mjs';
const { strip, rows } = JSON.parse(fs.readFileSync('/tmp/work/guard/strip.json'));
const L = `${process.argv[2]}/scenarios/lot-13/`;
const round = (v) => (Array.isArray(v) ? v.map(round) : +v.toFixed(4));
const toPicture = ([x, y]) => [(x - 1246) / 4.28, (716 - y) / 4.28];
const GRIP = [0.085, 0.049, 0]; // the spot on the banana he has between his fingers, near its end
const turned = ([x, y], degrees) => { const t = (degrees * Math.PI) / 180; return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]; };
// in the picture in which it is against the wall, from his wrist to that spot
const last = rows.findLastIndex(({ banana }) => typeof banana === 'number');
const wallSpot = onPicture(onBanana(GRIP));
const wrist = toPicture(rows[last].near), off = [wallSpot[0] - wrist[0], wallSpot[1] - wrist[1]];
console.log('from the wrist to the grip, in pixels', off, 'depth', wallSpot[2]);
const CARRIED = { at: [-17.4052, 1, 3.7054], yaw: 180, roll: ROLL, shown: 1 }; // where the take "over to the canvas with it" leaves it
const HELD = 0.06; // metres it is behind his picture while he holds it in front of his chest, so that his fingers are in front of it
/** How the banana leans on the picture, in degrees. */
const leans = (roll) => { const [a, b] = [-0.1, 0.1].map((x) => onPicture(onBanana([x, 0.049, 0], BANANA.at, roll))); return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; };
/** It turns with his hand: the roll at which it leans so many degrees more than against the wall. */
function rollFor(more) {
  let best = ROLL;
  for (let roll = -115; roll <= 60; roll += 0.5) if (Math.abs(leans(roll) - leans(ROLL) - more) < Math.abs(leans(best) - leans(ROLL) - more)) best = roll;
  return best;
}
const bananas = rows.map(({ banana, near, dn }) => {
  if (banana === null) return CARRIED;
  if (banana === 'on') return { at: BANANA.at, yaw: 180, roll: ROLL, shown: 1 };
  const w = toPicture(near), o = turned(off, dn - 152);
  const spot = inRoom([w[0] + o[0], w[1] + o[1]], HELD + (wallSpot[2] - HELD) * banana);
  const roll = rollFor(dn - 152);
  const there = local({ ...BANANA, at: [0, 0, 0], roll }, GRIP);
  return { at: spot.map((v, i) => v - there[i]), yaw: 180, roll, shown: 1 };
});
const take = {
  about: 'The guard holds the banana he was given to the canvas and presses the tape down over it. Made by workshop/archive/takes/banana.',
  framesPerSecond: 12, count: rows.length + 1,
  things: {
    guard: { picture: [...rows.map(({ picture }) => picture), null] },
    'banana tape': { shape: rows.map((row) => tape.mix(row.tape).shares) },
    banana: { at: bananas.map(({ at }) => round(at)), yaw: bananas.map(({ yaw }) => round(yaw)), roll: bananas.map(({ roll }) => round(roll)), shown: bananas.map(({ shown }) => shown) },
  },
};
fs.writeFileSync(`${L}takes/taping-up-hers.json`, JSON.stringify(take));
console.log(strip, 'the guard stands at', G);
