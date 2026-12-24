// Crisp shadows. A lamp with "shadows" takes a picture of what stands nearest
// to it in every direction. A point further off than that is in shadow.
// Taking the picture is slow and reading it is fast, so it is only taken when a
// point on the screen asks for it, and again when something in the light has
// moved. What never moves is kept, so only the things that do are drawn again.

import { CLEAR } from './surface.js';

const SIZE = 192; // pixels across a lamp's picture
const TILE = 8; // and across a part of it, to look up quickly how near anything in there is
const TILES = SIZE / TILE;
const MARGIN = 0.04; // metres; how far in front of a surface its light is judged
const NEAREST = 0.35; // metres; the lamp itself is closer than this
const SLACK = 0.05; // metres; how much further off counts as behind something
const PIECE = 64; // triangles of a thing that are looked at together, to see if they are in the light at all
const TOUCH = 1e-6; // metres; what is only just out of the light still counts as in it
const SURELY = 0.999; // a quick guess at how near something is has to be this much off to count
const NARROW = 4; // pixels; in anything less wide it is quicker to try them all
const STEP = 0.05; // metres; someone swaying less than this keeps the same shadow
const CUT_OUT = [0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0]; // where in their picture the corners of someone flat are

let spots = new Float64Array(0); // where the corners of the thing being added fall

/**
 * What one lamp sees: how far the nearest thing is in each direction, and which
 * thing that is. `casters` are { name, id, key, at, reach, order, placed } or, for a
 * flat cut-out, { name, id, key, at, reach, picture, size }. The order has the three
 * points of each triangle, and `placed` has the points, as numbers in threes, and
 * the pieces from piecesOf(). `loose` ones are known to be on the move.
 */
class LampView {
  constructor({ x, y, z, reach, toward, half }) {
    this.from = [x, y, z];
    this.reach = reach;
    this.toward = toward;
    // Any two directions square to the light will do for across and up.
    const side = Math.abs(toward[1]) > 0.99 ? [1, 0, 0] : unit([toward[2], 0, -toward[0]]);
    this.side = side;
    this.over = [
      toward[1] * side[2] - toward[2] * side[1],
      toward[2] * side[0] - toward[0] * side[2],
      toward[0] * side[1] - toward[1] * side[0],
    ];
    this.scale = SIZE / 2 / Math.tan(half + 0.02);
    this.wide = 1 / Math.cos(half + 0.02);
    this.slope = Math.tan(half + 0.02);
    // Its five edges: the way into the light from each, and how far that way something has to be to matter.
    const wide = (SIZE / 2) / this.scale;
    const inward = [side, side.map((value) => -value), this.over, this.over.map((value) => -value)];
    this.edges = [...toward, NEAREST - TOUCH, ...inward.flatMap((way) => [...way.map((value, k) => value + toward[k] * wide), -TOUCH])];
    this.near = new Float32Array(SIZE * SIZE); // 1 / distance, 0 for nothing
    this.who = new Uint16Array(SIZE * SIZE);
    this.tiles = new Float32Array(TILES * TILES); // the largest of near in each part
    this.still = null; // the same two, with only the things that have not moved
    this.restless = new Set(); // names of the things that have
    this.keys = new Map(); // what each thing looked like last time
    this.waiting = null; // what to take a picture of when someone asks
  }

  /** Could a ball at this place, this big, be in the light? */
  covers([x, y, z], radius) {
    const line = [x - this.from[0], y - this.from[1], z - this.from[2]];
    const ahead = dot(line, this.toward);
    if (ahead < -radius || ahead > this.reach + radius) return false;
    const off = Math.sqrt(Math.max(0, dot(line, line) - ahead * ahead));
    return off < Math.max(0, ahead) * this.slope + radius * this.wide;
  }

  /** Take the picture that is waiting. */
  take() {
    const casters = this.waiting;
    this.waiting = null;
    for (const { name, id, key, loose } of casters) {
      const last = this.keys.get(name);
      if (loose || (last?.id === id && last.key !== key)) this.restless.add(name); // a new id only means something else came or went
      this.keys.set(name, { id, key });
    }
    const still = casters.filter(({ name }) => !this.restless.has(name));
    const moving = casters.filter(({ name }) => this.restless.has(name));
    const now = still.map(({ key }) => key).join('|');
    if (this.still?.now !== now) {
      this.near.fill(0);
      this.who.fill(0);
      this.add(still);
      this.still = { now, near: this.near.slice(), who: this.who.slice() };
    } else {
      this.near.set(this.still.near);
      this.who.set(this.still.who);
    }
    this.add(moving);
    this.tiles.fill(0);
    for (let y = 0, i = 0; y < SIZE; y++) {
      const row = Math.floor(y / TILE) * TILES;
      for (let x = 0; x < SIZE; x++, i++) {
        const tile = row + Math.floor(x / TILE);
        if (this.near[i] > this.tiles[tile]) this.tiles[tile] = this.near[i];
      }
    }
  }

  /** Is nothing at all between the lamp and any spot in a box, from corner low to corner high? When in doubt it says no. */
  isClear(low, high) {
    if (this.waiting) this.take();
    const { from, toward, side, over, near, tiles } = this;
    let [left, right, top, bottom, furthest] = [Infinity, -Infinity, Infinity, -Infinity, 0];
    for (let corner = 0; corner < 8; corner++) {
      const dx = (corner & 1 ? high[0] + MARGIN : low[0] - MARGIN) - from[0];
      const dy = (corner & 2 ? high[1] + MARGIN : low[1] - MARGIN) - from[1];
      const dz = (corner & 4 ? high[2] + MARGIN : low[2] - MARGIN) - from[2];
      const ahead = dx * toward[0] + dy * toward[1] + dz * toward[2];
      if (ahead < NEAREST) return false;
      const share = this.scale / ahead;
      const across = SIZE / 2 - 0.5 + (dx * side[0] + dy * side[1] + dz * side[2]) * share;
      const down = SIZE / 2 - 0.5 + (dx * over[0] + dy * over[1] + dz * over[2]) * share;
      if (across < left) left = across;
      if (across > right) right = across;
      if (down < top) top = down;
      if (down > bottom) bottom = down;
      if (ahead > furthest) furthest = ahead;
    }
    left = Math.max(0, Math.floor(left));
    top = Math.max(0, Math.floor(top));
    right = Math.min(SIZE - 1, Math.floor(right) + 1);
    bottom = Math.min(SIZE - 1, Math.floor(bottom) + 1);
    const limit = 1 / (furthest - SLACK);
    for (let y = Math.floor(top / TILE); y * TILE <= bottom; y++) {
      for (let x = Math.floor(left / TILE); x * TILE <= right; x++) {
        if (tiles[y * TILES + x] <= limit) continue;
        // Something here is near enough. Is it in the part that counts?
        for (let py = Math.max(top, y * TILE); py <= Math.min(bottom, y * TILE + TILE - 1); py++) {
          for (let px = Math.max(left, x * TILE); px <= Math.min(right, x * TILE + TILE - 1); px++) if (near[py * SIZE + px] > limit) return false;
        }
      }
    }
    return true;
  }

  /** This goes over a million triangles when a room comes into view, so it makes nothing anew for each. */
  add(casters) {
    for (const caster of casters) {
      if (caster.picture) {
        this.cutOut(caster);
        continue;
      }
      const { order, id } = caster;
      const { points, pieces } = caster.placed;
      if (spots.length < points.length) spots = new Float64Array(points.length * 2);
      for (const piece of pieces) {
        if (this.misses(piece)) continue;
        this.locate(points, spots, piece.first, piece.last);
        for (let i = piece.start; i < piece.end; i += 3) this.triangle(spots, order[i] * 3, order[i + 1] * 3, order[i + 2] * 3, id);
      }
    }
  }

  /** Is all of a piece of something behind the lamp or beside its picture? */
  misses({ middle, half }) {
    const { from, edges } = this;
    for (let i = 0; i < edges.length; i += 4) {
      const [x, y, z] = [edges[i], edges[i + 1], edges[i + 2]];
      const inside = (middle[0] - from[0]) * x + (middle[1] - from[1]) * y + (middle[2] - from[2]) * z;
      if (inside + half[0] * Math.abs(x) + half[1] * Math.abs(y) + half[2] * Math.abs(z) < edges[i + 3]) return true;
    }
    return false;
  }

  /** Someone drawn flat is as good as round, so their picture turns to face the lamp. */
  cutOut({ at: [x, middle, z], size: [width, height], picture, id }) {
    const [dx, dz] = [this.from[0] - x, this.from[2] - z];
    const far = Math.hypot(dx, dz) || 1;
    const [east, north] = [((-dz / far) * width) / 2, ((dx / far) * width) / 2];
    const [low, high] = [middle - height / 2, middle + height / 2];
    const points = [x - east, low, z - north, x + east, low, z + north, x + east, high, z + north, x - east, high, z - north];
    const corners = this.locate(points, new Float64Array(12));
    this.triangle(corners, 0, 3, 6, id, picture, CUT_OUT);
    this.triangle(corners, 0, 6, 9, id, picture, CUT_OUT);
  }

  /** Where points fall in the picture: across, down and 1 / distance for each, or 0 if it is behind the lamp or too near. */
  locate(points, found, first = 0, last = points.length / 3 - 1) {
    const [fromX, fromY, fromZ] = this.from;
    const [towardX, towardY, towardZ] = this.toward;
    const [sideX, sideY, sideZ] = this.side;
    const [overX, overY, overZ] = this.over;
    const { scale } = this;
    for (let i = first * 3; i <= last * 3; i += 3) {
      const x = points[i] - fromX;
      const y = points[i + 1] - fromY;
      const z = points[i + 2] - fromZ;
      const ahead = x * towardX + y * towardY + z * towardZ;
      if (ahead < NEAREST) {
        found[i + 2] = 0;
        continue;
      }
      const share = scale / ahead;
      found[i] = SIZE / 2 + (x * sideX + y * sideY + z * sideZ) * share;
      found[i + 1] = SIZE / 2 + (x * overX + y * overY + z * overZ) * share;
      found[i + 2] = 1 / ahead;
    }
    return found;
  }

  /** Three corners by where their numbers start in what locate() found. `uv` has the same for where they are in a picture. */
  triangle(at, a, b, c, id, picture, uv) {
    const an = at[a + 2];
    const bn = at[b + 2];
    const cn = at[c + 2];
    if (!an || !bn || !cn) return;
    const ax = at[a];
    const bx = at[b];
    const cx = at[c];
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
    const right = Math.min(SIZE - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    if (left > right) return; // most are too small to matter
    const ay = at[a + 1];
    const by = at[b + 1];
    const cy = at[c + 1];
    const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
    const bottom = Math.min(SIZE - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    if (top > bottom) return;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-9) return;
    const { near, who } = this;
    // How the shares of b, c and a in a pixel change from one to the next in a row.
    const bStep = (cy - ay) / area;
    const cStep = (ay - by) / area;
    const aStep = -bStep - cStep;
    const step = bStep * (bn - an) + cStep * (cn - an);
    for (let y = top; y <= bottom; y++) {
      const down = y + 0.5 - ay;
      const bDown = (cx - ax) * down;
      const cDown = (bx - ax) * down;
      let from = left;
      let to = right;
      if (right - left > NARROW) {
        // Only the pixels in the row that can be in it, and one more at each end to be sure.
        const [bEdge, cEdge] = [bDown / (cy - ay) + ax - 0.5, cDown / (by - ay) + ax - 0.5];
        const aEdge = (bDown / area - cDown / area + 1) / -aStep + ax - 0.5;
        if (bStep > 0) from = Math.max(from, Math.floor(bEdge));
        else if (bStep < 0) to = Math.min(to, Math.ceil(bEdge));
        if (cStep > 0) from = Math.max(from, Math.floor(cEdge));
        else if (cStep < 0) to = Math.min(to, Math.ceil(cEdge));
        if (aStep > 0) from = Math.max(from, Math.floor(aEdge));
        else if (aStep < 0) to = Math.min(to, Math.ceil(aEdge));
      }
      const row = y * SIZE;
      let guess = an + (bDown / -area) * (bn - an) + (cDown / area) * (cn - an) + (from + 0.5 - ax) * step;
      for (let x = from; x <= to; x++, guess += step) {
        if (guess < near[row + x] * SURELY) continue; // something nearer is there already
        const wb = ((x + 0.5 - ax) * (cy - ay) - bDown) / area;
        const wc = (cDown - (x + 0.5 - ax) * (by - ay)) / area;
        const wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const close = wa * an + wb * bn + wc * cn;
        const index = row + x;
        if (close <= near[index]) continue;
        if (picture) {
          const u = (wa * an * uv[a] + wb * bn * uv[b] + wc * cn * uv[c]) / close;
          const v = (wa * an * uv[a + 1] + wb * bn * uv[b + 1] + wc * cn * uv[c + 1]) / close;
          const px = Math.min(picture.width - 1, Math.floor(u * picture.width));
          const py = Math.min(picture.height - 1, Math.floor(v * picture.height));
          if (picture.pixels[py * picture.width + px] === CLEAR) continue;
        }
        near[index] = close;
        who[index] = id;
      }
    }
  }

  /**
   * How much of the lamp shows from a spot, 0 to 1. The spot is [x, y, z] and
   * the way it faces, and is looked at from `off` metres in front of it. It is worked out between
   * the four nearest pixels of the picture. `self` is a flat thing the point is
   * on, which cannot shade itself.
   */
  shows(spot, off, self) {
    if (this.waiting) this.take();
    const dx = spot[0] + spot[3] * off - this.from[0];
    const dy = spot[1] + spot[4] * off - this.from[1];
    const dz = spot[2] + spot[5] * off - this.from[2];
    const { toward, side, over, near, who } = this;
    const ahead = dx * toward[0] + dy * toward[1] + dz * toward[2];
    if (ahead < NEAREST) return 1;
    const share = this.scale / ahead;
    const across = SIZE / 2 - 0.5 + (dx * side[0] + dy * side[1] + dz * side[2]) * share;
    const down = SIZE / 2 - 0.5 + (dx * over[0] + dy * over[1] + dz * over[2]) * share;
    const left = Math.floor(across);
    const top = Math.floor(down);
    if (left < 0 || top < 0 || left > SIZE - 2 || top > SIZE - 2) return 1;
    const limit = 1 / (ahead - SLACK);
    const index = top * SIZE + left;
    const clear = (i) => (near[i] <= limit || (self !== 0 && who[i] === self) ? 1 : 0);
    const a = clear(index);
    const b = clear(index + 1);
    const c = clear(index + SIZE);
    const d = clear(index + SIZE + 1);
    if (a === b && b === c && c === d) return a;
    const u = across - left;
    const v = down - top;
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }
}

/**
 * Cuts something up into pieces of a few triangles that are next to each other,
 * so that a lamp can pass over whatever part of it is out of its light: which
 * numbers in the order, which points, and the box around them.
 */
export function piecesOf(points, order) {
  const pieces = [];
  for (let start = 0; start < order.length; start += PIECE * 3) {
    const end = Math.min(order.length, start + PIECE * 3);
    let [first, last] = [Infinity, 0];
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let i = start; i < end; i++) {
      const point = order[i];
      if (point < first) first = point;
      if (point > last) last = point;
      for (let k = 0; k < 3; k++) {
        const value = points[point * 3 + k];
        if (value < low[k]) low[k] = value;
        if (value > high[k]) high[k] = value;
      }
    }
    pieces.push({ start, end, first, last, middle: low.map((value, k) => (value + high[k]) / 2), half: low.map((value, k) => (high[k] - value) / 2) });
  }
  return pieces;
}

/** Keeps each lamp's picture until something in its light changes. */
export class Casting {
  views = new Map();

  /** Give every lamp that has shadows its view of the room, as `lamp.view`. */
  light(lamps, casters) {
    const before = this.views;
    this.views = new Map();
    for (const lamp of lamps) {
      if (!lamp.shadows || !lamp.toward) continue;
      const place = [lamp.x, lamp.y, lamp.z, lamp.half, lamp.reach, ...lamp.toward].join();
      const old = before.get(place) ?? this.views.get(place);
      const view = old?.view ?? new LampView(lamp);
      const inLight = casters.filter(({ at, reach }) => view.covers(at, reach));
      const now = inLight.map(({ key }) => key).join('|');
      if (old?.now !== now) view.waiting = inLight;
      this.views.set(place, { view, now });
      lamp.view = view;
      lamp.shade = now; // changes when what the lamp sees does
    }
  }
}

/** Changes whenever a thing has moved far enough for its shadow to. */
export const casterKey = ({ name, at, yaw, tip, roll, open, size, shard, mount, ride }, id, extra = '') =>
  [mount ? casterKey(mount.by, 0) : '', name, id, ...at.map((value) => Math.round(value / STEP)), Math.round(yaw), Math.round(tip), Math.round(roll), open.toFixed(2), size[1], extra, shard ? Math.round(shard.angle) : '', ride ? `${Math.round(ride.pitch)} ${Math.round(ride.roll)}` : ''].join();

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (vector) => {
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length);
};
