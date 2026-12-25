// Lights the picture of a room: turns every pixel up, or down, by the lamps and
// shadows that reach it. This is the most work of all in a picture, so it
// remembers. While the eyes hold still and the lamps stay as they are, a pixel
// that shows the same spot of the same thing keeps the light it had.

import { CLEAR, pack } from './surface.js';
import { FROM_THE_SIDE, eased, gleam, lampsReaching, misses, parts, reachingSpot, smooth, stillReaching } from './lighting.js';
import { isOver, leftBy } from './shading.js';

const AREA = 80; // pixels; lamps are first chosen for a part of the picture this big,
const BLOCK = 20; // and from those for a smaller part
const GROUPS = BLOCK / 2; // of two by two pixels, side by side in a block
const SPARE = GROUPS * GROUPS; // one more place to note something for a group
const MOST_EDGED = 48; // lamps with something in their way that a block keeps apart
const FLAT = 0.0006; // and less than this out of line, on a piece without folds
const CLOSE = 0.04; // two pixels of one thing that differ less than this in distance are beside each other on it
const NO_RIM = [0, 0, 0];
const NUMBERS = 14; // about each of the lamps that nothing is in the way of
const [AIMED, BLOCKED] = [1, 2]; // one of those: a spotlight, and a lamp that has something in its way after all, because too many have
const GLINT = 150; // how bright a glint on something polished can get, out of 255
const ALIKE = 0.998; // two spots on a model this close to facing the same way get the same light
const MOST_WAYS = 60000; // that something flat can face, before it starts to count again
const NOTHING = -1; // the depth it remembers for a pixel that no lamp lights

export class RoomLight {
  constructor(width, height) {
    const size = width * height;
    this.places = new Float64Array(size * 3); // where in the room, in metres
    this.light = new Float32Array(size * 3); // what the lamps give each pixel
    this.sheen = new Float32Array(size * 3); // and what of theirs shines off it
    // What each pixel showed when that was worked out.
    this.depth = new Float32Array(size).fill(NOTHING);
    this.owner = new Uint16Array(size);
    this.way = new Uint16Array(size); // which of this.ways it faces, 0 for a model
    this.slopes = new Float32Array(size * 3);
    this.shine = new Float32Array(size);
    this.paint = new Uint32Array(size); // its colour before
    this.result = new Uint32Array(size); // and after, or CLEAR if that has to be worked out each time
    this.known = new Uint8Array(size); // 1 if its light is still right
    this.ways = new Map();
    this.boxes = new Float64Array(Math.ceil(width / BLOCK) * Math.ceil(height / BLOCK) * 6); // what part of the room each block shows
    this.last = null; // the view, lamps and shadows of last time
    this.even = []; // the lamps whose light falls evenly on the block being worked on,
    this.plain = new Float64Array(64 * NUMBERS); // all that their light depends on, side by side, which is much quicker to read
    this.edged = []; // and those with something in the way for some of it
    this.marks = new Float32Array((SPARE + 1) * MOST_EDGED); // what each of those shows of itself to the first pixel of each group
    this.asked = new Uint8Array(GROUPS * GROUPS); // 1 for the groups that have those
    this.spot = new Float64Array(8); // where the pixel being worked on is, which way it faces, what a lamp gives it and what of the lamp shows
    this.sum = new Float64Array(3); // the light on the pixel being worked on
    this.glint = new Float64Array(3); // and what shines off it
  }

  /** The renderer has drawn the room, unlit. rims has the light on the edges of each thing, by its number. */
  draw(renderer, { ambient = '#ffffff', walls }, lamps, shadows, rims) {
    const { width, height } = renderer.surface;
    this.base = parts(ambient);
    this.rims = rims;
    this.lookBack(renderer, lamps, shadows, ambient, walls);
    this.facing = renderer.normals.map((flat) => (flat ? this.wayOf(flat) : 0));
    for (let top = 0; top < height; top += AREA) {
      for (let left = 0; left < width; left += AREA) this.area(renderer, left, top, Math.min(left + AREA, width), Math.min(top + AREA, height), lamps, shadows);
    }
  }

  /** What is still right from last time? this.changed becomes the lamps that are not as they were, or null if nothing is right. */
  lookBack({ view }, lamps, shadows, ambient, walls) {
    const { last } = this;
    const lights = lamps.map((lamp) => ({ lamp, numbers: numbersOf(lamp), shade: lamp.view && lamp.shade }));
    const eyes = [...view.eye, ...Object.values(view).filter((value) => typeof value === 'number')];
    const dark = shadows.map(({ half, ...shadow }) => [...Object.values(shadow), ...(half ?? [])]);
    const still = last && last.ambient === ambient && last.walls === walls && last.lights.length === lights.length && alikeNumbers(last.eyes, eyes);
    this.changed = still ? lights.flatMap((light, i) => (last.lights[i].shade === light.shade && alikeNumbers(last.lights[i].numbers, light.numbers) ? [] : [last.lights[i].lamp, light.lamp])) : null;
    this.sameShadows = Boolean(still) && last.dark.length === dark.length && dark.every((numbers, i) => alikeNumbers(numbers, last.dark[i]));
    this.last = { ambient, walls, lights, eyes, dark };
    this.changing = (this.changed ?? []).map((lamp) => ({ lamp, walls: [] }));
    if (this.ways.size > MOST_WAYS) {
      this.ways.clear();
      this.changed = null;
    }
  }

  /** The number for a flat shape's way of facing, the same in every picture. */
  wayOf({ normal, upright }) {
    const name = `${normal[0]},${normal[1]},${normal[2]},${upright ? 1 : 0}`;
    if (!this.ways.has(name)) this.ways.set(name, this.ways.size + 1);
    return this.ways.get(name);
  }

  area(renderer, left, top, right, bottom, lamps, shadows) {
    const fresh = []; // blocks with something to work out
    for (let y = top; y < bottom; y += BLOCK) {
      for (let x = left; x < right; x += BLOCK) {
        const block = { left: x, top: y, right: Math.min(x + BLOCK, right), bottom: Math.min(y + BLOCK, bottom) };
        if (this.isKnown(renderer, block)) this.again(renderer, block, shadows);
        else if (this.locate(renderer, block)) fresh.push(block);
      }
    }
    if (!fresh.length) return;
    const [low, high] = around(fresh);
    const lampsAround = lampsReaching(lamps, low, high);
    for (const block of fresh) {
      const near = stillReaching(lampsAround, block.low, block.high);
      const dark = shadows.filter((shadow) => isOver(shadow, block.low, block.high));
      this.block(renderer, block, near, dark);
    }
  }

  /** Does every pixel of a block show what it did, in the same light? Notes in this.known which ones do. */
  isKnown({ surface: { width }, depth, glow, owner, facing, slopes, shine }, { left, top, right, bottom }) {
    const { known, changed } = this;
    let all = true;
    const lost = changed === null || (changed.length > 0 && this.isReached(this.changing, left, top, width));
    for (let y = top; y < bottom; y++) {
      for (let index = y * width + left; index < y * width + right; index++) {
        const lit = depth[index] !== 0 && !glow[index];
        let same = false;
        if (!lit) {
          same = true;
          this.depth[index] = NOTHING;
        } else if (!lost && this.depth[index] === depth[index] && this.owner[index] === owner[index]) {
          const way = this.facing[facing[index]];
          same = this.way[index] === way && this.shine[index] === shine[index];
          if (same && way === 0) {
            const i = index * 3;
            same = this.slopes[i] === slopes[i] && this.slopes[i + 1] === slopes[i + 1] && this.slopes[i + 2] === slopes[i + 2];
          }
        }
        known[index] = same ? 1 : 0;
        if (!same) all = false;
      }
    }
    return all;
  }

  /** What part of the room a block showed last time, as its lowest and highest corner. */
  boxOf(left, top, width) {
    const at = (Math.floor(top / BLOCK) * Math.ceil(width / BLOCK) + Math.floor(left / BLOCK)) * 6;
    return [this.boxes.subarray(at, at + 3), this.boxes.subarray(at + 3, at + 6)];
  }

  /** Can any of these lamps reach what a block showed last time? */
  isReached(lamps, left, top, width) {
    const [low, high] = this.boxOf(left, top, width);
    return low[0] <= high[0] && stillReaching(lamps, low, high).length > 0;
  }

  /** A block whose light is still right. Mostly its pixels even come out the same. */
  again(renderer, { left, top, right, bottom }, shadows) {
    const [low, high] = this.boxOf(left, top, renderer.surface.width);
    const dark = this.sameShadows ? shadows : shadows.filter((shadow) => isOver(shadow, low, high));
    this.finish(renderer, left, top, right, bottom, dark, true);
  }

  /** Where in the room is each pixel of a block? Gives false if no lamp can light any of them. */
  locate({ surface: { width }, depth, glow, view }, block) {
    const { places } = this;
    const [eyeX, eyeY, eyeZ] = view.eye;
    const [low, high] = this.boxOf(block.left, block.top, width);
    low.fill(Infinity);
    high.fill(-Infinity);
    for (let y = block.top; y < block.bottom; y++) {
      for (let x = block.left; x < block.right; x++) {
        const index = y * width + x;
        if (depth[index] === 0 || glow[index]) continue;
        const forward = 1 / depth[index];
        const aside = ((x + 0.5 - view.centerX) * forward) / view.focal;
        const above = ((view.centerY - y - 0.5) * forward) / view.focal;
        const across = aside * view.cosLean + above * view.sinLean;
        const up = above * view.cosLean - aside * view.sinLean;
        const ahead = forward * view.cosPitch - up * view.sinPitch;
        const worldX = (places[index * 3] = eyeX + across * view.cosYaw + ahead * view.sinYaw);
        const worldY = (places[index * 3 + 1] = eyeY + up * view.cosPitch + forward * view.sinPitch);
        const worldZ = (places[index * 3 + 2] = eyeZ - across * view.sinYaw + ahead * view.cosYaw);
        if (worldX < low[0]) low[0] = worldX;
        if (worldX > high[0]) high[0] = worldX;
        if (worldY < low[1]) low[1] = worldY;
        if (worldY > high[1]) high[1] = worldY;
        if (worldZ < low[2]) low[2] = worldZ;
        if (worldZ > high[2]) high[2] = worldZ;
      }
    }
    block.low = low;
    block.high = high;
    return low[0] <= high[0];
  }

  /** Light a block. near has the lamps that can reach it. */
  block(renderer, { left, top, right, bottom, low, high }, near, dark) {
    const { width } = renderer.surface;
    const { known, marks } = this;
    this.even.length = this.edged.length = 0;
    for (const { lamp, walls } of near) {
      const view = lamp.view && !lamp.view.isClear(low, high) ? lamp.view : null;
      const list = (walls.length || view) && this.edged.length < MOST_EDGED ? this.edged : this.even;
      list.push({ lamp, walls, view });
    }
    this.layOut(this.even);
    // Light barely changes from one pixel to the next, except at the edge of a
    // shadow. So first ask the lamps once for every two by two.
    for (let y = top, down = 0; y < bottom; y += 2, down++) {
      for (let x = left, across = 0; x < right; x += 2, across++) {
        const index = y * width + x;
        const group = down * GROUPS + across;
        this.asked[group] = known[index] ? 0 : 1;
        if (!known[index]) this.ask(renderer, index, group);
      }
    }
    // The other three take over the answer, if no edge runs between here and
    // the next ones asked. Otherwise they ask for themselves.
    for (let y = top, down = 0; y < bottom; y += 2, down++) {
      for (let x = left, across = 0; x < right; x += 2, across++) {
        const first = y * width + x;
        const last = first + width + 1;
        const group = down * GROUPS + across;
        const whole = x + 1 < right && y + 1 < bottom;
        if (whole && !(known[first + 1] && known[first + width] && known[last])) {
          let even = this.asked[group] === 1 && x + 2 < right && y + 2 < bottom && this.isEven(renderer, first, group);
          if (!even && this.asked[group] && !known[last] && this.isSame(renderer, first, last)) {
            this.ask(renderer, last, SPARE);
            even = alikeMarks(marks, group, SPARE, this.edged.length) && this.isLevel(renderer, first);
          } else if (!known[last]) {
            if (even && this.isSame(renderer, first, last)) this.copy(renderer, first, last);
            else this.ask(renderer, last, SPARE);
          }
          for (let index = first + 1; index < last; index += width - 1) {
            if (known[index]) continue;
            if (even && this.isSame(renderer, first, index)) this.copy(renderer, first, index);
            else this.ask(renderer, index, SPARE);
          }
        }
      }
    }
    this.finish(renderer, left, top, right, bottom, dark, false);
  }

  /** Are four pixels on one flat piece, without a fold or a dent between them? */
  isLevel({ surface: { width }, depth }, first) {
    return Math.abs(depth[first] + depth[first + width + 1] - depth[first + 1] - depth[first + width]) < depth[first] * FLAT;
  }

  /** Is there no edge of light between the first pixel of a group and those of the next ones, right, down and across? */
  isEven({ surface: { width }, owner, facing, depth }, first, group) {
    for (let k = 1; k < 4; k++) {
      const right = k & 1;
      const down = k >> 1;
      const next = group + down * GROUPS + right;
      const index = first + 2 * (down * width + right);
      if (!this.asked[next] || owner[index] !== owner[first] || facing[index] !== facing[first]) return false;
      if (Math.abs(depth[index] - depth[first]) > depth[first] * 2 * CLOSE) return false;
      if (Math.abs(depth[first] + depth[index] - 2 * depth[first + down * width + right]) > depth[first] * FLAT) return false;
      if (!alikeMarks(this.marks, group, next, this.edged.length)) return false;
    }
    return true;
  }

  /** Are two pixels on the same side of the same thing, about as far away? */
  isSame({ owner, depth, facing, shine, slopes }, first, index) {
    if (owner[first] !== owner[index] || facing[first] !== facing[index] || !shine[first] !== !shine[index]) return false;
    if (Math.abs(depth[first] - depth[index]) > depth[index] * CLOSE) return false;
    if (facing[index] !== 0) return true;
    const i = first * 3;
    const j = index * 3;
    return alike(slopes[i], slopes[i + 1], slopes[i + 2], slopes[j], slopes[j + 1], slopes[j + 2]);
  }

  /** Remember what a pixel shows, for the next picture. */
  note({ depth, owner, facing, slopes, shine }, index) {
    const way = this.facing[facing[index]];
    this.depth[index] = depth[index];
    this.owner[index] = owner[index];
    this.way[index] = way;
    this.shine[index] = shine[index];
    if (way !== 0) return;
    const i = index * 3;
    this.slopes[i] = slopes[i];
    this.slopes[i + 1] = slopes[i + 1];
    this.slopes[i + 2] = slopes[i + 2];
  }

  /** The same light as another pixel. */
  copy(renderer, from, to) {
    const { light, sheen } = this;
    this.note(renderer, to);
    const i = from * 3;
    const j = to * 3;
    light[j] = light[i];
    light[j + 1] = light[i + 1];
    light[j + 2] = light[i + 2];
    sheen[j] = sheen[i];
    sheen[j + 1] = sheen[i + 1];
    sheen[j + 2] = sheen[i + 2];
  }

  /** Lay out the numbers of some lamps for ask(). */
  layOut(lamps) {
    if (this.plain.length < lamps.length * NUMBERS) this.plain = new Float64Array(lamps.length * NUMBERS * 2);
    const { plain } = this;
    for (let k = 0, i = 0; k < lamps.length; k++, i += NUMBERS) {
      const { lamp, walls, view } = lamps[k];
      plain[i] = lamp.x;
      plain[i + 1] = lamp.y;
      plain[i + 2] = lamp.z;
      plain[i + 3] = lamp.reach * lamp.reach;
      plain[i + 4] = lamp.tint[0];
      plain[i + 5] = lamp.tint[1];
      plain[i + 6] = lamp.tint[2];
      plain[i + 7] = lamp.bounce;
      plain[i + 8] = walls.length || view ? BLOCKED : lamp.toward ? AIMED : 0;
      plain[i + 9] = lamp.towardX;
      plain[i + 10] = lamp.towardY;
      plain[i + 11] = lamp.towardZ;
      plain[i + 12] = lamp.outer;
      plain[i + 13] = lamp.inner - lamp.outer;
    }
  }

  /** Ask the lamps for the light on a pixel, and note for its group what each edged one shows of itself there. */
  ask(renderer, index, group) {
    const { owner, facing, normals, slopes, shine, view: { eye }, soft } = renderer;
    const { places, light, sheen, spot, sum, glint, even, plain, edged } = this;
    const i = index * 3;
    this.note(renderer, index);
    const round = this.way[index] === 0;
    let upright = false;
    if (round) {
      const sx = slopes[i];
      const sy = slopes[i + 1];
      const sz = slopes[i + 2];
      const length = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
      spot[3] = sx / length;
      spot[4] = sy / length;
      spot[5] = sz / length;
      upright = soft[owner[index]] === 1;
    } else {
      const flat = normals[facing[index]];
      const { normal } = flat;
      spot[3] = normal[0];
      spot[4] = normal[1];
      spot[5] = normal[2];
      upright = flat.upright;
    }
    const x = (spot[0] = places[i]);
    const y = (spot[1] = places[i + 1]);
    const z = (spot[2] = places[i + 2]);
    const nx = spot[3];
    const ny = spot[4];
    const nz = spot[5];
    const polish = shine[index];
    let red = 0;
    let green = 0;
    let blue = 0;
    glint[0] = glint[1] = glint[2] = 0;
    // Nothing is in the way of most lamps, so this is misses() and reachingSpot() without the walls and shadows.
    for (let k = 0, at = 0; k < even.length; k++, at += NUMBERS) {
      const kind = plain[at + 8];
      if (kind === BLOCKED) {
        if (misses(even[k].lamp, spot)) continue;
        sum[0] = red;
        sum[1] = green;
        sum[2] = blue;
        this.reach(even[k], upright, round, upright ? owner[index] : 0, polish, eye);
        red = sum[0];
        green = sum[1];
        blue = sum[2];
        continue;
      }
      const dx = plain[at] - x;
      const dy = plain[at + 1] - y;
      const dz = plain[at + 2] - z;
      const squared = dx * dx + dy * dy + dz * dz;
      const most = plain[at + 3];
      if (squared >= most) continue;
      const before = dx * nx + dy * ny + dz * nz;
      if (before <= 0 && !upright && !round) continue; // the lamp is behind this surface
      const bounce = plain[at + 7];
      let along = 0;
      if (kind === AIMED) {
        along = -(dx * plain[at + 9] + dy * plain[at + 10] + dz * plain[at + 11]);
        if (bounce === 0 && (along <= 0 || along * along < plain[at + 12] * plain[at + 12] * squared)) continue; // outside its beam
      }
      const distance = Math.sqrt(squared) || 0.001;
      const toward = before / distance; // 1 if the surface faces the lamp
      let straight = upright ? FROM_THE_SIDE + (1 - FROM_THE_SIDE) * toward : Math.max(0, toward);
      if (kind === AIMED) straight *= smooth((along / distance - plain[at + 12]) / plain[at + 13]);
      if (straight === 0 && bounce === 0) continue;
      const far = squared / most;
      const amount = (1 - far) * (1 - far) * (straight + bounce * (upright ? 0.75 : round ? 0.64 + 0.36 * toward : 0.5 + 0.5 * toward));
      red += plain[at + 4] * amount;
      green += plain[at + 5] * amount;
      blue += plain[at + 6] * amount;
      if (polish !== 0) this.shines(even[k].lamp, amount * polish * gleam(even[k].lamp, spot, eye));
    }
    sum[0] = red;
    sum[1] = green;
    sum[2] = blue;
    const self = upright ? owner[index] : 0;
    for (let k = 0; k < edged.length; k++) {
      spot[7] = 1;
      if (!misses(edged[k].lamp, spot)) this.reach(edged[k], upright, round, self, polish, eye);
      this.marks[group * MOST_EDGED + k] = spot[7];
    }
    light[i] = sum[0];
    light[i + 1] = sum[1];
    light[i + 2] = sum[2];
    sheen[i] = glint[0];
    sheen[i + 1] = glint[1];
    sheen[i + 2] = glint[2];
  }

  /** Add what one lamp gives the pixel at this.spot to this.sum, and its glint if the pixel is polished. */
  reach({ lamp, walls, view }, upright, round, self, polish, eye) {
    const { spot, sum } = this;
    reachingSpot(lamp, spot, upright, walls, view, round, self);
    const amount = spot[6];
    if (amount === 0) return;
    const { tint } = lamp;
    sum[0] += tint[0] * amount;
    sum[1] += tint[1] * amount;
    sum[2] += tint[2] * amount;
    if (polish === 0) return;
    this.shines(lamp, amount * polish * gleam(lamp, spot, eye));
  }

  /** Add a lamp's glint. */
  shines({ tint }, share) {
    const { glint } = this;
    glint[0] += tint[0] * share;
    glint[1] += tint[1] * share;
    glint[2] += tint[2] * share;
  }

  /**
   * Give the pixels of a block their colours, now that the light on them is
   * known. `again` is for a block whose light is as it was: a pixel that has the
   * same paint as before then gets the same colour, unless a shadow has moved.
   */
  finish(renderer, left, top, right, bottom, dark, again) {
    const { ground, mirror, owner, view: { eye }, surface: { width, pixels } } = renderer;
    const { places, light, sheen, base, rims, result, paint: before, depth, sameShadows } = this;
    const [baseRed, baseGreen, baseBlue] = base;
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const index = y * width + x;
        if (depth[index] === NOTHING) continue;
        const paint = pixels[index];
        if (again && before[index] === paint && result[index] !== CLEAR && (sameShadows || !ground[index])) {
          pixels[index] = result[index];
          continue;
        }
        const i = index * 3;
        const red = baseRed + light[i];
        const green = baseGreen + light[i + 1];
        const blue = baseBlue + light[i + 2];
        let kept = red <= 1 && green <= 1 && blue <= 1 ? 1 : eased(red, green, blue); // and what shadows leave of it
        if (dark.length && ground[index]) kept *= leftBy(dark, places, i);
        if (mirror[index]) kept *= 1 - mirror[index] + mirror[index] * this.mirrorAt(renderer, index, eye);
        const rim = rims[owner[index]];
        const edge = rim ? this.rimAt(renderer, rim, index, x, y) : NO_RIM;
        let r = (paint & 255) * red * kept + edge[0] + sheen[i] * GLINT;
        let g = ((paint >> 8) & 255) * green * kept + edge[1] + sheen[i + 1] * GLINT;
        let b = ((paint >> 16) & 255) * blue * kept + edge[2] + sheen[i + 2] * GLINT;
        if (r > 255 || g > 255 || b > 255) {
          // Too bright for the screen: as in solidOf(), but this runs for every pixel.
          const over = Math.max(r, g, b) / 255;
          r /= over;
          g /= over;
          b /= over;
        }
        const lit = pack(r, g, b);
        pixels[index] = lit;
        before[index] = paint;
        result[index] = rim ? CLEAR : lit;
      }
    }
  }

  /** How bright the room is that a polished pixel shows. */
  mirrorAt({ facing, normals, slopes }, index, eye) {
    const { places } = this;
    const i = index * 3;
    const x = places[i] - eye[0];
    const y = places[i + 1] - eye[1];
    const z = places[i + 2] - eye[2];
    if (facing[index]) return mirrored(...normals[facing[index]].normal, x, y, z);
    const length = Math.sqrt(slopes[i] ** 2 + slopes[i + 1] ** 2 + slopes[i + 2] ** 2) || 1;
    return mirrored(slopes[i] / length, slopes[i + 1] / length, slopes[i + 2] / length, x, y, z);
  }

  /** The light that a pixel at the edge of someone or something gets from behind it. */
  rimAt({ owner, depth, surface: { width } }, rim, index, x, y) {
    // Is the next pixel over something further away than this one?
    const open = (next) => owner[next] !== owner[index] && depth[next] < depth[index];
    if (x > 0 && open(index - 1)) return rim.left;
    if (x < width - 1 && open(index + 1)) return rim.right;
    if (y > 0 && open(index - width)) return rim.top;
    return NO_RIM;
  }
}

/** Do two spots on a model face nearly the same way? */
const alike = (ax, ay, az, bx, by, bz) => ax * bx + ay * by + az * bz > ALIKE * Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));

/** Do two groups see as much of every lamp? A lamp half in sight never counts as alike. */
function alikeMarks(marks, a, b, count) {
  for (let i = 0; i < count; i++) if (marks[a * MOST_EDGED + i] !== marks[b * MOST_EDGED + i]) return false;
  return true;
}

/** The box that a few boxes are in, as its lowest and highest corner. */
function around(boxes) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const box of boxes) {
    for (let k = 0; k < 3; k++) {
      if (box.low[k] < low[k]) low[k] = box.low[k];
      if (box.high[k] > high[k]) high[k] = box.high[k];
    }
  }
  return [low, high];
}

/** Everything about a lamp that its light depends on, but the things in its way. */
function numbersOf({ x, y, z, reach, tint, towardX, towardY, towardZ, half, bounce, walls }) {
  const numbers = [x, y, z, reach, ...tint, towardX, towardY, towardZ, half, bounce];
  for (const wall of walls) numbers.push(wall.toX, wall.toZ, wall.off, wall.along, wall.start, wall.end, wall.bottom, wall.top);
  return numbers;
}

function alikeNumbers(before, now) {
  if (before.length !== now.length) return false;
  for (let i = 0; i < now.length; i++) if (before[i] !== now[i]) return false;
  return true;
}

/** Too bright for the screen? Turn all three down together, to keep the hue. */
export function solidOf(r, g, b) {
  const over = Math.max(1, r / 255, g / 255, b / 255);
  return pack(r / over, g / over, b / over);
}

/**
 * How bright a polished surface looks from what it reflects: a light ceiling, a
 * dark line of walls and people, and the floor. Multiplies the light that falls there.
 */
function mirrored(nx, ny, nz, x, y, z) {
  const length = Math.sqrt(x * x + y * y + z * z) || 1;
  const into = (2 * (x * nx + y * ny + z * nz)) / length;
  const up = y / length - into * ny;
  const side = Math.atan2(x / length - into * nx, z / length - into * nz);
  if (up > 0.12) return 1.05 + 0.55 * Math.min(1, (up - 0.12) * 1.6); // the ceiling
  if (up > -0.16) return 0.24 + 0.5 * Math.max(0, Math.sin(side * 5)); // the walls, with bright windows between
  return 0.62 + 0.35 * Math.min(1, -up); // the floor
}
