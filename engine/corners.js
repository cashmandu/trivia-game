// Soft shade in corners, and where one thing stands on or against another. Less
// of the light in a room gets into a corner than onto the middle of a wall. How
// deep in a corner something is, is told from how far away everything round it
// in the picture is. That is worked out at half the size of the picture. Where
// nothing has changed since the picture before, it is not worked out again.

import { turnedToView } from './camera.js';
import { smooth } from './lighting.js';

const NEAR = { reach: 0.55, most: 26, strength: 1.7 }; // looks for what is close by: metres, pixels at most, and how much it counts
const FAR = { reach: 1.9, most: 46, strength: 0.85 }; // and for what is further off
const LOOKS = 11; // in each round
const LEVEL = 0.012; // for each metre away, how far something may stick out before it counts
const FINEST = 4; // steps in a pixel, for how wide it looks
const NARROWEST = 1.2; // pixels; in a round smaller than this there is nothing to see
const DARKEST = 0.85;
const DEPTH = 1.9; // how quickly it gets there
const [BESIDE, BEGINS] = [0.6, 1.6]; // metres; nothing right beside the eye gets shade, or it would flicker as it passes, and this much further on it has all of it
const [NOTHING, TAKES, GIVES] = [0, 1, 2]; // the sky; what gets shade; and people and lamps, who only throw it on others
const WAY_OFF = 1e9; // metres; how far off the sky is
const SPREAD = 4; // pixels that the evening out reaches

/** The places round a pixel that are looked at, for each width of a round: steps across, down, and in the list of pixels. */
function roundsOf({ most }, width) {
  const count = most * FINEST + 1;
  const [across, down, steps] = [new Int8Array(count * LOOKS), new Int8Array(count * LOOKS), new Int32Array(count * LOOKS)];
  for (let size = 0, i = 0; size < count; size++) {
    for (let k = 0; k < LOOKS; k++, i++) {
      const away = (((k + 0.6) / LOOKS) ** 1.25 * size) / FINEST; // near ones closer together
      const turn = k * 2.399963; // no two of them in line
      across[i] = Math.round(Math.cos(turn) * away);
      down[i] = Math.round(Math.sin(turn) * away);
      steps[i] = down[i] * width + across[i];
    }
  }
  return { across, down, steps };
}

/** How much two places as far away as this belong to one surface. */
function alike(one, other) {
  const off = Math.abs(one - other);
  return off < 0.04 * other ? 1 : off < 0.12 * other ? 0.15 : 0.0001;
}

export class Corners {
  /** The size of the picture on the feed. */
  constructor(width, height) {
    this.width = width >> 1;
    this.height = height >> 1;
    const size = this.width * this.height;
    this.kind = new Uint8Array(size).fill(255); // not known yet
    // Where each pixel is and which way it faces, as seen by the eye: right, up and forward.
    [this.right, this.up, this.forward, this.faceRight, this.faceUp, this.faceForward] = Array.from({ length: 6 }, () => new Float32Array(size));
    this.found = new Float32Array(size); // how deep in a corner each is
    this.dark = new Float32Array(size); // the shade that gives, evened out
    this.spare = [new Float32Array(size), new Float32Array(size)];
    this.rounds = [NEAR, FAR].map((round) => ({ ...round, ...roundsOf(round, this.width) }));
  }

  /** Darken the colours of the picture. `flat` tells, by number, which things are flat pictures: those get none. */
  draw(colors, fine, over, flat) {
    const changed = this.look(fine);
    if (changed) this.workOut(changed, fine.view.focal / (fine.surface.width / this.width));
    this.lay(colors, over, flat, fine);
  }

  /** See where everything is now. Gives the part of the picture where that is different from last time, or null. */
  look({ surface: { width: wide }, view, depth, glow, facing, normals, slopes }) {
    const { width, height, kind, right, up, forward, faceRight, faceUp, faceForward } = this;
    const { focal, centerX, centerY } = view;
    const step = wide / width;
    const ways = normals.map((shape) => (shape ? turnedToView(view, ...shape.normal) : null));
    let [left, end, top, bottom] = [width, 0, height, 0];
    for (let y = 0, at = 0; y < height; y++) {
      const py = y * step + 1;
      for (let x = 0; x < width; x++, at++) {
        const px = x * step + 1;
        const from = py * wide + px;
        const d = depth[from];
        let [is, away, r, u, f] = [NOTHING, WAY_OFF, 0, 0, 0];
        if (d !== 0) {
          away = 1 / d;
          const which = facing[from];
          const shape = normals[which];
          is = glow[from] === 1 || (shape && shape.upright) ? GIVES : TAKES;
          if (is === TAKES) {
            let way = ways[which];
            if (!way) {
              const i = from * 3;
              const length = Math.sqrt(slopes[i] * slopes[i] + slopes[i + 1] * slopes[i + 1] + slopes[i + 2] * slopes[i + 2]) || 1;
              way = turnedToView(view, slopes[i] / length, slopes[i + 1] / length, slopes[i + 2] / length);
            }
            r = Math.fround(way[0]);
            u = Math.fround(way[1]);
            f = Math.fround(way[2]);
          }
        }
        away = Math.fround(away);
        if (kind[at] === is && forward[at] === away && faceRight[at] === r && faceUp[at] === u && faceForward[at] === f) continue;
        kind[at] = is;
        forward[at] = away;
        right[at] = is === NOTHING ? 0 : ((px + 0.5 - centerX) * away) / focal;
        up[at] = is === NOTHING ? 0 : ((centerY - py - 0.5) * away) / focal;
        faceRight[at] = r;
        faceUp[at] = u;
        faceForward[at] = f;
        if (x < left) left = x;
        if (x >= end) end = x + 1;
        if (y < top) top = y;
        bottom = y + 1;
      }
    }
    return end > left ? { left, end, top, bottom } : null;
  }

  /** The shade for a part of the picture, and for as far round it as that can matter. */
  workOut(changed, scale) {
    const around = this.widened(changed, FAR.most + 1);
    this.search(around, scale);
    const last = this.widened(around, SPREAD); // where the evening out makes a difference,
    const all = this.widened(last, SPREAD); // and what it needs for that
    const [a, b] = this.spare;
    this.even(this.found, a, 1, all);
    this.even(a, b, this.width, all);
    this.even(b, a, 1, all);
    this.even(a, b, this.width, all);
    const { width, dark } = this;
    for (let y = last.top; y < last.bottom; y++) {
      for (let at = y * width + last.left; at < y * width + last.end; at++) dark[at] = b[at] < 0.001 ? 0 : (1 - Math.exp(-b[at] * DEPTH)) * DARKEST;
    }
  }

  widened({ left, end, top, bottom }, by) {
    return { left: Math.max(0, left - by), end: Math.min(this.width, end + by), top: Math.max(0, top - by), bottom: Math.min(this.height, bottom + by) };
  }

  /** How much sticks out round each pixel, in front of the surface it is on. */
  search({ left, end, top, bottom }, scale) {
    const { width, height, kind, right, up, forward, faceRight, faceUp, faceForward, found } = this;
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < end; x++) {
        const at = y * width + x;
        found[at] = 0;
        if (kind[at] !== TAKES) continue;
        const ofRight = right[at];
        const ofUp = up[at];
        const away = forward[at];
        const r = faceRight[at];
        const u = faceUp[at];
        const f = faceForward[at];
        const level = LEVEL * away;
        let total = 0;
        for (let i = 0; i < 2; i++) {
          const { reach, most, strength, across, down, steps } = this.rounds[i];
          const pixels = Math.min((scale * reach) / away, most);
          if (pixels < NARROWEST) continue;
          const edge = Math.ceil(pixels);
          const inside = x >= edge && y >= edge && x < width - edge && y < height - edge;
          const squaredReach = reach * reach;
          let sum = 0;
          for (let k = Math.round(pixels * FINEST) * LOOKS, last = k + LOOKS; k < last; k++) {
            if (!inside) {
              const px = x + across[k];
              const py = y + down[k];
              if (px < 0 || py < 0 || px >= width || py >= height) continue;
            }
            const other = at + steps[k];
            const df = forward[other] - away;
            if (df >= reach || df <= -reach) continue;
            const dr = right[other] - ofRight;
            const du = up[other] - ofUp;
            const out = dr * r + du * u + df * f - level;
            if (out <= 0) continue;
            const squared = dr * dr + du * du + df * df;
            if (squared >= squaredReach || squared < 1e-6) continue;
            sum += (out / Math.sqrt(squared)) * (1 - squared / squaredReach);
          }
          total += (sum / LOOKS) * strength;
        }
        found[at] = total < 1 ? total : 1;
      }
    }
  }

  /** Even it out one way, without crossing from one thing to another behind it. step is 1 for across, or a row for down. */
  even(from, to, step, { left, end, top, bottom }) {
    const { width, height, kind, forward } = this;
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < end; x++) {
        const at = y * width + x;
        if (kind[at] !== TAKES) {
          to[at] = 0;
          continue;
        }
        const place = step === 1 ? x : y;
        const room = (step === 1 ? width : height) - 1 - place;
        const away = forward[at];
        const same = away * 0.05;
        let sum = from[at] * 0.4;
        let weight = 0.4;
        for (let k = place >= 2 ? -2 : -place; k <= 2 && k <= room; k++) {
          if (k === 0) continue;
          const other = at + k * step;
          const off = forward[other] - away;
          if (off > same || off < -same || kind[other] !== TAKES) continue;
          const share = k === 1 || k === -1 ? 0.24 : 0.06;
          sum += from[other] * share;
          weight += share;
        }
        to[at] = sum / weight;
      }
    }
  }

  /** Lay the shade over the picture, which is twice the size. Each pixel takes it from those round it that are as far away. What shines by itself gets none: of a pixel, only the part that does not shine. */
  lay(colors, { depth, owner }, flat, { glow, surface: { width: finer } }) {
    const { width, height, kind, forward, dark } = this;
    const wide = width * 2;
    const looks = finer / wide; // side by side in a pixel
    for (let y = 0; y < height * 2; y++) {
      const above = y === 0 ? 0 : (y - 1) >> 1;
      const row = above * width;
      const under = above + 1 < height ? width : 0;
      const down = y === 0 ? 0 : y & 1 ? 0.25 : 0.75;
      for (let x = 0; x < wide; x++) {
        const index = y * wide + x;
        const d = depth[index];
        if (d === 0) continue;
        const before = x === 0 ? 0 : (x - 1) >> 1;
        const a = row + before;
        const b = before + 1 < width ? a + 1 : a;
        const c = a + under;
        const e = b + under;
        if (dark[a] + dark[b] + dark[c] + dark[e] < 0.004) continue;
        if (flat[owner[index]] === 1) continue;
        const away = 1 / d;
        if (away <= BESIDE) continue;
        const from = (y * finer + x) * looks;
        const shines = (glow[from] === 1) + (glow[from + 1] === 1) + (glow[from + finer] === 1) + (glow[from + finer + 1] === 1);
        if (shines === 4) continue;
        const aside = x === 0 ? 0 : x & 1 ? 0.25 : 0.75;
        const ofA = kind[a] === TAKES ? ((1 - aside) * (1 - down) + 0.02) * alike(forward[a], away) : 0;
        const ofB = kind[b] === TAKES ? (aside * (1 - down) + 0.02) * alike(forward[b], away) : 0;
        const ofC = kind[c] === TAKES ? ((1 - aside) * down + 0.02) * alike(forward[c], away) : 0;
        const ofE = kind[e] === TAKES ? (aside * down + 0.02) * alike(forward[e], away) : 0;
        const weight = ofA + ofB + ofC + ofE;
        if (weight < 0.001) continue;
        const sum = dark[a] * ofA + dark[b] * ofB + dark[c] * ofC + dark[e] * ofE;
        const much = (away >= BESIDE + BEGINS ? 1 : smooth((away - BESIDE) / BEGINS)) * (sum / weight) * (1 - shines / 4);
        const i = index * 3;
        colors[i] *= 1 - much * 0.94;
        colors[i + 1] *= 1 - much;
        colors[i + 2] *= 1 - much * 1.02;
      }
    }
  }
}
