// A thin plastic bag that somebody behind the person on the feed pulls down
// over their head, seen from inside. The sheet is all flat facets, as crumpled
// plastic is: it shines where a facet faces a light, is bright along a crease,
// and bends and blurs the room behind it. The move "bag" pulls it down.

import { CLEAR } from './surface.js';

const DEEP = 1.8; // how far the pattern of creases goes on, compared with the height of the feed
const EDGE = 48; // pixels of pattern that are ready on every side
const PULL = [ // where the left fist is while it pulls: [share of the time, x, y], for a feed of 320 x 180
  [0, 20, -70], [0.17, 28, 22], [0.29, 30, 34], [0.42, 34, 64], [0.46, 33, 62], [0.67, 42, 136], [0.79, 50, 168], [1, 104, 268],
];
const LOWEST = 213; // past the bottom of the feed, where the creases still run to once the fists are out of sight
const GRIP = 52; // pixels from the end of a picture of a fist to the middle of what it holds, half way up
const BREATH = 1.17; // seconds for a breath, which sucks the plastic in
const LIGHTS = [[-0.55, -0.62, 0.62, 16, 0.38], [0.62, -0.35, 0.68, 26, 0.32], [0.05, 0.75, 0.66, 40, 0.15]]; // which way each is, how sharp it shines, and how much
const ABOVE = unit([-0.25, -0.7, 0.65]);
const DARKEST = [122, 122, 127];
const BRIGHTEST = [243, 239, 229];
const BENDS = 7; // pixels the room behind it bends aside for a slope of 1
const LAPS = [[38, 20, 0.35, 46, 7], [268, 30, 2.75, 58, 9], [196, 8, 1.9, 30, 6], [120, 120, -0.55, 26, 5]]; // where it lies double: x, y, which way, how wide, how wavy

function unit(v) {
  const long = Math.hypot(...v);
  return v.map((value) => value / long);
}
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const apart = (x, y) => Math.sqrt(x * x + y * y); // much quicker than Math.hypot
const smooth = (t) => t * t * (3 - 2 * t);

/** A number to the power of a whole one. Much quicker than Math.pow. */
function power(value, whole) {
  let made = 1;
  for (let rest = whole, square = value; rest; rest >>= 1, square *= square) if (rest & 1) made *= square;
  return made;
}

/** Numbers from 0 to 1 that are the same every time. */
function numbers(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** The triangles between points, none of them longer than they have to be. */
function triangles(points, far) {
  const all = [...points, [-20 * far, -20 * far], [20 * far, -20 * far], [0, 30 * far]];
  const make = (a, b, c) => {
    const [[ax, ay], [bx, by], [cx, cy]] = [all[a], all[b], all[c]];
    const twice = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)) || 1e-9;
    const [aa, bb, cc] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
    const x = (aa * (by - cy) + bb * (cy - ay) + cc * (ay - by)) / twice;
    const y = (aa * (cx - bx) + bb * (ax - cx) + cc * (bx - ax)) / twice;
    return { corners: [a, b, c], x, y, reach: (ax - x) ** 2 + (ay - y) ** 2 };
  };
  let made = [make(points.length, points.length + 1, points.length + 2)];
  points.forEach(([x, y], n) => {
    const edges = new Map();
    made = made.filter((one) => {
      if ((x - one.x) ** 2 + (y - one.y) ** 2 >= one.reach) return true;
      const [a, b, c] = one.corners;
      for (const [from, to] of [[a, b], [b, c], [c, a]]) {
        const key = from < to ? `${from} ${to}` : `${to} ${from}`;
        if (edges.has(key)) edges.delete(key);
        else edges.set(key, [from, to]);
      }
      return false;
    });
    for (const [from, to] of edges.values()) made.push(make(from, to, n));
  });
  return made.map(({ corners }) => corners).filter((corners) => corners.every((n) => n < points.length));
}

/**
 * A table of flat facets between random points. Each spot has a height and the
 * two parts of how that goes up and down, so that the sheet can crinkle.
 */
function facets(count, [width, height], random) {
  const points = Array.from({ length: count }, () => [(random() * 1.3 - 0.15) * width, (random() * 1.3 - 0.15) * height]);
  const values = points.map(() => {
    const [high, turn] = [random() * 2 - 1, random() * Math.PI * 2];
    return [high, Math.cos(turn), Math.sin(turn)];
  });
  const table = new Float32Array(width * height * 3);
  for (const corners of triangles(points, width + height)) {
    const [[ax, ay], [bx, by], [cx, cy]] = corners.map((n) => points[n]);
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-6) continue;
    const [a, b, c] = corners.map((n) => values[n]);
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(height - 1, Math.max(ay, by, cy)); y++) {
      for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(width - 1, Math.max(ax, bx, cx)); x++) {
        const wb = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
        const wc = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area;
        const wa = 1 - wb - wc;
        if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
        for (let k = 0; k < 3; k++) table[(y * width + x) * 3 + k] = a[k] * wa + b[k] * wb + c[k] * wc;
      }
    }
  }
  return { width, height, table };
}

/** What a table holds between its spots, by a share, added to three sums. */
function add({ width, height, table }, x, y, by, sums, at) {
  const u = clamp(x, 0, width - 1.001);
  const v = clamp(y, 0, height - 1.001);
  const left = Math.floor(u);
  const top = Math.floor(v);
  const s = u - left;
  const t = v - top;
  const i = (top * width + left) * 3;
  const j = i + width * 3;
  const a = (1 - s) * (1 - t) * by;
  const b = s * (1 - t) * by;
  const c = (1 - s) * t * by;
  const d = s * t * by;
  sums[at] += table[i] * a + table[i + 3] * b + table[j] * c + table[j + 3] * d;
  sums[at + 1] += table[i + 1] * a + table[i + 4] * b + table[j + 1] * c + table[j + 4] * d;
  sums[at + 2] += table[i + 2] * a + table[i + 5] * b + table[j + 2] * c + table[j + 5] * d;
}

/** Gentle hills, about 1 high, `size` pixels apart. */
function hills(width, height, size, random) {
  const across = Math.ceil(width / size) + 3;
  const knots = Float32Array.from({ length: across * (Math.ceil(height / size) + 3) }, () => (random() * 2 - 1) * 3.6);
  const made = new Float32Array(width * height);
  const weights = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  const alongs = Array.from({ length: width }, (_, x) => weights((x / size) % 1));
  for (let y = 0; y < height; y++) {
    const down = weights((y / size) % 1);
    for (let x = 0; x < width; x++) {
      const along = alongs[x];
      const first = Math.floor(y / size) * across + Math.floor(x / size);
      let sum = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sum += knots[Math.min(knots.length - 1, first + j * across + i)] * down[j] * along[i];
      made[y * width + x] = sum;
    }
  }
  return made;
}

const sheets = new Map();
const [ROUND, OUT] = [96, 24]; // how many spots of the table of a gathering there are for a radian, and for each time it gets 2.7 times as far

/** Everything about the plastic that stays the same, for a feed of some size. */
function sheetFor(width, height) {
  const key = `${width} ${height}`;
  if (sheets.has(key)) return sheets.get(key);
  const random = numbers(7);
  const tall = Math.round(height * (1 + DEEP));
  const size = [width + EDGE * 2, tall + EDGE * 2];
  const [coarse, fine] = [facets(290, size, random), facets(1200, size, random)];
  const gather = facets(300, [Math.round(ROUND * 7.4), Math.round(OUT * 6.4)], random);
  const waves = [29, 29, 10, 10, 52].map((far) => hills(width, tall, far, random));
  const sheet = { width, tall, coarse, fine, gather, waves, crumpled: new Float32Array(width * tall * 3), ready: new Uint8Array(tall), still: null, spares: {} };
  sheets.set(key, sheet);
  return sheet;
}

/** One row of the crumpled sheet itself, bent about so that no crease is straight. Worked out when it is first seen. */
function crumple({ width, coarse, fine, waves, crumpled, ready }, y) {
  if (ready[y]) return;
  ready[y] = 1;
  for (let x = 0; x < width; x++) {
    const i = y * width + x;
    const a = waves[0][i];
    const b = waves[1][i];
    const c = waves[2][i];
    const d = waves[3][i];
    add(coarse, x + EDGE + 8 * a + 2.2 * c, y + EDGE + 8 * b + 2.2 * d, 13, crumpled, i * 3);
    add(fine, x + EDGE + 5 * a + 2.5 * c, y + EDGE + 5 * b + 2.5 * d, 5, crumpled, i * 3);
    crumpled[i * 3] += 6.6 * waves[4][i] + 1.1 * c;
  }
}

/** Room for numbers that is used again for every picture. What was in it before is still there. */
const spare = ({ spares }, name, count, Kind = Float32Array) => (spares[name] ??= new Kind(count));

/** How far the pixels of some rows are past the wavy line at which the plastic lies double. */
function lay(lap, width, [from, to], [cx, cy], angle, wavy) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (let y = from; y < to; y++) {
    const dy = y - cy;
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      lap[y * width + x] = dx * cos + dy * sin + wavy * Math.sin((dy * cos - dx * sin) / 37 + cx);
    }
  }
}

/** Creases that run to one place, such as a fist, added to three sums for each pixel. */
function gathered({ gather, waves }, sums, width, height, [cx, cy], by, { mirrored = false, which = 0, from = 0, to = height } = {}) {
  for (let y = from; y < to; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const wave = ((y + which * 70) % (height * 2)) * width + (mirrored ? width - 1 - x : x);
      const dx = x - cx;
      const dy = y - cy;
      const loose = clamp((Math.sqrt(dx * dx + dy * dy) - 12) / 50);
      const right = (mirrored ? -dx : dx) + loose * (5 * waves[0][wave] + 1.6 * waves[2][wave]);
      const down = dy + loose * (5 * waves[1][wave] + 1.6 * waves[3][wave]);
      const far = Math.sqrt(right * right + down * down) + 4;
      const much = by * clamp(far / 26, 0.25, 2.2) * Math.exp(-far / 105) * clamp((far - 5) / 22);
      if (much) add(gather, (Math.atan2(right, -down) + 3.7) * ROUND, Math.log(far) * OUT, much, sums, i * 3);
    }
  }
}

/** Blur the rows of some numbers from one to another. weights: the middle one, and those further and further from it. */
function blurred(source, width, height, weights, { from = 0, to = height, across = new Float32Array(source.length), both = new Float32Array(source.length) } = {}) {
  const far = weights.length - 1;
  for (let y = Math.max(0, from - far); y < Math.min(height, to + far); y++) {
    const start = y * width;
    const end = start + width - 1;
    for (let i = start; i <= end; i++) {
      let sum = source[i] * weights[0];
      if (i - far >= start && i + far <= end) for (let k = 1; k <= far; k++) sum += (source[i - k] + source[i + k]) * weights[k];
      else for (let k = 1; k <= far; k++) sum += (source[Math.max(start, i - k)] + source[Math.min(end, i + k)]) * weights[k];
      across[i] = sum;
    }
  }
  for (let y = from; y < to; y++) {
    const inside = y >= far && y + far < height;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      let sum = across[i] * weights[0];
      if (inside) for (let k = 1; k <= far; k++) sum += (across[i - k * width] + across[i + k * width]) * weights[k];
      else for (let k = 1; k <= far; k++) sum += (across[Math.max(0, y - k) * width + x] + across[Math.min(height - 1, y + k) * width + x]) * weights[k];
      both[i] = sum;
    }
  }
  return both;
}
const bell = (wide) => {
  const list = Array.from({ length: Math.ceil(wide * 2.6) + 1 }, (_, n) => Math.exp(-(n * n) / (2 * wide * wide)));
  const whole = list.reduce((sum, value, n) => sum + (n ? value * 2 : value), 0);
  return list.map((value) => value / whole);
};
const [SOFT, LINE, WIDE, FOG] = [bell(0.55), bell(0.7), bell(2), bell(2)];
const REACH = WIDE.length + SOFT.length; // rows further away than this never change how the plastic looks in a row

/** Where a fist is, part of the way through the pull. */
function fistAt(share) {
  const next = Math.max(1, PULL.findIndex(([when]) => when >= share));
  const [[from, ...start], [to, ...end]] = [PULL[next - 1], PULL[next]];
  const t = smooth(clamp((share - from) / (to - from)));
  return start.map((value, i) => value + (end[i] - value) * t);
}

const covers = new WeakMap();

/** How much of each pixel of a fist is on this side of the plastic: the fingers wholly, the rest of the hand less and less. */
function clearOf(fist, fingers) {
  if (!covers.has(fist)) {
    const mask = Float32Array.from(fist.pixels, (_, i) => Number(fingers.pixels[i] !== CLEAR));
    const around = blurred(mask, fist.width, fist.height, bell(9));
    covers.set(fist, mask.map((whole, i) => Math.max(whole, clamp(around[i] * 1.5, 0.5, 0.9))));
  }
  return covers.get(fist);
}

/** What a picture has at a pixel of the feed, for the fist on one side: its place in the picture, or -1. */
function spotOn(picture, [x, y], [px, py], width, right) {
  const across = (right ? width - 1 - px : px) - Math.round(x) + picture.width - GRIP;
  const down = py - Math.round(y) + (picture.height >> 1);
  if (across < 0 || down < 0 || across >= picture.width || down >= picture.height) return -1;
  const spot = down * picture.width + across;
  return picture.pixels[spot] === CLEAR ? -1 : spot;
}

/**
 * Draw the bag over the picture on the feed.
 * bag: { share: how far it is pulled down, 0 to 1, since: when it was down }
 * hand: the two pictures of the left hand that pulls, all of it and only what is in front of the plastic.
 * seen: the first row that shows and the one after the last. What shut eyes hide is left out.
 */
export function drawBag(surface, bag, time, hand, seen = [0, surface.height]) {
  if (!bag || seen[0] >= seen[1]) return;
  const [fist, fingers] = hand ? [hand.piece(0), hand.piece(1)] : [];
  const { width, height, pixels } = surface;
  const { share } = bag;
  const sheet = sheetFor(width, height);
  const pulls = share < 1;
  const tight = smooth(clamp((share - 0.67) / 0.29));
  const after = pulls ? 0 : Math.max(0, time - (bag.since ?? time));
  const breath = pulls ? 0 : 0.5 - 0.5 * Math.cos((after / BREATH) * Math.PI * 2);
  const phase = share * 10 + breath * 1.5 + after * 0.42;
  const crinkles = 0.34 - 0.1 * tight;
  const [scaleX, scaleY] = [width / 320, height / 180];
  const [fistX, fistY] = fistAt(share);
  const left = [fistX * scaleX, fistY * scaleY];
  const right = [width - 1 - (share > 0.75 ? fistX - 6 : fistX) * scaleX, (fistY - 5 + (pulls && share > 0.17 ? 2 + 4 * Math.sin(((share - 0.17) / 0.83) * Math.PI) : 0)) * scaleY];

  // Its edge is lowest in the fists, hangs back between them, and goes round the head behind them.
  const [gripL, gripR] = [left[0] + 17 * scaleX, right[0] - 17 * scaleX];
  const beat = share * 24;
  const edge = Array.from({ length: width }, (_, x) => {
    if (share > 0.83) return left[1] + 10 + ((share - 0.83) * 24) ** 2 * 9;
    const along = clamp((x - gripL) / Math.max(1, gripR - gripL));
    const between = Math.sin(along * Math.PI) ** 0.7;
    let y = left[1] + 4 + (right[1] - left[1]) * along + 10;
    y -= between * (24 - 12 * tight + 2.6 * Math.sin(x / 11 + beat * 0.45) + 1.5 * Math.sin(x / 4.6 + beat * 0.8));
    if (x < gripL) y -= (gripL - x) * 0.3;
    if (x > gripR) y -= (x - gripR) * 0.3;
    for (const [grip, seed] of [[gripL - 3, 0], [gripR + 3, 5]]) y += (20 + 3.2 * Math.sin(x / 2.3 + seed)) * Math.exp(-(((x - grip) / 15) ** 2));
    return y;
  });

  // Only the rows with plastic that somebody sees are worked out, and those around them that the blurring needs.
  const top = seen[0];
  const bottom = pulls ? clamp(Math.ceil(Math.max(...edge)), top, seen[1]) : seen[1];
  const around = (rows) => ({ from: Math.max(0, top - rows), to: Math.min(height, bottom + rows) });

  // How high every pixel of the sheet is. Once the bag is down only the crinkling changes.
  let sums = pulls ? null : sheet.still;
  if (!sums) {
    sums = spare(sheet, 'sums', width * height * 3);
    const { from: first, to: last } = pulls ? around(REACH) : { from: 0, to: height };
    const down = Math.round(clamp((fistY + 70) / 220) * -height * 1.22 + height * (DEEP + 0.22)) - Math.round(height * 0.22);
    const ends = [[left[0] + 15, Math.min(left[1] + 2, LOWEST * scaleY)], [right[0] - 15, Math.min(right[1] + 2, LOWEST * scaleY)]];
    for (let y = first; y < last; y++) {
      const row = Math.min(sheet.tall - 1, y + down);
      crumple(sheet, row);
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 3;
        const from = (row * width + x) * 3;
        const near = Math.exp(-apart(x - width / 2, y - 214 * scaleY) / 75);
        const grabbed = clamp(Math.exp(-apart(x - left[0], y - left[1]) / 60) + Math.exp(-apart(x - right[0], y - right[1]) / 60));
        const calm = (1 - 0.55 * grabbed) * (1 - 0.35 * tight * near);
        for (let k = 0; k < 3; k++) sums[i + k] = sheet.crumpled[from + k] * calm;
      }
    }
    gathered(sheet, sums, width, height, ends[0], 15 - 2 * tight, { which: 1, from: first, to: last });
    gathered(sheet, sums, width, height, ends[1], 15 - 2 * tight, { which: 1, mirrored: true, from: first, to: last });
    if (!pulls) sheet.still = sums.slice();
  }
  if (tight > 0 && !sheet.mouth) gathered(sheet, (sheet.mouth = new Float32Array(width * height * 3)), width, height, [width / 2, 214 * scaleY], 1);
  const { mouth } = sheet;
  const [turnX, turnY] = [Math.cos(phase) * crinkles, Math.sin(phase) * crinkles];
  const sucked = tight * (6 + 6 * breath);
  const many = width * height;
  const across = spare(sheet, 'across', many);
  const raw = spare(sheet, 'raw', many);
  const { from: first, to: last } = around(REACH);
  for (let i = first * width; i < last * width; i++) {
    raw[i] = sums[i * 3] + turnX * sums[i * 3 + 1] + turnY * sums[i * 3 + 2];
    if (sucked) raw[i] += sucked * (mouth[i * 3] + turnX * mouth[i * 3 + 1] + turnY * mouth[i * 3 + 2]);
  }
  const high = blurred(raw, width, height, SOFT, { ...around(WIDE.length), across, both: spare(sheet, 'high', many) });
  const thin = blurred(high, width, height, LINE, { ...around(0), across, both: spare(sheet, 'thin', many) });
  const thick = blurred(high, width, height, WIDE, { ...around(0), across, both: spare(sheet, 'thick', many) });

  // Hands are outside the bag, apart from the fingers that hold its edge.
  const hands = pulls && fist ? [[left, false], [right, true]] : [];
  const held = spare(sheet, 'held', many, Int32Array).fill(-1); // for each pixel, which one of the picture of a fist is there
  for (const [at, mirrored] of hands) {
    const [middle, half] = [mirrored ? width - 1 - at[0] : at[0], fist.height >> 1];
    const place = [middle, at[1]];
    for (let y = Math.max(0, Math.floor(at[1] - half) - 1); y < Math.min(height, at[1] + half + 1); y++) {
      for (let x = 0; x < width; x++) {
        const spot = spotOn(fist, place, [x, y], width, mirrored);
        if (spot >= 0) held[y * width + x] = spot;
      }
    }
  }
  let steepest = 0; // which says how far the room bends up and down behind the plastic
  for (let y = top; y < bottom; y++) {
    const above = Math.max(0, y - 1) * width;
    const below = Math.min(height - 1, y + 1) * width;
    for (let x = 0; x < width; x++) steepest = Math.max(steepest, Math.abs(high[below + x] - high[above + x]) / 2);
  }
  const foggy = around(Math.ceil(steepest * BENDS) + 1);
  const fog = [0, 8, 16].map((shift) => {
    const part = spare(sheet, 'part', many);
    for (let i = Math.max(0, foggy.from - FOG.length) * width; i < Math.min(height, foggy.to + FOG.length) * width; i++) part[i] = ((held[i] >= 0 ? fist.pixels[held[i]] : pixels[i]) >> shift) & 255;
    return blurred(part, width, height, FOG, { ...foggy, across, both: spare(sheet, `fog ${shift}`, many) });
  });

  const drop = pulls ? Math.min(fistY, 150) - 150 : 0;
  const [near, , , , far] = sheet.waves;
  if (pulls || !sheet.laid) {
    sheet.laid = !pulls; // once it is down they stay where they are
    LAPS.forEach(([x, y, angle, , wavy], n) => lay(spare(sheet, `lap ${n}`, many, Float64Array), width, pulls ? [top, bottom] : [0, height], [x * scaleX, (y + drop) * scaleY], angle, wavy));
  }
  const laps = LAPS.map((_, n) => sheet.spares[`lap ${n}`]);
  const sides = Array.from({ length: width }, (_, x) => Math.abs((x - width / 2) / (width / 2)) ** 3 * 0.22);
  const lights = LIGHTS.map(([x, y, z, sharp, much]) => [...unit([x, y, z]), sharp, much]);
  for (let y = top; y < seen[1]; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const spot = held[i];
      if (pulls && y >= edge[x]) {
        if (spot >= 0) pixels[i] = fist.pixels[spot];
        else if (y - edge[x] < 3) pixels[i] = blend(pixels[i], [0, 0, 0], 0.28); // its shadow
        continue;
      }
      const slopeX = (high[y * width + Math.min(width - 1, x + 1)] - high[y * width + Math.max(0, x - 1)]) / 2;
      const slopeY = (high[Math.min(height - 1, y + 1) * width + x] - high[Math.max(0, y - 1) * width + x]) / 2;
      const nz = 1 / Math.sqrt(slopeX * slopeX + slopeY * slopeY + 1);
      const nx = -slopeX * nz;
      const ny = -slopeY * nz;
      let shine = 0;
      for (let n = 0; n < lights.length; n++) {
        const light = lights[n];
        const facing = nx * light[0] + ny * light[1] + nz * light[2];
        if (facing > 0.7) shine += light[4] * power(facing, light[3]);
      }
      const curve = thin[i] - thick[i];
      const crease = clamp(curve * 1.25 - 0.18);
      const valley = clamp(-curve * 1.1 - 0.2);
      let solid = 0.42 + 0.05 * tight + 0.07 * breath + sides[x];
      let lap = 0;
      const wavers = 4 * breath + 5 * far[i] + 2.2 * near[i];
      for (let n = 0; n < laps.length; n++) {
        const over = laps[n][i] + wavers;
        const wide = LAPS[n][3];
        if (over > 0 && over < wide) solid += 0.13 * (1 - (0.45 * over) / wide);
        if (Math.abs(over) < 4) lap += Math.exp(-((over / 1.1) ** 2));
      }
      if (hands.length) {
        const grip = Math.exp(-(((x - left[0] - 15) ** 2 + (y - left[1] - 2) ** 2) / 1156)) + Math.exp(-(((x - right[0] + 15) ** 2 + (y - right[1] - 2) ** 2) / 1156));
        solid += 0.2 * grip * (1 - tight);
      }
      const facing = nx * ABOVE[0] + ny * ABOVE[1] + nz * ABOVE[2];
      const tone = clamp(0.5 + 0.36 * (Math.max(0, facing) - 0.62) + shine + 0.42 * crease - 0.3 * valley);
      const cover = clamp(solid + 0.2 * lap + 0.2 * (1 - nz) + shine * 0.81 + 0.42 * crease + 0.22 * valley, 0.2, 0.97);
      // The room bends behind it.
      const bent = Math.round(clamp(y + slopeY * BENDS, 0, height - 1)) * width + Math.round(clamp(x + slopeX * BENDS, 0, width - 1));
      const white = 0.18 * Math.min(1, lap);
      const rim = pulls ? edge[x] - y : 9;
      const hem = rim < 1.6 ? 0.88 : rim >= 5 && rim < 6.2 ? 0.45 : 0;
      let paint = 0xff000000;
      const clear = spot >= 0 ? clearOf(fist, fingers)[spot] * (1 - 0.55 * tight) : 0;
      for (let part = 0; part < 3; part++) {
        const plastic = Math.min(252, DARKEST[part] + (BRIGHTEST[part] - DARKEST[part]) * tone * 1.08);
        let value = fog[part][bent] * (1 - cover) + plastic * cover;
        value = value * (1 - white) + 245 * white;
        value = value * (1 - hem) + (250 - part * 4) * hem;
        if (clear) value = value * (1 - clear) + ((fist.pixels[spot] >> (part * 8)) & 255) * clear;
        paint |= Math.round(clamp(value, 0, 255)) << (part * 8);
      }
      pixels[i] = paint >>> 0;
    }
  }
}

const blend = (paint, [r, g, b], much) => {
  const part = (shift, to) => Math.round(((paint >> shift) & 255) * (1 - much) + to * much) << shift;
  return (0xff000000 | part(0, r) | part(8, g) | part(16, b)) >>> 0;
};
