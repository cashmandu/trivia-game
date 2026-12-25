// How lamps shine in a cinematic room: as real ones do. An aimed lamp lights
// only what it points at, from where its bulb is. The light it gives the rest of
// the room comes off the place where its beam lands, in the colour of what is
// there, and never from the lamp itself. All of it is made of ordinary lamps, so
// whatever lights something works with them as it is.

import { towardOf } from './lighting.js';
import { color } from './surface.js';
import { place } from './renderer.js';

const [LONG, NARROW] = [0.2, 3]; // metres, and how many times longer than wide, from which a lamp is a strip and not a bulb
const TAKES_COLOR = 0.25; // how much of the colour of a surface the light that comes off it has
const TO_A_VAULT = 0.25; // of its reach, for a beam that lands on nothing the room knows of, such as a vault
const EVENLY = { atThing: 0.9, atRoom: 0.45 }; // of the way to what a lamp is meant for: nearer than this its light hardly gets stronger. A panel that lights a room is much stronger on the wall beside it
const WIDE = 150; // degrees; a wider lamp is there to fill the room, whatever it is aimed at
// A narrow beam lights a patch, and what comes off that goes mostly straight back.
// A wide one lights a whole floor, and then it comes from everywhere in front of it.
const PATCH = { off: 0.02, none: 0, all: 0.85 }; // metres off the surface, and how squarely something has to be in front of it to get any of its light, and all of it
const FLOOR = { off: 0.6, none: -0.3, all: 0.1 };
const ACROSS = 2; // times as far as a beam came, the light off a surface goes at least: back to where it started, and on
const AGAIN = 0.45; // of the light off a whole floor, what has bounced more than once and is all over the room

/** The lamps of a room, each with the light that comes back off what it shines on. art has the shapes of the lamps. */
export function realLamps(lamps, stage, art, solidParts) {
  const surfaces = surfacesOf(stage.room, solidParts);
  return lamps.flatMap((lamp) => {
    if (!lamp.aim) return [lamp]; // it shines everywhere
    const { at, strip, wide } = bulbOf(lamp, art, stage.camera);
    const { toward, far } = towardOf(lamp.aim, at, lamp.on, stage);
    const bounce = lamp.bounce ?? null;
    const landed = landing(at, toward, lamp.reach, surfaces);
    const evenly = far === null ? EVENLY.atRoom : EVENLY.atThing;
    const direct = { ...lamp, at, strip, wide, evenly, bounce: 0, near: Math.min(lamp.reach, far === null || lamp.spread >= WIDE ? Math.max(far ?? 0, landed.far) : far) };
    return bounce === 0 ? [direct] : [direct, comingBack(lamp, landed)];
  });
}

/** The light that comes off the place where a beam lands. */
function comingBack({ reach, color: paint, strength = 1, spread = 60, bounce, within }, { at, normal, far, paint: surface }) {
  const whole = Math.min(1, spread / 180);
  const [off, none, all] = ['off', 'none', 'all'].map((key) => PATCH[key] + (FLOOR[key] - PATCH[key]) * whole);
  return {
    at: at.map((value, i) => value + normal[i] * off),
    aim: at.map((value, i) => value + normal[i] * (off + 1)),
    spread: 180,
    reach: Math.max(reach, far * ACROSS),
    color: paint,
    strength,
    share: bounce, // of the strength; the usual one if it is not given
    surface,
    bounce: AGAIN * whole,
    soft: true,
    squarely: [all, none],
    within,
  };
}

/** What a surface does to light that comes off it: more of its own colour, but as much light as before. */
export function colouredBy(paint) {
  if (!paint) return [1, 1, 1];
  const own = [0, 8, 16].map((shift) => ((color(paint) >> shift) & 255) / 255);
  const grey = own[0] * 0.3 + own[1] * 0.55 + own[2] * 0.15 || 1;
  return own.map((value) => 1 + (Math.min(1.8, value / grey) - 1) * TAKES_COLOR);
}

/**
 * Where a lamp's light comes from: the middle of what glows on it. For a strip,
 * also half its length, as a way in the room, and otherwise how far across it is.
 */
function bulbOf({ at, on: thing }, art, camera) {
  if (!thing) return { at, strip: null, wide: 0 };
  const box = thing.shape === 'box' ? { low: [-0.5, 0, -0.5], high: [0.5, 1, 0.5] } : glowingPart(art?.get(thing.model)?.solid, thing.glow);
  const { size } = thing;
  if (!box) return { at, strip: null, wide: Math.max(...size) };
  const middle = box.low.map((value, i) => ((value + box.high[i]) / 2) * (size[i] ?? 0));
  const sides = box.low.map((value, i) => (box.high[i] - value) * (size[i] ?? 0));
  const from = place(thing, middle, camera);
  const [long, wide] = [...sides].sort((a, b) => b - a);
  let strip = null;
  if (long > LONG && long > wide * NARROW) {
    const end = middle.map((value, i) => (sides[i] === long ? value + long / 2 : value));
    strip = place(thing, end, camera).map((value, i) => value - from[i]);
  }
  return { at: thing.shape === 'box' ? at : from, strip, wide: strip ? wide : long };
}

/** The box round all that glows on a model, compared with its size. Null if nothing does. */
const known = new WeakMap();
function glowingPart(solid, whole) {
  if (!solid) return null;
  if (!known.has(solid)) {
    const { places, corners, glows } = solid;
    const box = { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < corners.length; i++) {
      if (!whole && !glows[Math.floor(i / 3)]) continue;
      for (let k = 0; k < 3; k++) {
        box.low[k] = Math.min(box.low[k], places[corners[i] * 3 + k]);
        box.high[k] = Math.max(box.high[k], places[corners[i] * 3 + k]);
      }
    }
    known.set(solid, box.low[0] <= box.high[0] ? box : null);
  }
  return known.get(solid);
}

/** All that a beam can land on, laid out once for each room as it is. */
const laidOut = new WeakMap();
function surfacesOf(room, solidParts) {
  if (!laidOut.has(room)) {
    const level = ({ area, height = 0, color: paint }) => ({ area, height, paint });
    laidOut.set(room, {
      levels: [...(room.floors ?? []), ...(room.ceilings ?? [])].map(level),
      walls: (room.walls ?? []).flatMap((wall) => solidParts(wall).map((part) => ({ ...part, paint: wall.color }))),
    });
  }
  return laidOut.get(room);
}

/** Where a beam first lands: the place, the way the surface there faces, its colour and how far it is. */
function landing([x, y, z], [dx, dy, dz], reach, { levels, walls }) {
  let far = reach;
  let found = null;
  for (const { area: [west, south, east, north], height, paint } of levels) {
    const t = (height - y) / dy;
    if (!(t > 0.02 && t < far)) continue;
    const [px, pz] = [x + dx * t, z + dz * t];
    if (px < west || px > east || pz < south || pz > north) continue;
    far = t;
    found = { normal: [0, dy > 0 ? -1 : 1, 0], paint };
  }
  for (const { x: fromX, z: fromZ, east, north, start, end, bottom, top, paint } of walls) {
    const across = dx * north - dz * east; // how fast it nears the wall
    const t = ((fromX - x) * north - (fromZ - z) * east) / across;
    if (!(t > 0.02 && t < far)) continue;
    const along = (x + dx * t - fromX) * east + (z + dz * t - fromZ) * north;
    const up = y + dy * t;
    if (along < start || along > end || up < bottom || up > top) continue;
    far = t;
    const way = across > 0 ? -1 : 1;
    found = { normal: [north * way, 0, -east * way], paint };
  }
  if (!found) {
    far = reach * TO_A_VAULT;
    found = { normal: [-dx, -dy, -dz], paint: null };
  }
  return { ...found, far, at: [x + dx * far, y + dy * far, z + dz * far] };
}
