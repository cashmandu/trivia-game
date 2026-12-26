// The light of a lamp over a painting, as in a museum: the same from edge to
// edge, however near the lamp hangs. Its reflector sends more light to the far
// end than to the near one, which an ordinary beam does not. Around the painting
// the light soon fades, and only where the beam of the lamp goes.

import { smooth } from './lighting.js';
import { place } from './renderer.js';

const SPILL = 0.75; // metres past the frame in which its light ends, on the wall that the lamp points at
const REST = 0.4; // how much of the light the wall beside the frame gets: with more, a bright line runs round the frame
const BEHIND = 0.3; // metres behind the front of a painting that still get its light: the wall it hangs on
const NEARLY = 0.05; // metres in front of a painting that still count as on it: a lamp close to the wall would take them for far off
const RELIEF = 0.4; // how much brighter something is that faces the lamp instead of the room, such as the lower edge of a frame
const STEPS = [-1, -0.5, 0, 0.5, 1];
const CORNERS = [[0, 0, 0], [1, 0, 0], [1, 1, 1]]; // of something: where these are tells how it hangs
const ROUND = 16; // corners that the outline of a round frame gets

/**
 * What a lamp lights evenly: the front of one or more things that hang side by
 * side, as numbers seen from the lamp. Null if they are not there. art has the
 * shapes of the things; without it they count as boxes. As long as neither the
 * lamp nor the things move, the lamp with this number keeps the area it had.
 */
const areasOf = new WeakMap(); // by room, for each lamp
export function areaOf(names, at, toward, half, stage, art, number = 0) {
  const things = [names].flat().map((name) => stage.things.get(name)).filter(Boolean);
  if (!things.length || !toward) return null;
  if (!areasOf.has(stage.room)) areasOf.set(stage.room, []);
  const areas = areasOf.get(stage.room);
  const asked = [...at, ...toward, half];
  for (const thing of things) asked.push(art?.get(thing.model)?.solid, ...thing.size, ...CORNERS.flatMap((corner) => place(thing, corner, stage.camera)));
  const last = areas[number];
  if (last && last.asked.length === asked.length && last.asked.every((value, i) => value === asked[i])) return last.area;
  const area = areaFor(things, at, toward, half, stage, art);
  areas[number] = { asked, area };
  return area;
}

function areaFor(things, at, toward, half, stage, art) {
  const [first] = things;
  const from = place(first, [0, 0, 0], stage.camera);
  const ways = [0, 1, 2].map((axis) => place(first, [0, 1, 2].map((i) => (i === axis ? 1 : 0)), stage.camera).map((value, i) => value - from[i]));
  const thin = first.size.indexOf(Math.min(...first.size));
  const [across, along] = [0, 1, 2].filter((axis) => axis !== thin).map((axis) => ways[axis]);
  const corners = things.flatMap((thing) => cornersOf(thing, thin, art?.get(thing.model)?.solid).map((corner) => place(thing, corner, stage.camera).map((value, i) => value - at[i])));
  const deep = corners.map((corner) => dot(corner, ways[thin]));
  const [low, high] = [Math.min(...deep), Math.max(...deep)];
  const [facing, far] = low + high < 0 ? [ways[thin], -high] : [ways[thin].map((value) => -value), low]; // from its front to the lamp
  if (far <= 0) return null; // the lamp is not in front of it
  const outline = outlineOf(corners.map((corner) => [dot(corner, across), dot(corner, along)]));
  const area = { facing, far, across, along, outline, sides: sidesOf(outline), toward, inner: Math.cos(half * 0.35), outer: Math.cos(half) };
  return { ...area, ...boundsOf(area) };
}

/** How far its light goes, and how wide a cone from the lamp has all of it. */
function boundsOf({ facing, far, across, along, outline, toward }) {
  const [right, up] = [0, 1].map((k) => outline.map((corner) => corner[k])).map((all) => [(Math.max(...all) + Math.min(...all)) / 2, (Math.max(...all) - Math.min(...all)) / 2 + SPILL]);
  let [shows, half] = [0, 0];
  for (const i of STEPS) {
    for (const j of STEPS) {
      for (const deep of [far, far + BEHIND]) {
        const line = toward.map((_, k) => across[k] * (right[0] + i * right[1]) + along[k] * (up[0] + j * up[1]) - facing[k] * deep);
        const long = Math.hypot(...line);
        shows = Math.max(shows, long);
        half = Math.max(half, Math.acos(Math.max(-1, Math.min(1, dot(line, toward) / long))));
      }
    }
  }
  return { shows: shows + 0.1, half: half + 0.1 };
}

/**
 * How much of its light reaches a point: 1 anywhere on the painting. [dx, dy, dz]
 * is the way from the point to the lamp, `distance` how far that is, and `facing`
 * how squarely the surface there faces the lamp.
 */
export function onArea(area, dx, dy, dz, distance, facing, upright) {
  const { facing: out, far, across, along, toward } = area;
  const down = dx * out[0] + dy * out[1] + dz * out[2];
  if (down <= 0 || down > far + BEHIND) return 0;
  const grows = far / Math.min(far, down + NEARLY); // on something in front of the painting, the same beam is narrower
  const past = pastSides(area.sides, -(dx * across[0] + dy * across[1] + dz * across[2]) * grows, -(dx * along[0] + dy * along[1] + dz * along[2]) * grows);
  let amount = 1;
  if (past > 0) {
    if (past >= SPILL) return 0;
    const straight = -(dx * toward[0] + dy * toward[1] + dz * toward[2]) / distance;
    const spill = SPILL * smooth((straight - area.outer) / (area.inner - area.outer));
    if (past >= spill) return 0;
    amount = REST * (1 - smooth(past / spill));
  }
  if (upright || amount === 0) return amount;
  const flat = down / distance; // how squarely the painting faces the lamp here
  return amount * (facing > flat ? 1 + (facing - flat) * RELIEF : Math.max(0, facing) / flat);
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The corners of a thing, from the middle of its foot. For a model, those of its outline from the front. */
const known = new WeakMap();
function cornersOf({ size }, thin, solid) {
  if (!solid) return [-0.5, 0.5].flatMap((x) => [0, 1].flatMap((y) => [-0.5, 0.5].map((z) => [x * size[0], y * size[1], z * (size[2] ?? 0)])));
  if (!known.has(solid)) {
    const { places } = solid;
    const [across, along] = [0, 1, 2].filter((axis) => axis !== thin);
    const all = Array.from({ length: places.length / 3 }, (_, i) => [places[i * 3 + across], places[i * 3 + along]]);
    const deep = Array.from({ length: places.length / 3 }, (_, i) => places[i * 3 + thin]);
    const corner = ([right, up], far) => {
      const found = [];
      found[across] = right;
      found[along] = up;
      found[thin] = far;
      return found;
    };
    known.set(solid, outlineOf(all).flatMap((one) => [corner(one, Math.min(...deep)), corner(one, Math.max(...deep))]));
  }
  return known.get(solid).map((corner) => corner.map((value, i) => value * size[i]));
}

/** The outline round some points, as its corners in order. */
function outlineOf(points) {
  const found = [];
  for (let k = 0; k < ROUND; k++) {
    // A hair off the straight directions, so that of two corners that are as far out it takes the next one.
    const angle = ((k + 0.01) / ROUND) * Math.PI * 2;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    const furthest = points.reduce((best, point) => (point[0] * x + point[1] * y > best[0] * x + best[1] * y + 1e-9 ? point : best));
    if (!found.some((other) => Math.hypot(other[0] - furthest[0], other[1] - furthest[1]) < 0.001)) found.push(furthest);
  }
  return found;
}

/** The sides between those corners as numbers in a row: where each starts, its way, how long it is. They go round against the clock. */
function sidesOf(outline) {
  return Float64Array.from(outline.flatMap((from, i) => {
    const to = outline[(i + 1) % outline.length];
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [...from, (to[0] - from[0]) / long, (to[1] - from[1]) / long, long];
  }));
}

/** How far outside its sides a point is. 0 if it is inside. */
function pastSides(sides, x, y) {
  let outside = false;
  let nearest = Infinity;
  for (let i = 0; i < sides.length; i += 5) {
    const right = x - sides[i];
    const up = y - sides[i + 1];
    if (right * sides[i + 3] - up * sides[i + 2] > 0) outside = true;
    const share = Math.max(0, Math.min(sides[i + 4], right * sides[i + 2] + up * sides[i + 3]));
    const offX = right - sides[i + 2] * share;
    const offY = up - sides[i + 3] * share;
    nearest = Math.min(nearest, offX * offX + offY * offY);
  }
  return outside ? Math.sqrt(nearest) : 0;
}
