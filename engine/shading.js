// Shadows on the floor and the rim of light on people and props. Both come from
// the lamps that reach them. A rim is one pixel wide; a shadow fades out.

import { CLEAR } from './surface.js';
import { toRadians } from './camera.js';
import { reaching } from './lighting.js';

export const HIGHEST = 3; // metres above the floor at which a shadow has shrunk to nothing
const BOX_MARGIN = 0.35; // metres over which a shadow fades out around a box
const SOFT = 1.5; // how far a shadow fades out past the feet, compared with their width
const DARKEST = 0.6; // how much light a shadow takes away in the middle
const LIGHTER = 0.42; // the same under someone standing near enough to see how dark it is right under their feet
const SOLE = { back: 0.05, deep: 0.04, margin: 0.09, dark: 0.55 }; // metres the middle of a foot is behind its toes and to its sides, how far the dark round it fades out, and how dark it is
const TREADS = 0.07; // metres; a foot held higher than this in a picture is in the air
const NEAR = [6, 9]; // metres away at which the dark under feet starts to fade, and is too small to see
const SLIDE = 0.3; // metres a shadow slides away from a lamp low on one side
const RIM = 140; // how much of a lamp's colour a rim adds, out of 255
const BRIGHTEST_RIM = 90;
const SMALLEST_RIM = 30; // pixels tall; on anyone smaller a rim would be all you see

/** How strongly each lamp lights the middle of a thing, and from where. */
export function lampsOn(thing, lamps) {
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

const UNSEEN = 0.04; // a shadow fainter than this shows on no floor
const PAINTED = 0.06; // metres; a model lower than this lies in the floor, like a circle painted on it

/**
 * The shadow a thing drops on whatever floor is under it, or null. It shrinks
 * as the thing rises. Panels are part of the walls, so they have none. foot is
 * how much of a model's width and depth touches the ground. In a cinematic
 * room, light gets round something thin that hangs in the air, such as a rope
 * or a picture on a wall, so it hardly has any.
 */
export function shadowOf(thing, picture, lamps, foot, grounded = 0, cinematic = false) {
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
    margin: BOX_MARGIN,
    dark: DARKEST + (LIGHTER - DARKEST) * grounded,
    thin: cinematic && thing.size[2] ? Math.min(thing.size[0], thing.size[2]) : 0,
  };
}

/**
 * The dark right under each foot of someone, where no light gets in. It is what
 * makes them stand on the floor and not over it. Each foot is found in their
 * picture, and lies on the floor where the picture shows it. grounded is how
 * much of this there is, from 0 to 1: far away it is too small to see.
 */
export function solesOf(thing, picture, mirrored, camera, grounded) {
  if (!grounded) return [];
  const { at: [x, y, z], size: [width, height] } = thing;
  const yaw = toRadians(camera.yaw);
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const away = Math.hypot(x - camera.at[0], z - camera.at[2]);
  return feetIn(picture).flatMap(({ middle, half, up }) => {
    const lifted = up * height;
    if (lifted >= TREADS) return [];
    const across = (mirrored ? -middle : middle) * width;
    const back = SOLE.back + (away * lifted) / Math.max(0.5, camera.at[1] - y - lifted); // further off on the floor is higher up in the picture
    return [{ x: x + across * cos + back * sin, z: z - across * sin + back * cos, base: y, sin, cos, half: [half * width, SOLE.deep], radius: 0, margin: SOLE.margin, dark: SOLE.dark * grounded * (1 - lifted / TREADS) }];
  });
}

/** How much of the dark under someone's feet there is, from how far away they are. */
export function groundedAt(thing, camera) {
  if (thing.shape !== 'card' || thing.mount || thing.glow || thing.tip || thing.covers === false) return 0;
  const away = Math.hypot(thing.at[0] - camera.at[0], thing.at[2] - camera.at[2]);
  return Math.min(1, Math.max(0, (NEAR[1] - away) / (NEAR[1] - NEAR[0])));
}

/** How much of the light a shadow takes away at a point on the floor. */
export function shadowAt({ x, z, base, sin, cos, half, radius, margin, dark, thin = 0 }, px, py, pz) {
  const gap = base - py;
  if (gap < -0.05 || gap > HIGHEST) return 0;
  const left = thin > 0 && gap > thin ? thin / gap : 1; // of the shadow, once light has got round it
  if (left * dark < UNSEEN) return 0;
  const size = 1 - Math.max(0, gap) / HIGHEST;
  const east = px - x;
  const north = pz - z;
  let share; // 0 in the middle, 1 where it ends
  if (half) {
    const across = Math.max(0, Math.abs(east * cos - north * sin) - half[0] * size);
    const along = Math.max(0, Math.abs(east * sin + north * cos) - half[1] * size);
    share = Math.sqrt(across * across + along * along) / (margin * size);
  } else {
    const end = radius * SOFT * size;
    if (Math.abs(east) > end || Math.abs(north) > end) return 0; // most are this far off
    share = Math.sqrt(east * east + north * north) / end;
  }
  if (!(share < 1)) return 0;
  return left * dark * size * (1 - share * share) ** 2;
}

/** How much of the light some shadows together leave at point i of a list of places. Every pixel of a floor asks this. */
export function leftBy(shadows, places, i) {
  let left = 1;
  for (let k = 0; k < shadows.length; k++) left *= 1 - shadowAt(shadows[k], places[i], places[i + 1], places[i + 2]);
  return left;
}

/** Could a shadow touch anywhere in a box, from corner low to corner high? */
export function isOver({ x, z, half, radius, margin }, low, high) {
  const reach = half ? Math.hypot(half[0], half[1]) + margin : radius * SOFT;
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

const feet = new WeakMap();
const LOWEST = 0.05; // part of a picture's height in which its feet are

/**
 * The feet of someone in a picture, or the hem of a dress: how far the middle
 * of each is from the middle of the picture, half its width and how high up it
 * is, all as parts of the picture's size.
 */
function feetIn(picture) {
  if (!feet.has(picture)) {
    const { width, height, pixels } = picture;
    const lowest = Math.ceil(height * LOWEST);
    const drops = Array.from({ length: width }, (_, x) => {
      for (let up = 0; up < lowest; up++) if (pixels[(height - 1 - up) * width + x] !== CLEAR) return up;
      return lowest;
    });
    const found = [];
    let from = 0;
    for (let x = 1; x <= width; x++) {
      if (x < width && drops[x] < lowest === drops[from] < lowest) continue;
      if (drops[from] < lowest && x - from > 1) found.push({ middle: (from + x) / 2 / width - 0.5, half: (x - from) / 2 / width, up: Math.min(...drops.slice(from, x)) / height });
      from = x;
    }
    feet.set(picture, found.toSorted((a, b) => b.half - a.half).slice(0, 2));
  }
  return feet.get(picture);
}
