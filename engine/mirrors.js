// Looking glasses: things with "shape": "mirror" show the room behind whoever
// looks into them. The room is drawn once more, only as large as the mirror is
// on screen, from where the eye would be on the other side of the glass. It is
// done after the light, and with the lamps and shadows that are already there.

import { toDegrees, toView, turnedToView } from './camera.js';
import { pack } from './surface.js';

const SMALLEST = 8; // pixels; a mirror less wide than this is not worth the work
const LARGEST = 160; // pixels; the picture in a mirror is never wider. It has one pixel for each on the feed
const SIZES = 8; // pixels; its width is a multiple of this, so that it is rarely made anew while someone walks past
const SPECK = 1.5; // pixels; things that would be smaller than this in it are left out
const KEEPS = [0.86, 0.88, 0.9]; // how much of each colour comes back, a little cooler than it was
const CORNERS = 4; // how square a "round" one is, an even number: 2 is an oval, more is closer to a rectangle

const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a, b, by) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => plus([0, 0, 0], a, 1 / (Math.hypot(...a) || 1));

/** mirrors: { thing, id }. place(thing, point) gives where a point on a thing is. another(width, height) makes one more renderer. */
export function drawMirrors(renderer, mirrors, { stage, art, lamps, place, another }) {
  for (const { thing, id } of mirrors) {
    const glass = glassOf(thing, (point) => place(thing, point, stage.camera));
    const { view, surface } = renderer;
    const from = less(view.eye, glass.middle);
    const away = dot(from, glass.front);
    if (away <= view.near) continue; // seen from behind
    const box = boxOf(glass, view, surface);
    if (!box || box.wide < SMALLEST * renderer.looks) continue;
    let shows = false;
    over(glass, box, renderer, () => (shows = true));
    if (!shows) continue;
    const { width, height, pixels } = reflected(renderer, id, glass, from, away, box, { stage, art, lamps, another });
    over(glass, box, renderer, (index, across, up, depth) => {
      const paint = pixels[Math.floor((0.5 - up) * height) * width + Math.floor((0.5 - across) * width)];
      surface.pixels[index] = pack((paint & 255) * KEEPS[0], ((paint >> 8) & 255) * KEEPS[1], ((paint >> 16) & 255) * KEEPS[2]);
      renderer.depth[index] = depth;
      renderer.owner[index] = id;
    });
  }
}

/** The middle of a mirror, and which way is right, up and out of it for whoever looks into it. */
function glassOf(thing, at) {
  const [wide, tall] = thing.size;
  const middle = at([0, tall / 2, 0]);
  const right = unit(less(at([wide / 2, tall / 2, 0]), middle));
  const up = unit(less(at([0, tall, 0]), middle));
  const front = [up[1] * right[2] - up[2] * right[1], up[2] * right[0] - up[0] * right[2], up[0] * right[1] - up[1] * right[0]];
  return { middle, right, up, front, wide, tall, round: thing.round, bulge: thing.wide };
}

/** The part of the picture a mirror may be in, or nothing if it is out of sight. */
function boxOf({ middle, right, up, wide, tall }, view, { width, height }) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => toView(view, plus(plus(middle, right, (x * wide) / 2), up, (y * tall) / 2)));
  if (corners.some(([, , forward]) => forward <= view.near)) return null;
  const xs = corners.map(([x, , forward]) => view.centerX + (x * view.focal) / forward);
  const ys = corners.map(([, y, forward]) => view.centerY - (y * view.focal) / forward);
  const [left, end] = [Math.max(0, Math.floor(Math.min(...xs))), Math.min(width - 1, Math.ceil(Math.max(...xs)))];
  const [top, bottom] = [Math.max(0, Math.floor(Math.min(...ys))), Math.min(height - 1, Math.ceil(Math.max(...ys)))];
  if (end < left || bottom < top) return null;
  return { left, end, top, bottom, wide: Math.hypot(xs[1] - xs[0], ys[1] - ys[0]) };
}

/** Goes over the pixels in which the glass shows: each(index, how far to the right and up on it from -0.5 to 0.5, depth). Stops at a true. */
function over({ middle, right, up, front, wide, tall, round }, { left, end, top, bottom }, { view, surface, depth }, each) {
  const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((way) => turnedToView(view, ...way));
  const [aside, above, ahead] = [0, 1, 2].map((k) => [x[k], y[k], z[k]]); // the ways that are right, up and ahead on screen
  const steps = (way) => [dot(aside, way), dot(above, way), dot(ahead, way)];
  const from = less(view.eye, middle);
  const [out, outUp, outAhead] = steps(front);
  const [along, alongUp, alongAhead] = steps(right);
  const [rise, riseUp, riseAhead] = steps(up);
  const reach = -dot(from, front);
  const [startAcross, startOver] = [dot(from, right), dot(from, up)];
  for (let row = top; row <= bottom; row++) {
    const v = (view.centerY - row - 0.5) / view.focal;
    for (let column = left; column <= end; column++) {
      const u = (column + 0.5 - view.centerX) / view.focal;
      const near = (outAhead + out * u + outUp * v) / reach; // 1 / distance
      const index = row * surface.width + column;
      if (near <= depth[index] || near * view.near >= 1) continue;
      const across = (startAcross + (alongAhead + along * u + alongUp * v) / near) / wide;
      const height = (startOver + (riseAhead + rise * u + riseUp * v) / near) / tall;
      if (across <= -0.5 || across >= 0.5 || height <= -0.5 || height >= 0.5) continue;
      if (round && (2 * across) ** CORNERS + (2 * height) ** CORNERS > 1) continue;
      if (each(index, across, height, near)) return;
    }
  }
}

/** What is seen in the glass, the wrong way round, as it would be seen through a window by someone behind it. */
function reflected(renderer, id, { middle, right, up, front, wide, tall, bulge }, sight, distance, box, { stage, art, lamps, another }) {
  const width = Math.min(LARGEST, Math.ceil(box.wide / renderer.looks / SIZES) * SIZES);
  const height = Math.max(1, Math.round((width * tall) / wide));
  const reflections = (renderer.reflections ??= new Map());
  let behind = reflections.get(id); // each has its own, which knows what it showed before
  if (behind?.surface.width !== width || behind.surface.height !== height) {
    behind = another(width, height);
    reflections.set(id, behind);
  }
  behind.store = renderer.scrap ?? behind.store; // they take turns, so one is enough
  const inAMetre = width / wide;
  // The more it bulges, the nearer to the glass everything in it seems, and the more fits in.
  const [from, away] = [plus([0, 0, 0], sight, 1 / bulge), distance / bulge];
  const eye = plus(plus(middle, from, 1), front, -2 * away);
  const [level, steep] = [Math.hypot(front[0], front[2]), front[1]];
  const [sinYaw, cosYaw] = [front[0] / level, front[2] / level];
  // Its right is the left of the mirror. Without a lean it would be level.
  const [cosLean, sinLean] = [-(right[0] * cosYaw - right[2] * sinYaw), up[0] * cosYaw - up[2] * sinYaw];
  const view = {
    eye,
    sinYaw,
    cosYaw,
    sinPitch: steep,
    cosPitch: level,
    sinLean,
    cosLean,
    focal: away * inAMetre,
    centerX: width / 2 - dot(from, right) * inAMetre,
    centerY: height / 2 - dot(from, up) * inAMetre,
    near: away + 0.01,
  };
  const camera = { eye, viewpoint: eye, at: eye, yaw: toDegrees(Math.atan2(front[0], front[2])), pitch: toDegrees(Math.asin(steep)), lean: 0, view: () => view };
  const seen = Object.create(stage, { camera: { value: camera } });
  const shows = ({ shape, size, at }) => shape !== 'arm' && shape !== 'mirror' && Math.hypot(...size) * view.focal > SPECK * Math.hypot(...less(at, eye));
  behind.drawRoom(seen, art, { lamps, shows });
  renderer.scrap = behind.store;
  return behind.surface;
}
