// Where things on the wall are on the guard's picture, seen from beside the banana.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as tape from '../take/tape.mjs';
const game = '/home/user/trivia-game';
const from = (f) => import(pathToFileURL(`${game}/${f}`));
const [{ Camera }, { place }] = await Promise.all(['engine/camera.js', 'engine/renderer.js'].map(from));
export const X = -17.375, FACE = 3.262, ROLL = -25, PX = 0.94 / 78;
export const G = JSON.parse(process.env.G ?? '[-17.552,3.652]');
export const cam = new Camera();
cam.at = [X + 1.25, 0, 5];
Object.assign(cam, cam.anglesTo([X - 0.3, 1.38, 3.55]));
const yaw = (cam.yaw * Math.PI) / 180, f = [Math.sin(yaw), Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)];
const eye = cam.eye;
const ahead = (p) => (p[0] - eye[0]) * f[0] + (p[2] - eye[2]) * f[1];
const plane = ahead([G[0], 0, G[1]]);
/** a point in the room -> [column from the middle of his picture, row up from his feet], in pixels of the picture, and how far ahead of that plane it is */
export function onPicture(p) {
  const t = plane / ahead(p), q = p.map((v, i) => eye[i] + (v - eye[i]) * t);
  return [((q[0] - G[0]) * r[0] + (q[2] - G[1]) * r[1]) / PX, q[1] / PX, ahead(p) - plane];
}
/** and back: a spot of the picture, so many metres behind it */
export function inRoom([across, up], behind = 0) {
  const q = [G[0] + across * PX * r[0], up * PX, G[1] + across * PX * r[1]], t = (plane + behind) / plane;
  return q.map((v, i) => eye[i] + (v - eye[i]) * t);
}
const local = (thing, p) => place({ ...thing, shape: 'model', mount: null }, p, cam);
const TAPE = { at: [X, 1.51 - tape.MID, FACE], size: tape.BOX, roll: ROLL, yaw: 180 };
export const tapeEnd = (state) => { const { end: [x, y, z] } = tape.mix(state); return local(TAPE, [x, y + tape.MID, z - 0.002]); };
export const onTape = (s) => { const [y, z] = tape.lying(s); return local(TAPE, [0, y + tape.MID, z]); };
export const BANANA = { at: [X, 1.486, FACE + 0.026], size: [0.222, 0.098, 0.045], roll: ROLL, yaw: 180 };
export const onBanana = (p, at = BANANA.at, roll = ROLL) => local({ ...BANANA, at, roll }, p);
export { tape, local };
if (process.argv[2] === 'show') {
  const n = (v) => v.map((x) => +x.toFixed(2)).join(', ');
  for (let s = 0; s <= 6; s += 0.5) console.log('tape', s, n(onPicture(tapeEnd(s))));
  for (const x of [-0.1, -0.05, 0, 0.05, 0.1]) console.log('banana', x, n(onPicture(onBanana([x, 0.05, 0]))));
  console.log('tape foot', n(onPicture(onTape(0.24))), 'top', n(onPicture(onTape(0))), 'plane', plane);
}
