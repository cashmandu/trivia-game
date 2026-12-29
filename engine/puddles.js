// Rain left lying on a street, a spilled drink on a floor. A puddle has an
// uneven edge with damp ground round it, and what stands around shows in it:
// a small second picture, straight up from the puddle, is what each of its
// pixels looks up. Whatever drops into one sends out rings.

import { turnedToView } from './camera.js';
import { scatter } from './lens.js';
import { isShown } from './mounts.js';
import { pack } from './surface.js';

const DEEP = 0.004; // metres of water over the ground
const UNEVEN = 0.95; // how ragged the edge is
const FURTHEST = 1.5; // how far out from its middle anything of it can be, for 1 at the edge of an even one
const CELL = 0.008; // metres; its shape is kept in squares of this size
const DAMP = 0.2; // how wide the damp ground round it is, on the same scale
const DARKER = 0.58; // how much of its light ground loses under water, and nearly as much where it is damp
const SHORE = 0.03; // how soon behind its edge the water is a clean mirror
const FAINTEST = 0.22; // how much shows in it seen from straight above
const REFLECTS = 0.8; // and how much more from the side
const SIZE = 128; // pixels across the picture of what is around it
const WIDE = 2.6; // that picture reaches this many metres to each side for each metre up
const FAR = 15; // metres; light that falls only on things further away than this makes no difference to it
const SMALLEST = 0.12; // metres; anything smaller does not show in it
const HOT = 4; // lamps and lit windows are this much brighter than a picture can show, and that is what glints in water
const SKY = 1.4; // and so is the sky
const TRIES = 3; // at finding where a line up from the water ends in it
const WAVY = 0.004; // how steep the water is on its own, from the air that moves over it

const FAST = 0.3; // metres a second that a ring grows
const APART = 0.07; // metres between two crests
const STEEP = 0.62; // how steep the first one is
const LASTS = 2.2; // seconds
const MOST_CRESTS = 5; // that can be seen of one ring

/** The puddle that a place in a room is in, or null. */
export const puddleAt = ({ puddles = [] }, x, z) => puddles.find((puddle) => levelAt(puddle, x, z) > 0) ?? null;

/** A ring that something falling into a puddle starts. power is 0 to 1. */
export const newRing = (at, power, time) => ({ at: [at[0], at[2]], power, since: time });
export const isOver = ({ since }, time) => time - since > LASTS;

/** Lay the puddles of the room over the ground, which is drawn and lit already. lamps are the ones that lit it. */
export function drawPuddles(renderer, stage, art, lamps) {
  for (const puddle of stage.room.puddles ?? []) {
    const box = boxOf(renderer, puddle);
    if (box) lay(renderer, stage, art, lamps, puddle, box);
  }
}

/** Which part of the picture it can be in, or null if that is none of it. */
function boxOf({ surface: { width, height }, view }, puddle) {
  const [x, , z] = middleOf(puddle);
  const reach = (Math.max(...puddle.size) / 2) * FURTHEST;
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  let behind = 0;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const [right, up, forward] = turnedToView(view, x + Math.cos(angle) * reach * 1.1 - view.eye[0], (puddle.height ?? 0) - view.eye[1], z + Math.sin(angle) * reach * 1.1 - view.eye[2]);
    if (forward < view.near * 2) {
      behind++;
      continue;
    }
    const [px, py] = [view.centerX + (right * view.focal) / forward, view.centerY - (up * view.focal) / forward];
    [box[0], box[1], box[2], box[3]] = [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)];
  }
  if (behind === 8) return null;
  if (behind) [box[0], box[2], box[3]] = [0, width, height]; // it goes on under the eye
  const [left, top, right, bottom] = [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1])), Math.min(width, Math.ceil(box[2])), Math.min(height, Math.ceil(box[3]))];
  return left < right && top < bottom ? { left, top, right, bottom } : null;
}

const middleOf = ({ at, height = 0 }) => [at[0], height + DEEP, at[1]];

function lay(renderer, stage, art, lamps, puddle, { left, top, right, bottom }) {
  const { surface: { width, pixels }, depth, view, looks } = renderer;
  const [eyeX, eyeY, eyeZ] = view.eye;
  const [middleX, level, middleZ] = middleOf(puddle);
  if (eyeY <= level) return;
  const edge = edgeOf(puddle);
  const rings = stage.rings.filter(({ at }) => Math.hypot(at[0] - middleX, at[1] - middleZ) < Math.max(...puddle.size)).map((ring) => passing(ring, stage.time));
  // A breath of air moves all of it a little.
  const calm = [WAVY * Math.sin(stage.time * 2.1), WAVY * Math.sin(stage.time * 1.7 + 1)];
  const tilt = [0, 0];
  const found = [0, 0, 0];
  // What shows in it is worked out once for each pixel of the feed: red, green, blue, how much, and in which row that was.
  const shown = new Float32Array(Math.ceil(width / looks) * 5).fill(-1);
  let around = null;
  for (let y = top; y < bottom; y++) {
    const above = (view.centerY - y - 0.5) / view.focal;
    for (let x = left; x < right; x++) {
      const aside = (x + 0.5 - view.centerX) / view.focal;
      const up = above * view.cosLean - aside * view.sinLean;
      const rise = up * view.cosPitch + view.sinPitch;
      if (rise >= 0) continue; // it looks over the ground
      const forward = (level - eyeY) / rise;
      const index = y * width + x;
      if (depth[index] * forward > 1.0001) continue; // something stands in front of it
      const ahead = view.cosPitch - up * view.sinPitch;
      const across = aside * view.cosLean + above * view.sinLean;
      const wayX = across * view.cosYaw + ahead * view.sinYaw;
      const wayZ = ahead * view.cosYaw - across * view.sinYaw;
      const placeX = eyeX + wayX * forward;
      const placeZ = eyeZ + wayZ * forward;
      const wet = edge(placeX, placeZ);
      if (wet <= -DAMP) continue;
      const paint = pixels[index];
      const kept = 1 - DARKER * (wet >= 0 ? 1 : 0.85 * eased(1 + wet / DAMP));
      if (wet <= 0) {
        pixels[index] = pack((paint & 255) * kept, ((paint >> 8) & 255) * kept, ((paint >> 16) & 255) * kept);
        continue;
      }
      const block = Math.floor(x / looks) * 5;
      if (shown[block + 4] !== Math.floor(y / looks)) {
        around ??= surroundings(renderer, stage, art, lamps, puddle);
        [tilt[0], tilt[1]] = calm;
        if (rings.length) slopeAt(rings, placeX, placeZ, tilt);
        // The way back up from a surface that is nearly level.
        const long = Math.sqrt(wayX * wayX + rise * rise + wayZ * wayZ);
        const into = (wayX * tilt[0] + rise + wayZ * tilt[1]) / (1 + tilt[0] * tilt[0] + tilt[1] * tilt[1]);
        lookIn(around, placeX - middleX, placeZ - middleZ, wayX - 2 * into * tilt[0], rise - 2 * into, wayZ - 2 * into * tilt[1], found);
        const flat = 1 - Math.min(1, Math.max(0, -into / long)); // 0 seen from straight above
        const shows = (FAINTEST + REFLECTS * flat * flat) * eased(Math.min(1, wet / SHORE));
        for (let k = 0; k < 3; k++) shown[block + k] = found[k] * shows;
        shown[block + 3] = 1 - shows;
        shown[block + 4] = Math.floor(y / looks);
      }
      const rest = kept * shown[block + 3];
      pixels[index] = pack(
        Math.min(255, (paint & 255) * rest + shown[block]),
        Math.min(255, ((paint >> 8) & 255) * rest + shown[block + 1]),
        Math.min(255, ((paint >> 16) & 255) * rest + shown[block + 2]),
      );
    }
  }
}

/**
 * A picture of the room as seen from the puddle, straight up. It is only drawn
 * again when something in it has changed. People are left out of it: they are
 * flat, and whoever wears the camera must never be seen.
 */
function surroundings(renderer, stage, art, lamps, puddle) {
  renderer.around ??= new Map();
  if (!renderer.around.has(puddle)) renderer.around.set(puddle, { small: new renderer.constructor(SIZE, SIZE), before: [] });
  const kept = renderer.around.get(puddle);
  const [x, y, z] = middleOf(puddle);
  const { camera } = stage;
  const things = new Map([...stage.things].filter(([, thing]) => isShown(thing) && showsFrom(thing, [x, y, z])));
  const now = [stage.room, art];
  for (const { name, at, yaw, tip, roll, open, size, ride, mount } of things.values()) {
    now.push(name, ...at, yaw, tip, roll, open, size[1], ride?.pitch, ride?.roll, ride?.up, mount?.by.tip, mount?.by.roll, mount?.by.open, mount?.by.ride?.pitch, mount?.by.ride?.roll);
  }
  for (const lamp of lamps) if (Math.hypot(lamp.x - x, lamp.z - z) < lamp.reach + FAR) now.push(...lamp.tint);
  if (now.length === kept.before.length && now.every((value, i) => value === kept.before[i])) return kept.small;
  kept.before = now;
  const from = Object.assign(Object.create(Object.getPrototypeOf(camera)), camera, { at: [x, y - camera.eyeHeight, z], bob: 0, yaw: 0, pitch: 90, lean: 0, felt: null });
  from.view = (width, height) => ({ ...Object.getPrototypeOf(camera).view.call(from, width, height), focal: width / 2 / WIDE });
  kept.small.drawRoom(Object.assign(Object.create(stage), { camera: from, things, bits: [], warp: null }), art, { lamps, shows: () => true });
  return kept.small;
}

/** Is a thing to be seen from a puddle: solid, big enough, and high or close enough? */
function showsFrom({ shape, held, swims, size: [width, height, deep = 0], at }, [x, y, z]) {
  if (shape === 'card' || shape === 'arm' || held !== null || swims || Math.max(width, height, deep) < SMALLEST) return false;
  return Math.hypot(at[0] - x, at[2] - z) - Math.hypot(width, deep) / 2 < WIDE * (at[1] + height - y);
}

/** What a line up from a place beside the middle of the puddle ends at, as red, green and blue in `found`. */
function lookIn({ surface: { pixels }, depth, glow }, east, north, x, y, z, found) {
  // The picture is from the middle. So see how high up the thing is that shows, and look again where that is from here.
  let [across, along] = [x / y, z / y];
  for (let i = 0; i < TRIES; i++) {
    const nearness = depth[pixelOf(across, along)];
    if (nearness === 0) break; // the sky
    across = x / y + east * nearness;
    along = z / y + north * nearness;
  }
  // Between four pixels, so that rings bend what they mirror smoothly.
  const [px, py] = [placeOf(across), placeOf(along)];
  const [column, row] = [Math.min(SIZE - 2, Math.floor(px)), Math.min(SIZE - 2, Math.floor(py))];
  const [s, t] = [px - column, py - row];
  const index = row * SIZE + column;
  found[0] = found[1] = found[2] = 0;
  for (let corner = 0; corner < 4; corner++) {
    const at = index + (corner & 1) + (corner >> 1) * SIZE;
    const share = (corner & 1 ? s : 1 - s) * (corner >> 1 ? t : 1 - t) * (glow[at] ? HOT : depth[at] ? 1 : SKY);
    const paint = pixels[at];
    found[0] += (paint & 255) * share;
    found[1] += ((paint >> 8) & 255) * share;
    found[2] += ((paint >> 16) & 255) * share;
  }
}

const placeOf = (slope) => Math.min(SIZE - 1, Math.max(0, SIZE / 2 - 0.5 + (slope * SIZE) / 2 / WIDE));
const pixelOf = (across, along) => Math.round(placeOf(along)) * SIZE + Math.round(placeOf(across));

/** Add how steep the rings that pass make the water at a place, to the east and to the north. */
function slopeAt(rings, x, z, tilt) {
  for (let i = 0; i < rings.length; i++) {
    const { x: middleX, z: middleZ, front, steepest } = rings[i];
    const [east, north] = [x - middleX, z - middleZ];
    const squared = east * east + north * north;
    if (squared > (front + APART / 2) ** 2) continue;
    const far = Math.sqrt(squared) || 0.001;
    const behind = front - far; // metres the front of it has gone past here
    if (behind > APART * MOST_CRESTS) continue;
    const steep = (steepest * Math.sin((behind / APART) * Math.PI * 2) * Math.exp(-Math.max(0, behind) / APART / 2.2)) / far;
    tilt[0] += steep * east;
    tilt[1] += steep * north;
  }
}

/** How far a ring has got, and how steep it still is. */
function passing({ at: [x, z], power, since }, time) {
  const age = time - since;
  return { x, z, front: age * FAST, steepest: (STEEP * power * (1 - age / LASTS)) / (1 + 3 * age) };
}

/** How far inside the edge of a puddle a place is: 0 at its edge, less outside. */
const levelAt = (puddle, x, z) => edgeOf(puddle)(x, z);

const edges = new WeakMap(); // the shape of each puddle, worked out once

function edgeOf(puddle) {
  if (edges.has(puddle)) return edges.get(puddle);
  const { at, size, turn = 0 } = puddle;
  const [sin, cos] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
  const reach = (Math.max(...size) / 2) * FURTHEST;
  const cells = Math.ceil((reach * 2) / CELL) + 1;
  const [left, low] = [at[0] - reach, at[1] - reach];
  const levels = new Float32Array(cells * cells);
  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      const [x, z] = [left + (column + 0.5) * CELL, low + (row + 0.5) * CELL];
      const [dx, dz] = [x - at[0], z - at[1]];
      const out = Math.hypot((dx * cos - dz * sin) / (size[0] / 2), (dx * sin + dz * cos) / (size[1] / 2));
      const ragged = blotches(x * 3.1, z * 3.1) * 0.6 + blotches(x * 8.7 + 5, z * 8.7) * 0.28 + blotches(x * 23, z * 23 + 9) * 0.12;
      levels[row * cells + column] = out > FURTHEST ? -Infinity : 1 - out + (ragged - 0.5) * UNEVEN;
    }
  }
  const edge = (x, z) => {
    const [column, row] = [Math.floor((x - left) / CELL), Math.floor((z - low) / CELL)];
    return column < 0 || row < 0 || column >= cells || row >= cells ? -Infinity : levels[row * cells + column];
  };
  edges.set(puddle, edge);
  return edge;
}

/** Soft blotches, 0 to 1. */
function blotches(x, z) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [s, t] = [eased(x - i), eased(z - j)];
  const spot = (a, b) => scatter(a * 57 + b * 131, 6);
  return (spot(i, j) * (1 - s) + spot(i + 1, j) * s) * (1 - t) + (spot(i, j + 1) * (1 - s) + spot(i + 1, j + 1) * s) * t;
}

const eased = (t) => t * t * (3 - 2 * t);
