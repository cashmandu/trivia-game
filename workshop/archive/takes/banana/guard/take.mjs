// node take.mjs <repo>: the take in which the guard tapes up another banana
import fs from 'node:fs';
import { G, X, FACE, ROLL, BANANA, onPicture, inRoom, onBanana, tape, local } from './geom.mjs';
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
const YAWS = [137, 104, 68, 36, 13, 3, 0]; // it is turned away in his jacket, and comes round
const DEPTH = [0.1, 0.1, 0.1, 0.11, 0.13, 0.15, wallSpot[2]];
let nearest = 9;
const bananas = rows.map(({ banana, near, dn }) => {
  if (banana === null) return { at: BANANA.at, yaw: 180, roll: ROLL, shown: 0 };
  if (banana === 'on') return { at: BANANA.at, yaw: 180, roll: ROLL, shown: 1 };
  const w = toPicture(near), o = turned(off, dn - 152);
  const spot = inRoom([w[0] + o[0], w[1] + o[1]], DEPTH[banana]);
  const yaw = 180 + (process.env.SIGN ?? -1) * YAWS[banana], roll = ROLL * Math.max(0.3, (180 - dn) / 28);
  const there = local({ ...BANANA, at: [0, 0, 0], yaw, roll }, GRIP);
  const at = spot.map((v, i) => v - there[i]);
  for (const x of [-0.111, 0.111]) for (const y of [0, 0.098]) for (const z of [-0.0225, 0.0225]) nearest = Math.min(nearest, local({ ...BANANA, at, yaw, roll }, [x, y, z])[2]);
  console.log(banana, 'left end', onPicture(local({ ...BANANA, at, yaw, roll }, [-0.111, 0.049, 0])).map((v) => +v.toFixed(2)), 'grip', onPicture(spot).map((v) => +v.toFixed(2)));
  return { at, yaw, roll, shown: 1 };
});
console.log('nearest to the wall', nearest, 'canvas', FACE);
const take = {
  about: 'The guard takes a banana out of his jacket, holds it to the canvas and presses the tape down over it. Made by workshop/archive/takes/banana.',
  framesPerSecond: 12, count: rows.length + 1,
  things: {
    guard: { picture: [...rows.map(({ picture }) => picture), null] },
    'banana tape': { shape: rows.map((row) => tape.mix(row.tape).shares) },
    banana: { at: bananas.map(({ at }) => round(at)), yaw: bananas.map(({ yaw }) => round(yaw)), roll: bananas.map(({ roll }) => round(roll)), shown: bananas.map(({ shown }) => shown) },
  },
};
fs.writeFileSync(`${L}takes/taping-up-another.json`, JSON.stringify(take));
console.log(strip, 'the guard stands at', G);
