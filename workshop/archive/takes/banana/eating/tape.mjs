// The models of the tape that holds the banana: stuck down, and further and further off. One and the same strip in every one, so that the game can blend them.
import fs from 'node:fs';
export const LONG = 0.24, WIDE = 0.05, BOX = [0.06, 0.3, 0.3], MID = 0.15; // MID: metres the middle of the tape is above the foot of its box
const N = 37;
// The way over the banana, [up, towards the wall], from the side: round everything that is under the width of the tape, 2 mm off
// it, and straight from there to the wall. The banana lies askew under the tape and 25 mm above its middle. Until 30 December 2026
// the tape cut 4 mm into its lower edge, and a yellow corner came through.
const over = [[0.1, -0.0015], [0.054, -0.0015], [0.021, -0.0402], [0.0075, -0.0502], [0, -0.0506], [-0.0035, -0.0504], [-0.015, -0.0466], [-0.0235, -0.0408], [-0.054, -0.0015], [-0.1, -0.0015]];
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
const LEANS = (25 * Math.PI) / 180; // how far the tape is stuck on from upright
const FOLD = [[0, 0], [0.01, 100], [0.02, 145], [0.045, 170], [0.08, 181], [0.2, 185]]; // metres past the fold, and which way the tape goes there
/** The same strip once nobody holds it: folded over at what is still stuck, and its loose part hangs straight down, whichever way the stuck part leans. Both edges of every row, [across, up, towards the wall]. */
export function hanging(off) {
  const down = [Math.sin(LEANS), -Math.cos(LEANS)], long = Math.hypot(down[0], 1 - down[1]);
  const over = [-down[0] / long, (1 - down[1]) / long]; // square to the fold, which halves the angle between the two parts
  const step = 0.0005, rolled = [[0, 0]];
  for (let gone = step / 2; gone < 0.2; gone += step) {
    const i = FOLD.findIndex(([at]) => at > gone), [[a, from], [b, to]] = [FOLD[i - 1], FOLD[i]];
    const way = ((from + ((to - from) * (gone - a)) / (b - a)) * Math.PI) / 180, [flat, out] = rolled.at(-1);
    rolled.push([flat + Math.cos(way) * step, out + Math.sin(way) * step]);
  }
  const fold = lying(off)[0] + (WIDE / 2) * Math.abs(over[0] / over[1]); // no corner of what is stuck comes off
  return Array.from({ length: N }, (_, i) => (LONG * i) / (N - 1)).map((s) => [-WIDE / 2, WIDE / 2].map((x) => {
    if (s >= off) return [x, ...lying(s)];
    const y = lying(off)[0] + off - s, past = x * over[0] + (y - fold) * over[1];
    if (past <= 0) return [x, y, -0.0015];
    const [flat, out] = rolled[Math.min(rolled.length - 1, Math.round(past / step))];
    return [x + (flat - past) * over[0], y + (flat - past) * over[1], -0.0015 - out];
  }));
}
// off, bend, round; the last one hangs
export const STATES = [[0, 0, 0.01], [0.03, 70, 0.012], [0.075, 95, 0.013], [0.12, 105, 0.015], [0.165, 112, 0.018], [0.195, 115, 0.022], [0.195]];
/** both edges of every row of a state */
export const edges = (state) => (state.length === 1 ? hanging(...state) : strip(...state).map(([y, z]) => [[-WIDE / 2, y, z], [WIDE / 2, y, z]]));
const r = (v) => +v.toFixed(4);
export function model(points, about) {
  const spot = ([x, y, z], back = 0) => [r(x), r(y + MID), r(z + back)];
  const row = ([left, right], flip, back) => (flip ? [spot(right, back), spot(left, back)] : [spot(left), spot(right)]);
  const up = [...points].reverse();
  return { about, size: BOX, parts: [
    { name: 'tape', skin: up.map((p) => row(p)), color: '#a3a8af', shine: 0.2, speckle: ['#a3a8af', '#adb2b9', '#989da5'], grain: [0.004, 0.03, 0.004] },
    { name: 'sticky side', skin: up.map((p) => row(p, true, 0.0006)), color: '#96989a', shine: 0.1, speckle: ['#96989a', '#9b9d9e', '#919396'], grain: [0.03, 0.004, 0.004] },
  ] };
}
export const NAMES = ['tape-stuck', 'tape-peeling-1', 'tape-peeling-2', 'tape-peeling-3', 'tape-peeling-4', 'tape-peeling-5', 'tape-let-go'];
export function write(folder) {
  STATES.forEach((state, i) => fs.writeFileSync(`${folder}/${NAMES[i]}.json`, JSON.stringify(model(edges(state), i ? 'The tape of "tape-stuck", further off the wall. It has the same corners, so the game can blend the two.' : 'A strip of silver duct tape stuck over something round on a wall.'))));
}
/** Where the middle of the upper end is, [across, up, towards the wall], when the tape is a mix of two states, and what the mix is as shares of the shapes after the first. */
export function mix(at) {
  const i = Math.min(STATES.length - 2, Math.floor(at)), t = at - i;
  const [a, b] = [STATES[i], STATES[i + 1]].map((state) => { const [left, right] = edges(state)[0]; return left.map((v, k) => (v + right[k]) / 2); });
  const shares = STATES.slice(1).map((_, k) => +((k + 1 === i ? 1 - t : 0) + (k === i ? t : 0)).toFixed(3));
  return { end: a.map((v, k) => v + (b[k] - v) * t), shares };
}
