// node build.mjs <game> : writes the take "eating the art" and its tape into Lot 13
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as tape from './tape.mjs';
const game = process.argv[2];
const from = (f) => import(pathToFileURL(`${game}/${f}`));
const [{ bonesOf }, { Camera, toView, project }, { place }, { FEED }] = await Promise.all(['engine/arms.js', 'engine/camera.js', 'engine/renderer.js', 'engine/config.js'].map(from));
const F = `${game}/scenarios/lot-13/`;
tape.write(F + 'models');
const X = -17.375, FACE = 3.262, ROLL = -25;
const TAPE_AT = [X, 1.51 - tape.MID, FACE];
const cam = new Camera();
cam.at = [X + 0.04, 0, 3.79];
Object.assign(cam, cam.anglesTo([X, 1.43, 3.2]));
cam.body = cam.yaw;
const view = cam.view(FEED.width, FEED.height);
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** a point given as metres to the right, up and ahead of the eyes */
const eyes = (right, up, ahead) => {
  const y = (cam.yaw * Math.PI) / 180, p = (cam.pitch * Math.PI) / 180, level = ahead * Math.cos(p) - up * Math.sin(p);
  const [ex, ey, ez] = cam.eye;
  return [ex + right * Math.cos(y) + level * Math.sin(y), ey + up * Math.cos(p) + ahead * Math.sin(p), ez - right * Math.sin(y) + level * Math.cos(y)];
};
const arm = (hand) => ({ hand, turn: 0, follows: 0, level: 0 });
/** where a spot on the picture of a hand is in the room. spot: metres to the right of the wrist and up from it */
function spotOn(hand, at, turn, holds, [right, up]) {
  const thing = { ...arm(hand), at, turn };
  const b = bonesOf(thing, cam, view, holds, 0);
  const ray = unit(sub(b.wrist, view.eye));
  return add(add(b.wrist, b.up, up), unit(cross(b.up, ray)), right);
}
const HOLD = [-0.013, 0.079]; // on the pictures with the banana
const px = (x, y) => [(x - 58) / 460, (118 - y) / 460]; // a pixel of those pictures, from the wrist
const ends = JSON.parse(fs.readFileSync('/tmp/work/hand/ends.json')); // where the hand that pulls has the peel, picture by picture
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
/** a value that goes from one key to the next: [[picture, value], ...] */
const keys = (list, ease = smooth) => (n) => {
  if (n <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (n <= list[i][0]) return lerp(list[i - 1][1], list[i][1], ease((n - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
  return list.at(-1)[1];
};
const local = (thing, p) => place({ ...thing, shape: 'model', mount: null }, p, cam);
const YAW = 180; // facing north
const tapeThing = { at: TAPE_AT, size: tape.BOX, roll: ROLL, yaw: YAW };
const end = (state) => { const { end: [x, y, z] } = tape.mix(state); return local(tapeThing, [x, y + tape.MID, z - 0.002]); };
export { eyes, spotOn, HOLD, px, ends, keys, smooth, lerp, end, tape, cam, view, project, X, FACE, ROLL, F, game, local, add, sub, TAPE_AT };
