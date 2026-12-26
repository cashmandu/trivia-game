// Water you can see into: a pond, a pool, a flooded cellar. Things get harder
// to make out the more water there is in front of them, the room shows in the
// surface, and something spilled spreads through it as a cloud. It is worked
// out one pixel at a time after the room is lit, so every pixel still ends up
// one solid colour.

import { color, pack } from './surface.js';
import { isOutside, toView } from './camera.js';
import { lightAt } from './lighting.js';
import { scatter } from './lens.js';

const PATCHES = 8; // the light on the surface is asked for at this many places each way
const FAINTEST = 0.1; // how much of the room shows in water seen from straight above
const REFLECTS = 0.75; // and how much more when it is seen from the side
const STEPS = 14; // tries at finding what a pixel of the surface reflects
const REACH = 9; // metres; things further off than this do not show in it
const RIPPLES = 0.07; // how steep they are
const CALM = 9; // metres from the eye at which ripples are too small to see
const SPARKLE = 0.93; // how high a ripple has to be to catch the light, out of 1
const THICK = 7; // how much harder it is to see through where something is spilled
const EDGE = 0.45; // how ragged the edge of a spill is
const FROTH = [225, 240, 238];

/** Turn everything seen through water, and the surface itself, into its colours. lamps are the ones in the room. */
export function drawWater(renderer, stage, lamps) {
  for (const water of stage.room.water ?? []) if (isInSight(water, renderer)) new Pool(renderer, stage, lamps, water).draw();
}

/** Could any of a pool be in the picture? From under the water it always is. */
function isInSight({ area: [x1, z1, x2, z2], height = 0 }, { view, surface }) {
  if (view.eye[1] < height) return true;
  return !isOutside([[x1, z1], [x2, z1], [x2, z2], [x1, z2]].map(([x, z]) => toView(view, [x, height, z])), view, surface);
}

/** Is a point under water? Gives the height of the surface over it, or null. */
export function surfaceOver(room, x, z) {
  const pool = (room.water ?? []).find(({ area: [x1, z1, x2, z2] }) => x > x1 && x < x2 && z > z1 && z < z2);
  return pool ? (pool.height ?? 0) : null;
}

class Pool {
  constructor({ surface, depth, view, owner }, stage, lamps, { area, height = 0, color: paint, clear = 2 }) {
    Object.assign(this, { surface, depth, view, owner, area, height, clear, time: stage.time });
    this.paint = channels(color(paint));
    this.before = surface.pixels.slice(); // what the surface reflects
    this.bright = [0, 0, 0]; // the light on the pixel being worked on
    this.light = new Float32Array((PATCHES + 1) ** 2 * 3); // how lit the surface is at a grid of places, each three numbers
    this.lit = new Uint8Array((PATCHES + 1) ** 2); // 1 where that is known
    this.ambient = stage.room.ambient;
    const [x1, z1, x2, z2] = area;
    this.lamps = lamps.filter(({ x, z, reach }) => x > x1 - reach && x < x2 + reach && z > z1 - reach && z < z2 + reach);
    this.spills = (stage.spills ?? []).map((spill) => ({ ...spill, paint: channels(color(spill.color)) }));
    this.stirred = stirredBy(stage, height);
  }

  /** Work out the light at one place of the grid, once something near it shows. */
  lightUp(place) {
    if (this.lit[place]) return;
    this.lit[place] = 1;
    const [x1, z1, x2, z2] = this.area;
    const [i, j] = [Math.floor(place / (PATCHES + 1)), place % (PATCHES + 1)];
    const at = [x1 + ((x2 - x1) * i) / PATCHES, this.height, z1 + ((z2 - z1) * j) / PATCHES];
    this.light.set(lightAt(at, this.ambient, this.lamps, [0, 1, 0]), place * 3);
  }

  /** Put the light at one place in this.bright: red, green and blue. */
  litAt(x, z) {
    const { area, light, lit, bright } = this;
    const across = Math.min(PATCHES - 0.001, Math.max(0, ((x - area[0]) / (area[2] - area[0])) * PATCHES));
    const along = Math.min(PATCHES - 0.001, Math.max(0, ((z - area[1]) / (area[3] - area[1])) * PATCHES));
    const s = across - Math.floor(across);
    const t = along - Math.floor(along);
    const place = Math.floor(across) * (PATCHES + 1) + Math.floor(along);
    const beside = place + PATCHES + 1;
    if (!lit[place] || !lit[place + 1] || !lit[beside] || !lit[beside + 1]) for (const corner of [place, place + 1, beside, beside + 1]) this.lightUp(corner);
    const first = place * 3;
    const next = first + (PATCHES + 1) * 3;
    for (let k = 0; k < 3; k++) {
      bright[k] = (light[first + k] * (1 - s) + light[next + k] * s) * (1 - t) + (light[first + 3 + k] * (1 - s) + light[next + 3 + k] * s) * t;
    }
  }

  draw() {
    const { surface, depth, view, owner, height, clear, area: [x1, z1, x2, z2], before, paint, spills, bright } = this;
    const { width, pixels } = surface;
    const [eyeX, eyeY, eyeZ] = view.eye;
    const under = eyeY < height && eyeX > x1 && eyeX < x2 && eyeZ > z1 && eyeZ < z2;
    const mixed = [0, 0, 0];
    for (let y = 0; y < surface.height; y++) {
      const above = (view.centerY - y - 0.5) / view.focal;
      for (let x = 0; x < width; x++) {
        const aside = (x + 0.5 - view.centerX) / view.focal;
        const up = above * view.cosLean - aside * view.sinLean;
        const rise = up * view.cosPitch + view.sinPitch;
        if (!under && rise >= 0) continue; // it looks over the water
        const ahead = view.cosPitch - up * view.sinPitch;
        const across = aside * view.cosLean + above * view.sinLean;
        const dx = across * view.cosYaw + ahead * view.sinYaw;
        const dz = ahead * view.cosYaw - across * view.sinYaw;
        const index = y * width + x;
        const seen = depth[index] ? 1 / depth[index] : 40;
        const cut = rise === 0 ? Infinity : (height - eyeY) / rise; // where the line of sight meets the surface
        const enter = under ? 0 : cut;
        const leave = under && cut > 0 ? Math.min(cut, seen) : seen;
        if (enter >= leave) continue; // something is in front of the water
        const px = eyeX + dx * cut;
        const pz = eyeZ + dz * cut;
        if (!under && (px < x1 || px > x2 || pz < z1 || pz > z2)) continue;
        const long = Math.sqrt(dx * dx + rise * rise + dz * dz);
        const deep = (leave - enter) * long;
        const mx = under ? eyeX + dx * Math.min(leave, 0.7) : px;
        const mz = under ? eyeZ + dz * Math.min(leave, 0.7) : pz;

        let spilled = 0;
        let dye = null;
        for (let i = 0; i < spills.length; i++) {
          const amount = this.spillAt(spills[i], mx, mz);
          if (amount <= spilled) continue;
          spilled = amount;
          dye = spills[i].paint;
        }
        const hidden = 1 - Math.exp((-deep * (1 + THICK * spilled)) / clear);
        const behind = before[index];
        this.litAt(mx, mz);
        for (let k = 0; k < 3; k++) {
          const own = dye ? paint[k] + (dye[k] - paint[k]) * Math.min(1, spilled * 1.3) : paint[k];
          const light = own * bright[k];
          // Water also takes colour out of whatever is still to be seen in it.
          const through = ((behind >> (k * 8)) & 255) * (1 - 0.45 * hidden);
          mixed[k] = through + (light - through) * hidden;
        }
        if (!under) {
          this.shine(mixed, px, pz, dx / long, rise / long, dz / long, enter, 1 - 0.7 * spilled);
          depth[index] = 1 / enter;
          owner[index] = 0;
        } else if (cut > 0 && cut < seen) {
          // The surface from below: bright, and always moving.
          const wave = ripple(px * 1.6, pz * 1.6, this.time);
          const bright = 0.25 + 0.35 * Math.max(0, wave);
          for (let k = 0; k < 3; k++) mixed[k] += (255 - mixed[k]) * bright * (1 - hidden) * (k === 0 ? 0.55 : 1) * (1 - spilled * (k ? 0.95 : 0.4));
        }
        pixels[index] = pack(Math.min(255, mixed[0]), Math.min(255, mixed[1]), Math.min(255, mixed[2]));
      }
    }
  }

  /** What the surface itself adds: the room in it, sparkles, and froth where something thrashes about. */
  shine(mixed, x, z, dx, dy, dz, far, clean) {
    const steep = RIPPLES * Math.max(0, 1 - far / CALM) + 0.012;
    const { bright } = this;
    const wave = ripple(x, z, this.time);
    const nx = steep * wave;
    const nz = steep * ripple(z + 7.3, x - 3.1, this.time);
    const into = dx * nx + dy + dz * nz;
    const facing = Math.min(1, Math.max(0, -into));
    const amount = (FAINTEST + REFLECTS * (1 - facing) * (1 - facing)) * clean;
    const found = this.reflected(x, z, dx - 2 * into * nx, dy - 2 * into, dz - 2 * into * nz);
    const sparkle = wave > SPARKLE - 0.02 * Math.min(6, far) ? 0.32 : 0;
    const froth = this.frothAt(x, z);
    for (let k = 0; k < 3; k++) {
      mixed[k] += (((found >> (k * 8)) & 255) - mixed[k]) * amount;
      mixed[k] += (255 * bright[k] - mixed[k]) * sparkle * 0.6;
      if (froth) mixed[k] += (FROTH[k] * (0.35 + 0.65 * bright[k]) - mixed[k]) * froth;
    }
  }

  /** Follow a line up from the surface until it goes behind something the camera can see. */
  reflected(x, z, dx, dy, dz) {
    const { view, surface, depth, height } = this;
    const eyeX = view.eye[0];
    const eyeY = view.eye[1];
    const eyeZ = view.eye[2];
    let step = 0.12;
    let along = 0.1;
    for (let i = 0; i < STEPS && along < REACH; i++) {
      const ox = x + dx * along - eyeX;
      const oy = height + dy * along - eyeY;
      const oz = z + dz * along - eyeZ;
      const right = ox * view.cosYaw - oz * view.sinYaw;
      const ahead = ox * view.sinYaw + oz * view.cosYaw;
      const forward = ahead * view.cosPitch + oy * view.sinPitch;
      if (forward < view.near) return 0;
      const up = oy * view.cosPitch - ahead * view.sinPitch;
      const px = Math.floor(view.centerX + ((right * view.cosLean - up * view.sinLean) * view.focal) / forward);
      const py = Math.floor(view.centerY - ((up * view.cosLean + right * view.sinLean) * view.focal) / forward);
      if (px < 0 || px >= surface.width || py < 0 || py >= surface.height) return 0;
      const index = py * surface.width + px;
      const past = depth[index] ? forward - 1 / depth[index] : -1;
      if (past > 0 && past < step * 2.5) return this.before[index];
      along += step;
      step *= 1.36;
    }
    return 0;
  }

  /** How much of something spilled there is at one place, 0 to 1. */
  spillAt({ at, reach, amount }, x, z) {
    if (!(reach > 0)) return 0;
    const [east, north] = [x - at[0], z - at[2]];
    const far = Math.hypot(east, north) / reach;
    if (far > 1 + EDGE) return 0;
    const frays = EDGE * Math.min(1, far * 2);
    if ((1 - far - frays) * 2.2 > 1) return amount; // so far inside that its ragged edge makes no difference
    const ragged = clouds(x * 1.7 + this.time * 0.05, z * 1.7 - this.time * 0.04) * 0.65 + clouds(x * 4.3, z * 4.3 + this.time * 0.1) * 0.35;
    const left = 1 - far + (ragged - 0.5) * EDGE * 2 * Math.min(1, far * 2);
    return amount * Math.min(1, Math.max(0, left * 2.2));
  }

  frothAt(x, z) {
    const { stirred } = this;
    let most = 0;
    for (let i = 0; i < stirred.length; i++) {
      const { at, reach, amount } = stirred[i];
      const east = x - at[0];
      const north = z - at[1];
      if (east > reach || east < -reach || north > reach || north < -reach) continue; // most of it is quiet
      const far = Math.hypot(east, north) / reach;
      if (far < 1) most = Math.max(most, amount * (1 - far));
    }
    if (!most) return 0;
    return clouds(x * 24 + this.time * 3, z * 24 - this.time * 2) < most * 0.6 ? 0.8 : 0;
  }
}

/** Where fast things break the surface, and how much each stirs it. */
function stirredBy(stage, height) {
  const found = [];
  for (const { at, size, visible, swims } of stage.things.values()) {
    if (!visible || !swims || swims.speed < 1) continue;
    const under = height - (at[1] + size[1] * 0.7);
    if (under > 0.12) continue;
    found.push({ at: [at[0], at[2]], reach: size[2] * 0.9, amount: Math.min(1, (swims.speed - 0.8) / 1.8) });
  }
  return found;
}

/** The height of the surface, -1 to 1. A few waves of different lengths that cross each other. */
function ripple(x, z, time) {
  const slow = Math.sin(x * 2.3 + z * 1.1 + time * 1.3) + Math.sin(x * -1.4 + z * 3.1 - time * 1.1);
  return (slow + Math.sin(x * 6.1 + z * 4.7 + time * 2.3 + slow) + Math.sin(z * 9.7 - x * 3.9 - time * 2.9)) / 4;
}

/** Soft blotches, 0 to 1. */
function clouds(x, z) {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const s = ease(x - i);
  const t = ease(z - j);
  const seed = i * 57 + j * 131;
  return (scattered(seed) * (1 - s) + scattered(seed + 57) * s) * (1 - t) + (scattered(seed + 131) * (1 - s) + scattered(seed + 188) * s) * t;
}

// The corners of those blotches, which one pixel after the other asks for.
const KEPT = 4096;
const corners = new Float64Array(KEPT).fill(NaN);
const cornersOf = new Float64Array(KEPT).fill(NaN);

/** scatter(seed, 3), from what it was before if that is still there. */
function scattered(seed) {
  const place = seed & (KEPT - 1);
  if (cornersOf[place] !== seed) {
    cornersOf[place] = seed;
    corners[place] = scatter(seed, 3);
  }
  return corners[place];
}

const ease = (t) => t * t * (3 - 2 * t);
const channels = (paint) => [paint & 255, (paint >> 8) & 255, (paint >> 16) & 255];
