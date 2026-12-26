// How lamps shine in a cinematic room: as real ones do. An aimed lamp lights
// only what it points at, from where its bulb is. The light it gives the rest of
// the room comes off the place where its beam lands, in the colour of what is
// there, and never from the lamp itself. All of it is made of ordinary lamps, so
// whatever lights something works with them as it is.

import { BOUNCE, parts, towardOf } from './lighting.js';
import { color } from './surface.js';
import { place } from './renderer.js';

const [LONG, NARROW] = [0.2, 3]; // metres, and how many times longer than wide, from which a lamp is a strip and not a bulb
const TAKES_COLOR = 0.1; // how much of the colour of a surface the light that comes off it has
const TO_A_VAULT = 0.25; // of its reach, for a beam that lands on nothing the room knows of, such as a vault
const CLOSEST = { atThing: 0.9, atRoom: 0.45 }; // of the way to what a lamp is meant for: nearer than this its light hardly gets stronger. A panel that lights a room is much stronger on the wall beside it
const WIDE = 150; // degrees; a wider lamp is there to fill the room, whatever it is aimed at
// A narrow beam lights a patch, and what comes off that goes mostly straight back.
// A wide one lights a whole floor, and then it comes from everywhere in front of it.
const PATCH = { wide: 1.2, off: 0.02, none: 0, all: 0.85 }; // metres across and off the surface, and how squarely something has to be in front of it to get any of its light, and all of it
const FLOOR = { wide: 3, off: 0.6, none: -0.3, all: 0.1 };
const ACROSS = 2; // times as far as a beam came, the light off a surface goes at least: back to where it started, and on
const BESIDE = 0.3; // of their reach, within which two patches count as one; and as much again for light off a whole floor
const TOO_WEAK = 0.04; // light off a patch that nobody would see
const AGAIN = 0.45; // of the light off a whole floor, what has bounced more than once and is all over the room
const FROM_ABOVE = 1.5; // times as far as it went up, at least, the light off a floor gets once it comes down off the ceiling
const WHOLE = 0.6; // of a room; what lights less than this only lights a patch

/** The lamps of a room, with the light that comes back off what they shine on. art has the shapes of the lamps. */
export function realLamps(lamps, stage, art, solidParts) {
  const surfaces = surfacesOf(stage.room, solidParts);
  surfaces.asked = 0;
  const back = [];
  const direct = lamps.map((lamp) => {
    if (!lamp.aim) return lamp; // it shines everywhere
    const { at, strip, wide } = bulbOf(lamp, art, stage.camera);
    const { toward, far } = towardOf(lamp.aim, at, lamp.on, stage);
    const landed = landing(at, toward, lamp.reach, far, surfaces);
    if (lamp.bounce !== 0) back.push({ ...comingBack(lamp, landed), rides: Boolean(lamp.on?.mount), from: lamp.on?.mount ? lamp.on : null });
    if (lamp.evenly) return { ...lamp, at, toward, bounce: 0 }; // its reflector makes up for the distance
    const closest = far === null ? CLOSEST.atRoom : CLOSEST.atThing;
    return { ...lamp, at, toward, strip, wide, closest, bounce: 0, near: Math.min(lamp.reach, far === null || lamp.spread >= WIDE ? Math.max(far ?? 0, landed.far) : far) };
  });
  const patches = together(back);
  const goesUp = ({ normal, whole, rides }) => normal[1] > 0.95 && whole > WHOLE && !rides;
  const down = together(patches.filter(goesUp).map((patch) => offTheCeiling(patch, surfaces)));
  return [...direct, ...patches.map((patch) => asLamp({ ...patch, again: goesUp(patch) ? 0 : AGAIN })), ...down.map((patch) => asLamp({ ...patch, again: 0 }))];
}

/** The light that comes off the place where a beam lands. */
function comingBack({ reach, color: paint, strength = 1, spread = 60, bounce = BOUNCE, within }, { at, normal, far, paint: surface }) {
  const own = parts(paint);
  return {
    at,
    normal,
    whole: Math.min(1, spread / 180), // how much of the room it lights at once
    reach: Math.max(reach, far * ACROSS),
    tint: colouredBy(surface).map((value, i) => value * own[i] * strength * bounce),
    within,
  };
}

/** The light off a whole floor goes up, and some of it comes down again from the ceiling: onto a stage, a table and the lid of a crate too. */
function offTheCeiling({ at, normal, whole, reach, tint, within }, surfaces) {
  const { at: there, normal: back, far, paint } = landing(at, normal, reach, null, surfaces);
  return { at: there, normal: back, whole, reach: Math.max(reach, far * ACROSS) * FROM_ABOVE, tint: colouredBy(paint).map((value, i) => value * tint[i] * AGAIN * whole), within };
}

/**
 * Beams that land beside each other light one patch. That is half as many lamps
 * to ask, and looks the same. Those of lamps that ride on something stay apart,
 * or the light would jump when they pass another.
 */
function together(patches) {
  const found = [];
  for (const patch of patches) {
    const weight = Math.max(...patch.tint);
    if (weight < TOO_WEAK) continue;
    const near = patch.rides ? null : found.find((other) => !other.rides && isBeside(other, patch));
    if (!near) {
      found.push({ ...patch, weight, apart: 0 });
      continue;
    }
    const share = weight / (near.weight + weight);
    const mixed = (one, other) => one + (other - one) * share;
    near.apart = Math.max(near.apart, Math.hypot(...patch.at.map((value, i) => value - near.at[i])));
    near.at = near.at.map((value, i) => mixed(value, patch.at[i]));
    near.whole = mixed(near.whole, patch.whole);
    near.reach = Math.max(near.reach, patch.reach);
    near.tint = near.tint.map((value, i) => value + patch.tint[i]);
    near.weight += weight;
  }
  return found;
}

/** Are two patches near each other, on surfaces that face the same way, and is their light kept to the same place? */
function isBeside(one, other) {
  const line = other.at.map((value, i) => value - one.at[i]);
  const across = Math.abs(line[0] * one.normal[0] + line[1] * one.normal[1] + line[2] * one.normal[2]);
  const alike = one.normal[0] * other.normal[0] + one.normal[1] * other.normal[1] + one.normal[2] * other.normal[2];
  return alike > 0.95 && across < 0.6 && Math.hypot(...line) < Math.min(one.reach, other.reach) * BESIDE * (1 + Math.min(one.whole, other.whole)) && String(one.within) === String(other.within);
}

/** The lamp that stands for the light off a patch. */
function asLamp({ at, normal, whole, reach, tint, within, apart, again, from }) {
  const [wide, off, none, all] = ['wide', 'off', 'none', 'all'].map((key) => PATCH[key] + (FLOOR[key] - PATCH[key]) * whole);
  return {
    at: at.map((value, i) => value + normal[i] * off),
    aim: at.map((value, i) => value + normal[i] * (off + 1)),
    spread: 180,
    reach,
    tint,
    bounce: again * whole,
    soft: true,
    wide: wide + apart,
    squarely: [all, none],
    within,
    from, // the thing that rides on something whose light this was: headlights do not light the car they are on, not even off the road
  };
}

/** What a surface does to light that comes off it: more of its own colour, but as much light as before. */
function colouredBy(paint) {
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

// The edges of a wall that something can shine past, as in the "open" of its parts.
export const [START, END, BOTTOM, TOP] = [1, 2, 4, 8];
const LOW = 2.6; // metres; a wall that stops below this stops short of the ceiling
const TOUCHING = 0.45; // metres; walls nearer than this meet
const SEAM = 0.02; // metres; parts of one wall this near each other have no gap between them
const SLIGHT = 0.25; // metres; a beam or a shelf smaller than this blocks no light

/**
 * What the walls of a room keep light from, in as few parts as it takes: walls
 * in one line, such as a skirting with a wall on it, count as one. Each part
 * has its open edges: not those that run on into a floor, a ceiling or another
 * wall. Two parts that meet beside a doorway are both open there, and the one
 * gets softer just as the other gets harder.
 */
const taken = new WeakMap();
export function wallsOf(room, solidParts) {
  if (taken.has(room)) return taken.get(room);
  const parts = inLines((room.walls ?? []).filter((wall) => !wall.glow).flatMap((wall) => solidParts(wall, 0)));
  const floors = [0, ...(room.floors ?? []).map(({ height = 0 }) => height)];
  const closes = (part, along) => {
    const [x, z] = [part.x + part.east * along, part.z + part.north * along];
    return parts.some((other) => !alongside(part, other) && fromTo(other, x, z) < TOUCHING && [other.start, other.end].some((end) => fromTo(part, other.x + other.east * end, other.z + other.north * end) > TOUCHING));
  };
  // A curtain on a wall ends where the wall behind it goes on.
  const goesOnAbove = (part) => {
    const middle = (part.start + part.end) / 2;
    return parts.some((other) => alongside(part, other) && other.top > part.top + 0.1 && fromTo(other, part.x + part.east * middle, part.z + part.north * middle) < TOUCHING);
  };
  for (const part of parts) {
    const overDoor = part.open === (START | END) && part.bottom > 1;
    if (!closes(part, part.start)) part.open |= START;
    if (!closes(part, part.end)) part.open |= END;
    if (part.top < LOW || goesOnAbove(part)) part.open |= TOP;
    if (overDoor || (part.bottom < LOW && !floors.some((height) => Math.abs(height - part.bottom) < 0.05))) part.open |= BOTTOM;
  }
  taken.set(room, parts);
  return parts;
}

/** Do two walls run the same way? */
const alongside = (one, other) => Math.abs(one.east * other.north - one.north * other.east) < 0.1;

/** The same parts of walls with those in one line put together: side by side, without gaps or overlaps. */
function inLines(parts) {
  const lines = new Map();
  for (const { x, z, east, north, start, end, bottom, top } of parts) {
    const way = east > 0.001 || (east > -0.001 && north > 0) ? 1 : -1;
    const [e, n] = [east * way, north * way];
    const aside = x * n - z * e;
    const key = [e, n, aside].map((value) => Math.round(value * 100)).join();
    if (!lines.has(key)) lines.set(key, { x: aside * n, z: -aside * e, east: e, north: n, own: [] });
    const along = [start, end].map((value) => (x * e + z * n + value * way)).sort((a, b) => a - b);
    lines.get(key).own.push({ start: along[0], end: along[1], bottom, top });
  }
  return [...lines.values()].flatMap(({ own, ...line }) => columns(own).map((part) => ({ ...line, ...part })));
}

/** Rectangles on one line, cut into columns that each run on as far as they stay the same. */
function columns(own) {
  const edges = [...own.flatMap(({ start, end }) => [start, end])].sort((a, b) => a - b).filter((edge, i, all) => i === 0 || edge - all[i - 1] > SEAM);
  const found = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const [start, end] = [edges[i], edges[i + 1]];
    const spans = [];
    for (const { bottom, top } of own.filter((part) => part.start < start + SEAM && part.end > end - SEAM).sort((a, b) => a.bottom - b.bottom)) {
      const last = spans.at(-1);
      if (last && bottom <= last.top + SEAM) last.top = Math.max(last.top, top);
      else spans.push({ bottom, top });
    }
    const before = found.at(-1);
    const same = before?.spans.length === spans.length && spans.every(({ bottom, top }, k) => Math.abs(bottom - before.spans[k].bottom) < SEAM && Math.abs(top - before.spans[k].top) < SEAM);
    if (same) before.end = end;
    else found.push({ start, end, spans });
  }
  return found.flatMap(({ start, end, spans }, i) => {
    const open = (found[i - 1]?.spans.length ? START : 0) | (found[i + 1]?.spans.length ? END : 0);
    return spans.filter(({ bottom, top }) => end - start > SLIGHT && top - bottom > SLIGHT).map((span) => ({ start, end, ...span, open }));
  });
}

/** How far a point is from a part of a wall, seen from above. */
function fromTo({ x, z, east, north, start, end }, px, pz) {
  const along = Math.min(end, Math.max(start, (px - x) * east + (pz - z) * north));
  return Math.hypot(x + east * along - px, z + north * along - pz);
}

/** All that a beam can land on, laid out once for each room as it is. */
const laidOut = new WeakMap();
function surfacesOf(room, solidParts) {
  if (!laidOut.has(room)) {
    const level = ({ area, height = 0, color: paint }) => ({ area, height, paint });
    laidOut.set(room, {
      asked: 0, // how many beams have asked where they land in this picture,
      answers: [], // and for each what it asked last time and what it got
      levels: [...(room.floors ?? []), ...(room.ceilings ?? [])].map(level),
      walls: (room.walls ?? []).flatMap((wall) => solidParts(wall).map((part) => ({ ...part, paint: wall.color }))),
    });
  }
  return laidOut.get(room);
}

/**
 * Where a beam first lands: the place, the way the surface there faces, its
 * colour and how far it is. If the room knows of nothing there, such as with a
 * curtain or a window, that is where the lamp is aimed at, `meant` metres away.
 */
function landing(from, way, reach, meant, surfaces) {
  const number = surfaces.asked++;
  const asked = [...from, ...way, reach, meant];
  const last = surfaces.answers[number];
  if (last && last.asked.every((value, i) => value === asked[i])) return last.answer;
  const answer = landsOn(from, way, reach, meant, surfaces);
  surfaces.answers[number] = { asked, answer };
  return answer;
}

function landsOn([x, y, z], [dx, dy, dz], reach, meant, { levels, walls }) {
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
  if (!found && dy < 0 && y > 0 && -y / dy < reach) {
    far = -y / dy; // the ground, which not every room draws
    found = { normal: [0, 1, 0], paint: null };
  }
  if (!found) {
    far = dy > 0.9 || !(meant < reach) ? reach * TO_A_VAULT : meant;
    found = { normal: [-dx, -dy, -dz], paint: null };
  }
  return { ...found, far, at: [x + dx * far, y + dy * far, z + dz * far] };
}
