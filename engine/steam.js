// Steam and smoke. A jet is made of puffs that shoot out, are slowed down by the
// air, swell as they mix with it, drift up and thin out. On the floor or under a
// ceiling they roll outwards. Each pixel is worked out once the room is lit, so
// it still ends up one solid colour.

import { project } from './camera.js';
import { scatter } from './lens.js';
import { lightAt } from './lighting.js';
import { pack } from './surface.js';

const STILL_AIR = 3.2; // share of its speed the air takes from a puff each second,
const WIDER = 0.35; // and more of it for every metre a second it goes
const LIFTING = 0.7; // seconds until a puff drifts up as fast as it will
const SPREADS = 0.16; // metres a puff gets wider for every metre it goes through the air
const MIXES = 0.13; // and for every second
const ROLLS = 0.75; // how much of its speed is left once a floor has turned it aside
const RAGGED = 1.15; // how far the air eats into a puff before it is gone
const LEAST = 0.03; // what shows less than this is left out
const CLOSE = 0.35; // metres; a puff nearer to the eye than this is seen through, not into
const GRAIN = 64; // the pattern of wisps, this many numbers each way
const WISPS = 13; // how many of those there are from the middle of a puff to its edge

/** A new puff, for stage.puffs. at is in metres, velocity in metres a second and size how far it is across. */
export const puffOf = ({ at, velocity, size, color, lasts, rise, thick, seed }) => ({
  at: [...at],
  velocity: [...velocity],
  color,
  age: 0,
  lasts,
  rise,
  thick,
  seed,
  start: size / 2,
  radius: size / 2,
});

/** Move puffs on, and leave out those that are gone. ground(at) and roof(at) are how high the floor and the ceiling are there. */
export function driftOn(puffs, seconds, { ground, roof }) {
  for (const puff of puffs) {
    const { at, velocity } = puff;
    puff.age += seconds;
    const speed = Math.hypot(...velocity);
    const kept = Math.exp(-(STILL_AIR + WIDER * speed) * seconds);
    // How far it gets while it slows down.
    const reach = speed > 0.001 ? (1 - kept) / (STILL_AIR + WIDER * speed) : seconds;
    const lift = puff.rise * Math.min(1, puff.age / LIFTING) * seconds;
    const height = at[1];
    for (let k = 0; k < 3; k++) {
      at[k] += velocity[k] * reach;
      velocity[k] *= kept;
    }
    at[1] += lift;
    puff.radius += speed * reach * SPREADS + MIXES * seconds;
    // Asked from the height it came from, or a fast one would be through them already.
    const from = [at[0], height, at[2]];
    turnAside(puff, ground(from), 1);
    const top = roof(from);
    if (top !== null) turnAside(puff, top, -1);
  }
  return puffs.filter(({ age, lasts }) => age < lasts);
}

/** A floor (way 1) or a ceiling (-1) is in its way: it rolls outwards, flattened against it. */
function turnAside({ at, velocity, radius, seed }, height, way) {
  const room = radius * 0.55;
  if ((at[1] - height) * way >= room) return;
  at[1] = height + room * way;
  const into = -velocity[1] * way;
  if (into <= 0) return;
  const angle = scatter(seed, 31) * Math.PI * 2;
  velocity[0] += Math.cos(angle) * into * ROLLS;
  velocity[2] += Math.sin(angle) * into * ROLLS;
  velocity[1] = 0;
}

/** Draw the puffs over a finished room, the furthest first. */
export function drawSteam({ surface, view, depth, looks }, puffs, ambient, lamps) {
  const seen = puffs.map((puff) => ({ puff, spot: project(view, puff.at) })).filter(({ spot }) => spot);
  seen.sort((a, b) => a.spot.depth - b.spot.depth);
  for (const { puff, spot } of seen) cloud(surface, depth, looks, puff, spot, lightAt(puff.at, ambient, lamps));
}

/** The pattern of wisps at a place. fine: go smoothly from one number to the next, for a puff so near that they would show as squares. */
function wispAt(x, y, fine) {
  const i = x | 0;
  const j = y | 0;
  const row = (j & (GRAIN - 1)) * GRAIN;
  const here = WISP[row + (i & (GRAIN - 1))];
  if (!fine) return here;
  const s = x - i;
  const below = ((j + 1) & (GRAIN - 1)) * GRAIN;
  const next = (i + 1) & (GRAIN - 1);
  const upper = here + (WISP[row + next] - here) * s;
  const first = WISP[below + (i & (GRAIN - 1))];
  return upper + (first + (WISP[below + next] - first) * s - upper) * (y - j);
}

function cloud({ width, height, pixels }, depth, looks, { radius, start, age, lasts, thick, seed, color }, { x, y, depth: close, scale }, light) {
  const wide = radius * scale;
  if (wide < 0.7) return;
  const away = 1 / close;
  const near = wide / looks > WISPS;
  // The same steam in a larger puff is thinner, and the air dries it up.
  const old = age / lasts;
  const strength = thick * Math.min(1, ((start + 0.06) / radius) ** 0.8 * 1.5) * (1 - old * old) * Math.min(1, away / CLOSE);
  const eaten = RAGGED * (0.35 + 0.65 * old);
  const [red, green, blue] = [color & 255, (color >> 8) & 255, (color >> 16) & 255].map((value, k) => value * Math.min(1.1, light[k]));
  const [left, right] = [Math.max(0, Math.floor((x - wide) / looks)), Math.min(width / looks - 1, Math.ceil((x + wide) / looks))];
  const [top, bottom] = [Math.max(0, Math.floor((y - wide) / looks)), Math.min(height / looks - 1, Math.ceil((y + wide) / looks))];
  // Its pattern turns slowly as it goes.
  const turn = (scatter(seed, 32) - 0.5) * 1.6 * age + scatter(seed, 33) * 6.3;
  const [sin, cos] = [Math.sin(turn) * WISPS, Math.cos(turn) * WISPS];
  const [fromU, fromV] = [34, 35].map((salt) => (scatter(seed, salt) + 1) * GRAIN); // more than 0 all over the puff
  for (let row = top; row <= bottom; row++) {
    const v = ((row + 0.5) * looks - y) / wide;
    for (let column = left; column <= right; column++) {
      const u = ((column + 0.5) * looks - x) / wide;
      const across = u * u + v * v;
      if (across >= 1) continue;
      const pattern = wispAt(fromU + u * cos - v * sin, fromV + u * sin + v * cos, near);
      const body = 1 - across - pattern * eaten;
      if (body <= 0) continue;
      const most = strength * Math.min(1, body * 1.7);
      if (most < LEAST) continue;
      const deep = radius * Math.sqrt(1 - across);
      const lit = 1.04 - 0.16 * (v + pattern * 0.6); // paler on top, where the light comes from
      for (let py = row * looks; py < (row + 1) * looks; py++) {
        for (let index = py * width + column * looks, end = index + looks; index < end; index++) {
          // Whatever stands in the puff has only the front part of it before it.
          const before = depth[index] ? (1 / depth[index] - away + deep) / (2 * deep) : 1;
          if (before <= 0) continue;
          const amount = before >= 1 ? most : most * before;
          const under = pixels[index];
          const r = under & 255;
          const g = (under >> 8) & 255;
          const b = (under >> 16) & 255;
          pixels[index] = pack(Math.min(255, r + (red * lit - r) * amount), Math.min(255, g + (green * lit - g) * amount), Math.min(255, b + (blue * lit - b) * amount));
        }
      }
    }
  }
}

/** The pattern: soft lumps of three sizes, 0 to 1, that goes on without a seam. */
const WISP = (() => {
  const numbers = new Float32Array(GRAIN * GRAIN);
  const lump = (x, y, cells, salt) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [s, t] = [x - i, y - j].map((value) => value * value * (3 - 2 * value));
    const at = (a, b) => scatter((((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells), salt);
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
  for (let y = 0; y < GRAIN; y++) {
    for (let x = 0; x < GRAIN; x++) {
      const value = [[8, 0.55, 41], [16, 0.3, 42], [32, 0.15, 43]].reduce((sum, [cells, share, salt]) => sum + lump((x / GRAIN) * cells, (y / GRAIN) * cells, cells, salt) * share, 0);
      numbers[y * GRAIN + x] = Math.min(1, Math.max(0, (value - 0.22) / 0.56));
    }
  }
  return numbers;
})();
