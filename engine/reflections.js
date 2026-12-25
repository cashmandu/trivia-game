// Polished floors. With "reflects", a floor shows what stands on it and the lit
// walls behind, blurred, as waxed stone does. It looks that up in the picture
// that is there already, so nothing is drawn twice and the person who wears
// the camera never shows. What the picture doesn't hold is not reflected.

import { pack } from './surface.js';

const CELL = 2; // pixels of the feed; the reflection is worked out for squares this big, and is soft anyway
const NEAREST = 0.12; // metres from the floor at which it starts to look
const FARTHER = 1.22; // how much further each step looks than the one before
const STEPS = 26;
const CLOSER = 4; // more tries to find where exactly it meets something
const THIN = 0.5; // metres; what stands further than this before the line has it pass behind
const EDGE = 0.12; // of the picture; towards its edges the reflection fades, because what is past them is not known
const LEAST = 0.3; // how much of the whole reflection shows seen from straight above
const SOFT = [1, 2, 3, 2, 1]; // how the squares above and below melt together

/** Lay the reflections over the floors that have them, once all is lit. */
export function drawReflections(renderer, room) {
  if (!(room.floors ?? []).some(({ reflects }) => reflects)) return;
  const { surface: { width, height }, looks } = renderer;
  const cell = CELL * looks;
  const [wide, high] = [Math.ceil(width / cell), Math.ceil(height / cell)];
  const size = wide * high * 4;
  if (renderer.floorShows?.found.length !== size) renderer.floorShows = { found: new Float32Array(size), spare: new Float32Array(size) };
  const { found, spare } = renderer.floorShows;
  if (!lookUp(renderer, found, wide, high, cell)) return;
  melt(found, spare, wide, high, wide * 4, SOFT);
  melt(spare, found, wide, high, 4, [1, 2, 1]);
  lay(renderer, found, wide, high, cell);
}

/** What each square of floor shows: red, green, blue and how sure that is, from 0 to 1. False if there is no such floor in the picture. */
function lookUp({ surface: { width, height, pixels }, depth, ground, facing, normals, view }, found, wide, high, cell) {
  found.fill(0);
  let any = false;
  const middle = cell >> 1;
  for (let row = 0; row < high; row++) {
    const y = Math.min(height - 1, row * cell + middle);
    const above = (view.centerY - y - 0.5) / view.focal;
    for (let column = 0; column < wide; column++) {
      const x = Math.min(width - 1, column * cell + middle);
      const index = y * width + x;
      if (!ground[index] || !normals[facing[index]]?.reflects) continue;
      any = true;
      const forward = 1 / depth[index];
      const aside = (x + 0.5 - view.centerX) / view.focal;
      // The way from the eye to the floor, turned as the room is, and then back up.
      const across = aside * view.cosLean + above * view.sinLean;
      const up = above * view.cosLean - aside * view.sinLean;
      const rise = up * view.cosPitch + view.sinPitch;
      const ahead = view.cosPitch - up * view.sinPitch;
      const long = Math.sqrt(across * across + rise * rise + ahead * ahead);
      if (rise >= 0) continue;
      // The same way as the eye sees it: only what goes up is turned round.
      const lift = (-2 * rise) / long;
      const upSeen = up / long + lift * view.cosPitch;
      const onward = 1 / long + lift * view.sinPitch;
      const wayX = across / long;
      const wayRight = wayX * view.cosLean - upSeen * view.sinLean;
      const wayUp = wayX * view.sinLean + upSeen * view.cosLean;
      const [startRight, startUp] = [aside * forward, above * forward];
      let before = 0;
      let t = NEAREST;
      let hit = -1;
      for (let i = 0; i < STEPS; i++, before = t, t *= FARTHER) {
        const far = forward + onward * t;
        if (far <= view.near) break;
        const at = pixelAt(view, width, height, startRight + wayRight * t, startUp + wayUp * t, far);
        if (at < 0) break;
        if (depth[at] === 0 || ground[at]) continue; // the sky, or floor further on
        const gap = far - 1 / depth[at]; // metres the line is behind what shows there
        if (gap < 0 || gap > THIN + (t - before) * 1.5) continue;
        let [low, top] = [before, t];
        hit = at;
        for (let k = 0; k < CLOSER; k++) {
          const half = (low + top) / 2;
          const there = forward + onward * half;
          const spot = pixelAt(view, width, height, startRight + wayRight * half, startUp + wayUp * half, there);
          if (spot >= 0 && depth[spot] !== 0 && !ground[spot] && there >= 1 / depth[spot]) {
            top = half;
            hit = spot;
          } else low = half;
        }
        break;
      }
      if (hit < 0) continue;
      const to = (row * wide + column) * 4;
      const paint = pixels[hit];
      const known = inside(hit % width, width) * inside(Math.floor(hit / width), height);
      found[to] = (paint & 255) * known;
      found[to + 1] = ((paint >> 8) & 255) * known;
      found[to + 2] = ((paint >> 16) & 255) * known;
      found[to + 3] = known;
    }
  }
  return any;
}

/** 1 well inside the picture, 0 at its edge. */
const inside = (at, size) => Math.min(1, Math.min(at, size - 1 - at) / (size * EDGE));

function pixelAt(view, width, height, right, up, forward) {
  const x = Math.floor(view.centerX + (right * view.focal) / forward);
  const y = Math.floor(view.centerY - (up * view.focal) / forward);
  return x < 0 || y < 0 || x >= width || y >= height ? -1 : y * width + x;
}

/** Mix each square with its neighbours, `step` numbers apart. Empty ones count for nothing. */
function melt(from, to, wide, high, step, shares) {
  const reach = shares.length >> 1;
  const all = shares.reduce((sum, share) => sum + share, 0);
  for (let i = 0; i < from.length; i += 4) {
    let [r, g, b, a] = [0, 0, 0, 0];
    for (let k = -reach; k <= reach; k++) {
      const at = i + k * step;
      if (at < 0 || at >= from.length) continue;
      const share = shares[k + reach];
      r += from[at] * share;
      g += from[at + 1] * share;
      b += from[at + 2] * share;
      a += from[at + 3] * share;
    }
    to[i] = r / all;
    to[i + 1] = g / all;
    to[i + 2] = b / all;
    to[i + 3] = a / all;
  }
}

function lay({ surface: { width, height, pixels }, ground, facing, normals, view }, found, wide, high, cell) {
  for (let y = 0; y < height; y++) {
    const down = Math.min(high - 1.001, Math.max(0, (y + 0.5) / cell - 0.5));
    const row = Math.floor(down);
    const t = down - row;
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (!ground[index]) continue;
      const reflects = normals[facing[index]]?.reflects;
      if (!reflects) continue;
      const over = Math.min(wide - 1.001, Math.max(0, (x + 0.5) / cell - 0.5));
      const column = Math.floor(over);
      const s = over - column;
      const a = (row * wide + column) * 4;
      const [b, c, d] = [a + 4, a + wide * 4, a + wide * 4 + 4];
      const [wa, wb, wc, wd] = [(1 - s) * (1 - t), s * (1 - t), (1 - s) * t, s * t];
      // The flatter the look, the more of a mirror it is.
      const above = (view.centerY - y - 0.5) / view.focal;
      const aside = (x + 0.5 - view.centerX) / view.focal;
      const steep = Math.min(1, -((above * view.cosLean - aside * view.sinLean) * view.cosPitch + view.sinPitch) / Math.sqrt(1 + above * above + aside * aside));
      const flat = 1 - Math.max(0, steep);
      const share = reflects * (LEAST + (1 - LEAST) * flat * flat);
      const shown = (k) => share * (found[a + k] * wa + found[b + k] * wb + found[c + k] * wc + found[d + k] * wd);
      const paint = pixels[index];
      const rest = 1 - shown(3); // the floor's own light, where nothing is known to show in it all of that
      pixels[index] = pack((paint & 255) * rest + shown(0), ((paint >> 8) & 255) * rest + shown(1), ((paint >> 16) & 255) * rest + shown(2));
    }
  }
}
