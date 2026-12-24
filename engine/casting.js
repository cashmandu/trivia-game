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
const STEP = 0.05; // metres; someone swaying less than this keeps the same shadow

/**
 * What one lamp sees: how far the nearest thing is in each direction, and which
 * thing that is. `casters` are { name, id, key, at, reach, corners } or, for a flat
 * cut-out, { name, id, key, at, reach, picture, size }. `loose` ones are known to be on the move.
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
    for (let i = 0; i < this.near.length; i++) {
      const tile = Math.floor(i / SIZE / TILE) * TILES + Math.floor((i % SIZE) / TILE);
      if (this.near[i] > this.tiles[tile]) this.tiles[tile] = this.near[i];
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

  add(casters) {
    for (const caster of casters) {
      if (caster.corners) {
        const { corners, id } = caster;
        for (let i = 0; i < corners.length; i += 9) {
          this.triangle(this.seen(corners, i), this.seen(corners, i + 3), this.seen(corners, i + 6), id);
        }
      } else this.cutOut(caster);
    }
  }

  /** Someone drawn flat is as good as round, so their picture turns to face the lamp. */
  cutOut({ at: [x, middle, z], size: [width, height], picture, id }) {
    const [dx, dz] = [this.from[0] - x, this.from[2] - z];
    const far = Math.hypot(dx, dz) || 1;
    const [east, north] = [((-dz / far) * width) / 2, ((dx / far) * width) / 2];
    const [low, high] = [middle - height / 2, middle + height / 2];
    const [a, b, c, d] = [[x - east, low, z - north, 0, 1], [x + east, low, z + north, 1, 1], [x + east, high, z + north, 1, 0], [x - east, high, z - north, 0, 0]]
      .map((corner) => [...this.seen(corner, 0), corner[3], corner[4]]);
    this.triangle(a, b, c, id, picture);
    this.triangle(a, c, d, id, picture);
  }

  /** Where a point falls in the picture: across, down and 1 / distance. */
  seen(points, i) {
    const [x, y, z] = [points[i] - this.from[0], points[i + 1] - this.from[1], points[i + 2] - this.from[2]];
    const ahead = x * this.toward[0] + y * this.toward[1] + z * this.toward[2];
    if (ahead < NEAREST) return [0, 0, 0];
    const share = this.scale / ahead;
    return [
      SIZE / 2 + (x * this.side[0] + y * this.side[1] + z * this.side[2]) * share,
      SIZE / 2 + (x * this.over[0] + y * this.over[1] + z * this.over[2]) * share,
      1 / ahead,
    ];
  }

  triangle(a, b, c, id, picture) {
    if (!a[2] || !b[2] || !c[2]) return;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) return;
    const left = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5));
    const right = Math.min(SIZE - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5));
    const top = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5));
    const bottom = Math.min(SIZE - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const wb = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / area;
        const wc = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / area;
        const wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const near = wa * a[2] + wb * b[2] + wc * c[2];
        const index = y * SIZE + x;
        if (near <= this.near[index]) continue;
        if (picture) {
          const u = (wa * a[2] * a[3] + wb * b[2] * b[3] + wc * c[2] * c[3]) / near;
          const v = (wa * a[2] * a[4] + wb * b[2] * b[4] + wc * c[2] * c[4]) / near;
          const px = Math.min(picture.width - 1, Math.floor(u * picture.width));
          const py = Math.min(picture.height - 1, Math.floor(v * picture.height));
          if (picture.pixels[py * picture.width + px] === CLEAR) continue;
        }
        this.near[index] = near;
        this.who[index] = id;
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
export const casterKey = ({ name, at, yaw, tip, roll, open, size, shard, mount }, id, extra = '') =>
  [mount ? casterKey(mount.by, 0) : '', name, id, ...at.map((value) => Math.round(value / STEP)), Math.round(yaw), Math.round(tip), Math.round(roll), open.toFixed(2), size[1], extra, shard ? Math.round(shard.angle) : ''].join();

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (vector) => {
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length);
};
