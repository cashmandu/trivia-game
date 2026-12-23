// Shadows on the floor and the rim of light on people and props. Both have
// hard edges and use the same bands of light as the rest of the room.

import { CLEAR } from './surface.js';
import { toRadians } from './camera.js';

const HIGHEST = 3; // metres above the floor at which a shadow has shrunk to nothing
const BOX_MARGIN = 0.12; // metres a shadow sticks out from under a box
const LEAN = 0.3; // how far a shadow slides away from the lamp, compared with the real thing
const SMALLEST_RIM = 30; // pixels tall; on anyone smaller a rim would be all you see

/** The lamp that lights a point most, with how strongly, or null in the dark. */
export function mainLamp([x, y, z], lamps) {
  let best = null;
  for (const lamp of lamps) {
    const near = (1 - Math.hypot(lamp.at[0] - x, lamp.at[1] - y, lamp.at[2] - z) / lamp.reach) * (lamp.strength ?? 1);
    if (near > (best?.near ?? 0)) best = { ...lamp, near };
  }
  return best;
}

/**
 * The shadow a thing drops on whatever floor is under it, or null. It shrinks
 * as the thing rises. Panels are part of the walls, so they have none.
 */
export function shadowOf(thing, picture, lamps) {
  if (thing.shape === 'panel' || thing.glow || Math.abs(thing.tip) > 60) return null;
  const [x, base, z] = thing.at;
  const lamp = mainLamp([x, base + thing.size[1] / 2, z], lamps);
  let slide = [0, 0];
  if (lamp) {
    const [east, north] = [x - lamp.at[0], z - lamp.at[2]];
    const away = Math.hypot(east, north) || 1;
    const length = Math.min(0.2, (LEAN * away * thing.size[1]) / Math.max(1, lamp.at[1] - base) / 4);
    slide = [(east / away) * length, (north / away) * length];
  }
  const yaw = toRadians(thing.yaw);
  return {
    x: x + slide[0],
    z: z + slide[1],
    base,
    sin: Math.sin(yaw),
    cos: Math.cos(yaw),
    // A box has half its width and depth; anything flat has a circle.
    half: thing.shape === 'box' ? [thing.size[0] / 2 + BOX_MARGIN, thing.size[2] / 2 + BOX_MARGIN] : null,
    radius: (thing.size[0] / 2) * (picture ? solidWidth(picture) : 1),
  };
}

/** Is this point on a floor in the shadow? */
export function inShadow({ x, z, base, sin, cos, half, radius }, px, py, pz) {
  const gap = base - py;
  if (gap < -0.05 || gap > HIGHEST) return false;
  const size = 1 - Math.max(0, gap) / HIGHEST;
  const [east, north] = [px - x, pz - z];
  if (!half) return east * east + north * north < (radius * size) ** 2;
  return Math.abs(east * cos - north * sin) < half[0] * size && Math.abs(east * sin + north * cos) < half[1] * size;
}

/**
 * Which edges of someone face the main lamp, as seen on the feed: side is -1
 * for left, 1 for right, 0 for neither. Null when there should be no rim.
 */
export function rimOf(thing, camera, focal, lamps) {
  if (thing.shape !== 'card' || thing.glow) return null;
  const middle = [thing.at[0], thing.at[1] + thing.size[1] / 2, thing.at[2]];
  const lamp = mainLamp(middle, lamps);
  if (!lamp) return null;
  const yaw = toRadians(camera.yaw);
  const [ex, , ez] = camera.eye;
  const ahead = (middle[0] - ex) * Math.sin(yaw) + (middle[2] - ez) * Math.cos(yaw);
  if ((thing.size[1] * focal) / Math.max(ahead, 0.1) < SMALLEST_RIM) return null;
  const [east, up, north] = lamp.at.map((value, i) => value - middle[i]);
  const right = east * Math.cos(yaw) - north * Math.sin(yaw);
  const far = Math.hypot(east, up, north) || 1;
  return {
    side: Math.abs(right) / far > 0.2 ? Math.sign(right) : 0,
    top: up / far > 0.3,
    color: lamp.color,
    near: lamp.near,
  };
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
