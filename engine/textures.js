// Leather and wood. A small square of each is painted once, while the game
// loads, and repeats over the whole part. It is kept in every size it can have
// on screen, squeezed one way or the other as well, so that what is smaller than a
// pixel has melted together and nothing flickers as someone looks round. Seams
// are worked out for each pixel, but only beside a seam.

import { color, pack } from './surface.js';

const SIDE = 256; // dots along each side of the square; a power of 2
const SIZES = Math.log2(SIDE) + 1; // from all its dots down to a single one
const GRAIN = 0.006; // metres across a pebble of the leather, unless a part says otherwise
const DOTS = 4; // to a pebble, each way
const DEEP = 0.15; // how much lighter and darker the pebbles are
const UNEVEN = 0.1; // and larger patches, because leather is never quite one colour
const PLANK = [1, 0.25]; // metres of wood in the square, along the grain and across it
const PORE = 0.4; // how much darker the open pores in wood are
const STITCH = { long: 0.016, gap: 0.008, thick: 0.006 }; // metres
const GROOVE = 0.0014; // metres from the middle of a seam to its side
const BESIDE = 0.022; // metres from a seam to where the leather lies flat again

const made = new Map(); // textures by what was asked for, as parts often share one

/** What a part with "leather" or "wood" is painted with, or null for any other part. */
export function textureOf({ leather, wood, color: paint = '#c9c2b4' }) {
  if (!leather && !wood) return null;
  const key = JSON.stringify([leather, wood, leather && paint]);
  if (!made.has(key)) made.set(key, leather ? hide(leather, channels(paint)) : planks(wood.map(channels)));
  return made.get(key);
}

/** What is wrong with the leather or the wood of a part, as a list of ends of sentences. */
export function problemsWithTexture({ skin, leather, wood }) {
  if (!leather && !wood) return [];
  const { grain = GRAIN, seams = [] } = leather ?? {};
  return [
    ...(skin ? [] : ['can only be "leather" or "wood" if it is a skin']),
    ...(leather && wood ? ['can\'t be both "leather" and "wood"'] : []),
    ...(grain > 0 ? [] : ['has "leather" with a "grain" that is not a size in metres']),
    ...(Array.isArray(seams) && seams.every(Number.isFinite) ? [] : ['has "leather" with "seams" that are not a list of metres from its first row']),
    ...(wood && !(Array.isArray(wood) && wood.length > 1) ? ['has "wood" that needs at least two colours, from dark to light'] : []),
  ];
}

/** Where each point of a skin is once it is laid flat, in metres: along its rows, and away from the first one. */
export function laidFlat(rows) {
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const along = rows[0].map(() => 0);
  for (let i = 1; i < along.length; i++) along[i] = along[i - 1] + rows.reduce((sum, row) => sum + apart(row[i], row[i - 1]), 0) / rows.length;
  const away = rows[0].map(() => 0);
  return rows.map((row, r) => row.map((point, i) => [along[i], r ? (away[i] += apart(point, rows[r - 1][i])) : 0]));
}

/**
 * One triangle, ready to paint. Each corner is [across, down, 1 / distance] on
 * screen and [along, away] on the part laid flat. Divided by the distance, those
 * change evenly over the screen, so a few numbers do for all its pixels.
 */
export function stretched(texture, [a, b, c], area) {
  const right = (p, q, r) => ((q - p) * (c[1] - a[1]) - (r - p) * (b[1] - a[1])) / area; // for each pixel to the right
  const down = (p, q, r) => ((r - p) * (b[0] - a[0]) - (q - p) * (c[0] - a[0])) / area; // and for each one down
  const [u, v] = [3, 4].map((k) => [a[k] * a[2], b[k] * b[2], c[k] * c[2]]);
  const d = [a[2], b[2], c[2]];
  const [ux, uy, vx, vy] = [right(...u), down(...u), right(...v), down(...v)];
  const face = {
    texture, ux, uy, vx, vy,
    dx: right(...d),
    dy: down(...d),
    u: u[0] + ux * (0.5 - a[0]) + uy * (0.5 - a[1]), // at the middle of the first pixel of the screen
    v: v[0] + vx * (0.5 - a[0]) + vy * (0.5 - a[1]),
    across: -1, // the size that all of it needs, or -1 if that differs from pixel to pixel
    down: -1,
    reach: 0, // how far from a seam a pixel can be and still show some of it
  };
  const corners = [a, b, c].map(([, , near, along, away]) => [widthOf(face, along, near), heightOf(face, away, near)]);
  const sizes = corners.map(([wide, tall]) => [sizeFor(wide * texture.dotsAlong), sizeFor(tall * texture.dotsAway)]);
  if (sizes.every(([across, down]) => across === sizes[0][0] && down === sizes[0][1])) [face.across, face.down] = sizes[0];
  face.reach = BESIDE + Math.max(...corners.map(([, tall]) => tall));
  return face;
}

/** The colour at the middle of a pixel, where 1 / distance is d. */
export function textureAt(face, x, y, d) {
  const { texture } = face;
  const u = (face.u + face.ux * x + face.uy * y) / d;
  const v = (face.v + face.vx * x + face.vy * y) / d;
  let { across, down } = face;
  if (across < 0) {
    across = sizeFor(widthOf(face, u, d) * texture.dotsAlong);
    down = sizeFor(heightOf(face, v, d) * texture.dotsAway);
  }
  const column = (Math.floor(u * texture.dotsAlong) & (SIDE - 1)) >> across;
  const row = (Math.floor(v * texture.dotsAway) & (SIDE - 1)) >> down;
  const dot = texture.sizes[down * SIZES + across][row * (SIDE >> across) + column];
  const { base, seams } = texture;
  if (!base) return dot;
  for (let i = 0; i < seams.length; i++) {
    if (Math.abs(v - seams[i]) < face.reach) return sewn(texture, dot, u, v - seams[i], widthOf(face, u, d), heightOf(face, v, d));
  }
  return pack(Math.min(255, base[0] * dot), Math.min(255, base[1] * dot), Math.min(255, base[2] * dot));
}

/** How many metres of the part one pixel covers along it, and how many away from its first row. */
const widthOf = ({ ux, uy, dx, dy }, u, d) => Math.sqrt((ux - u * dx) ** 2 + (uy - u * dy) ** 2) / d;
const heightOf = ({ vx, vy, dx, dy }, v, d) => Math.sqrt((vx - v * dx) ** 2 + (vy - v * dy) ** 2) / d;

/** Which size to use where a pixel covers this many dots: the one whose dots are nearest to a pixel. */
const sizeFor = (dots) => Math.min(SIZES - 1, Math.max(0, 31 - Math.clz32(dots * Math.SQRT2)));

/** The leather beside a seam: it dips, with a groove in the middle and a row of stitches over it. */
function sewn({ base, thread }, light, along, away, wide, tall) {
  const far = Math.abs(away);
  const { long, gap, thick } = STITCH;
  const pitch = long + gap;
  const inStitch = along - Math.floor(along / pitch) * pitch - pitch / 2;
  const stitch = covered(away, thick / 2, tall) * covered(inStitch, long / 2, wide);
  const dip = 1 - 0.2 * eased(1 - far / 0.012) + 0.12 * eased(1 - Math.abs(far - 0.012) / 0.01);
  const tone = light * dip * (1 - 0.45 * covered(away, GROOVE, tall));
  const mixed = (i) => {
    const own = Math.min(255, base[i] * tone);
    return own + (thread[i] - own) * stitch;
  };
  return pack(mixed(0), mixed(1), mixed(2));
}

/** Leather: pebbles with creases between them. Its square only says how light each dot is, so all leather shares it. */
function hide({ grain = GRAIN, seams = [], thread = '#e0a878' }, base) {
  pebbles ??= inEverySize(pebbled(), 1);
  return { sizes: pebbles, base, plain: pack(...base), dotsAlong: DOTS / grain, dotsAway: DOTS / grain, seams, thread: channels(thread) };
}

let pebbles = null;

/** How light each dot of the leather is. */
function pebbled() {
  const tones = new Float32Array(SIDE * SIDE);
  const count = SIDE / DOTS;
  const [across, down, light] = [1, 2, 3].map((seed) => Float32Array.from({ length: count * count }, (_, i) => noise(i, seed)));
  const patches = cloud(3, 4, 11);
  for (let y = 0; y < SIDE; y++) {
    const row = Math.floor(y / DOTS);
    for (let x = 0; x < SIDE; x++) {
      const column = Math.floor(x / DOTS);
      let first = 9; // how far away the nearest pebble is, squared, and the one after it
      let second = 9;
      let above = 0;
      let own = 0;
      for (let r = row - 1; r <= row + 1; r++) {
        const line = ((r + count) % count) * count;
        for (let c = column - 1; c <= column + 1; c++) {
          const pebble = line + ((c + count) % count);
          const right = c + 0.15 + 0.7 * across[pebble] - (x + 0.5) / DOTS;
          const below = r + 0.15 + 0.7 * down[pebble] - (y + 0.5) / DOTS;
          const far = right * right + below * below;
          if (far < first) {
            second = first;
            first = far;
            above = below;
            own = light[pebble] - 0.5;
          } else if (far < second) second = far;
        }
      }
      const crease = 1 - eased((Math.sqrt(second) - Math.sqrt(first)) / 0.45);
      tones[y * SIDE + x] = 1 + (own * 0.9 + above * 0.9 - crease * 0.7) * DEEP + (patches(x / SIDE, y / SIDE) - 0.5) * UNEVEN;
    }
  }
  return tones;
}

/** Wood: long streaks that waver a little, with open pores. tones: its colours, from dark to light. */
function planks(tones) {
  const dots = new Float32Array(SIDE * SIDE * 3);
  const [bends, sways] = [cloud(5, 2, 4), cloud(2, 1, 5)];
  const [broad, narrow, fine, pores] = [cloud(3, 24, 6), cloud(7, 58, 7), cloud(14, 128, 8), cloud(55, 128, 9)];
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const u = (x + 0.5) / SIDE;
      const v = (y + 0.5) / SIDE;
      const w = v + 0.05 * bends(u, v) + 0.08 * sways(u, 0);
      const light = 0.5 * broad(u, w) + 0.32 * narrow(u, w) + 0.18 * fine(u, w);
      const at = Math.min(1, Math.max(0, (light - 0.22) / 0.56)) * (tones.length - 1);
      const lower = Math.min(tones.length - 2, Math.floor(at));
      const open = pores(u, w) > 0.78 ? 1 - PORE : 1;
      for (let k = 0; k < 3; k++) dots[(y * SIDE + x) * 3 + k] = (tones[lower][k] + (tones[lower + 1][k] - tones[lower][k]) * (at - lower)) * open;
    }
  }
  const sizes = inEverySize(dots, 3).map((size) => {
    const paints = new Uint32Array(size.length / 3);
    for (let i = 0; i < paints.length; i++) paints[i] = pack(size[i * 3], size[i * 3 + 1], size[i * 3 + 2]);
    return paints;
  });
  return { sizes, base: null, plain: sizes.at(-1)[0], dotsAlong: SIDE / PLANK[0], dotsAway: SIDE / PLANK[1], seams: [] };
}

/** A square in every size: half as wide each time, and for each of those half as high each time. each: how many numbers a dot has. */
function inEverySize(dots, each) {
  const sizes = [];
  let widest = dots;
  for (let across = 0; across < SIZES; across++) {
    const width = SIDE >> across;
    if (across) widest = halved(widest, width, SIDE, each, 1, 2, width * 2);
    let now = widest;
    for (let down = 0; down < SIZES; down++) {
      if (down) now = halved(now, width, SIDE >> down, each, width, 1, width * 2);
      sizes[down * SIZES + across] = now;
    }
  }
  return sizes;
}

/** Each dot is the average of two: one, and the one that lies `beside` it. right and down lead from there to the next two. */
function halved(from, width, height, each, beside, right, down) {
  const to = new Float32Array(width * height * each);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const one = (y * down + x * right) * each;
      const at = (y * width + x) * each;
      for (let k = 0; k < each; k++) to[at + k] = (from[one + k] + from[one + beside * each + k]) / 2;
    }
  }
  return to;
}

/** Soft patches of light and dark, 0 to 1, that fit together where the square repeats: so many across it and down it. */
function cloud(across, down, seed) {
  const spots = Float32Array.from({ length: across * down }, (_, i) => noise(i, seed));
  return (u, v) => {
    const x = u * across;
    const y = v * down;
    const left = Math.floor(x);
    const top = Math.floor(y);
    const a = eased(x - left);
    const b = eased(y - top);
    const row = (((top % down) + down) % down) * across;
    const below = ((((top + 1) % down) + down) % down) * across;
    const column = left % across;
    const next = (left + 1) % across;
    const upper = spots[row + column] + (spots[row + next] - spots[row + column]) * a;
    const lower = spots[below + column] + (spots[below + next] - spots[below + column]) * a;
    return upper + (lower - upper) * b;
  };
}

/** Always the same number for the same two, from 0 to 1. */
function noise(a, b) {
  let mixed = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1540483477);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
}

/** From 0 to 1, starting and stopping gently. */
function eased(share) {
  const t = Math.min(1, Math.max(0, share));
  return t * t * (3 - 2 * t);
}

/** How much of a pixel this wide lies within `half` of a line it is `away` from. */
const covered = (away, half, pixel) => Math.max(0, Math.min(1, (Math.min(away + pixel / 2, half) - Math.max(away - pixel / 2, -half)) / pixel));

const channels = (paint) => {
  const value = color(paint);
  return [value & 255, (value >> 8) & 255, (value >> 16) & 255];
};
