// Shadows on the floor and the rim of light on people and props. Both come from
// the lamps that reach them. A rim is one pixel wide; a shadow fades out.

import { CLEAR } from './surface.js';
import { toRadians } from './camera.js';
import { reaching } from './lighting.js';

export const HIGHEST = 3; // metres above the floor at which a shadow has shrunk to nothing
const BOX_MARGIN = 0.35; // metres over which a shadow fades out around a box
const SOFT = 1.5; // how far a shadow fades out past the feet, compared with their width
const DARKEST = 0.6; // how much light a shadow takes away in the middle
const SLIDE = 0.3; // metres a shadow slides away from a lamp low on one side
const RIM = 140; // how much of a lamp's colour a rim adds, out of 255
const BRIGHTEST_RIM = 90;
const SMALLEST_RIM = 30; // pixels tall; on anyone smaller a rim would be all you see

/** How strongly each lamp lights the middle of a thing, and from where. */
function lampsOn(thing, lamps) {
  const [x, y, z] = [thing.at[0], thing.at[1] + thing.size[1] / 2, thing.at[2]];
  const found = [];
  for (const lamp of lamps) {
    const amount = reaching(lamp, x, y, z, 0, 0, 0, true);
    if (amount <= 0) continue; // most are too far away
    const from = [lamp.x - x, lamp.y - y, lamp.z - z];
    const far = Math.hypot(...from) || 1;
    found.push({ lamp, amount, from: from.map((value) => value / far) });
  }
  return found;
}

const PAINTED = 0.06; // metres; a model lower than this lies in the floor, like a circle painted on it

/**
 * The shadow a thing drops on whatever floor is under it, or null. It shrinks
 * as the thing rises. Panels are part of the walls, so they have none. foot is
 * how much of a model's width and depth touches the ground.
 */
export function shadowOf(thing, picture, lamps, foot) {
  if (thing.mount || thing.covers === false) return null; // what it is on has one, or it needs none
  if (thing.shape === 'panel' || thing.glow || Math.abs(thing.tip) > 60) return null;
  if (thing.shape === 'model' && thing.size[1] < PAINTED) return null;
  // All the lamps push it together, so it never jumps as someone walks.
  const slide = [0, 0];
  let total = 0;
  for (const { lamp, amount, from } of lampsOn(thing, lamps)) {
    const weight = amount * Math.max(...lamp.tint);
    total += weight;
    slide[0] -= from[0] * weight;
    slide[1] -= from[2] * weight;
  }
  const [east, north] = slide.map((value) => (total ? (value / total) * SLIDE : 0));
  const yaw = toRadians(thing.yaw);
  const covers = thing.covers ?? (thing.shape === 'box' ? [thing.size[0], thing.size[2]] : null);
  return {
    x: thing.at[0] + east,
    z: thing.at[2] + north,
    base: thing.at[1],
    sin: Math.sin(yaw),
    cos: Math.cos(yaw),
    // A box has half its width and depth; anything flat has a circle.
    half: covers && [covers[0] / 2, covers[1] / 2],
    radius: foot ? Math.max(foot[0] * thing.size[0], foot[1] * thing.size[2]) / 2 : (thing.size[0] / 2) * (picture ? solidWidth(picture) : 1),
  };
}

/** How much of the light a shadow takes away at a point on the floor. */
export function shadowAt({ x, z, base, sin, cos, half, radius }, px, py, pz) {
  const gap = base - py;
  if (gap < -0.05 || gap > HIGHEST) return 0;
  const size = 1 - Math.max(0, gap) / HIGHEST;
  const east = px - x;
  const north = pz - z;
  let share; // 0 in the middle, 1 where it ends
  if (half) {
    const across = Math.max(0, Math.abs(east * cos - north * sin) - half[0] * size);
    const along = Math.max(0, Math.abs(east * sin + north * cos) - half[1] * size);
    share = Math.hypot(across, along) / (BOX_MARGIN * size);
  } else {
    const end = radius * SOFT * size;
    if (Math.abs(east) > end || Math.abs(north) > end) return 0; // most are this far off
    share = Math.hypot(east, north) / end;
  }
  if (!(share < 1)) return 0;
  return DARKEST * size * (1 - share * share) ** 2;
}

/** Could a shadow touch anywhere in a box, from corner low to corner high? */
export function isOver({ x, z, half, radius }, low, high) {
  const reach = half ? Math.hypot(...half) + BOX_MARGIN : radius * SOFT;
  return x + reach > low[0] && x - reach < high[0] && z + reach > low[2] && z - reach < high[2];
}

/**
 * The light that catches the edges of someone, as seen on the feed: a colour
 * to add on the left, the right and the top. Only lamps that reach them count.
 */
export function rimOf(thing, camera, focal, lamps) {
  if ((thing.shape !== 'card' && !thing.rim) || thing.glow) return null;
  const yaw = toRadians(camera.yaw);
  const [ex, , ez] = camera.eye;
  const ahead = (thing.at[0] - ex) * Math.sin(yaw) + (thing.at[2] - ez) * Math.cos(yaw);
  if ((thing.size[1] * focal) / Math.max(ahead, 0.1) < SMALLEST_RIM) return null;
  const rim = { left: [0, 0, 0], right: [0, 0, 0], top: [0, 0, 0] };
  for (const { lamp, amount, from } of lampsOn(thing, lamps)) {
    const right = from[0] * Math.cos(yaw) - from[2] * Math.sin(yaw);
    const add = (side, share) => lamp.tint.forEach((value, i) => (rim[side][i] += value * amount * share * RIM));
    add('left', Math.max(0, -right));
    add('right', Math.max(0, right));
    add('top', Math.max(0, from[1]));
  }
  for (const side of Object.values(rim)) {
    const bright = Math.max(...side, 1);
    side.forEach((value, i) => (side[i] = (value / bright) * Math.min(bright, BRIGHTEST_RIM)));
  }
  return rim;
}

const widths = new WeakMap();

/** How much of a picture's width has anything in it, 0 to 1. */
function solidWidth(picture) {
  if (!widths.has(picture)) {
    let [left, right] = [picture.width, 0];
    picture.pixels.forEach((paint, i) => {
      if (paint === CLEAR) return;
      left = Math.min(left, i % picture.width);
      right = Math.max(right, (i % picture.width) + 1);
    });
    widths.set(picture, Math.max(0, right - left) / picture.width);
  }
  return widths.get(picture);
}
