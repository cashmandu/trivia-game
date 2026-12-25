// The models of the tape that holds the banana: stuck down, and further and further off. One and the same strip in every one, so that the game can blend them.
import fs from 'node:fs';
export const LONG = 0.24, WIDE = 0.05, BOX = [0.06, 0.3, 0.3], MID = 0.15; // MID: metres the middle of the tape is above the foot of its box
const N = 26;
const over = [[0.1, -0.0015], [0.047, -0.0015], [0.0285, -0.029], [0.012, -0.0445], [-0.012, -0.0445], [-0.0285, -0.029], [-0.047, -0.0015], [-0.1, -0.0015]];
const lengths = over.slice(1).map((p, i) => Math.hypot(p[0] - over[i][0], p[1] - over[i][1]));
const total = lengths.reduce((a, b) => a + b);
/** the spot so many metres down the tape from its upper end, as it lies over the banana */
export function lying(s) {
  let left = Math.min(1, Math.max(0, s / LONG)) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) { const t = left / lengths[i]; return over[i].map((v, k) => v + (over[i + 1][k] - v) * t); }
    left -= lengths[i];
  }
}
/** The strip with its upper part off. off: metres that are off. bend: which way it goes then, in degrees: 0 is up along the wall, 90 straight away from it. round: how tightly, in metres. */
export function strip(off, bend, round) {
  const rows = Array.from({ length: N }, (_, i) => (LONG * i) / (N - 1)); // from the upper end down
  const stuck = rows.map((s) => lying(s));
  if (off <= 0) return stuck;
  const from = lying(off), next = lying(Math.min(LONG, off + 0.004));
  let way = Math.atan2(-(from[1] - next[1]), from[0] - next[0]); // 0 is up along the wall, 90 degrees straight at the viewer
  const path = [[...from]];
  const step = 0.001;
  const wanted = (bend * Math.PI) / 180;
  let [y, z] = from;
  for (let gone = 0; gone < off - 1e-9; gone += step) {
    way += Math.sign(wanted - way) * Math.min(step / round, Math.abs(wanted - way));
    y += Math.cos(way) * step; z -= Math.sin(way) * step;
    path.push([y, Math.min(z, -0.0015)]);
  }
  return rows.map((s, i) => (s >= off ? stuck[i] : path[Math.min(path.length - 1, Math.round((off - s) / step))]));
}
// off, bend, round
export const STATES = [[0, 0, 0.01], [0.03, 70, 0.012], [0.075, 95, 0.013], [0.12, 105, 0.015], [0.165, 112, 0.018], [0.195, 115, 0.022], [0.195, 13, 0.035]];
const r = (v) => +v.toFixed(4);
export function model(points, about) {
  const row = ([y, z], flip, back) => (flip ? [[WIDE / 2, r(y + MID), r(z + back)], [-WIDE / 2, r(y + MID), r(z + back)]] : [[-WIDE / 2, r(y + MID), r(z)], [WIDE / 2, r(y + MID), r(z)]]);
  const up = [...points].reverse();
  return { about, size: BOX, parts: [
    { name: 'tape', skin: up.map((p) => row(p)), color: '#aeb2b8', shine: 0.5, speckle: ['#aeb2b8', '#b9bdc3', '#a2a6ad'], grain: [0.004, 0.03, 0.004] },
    { name: 'sticky side', skin: up.map((p) => row(p, true, 0.0006)), color: '#a5a39c', shine: 0.1, speckle: ['#a5a39c', '#aeaca4', '#9b9a94'], grain: [0.03, 0.004, 0.004] },
  ] };
}
export const NAMES = ['tape-stuck', 'tape-peeling-1', 'tape-peeling-2', 'tape-peeling-3', 'tape-peeling-4', 'tape-peeling-5', 'tape-let-go'];
export function write(folder) {
  STATES.forEach((state, i) => fs.writeFileSync(`${folder}/${NAMES[i]}.json`, JSON.stringify(model(strip(...state), i ? 'The tape of "tape-stuck", further off the wall. It has the same corners, so the game can blend the two.' : 'A strip of silver duct tape stuck over something round on a wall.'))));
}
/** Where the upper end is when the tape is a mix of two states, and what the mix is as shares of the shapes after the first. */
export function mix(at) {
  const i = Math.min(STATES.length - 2, Math.floor(at)), t = at - i;
  const [a, b] = [strip(...STATES[i])[0], strip(...STATES[i + 1])[0]];
  const shares = STATES.slice(1).map((_, k) => +((k + 1 === i ? 1 - t : 0) + (k === i ? t : 0)).toFixed(3));
  return { end: a.map((v, k) => v + (b[k] - v) * t), shares };
}
