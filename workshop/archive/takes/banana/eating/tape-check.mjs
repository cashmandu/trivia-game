// How deep the tape cuts into the banana in each picture of a take, in millimetres. It should say 0 everywhere:
//   node workshop/archive/takes/banana/eating/tape-check.mjs scenarios/lot-13/takes/taping-up-his-own.json
import { readFileSync } from 'node:fs';
import { place } from '../../../../../engine/renderer.js';
import { solidFrom } from '../../../../../engine/solids.js';

const LOT = new URL('../../../../../scenarios/lot-13/', import.meta.url);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const { things } = read(new URL('stage.json', LOT)).rooms.museum;
const model = (name) => solidFrom(read(new URL(name, LOT)));
const tapes = [things['banana tape'].model, ...things['banana tape'].shapes].map(model);
const banana = model('models/banana.json');
const IN_A_TRIANGLE = [[0, 0], [1, 0], [0, 1], [0.33, 0.33], [0.5, 0], [0, 0.5], [0.5, 0.5]];

const take = read(process.argv[2]);
const at = (track, i) => track?.[Math.min(track.length - 1, i)];
const triangles = (solid, places, thing) => {
  const spot = (i) => place(thing, [0, 1, 2].map((k) => places[i * 3 + k] * thing.size[k]), {});
  return Array.from({ length: solid.corners.length / 3 }, (_, c) => [0, 1, 2].map((k) => spot(solid.corners[c * 3 + k])));
};
const blend = (from, to, u, v) => (q, k) => q + (from[k] - q) * u + (to[k] - q) * v;

/** From where to where the banana reaches at one spot of the wall. */
function reach(solid, x, y) {
  let [near, far] = [Infinity, -Infinity];
  for (const [a, b, c] of solid) {
    const twice = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(twice) < 1e-12) continue;
    const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / twice;
    const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / twice;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const z = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
    [near, far] = [Math.min(near, z), Math.max(far, z)];
  }
  return [near, far];
}

for (let i = 0; i < take.count; i++) {
  const fruit = take.things.banana ?? {};
  if (fruit.shown && at(fruit.shown, i) !== 1) continue;
  const shares = at(take.things['banana tape'].shape, i);
  const bent = tapes[0].places.map((v, j) => tapes.slice(1).reduce((sum, other, k) => sum + (other.places[j] - v) * shares[k], v));
  const model3d = (thing, more) => ({ yaw: 180, ...thing, shape: 'model', mount: null, ...more });
  const { at: home, roll = -25 } = things.banana;
  const solid = triangles(banana, banana.places, model3d(things.banana, { at: at(fruit.at, i) ?? home, yaw: at(fruit.yaw, i) ?? 180, roll: at(fruit.roll, i) ?? roll }));
  let deep = 0;
  for (const [a, b, c] of triangles(tapes[0], bent, model3d(things['banana tape']))) {
    for (const [u, v] of IN_A_TRIANGLE) {
      const [x, y, z] = a.map(blend(b, c, u, v));
      const [near, far] = reach(solid, x, y);
      deep = Math.max(deep, Math.min(far - z, z - near));
    }
  }
  console.log(`picture ${i}: ${(deep * 1000).toFixed(1)} mm`);
}
