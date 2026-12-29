// Where light comes from and how much of it reaches a point. Light fades
// smoothly, spots have a soft edge, and walls and shut doors stop it.

import { color } from './surface.js';
import { coveredBy } from './curtains.js';
import { dawning, keptBy } from './endless.js';
import { insidesOf, leftInside, outsideOf } from './inside.js';
import { isShown } from './mounts.js';
import { areaOf, onArea } from './picture-light.js';
import { BOTTOM, END, START, TOP, realLamps, wallsOf } from './real-light.js';

export const SWING = 88; // degrees a door turns to be fully open
export const BOUNCE = 0.42; // how much of a lamp's light also comes back off floors and walls
const BRIGHTEST = 0.35; // how far past its painted colour the light can push something
export const FROM_THE_SIDE = 0.6; // what a flat picture of a person keeps of light from beside or above
const SOFTEST = 0.8; // metres to either side, that the shadow of an edge gets soft at most. Softer looks no different, and takes longer
const FAINT = 0.005; // light weaker than this shows on nothing: it is about one of the 256 steps of a colour
const TRIM = 0.25; // metres; beams and shelves smaller than this do not block light
const HIGH = 100; // metres; past the top and bottom of any room
export const OFF_A_SOLID = 0.04; // metres; the same for whether something is in its light
const SPOT = new Float64Array(8);
export const CLOTH = 2; // as `round`, for a curtain in a cinematic room
const LOW = 1.6; // metres; light that comes off a floor or a wall goes round a panel lower than this, such as the lid of a crate
export const THROUGH = 0.12; // of the light on it, what gets through a curtain or deep into its folds
export const OFF_THE_WALL = 0.01; // metres; a point on a wall is judged from just in front of it

/** Every lamp in the room now: fixed lights, lit things and flashes. art is only for a cinematic room, where light starts at the bulb. */
export function lampsIn(stage, art) {
  const { room, things, flashes } = stage;
  const fromThings = [...things.values()]
    .filter((thing) => thing.light && isShown(thing) && thing.held === null)
    .map((thing) => ({
      color: thing.color,
      ...thing.light,
      at: [thing.at[0], thing.at[1] + (thing.light.up ?? thing.size[1] / 2), thing.at[2]],
      on: thing,
    }));
  const dawns = dawning(stage);
  if (dawns) for (const lamp of fromThings) lamp.strength = (lamp.strength ?? 1) * dawns(lamp.on);
  const walls = room.cinematic ? wallsOf(room, solidParts) : (room.walls ?? []).filter((wall) => !wall.glow).flatMap((wall) => solidParts(wall));
  const panels = [];
  for (const thing of things.values()) if (thing.shape === 'panel' && isShown(thing) && !thing.glow && !thing.soft) panels.push(panelPart(thing));
  const insides = insidesOf(things);
  const lamps = [...(room.lights ?? []), ...(dawns ? fromThings.filter(({ strength }) => strength > 0) : fromThings), ...flashes];
  return (room.cinematic ? realLamps(lamps, stage, art, solidParts) : lamps).map((lamp, i) => lampFrom(lamp, stage, { walls, panels, insides }, art, i));
}

const WAYS = { down: [0, -1, 0], up: [0, 1, 0] };
export const AIMS = [...Object.keys(WAYS), 'front']; // what a lamp can be aimed at by a word: "front" is the way it faces

/** Which way a lamp at a place shines, and how far away what it is aimed at is, if that is a place or a thing. */
export function towardOf(aim, at, on, stage) {
  if (WAYS[aim]) return { toward: WAYS[aim], far: null };
  if (aim === 'front') {
    const yaw = ((on?.yaw ?? 0) * Math.PI) / 180;
    return { toward: [-Math.sin(yaw), 0, -Math.cos(yaw)], far: null };
  }
  const along = on?.beyond && Array.isArray(aim) ? keptBy(stage) : null; // a lamp that comes along goes on lighting the same thing
  const line = stage.place(aim).map((value, i) => value + (along?.[i] ?? 0) - at[i]);
  const far = Math.hypot(...line) || 1;
  return { toward: line.map((value) => value / far), far };
}

function lampFrom({ at, reach, color: paint, strength = 1, tint = parts(paint).map((value) => value * strength), aim, spread = 60, bounce = BOUNCE, shadows = false, within, on = null, near = 0, closest = 0, wide = 0, strip = null, soft = false, squarely, evenly, toward: way = null, from = on }, stage, blocking, art, number) {
  const [x, y, z] = at;
  const toward = way ?? (aim ? towardOf(aim, at, on, stage).toward : null);
  const level = near ? (near * closest) ** 2 + (wide / 2) ** 2 : 0;
  const half = squarely ? Math.acos(squarely[1]) : (spread * Math.PI) / 360;
  const full = near ? near * near + level : 0;
  const long = strip ? Math.hypot(...strip) : 0;
  const area = evenly ? areaOf(evenly, at, toward, half, stage, art, number) : null;
  const shows = area ? area.shows : full ? showsTo(reach, full, level, Math.max(...tint) * (1 + bounce)) : reach;
  return {
    x,
    y,
    z,
    reach,
    tint,
    toward,
    towardX: toward ? toward[0] : 0,
    towardY: toward ? toward[1] : 0,
    towardZ: toward ? toward[2] : 0,
    half,
    bounce,
    shadows,
    view: null, // what it sees, once its shadows are worked out
    on, // the thing it hangs on, if there is one
    area, // the paintings it lights evenly, if it does
    soft, // whether it is light that comes off a surface: from a wide patch, so it reaches round things
    strip, // for a long lamp, the way from its middle to its end
    long,
    // Real light gets weaker with the square of how far it has come. This keeps it
    // as strong as it was set where the lamp is aimed: full / (square + level). 0 is for no such thing.
    level,
    full,
    shows, // how far anyone would see it: its reach, or less for light that fades as real light does
    inner: squarely?.[0] ?? Math.cos(half * 0.35), // full strength inside this
    outer: squarely?.[1] ?? Math.cos(half), // nothing outside this
    row: 0, // where its numbers are in a LampTable
    outside: outsideOf(blocking.insides, { at, strength: soft ? Math.max(...tint) : strength, on: from }), // what hardly any of its light gets into, such as a car
    walls: inTheWay(blocking, within, number, x, y, z, shows + long, soft, soft ? Math.min(wide / 2, SOFTEST) : 0),
  };
}

/**
 * The walls and panels within reach of a lamp, as it has them. In a cinematic
 * room, where the walls stay the same list, those of a lamp that has not changed
 * since the picture before are not worked out again.
 */
const standing = new WeakMap(); // by the walls of a room, for each lamp
function inTheWay({ walls, panels }, within, number, x, y, z, far, soft, broad) {
  const near = (parts) => parts.filter((wall) => isNear(wall, x, z, far) && !(soft && wall.low)).map((wall) => seenBy(wall, x, y, z, broad));
  if (!standing.has(walls)) standing.set(walls, []);
  const known = standing.get(walls);
  let last = known[number];
  if (!last || last.x !== x || last.y !== y || last.z !== z || last.far !== far || last.soft !== soft || last.broad !== broad) last = known[number] = { x, y, z, far, soft, broad, walls: near(walls) };
  return [...last.walls, ...near(panels), ...(within ? near(sidesOf(within)) : [])];
}

/** How far away light that fades with the square of the distance is still seen, to 0.1 m. */
function showsTo(reach, full, level, most) {
  let [near, far] = [0, reach];
  while (far - near > 0.1) {
    const middle = (near + far) / 2;
    const squared = middle * middle;
    const left = 1 - squared / (reach * reach);
    if ((most * left * left * full) / (squared + level) > FAINT) near = middle;
    else far = middle;
  }
  return far;
}

/** Each colour of a paint, from 0 to 1. */
export const parts = (paint) => [0, 8, 16].map((shift) => ((color(paint) >> shift) & 255) / 255);

/**
 * How much of a lamp's light reaches a point, from 0 to 1. [nx, ny, nz] is the
 * way the surface there faces. `upright` is for flat pictures of round things,
 * which catch some light from every side. `round` is for models: light that
 * comes back off the room also reaches a little way round to their far side.
 * With CLOTH it hardly does, so the folds of a curtain stay deep.
 * `self` is the number of the flat thing the point is on, for shadows.
 */
export function reaching(lamp, x, y, z, nx, ny, nz, upright, walls = lamp.walls, round = false, self = 0) {
  SPOT[0] = x;
  SPOT[1] = y;
  SPOT[2] = z;
  SPOT[3] = nx;
  SPOT[4] = ny;
  SPOT[5] = nz;
  reachingSpot(lamp, SPOT, upright, walls, lamp.view, round, self);
  return SPOT[6] && SPOT[6] * leftInside(lamp.outside, SPOT);
}

/**
 * The same for a spot, which is [x, y, z, nx, ny, nz, the answer, and what of
 * the lamp shows]. It does not know of the insides of things: see leftInside().
 * That last number is left as it is where nothing is in the way.
 * It becomes 0 in a shadow, NaN at the edge of one and -1 behind a wall. Every
 * pixel asks this of many lamps. Handing over numbers one by one would leave a
 * lot to clean up after each picture.
 */
export function reachingSpot(lamp, spot, upright, walls, view, round, self) {
  spot[6] = 0;
  const x = spot[0];
  const y = spot[1];
  const z = spot[2];
  const nx = spot[3];
  const ny = spot[4];
  const nz = spot[5];
  let dx = lamp.x - x;
  let dy = lamp.y - y;
  let dz = lamp.z - z;
  const { toward, strip } = lamp;
  if (strip) {
    // The part of a strip that is nearest.
    const share = Math.max(-1, Math.min(1, -(dx * strip[0] + dy * strip[1] + dz * strip[2]) / (lamp.long * lamp.long)));
    dx += strip[0] * share;
    dy += strip[1] * share;
    dz += strip[2] * share;
  }
  const squared = dx * dx + dy * dy + dz * dz;
  if (squared >= lamp.shows * lamp.shows) return;
  const far = squared / (lamp.reach * lamp.reach);
  const before = dx * nx + dy * ny + dz * nz;
  if (before <= 0 && !upright && !round) return; // the lamp is behind this surface
  const distance = Math.sqrt(squared) || 0.001;
  const facing = before / distance;
  const wide = upright ? 0.75 : round === CLOTH ? THROUGH + (1 - THROUGH) * Math.max(0, facing) : round ? 0.64 + 0.36 * facing : 0.5 + 0.5 * facing;
  let straight = lamp.area ? onArea(lamp.area, dx, dy, dz, distance, facing, upright) : lamp.soft ? wide : upright ? FROM_THE_SIDE + (1 - FROM_THE_SIDE) * facing : Math.max(0, facing);
  if (toward && !lamp.area) {
    const along = -(dx * toward[0] + dy * toward[1] + dz * toward[2]) / distance;
    straight *= smooth((along - lamp.outer) / (lamp.inner - lamp.outer));
  }
  if (straight > 0 && view) {
    const share = view.shows(spot, OFF_A_SOLID, self);
    straight *= share;
    spot[7] = share > 0 && share < 1 ? NaN : share;
  }
  if (straight === 0 && lamp.bounce === 0) return;
  const bounced = lamp.bounce * wide;
  const fromX = x + nx * OFF_THE_WALL;
  const fromZ = z + nz * OFF_THE_WALL;
  let hidden = 0;
  for (let i = 0; i < walls.length; i++) {
    if (lamp.soft ? (hidden += hides(walls[i], fromX, y, fromZ)) >= 1 : blocks(walls[i], fromX, y, fromZ)) {
      spot[7] = -1;
      return;
    }
  }
  const fades = far < 1 ? (1 - far) * (1 - far) : 0;
  spot[6] = lamp.area ? straight + fades * bounced : fades * (straight + bounced);
  if (hidden > 0) spot[6] *= 1 - smooth(hidden);
  if (lamp.full) spot[6] *= lamp.full / (squared + lamp.level);
}

/** How much of a lamp glints off a polished surface into the eye, from 0 to 1. The spot is [x, y, z] and the way it faces. */
export function gleam(lamp, spot, eye) {
  const x = spot[0];
  const y = spot[1];
  const z = spot[2];
  const nx = spot[3];
  const ny = spot[4];
  const nz = spot[5];
  const lx = lamp.x - x;
  const ly = lamp.y - y;
  const lz = lamp.z - z;
  const toLamp = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
  const { toward } = lamp;
  // A spotlight only shows in what its beam falls on.
  if (toward && -(lx * toward[0] + ly * toward[1] + lz * toward[2]) < toLamp * lamp.outer) return 0;
  const vx = eye[0] - x;
  const vy = eye[1] - y;
  const vz = eye[2] - z;
  const toEye = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
  // A glint is brightest where the surface faces halfway between the two.
  const hx = lx / toLamp + vx / toEye;
  const hy = ly / toLamp + vy / toEye;
  const hz = lz / toLamp + vz / toEye;
  const along = (hx * nx + hy * ny + hz * nz) / (Math.sqrt(hx * hx + hy * hy + hz * hz) || 1);
  if (along <= 0) return 0;
  // To the power of 14. Higher would make the glints smaller.
  const twice = along * along;
  const four = twice * twice;
  return four * four * four * twice;
}

/** The lamps that can reach into a box, from corner low to corner high, each with the walls that may block it. */
export const lampsReaching = (lamps, low, high) => stillReaching(lamps.map((lamp) => ({ lamp, walls: lamp.walls })), low, high);

/** The same for a smaller box inside one that has been looked at: only what was found there can matter. */
export function stillReaching(candidates, low, high) {
  const found = [];
  for (const { lamp, walls: before } of candidates) {
    const east = Math.max(low[0] - lamp.x, 0, lamp.x - high[0]);
    const up = Math.max(low[1] - lamp.y, 0, lamp.y - high[1]);
    const north = Math.max(low[2] - lamp.z, 0, lamp.z - high[2]);
    if (east * east + up * up + north * north >= (lamp.shows + lamp.long) ** 2) continue;
    if (lamp.toward && lamp.bounce === 0 && !inBeam(lamp, low, high)) continue;
    const walls = [];
    let reaches = true;
    for (const wall of before) {
      const shade = shades(wall, low, high);
      if (shade === 'all') reaches = false;
      if (shade === 'some') walls.push(wall);
      if (!reaches) break;
    }
    if (reaches) found.push({ lamp, walls });
  }
  return found;
}

/** Could a spotlight's beam touch a box? Only a ball round the box is tried, so a near miss may pass. */
function inBeam({ x, y, z, toward, half: beam, area, long }, low, high) {
  const half = area ? area.half : beam;
  const middle = low.map((value, i) => (value + high[i]) / 2);
  const radius = Math.hypot(...high.map((value, i) => value - middle[i])) + long; // light leaves a strip all along it
  const line = [middle[0] - x, middle[1] - y, middle[2] - z];
  const far = Math.hypot(...line);
  if (far <= radius) return true;
  const along = (line[0] * toward[0] + line[1] * toward[1] + line[2] * toward[2]) / far;
  return Math.acos(Math.max(-1, Math.min(1, along))) < half + Math.asin(radius / far);
}

export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** What to multiply light by so bright spots level off instead of bleaching. */
export function eased(r, g, b) {
  const bright = Math.max(r, g, b);
  if (bright <= 1) return 1;
  return (1 + BRIGHTEST * (1 - Math.exp((1 - bright) / BRIGHTEST))) / bright;
}

/** The light on a point: what to multiply each colour of its paint by. */
export function lightAt([x, y, z], ambient, lamps, normal) {
  const [nx, ny, nz] = normal ?? [0, 0, 0];
  const total = parts(ambient ?? '#ffffff');
  for (const lamp of lamps) {
    const amount = reaching(lamp, x, y, z, nx, ny, nz, !normal);
    lamp.tint.forEach((value, i) => (total[i] += value * amount));
  }
  const ease = eased(...total);
  return total.map((value) => value * ease);
}

/** The solid parts of a wall: between its doorways, and above them. Those smaller than `least` metres do not count. */
function solidParts({ from, to, height, base = 0, doorways = [] }, least = TRIM) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [east, north] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const part = (start, end, bottom, top) => ({ x: from[0], z: from[1], east, north, start, end, bottom, top });
  const parts = [];
  let done = 0;
  for (const { along, width, height: open } of [...doorways].sort((a, b) => a.along - b.along)) {
    parts.push(part(done, along - width / 2, base, base + height));
    parts.push(part(along - width / 2, along + width / 2, base + open, base + height));
    done = along + width / 2;
  }
  parts.push(part(done, length, base, base + height));
  return parts.filter(({ start, end, bottom, top }) => end - start > least && top - bottom > least);
}

/** Walls that only one lamp has, round the area that its light stays within. */
function sidesOf([west, south, east, north]) {
  const side = (from, to) => solidParts({ from, to, height: HIGH * 2, base: -HIGH });
  return [side([west, south], [east, south]), side([west, north], [east, north]), side([west, south], [west, north]), side([east, south], [east, north])].flat();
}

/** A door, curtain or screen. A door blocks light from wherever it has swung to. */
function panelPart(thing) {
  const { at: [x, y, z], size: [width, height], yaw, open, swing } = thing;
  const shut = (yaw * Math.PI) / 180;
  const angle = shut - (open * swing * Math.PI) / 180;
  const [start, end] = thing.gathers ? coveredBy(thing) : [0, width];
  return {
    x: x - (Math.cos(shut) * width) / 2, // the hinge, on its left
    z: z + (Math.sin(shut) * width) / 2,
    east: Math.cos(angle),
    north: -Math.sin(angle),
    start,
    end,
    bottom: y,
    top: y + height,
    open: START | END | TOP,
    low: height < LOW,
  };
}

/** Is any of this part of a wall within reach of a lamp? */
function isNear({ x, z, east, north, start, end }, lampX, lampZ, reach) {
  const along = Math.min(end, Math.max(start, (lampX - x) * east + (lampZ - z) * north));
  return Math.hypot(x + east * along - lampX, z + north * along - lampZ) < reach;
}

/**
 * A part of a wall as one lamp has it: how to tell how far to the lamp's side of
 * it a point is, and how far that is for the lamp. Working that out beforehand
 * matters, because every pixel asks it of many walls.
 */
function seenBy({ x, z, east, north, start, end, bottom, top, open }, lampX, lampY, lampZ, broad) {
  const side = east * (lampZ - z) - north * (lampX - x);
  const way = side > 0 ? 1 : -1;
  return {
    toX: -north * way,
    toZ: east * way,
    off: (north * x - east * z) * way,
    lamp: side * way,
    on: way > 0 ? Number.MIN_VALUE : 0, // a point this far to the lamp's side, or further, has nothing in its way
    east,
    north,
    along: x * east + z * north, // where along its line the wall is measured from
    ofLamp: lampX * east + lampZ * north, // and where along it the lamp is
    lampY,
    start,
    end,
    bottom,
    top,
    // How soft the shadow of each edge is, for a lamp this broad. An edge that nothing shines past is not.
    softStart: open & START ? broad : 0,
    softEnd: open & END ? broad : 0,
    softBottom: open & BOTTOM ? broad : 0,
    softTop: open & TOP ? broad : 0,
    row: 0, // where its numbers are in a LampTable
  };
}

/** Metres to the lamp's side of a wall, or to the far side when negative. */
const sideOf = (wall, x, z) => wall.toX * x + wall.toZ * z + wall.off;

/** Is a wall in the way between the lamp and a point, which is OFF_THE_WALL in front of a surface? */
function blocks(wall, x, y, z) {
  const ofPoint = wall.toX * x + wall.toZ * z + wall.off;
  if (ofPoint >= wall.on) return false;
  const share = ofPoint / (ofPoint - wall.lamp); // of the way from the point to the lamp
  const ownAlong = x * wall.east + z * wall.north;
  const along = ownAlong + (wall.ofLamp - ownAlong) * share - wall.along;
  if (along < wall.start || along > wall.end) return false;
  const up = y + (wall.lampY - y) * share;
  return up >= wall.bottom && up <= wall.top;
}

/**
 * How much of a broad lamp a wall hides from a point, from 0 to 1. Behind the
 * edge of a doorway that is only a part of it, and the more so the further the
 * point is from the wall. Two walls that meet there hide all of it together.
 */
function hides(wall, x, y, z) {
  const ofPoint = wall.toX * x + wall.toZ * z + wall.off;
  if (ofPoint >= wall.on) return 0;
  const share = ofPoint / (ofPoint - wall.lamp);
  const ownAlong = x * wall.east + z * wall.north;
  const along = ownAlong + (wall.ofLamp - ownAlong) * share - wall.along;
  const aside = past(along - wall.start, wall.softStart * share) - past(along - wall.end, wall.softEnd * share);
  if (aside <= 0) return 0;
  const up = y + (wall.lampY - y) * share;
  return aside * Math.max(0, past(up - wall.bottom, wall.softBottom * share) - past(up - wall.top, wall.softTop * share));
}

/** How far past an edge something is, from 0 to 1, if the edge is this soft to both sides. */
export const past = (metres, soft) => (metres >= soft ? 1 : metres <= -soft ? 0 : 0.5 + metres / (2 * soft));

/** Does a wall keep a lamp's light from "all", "some" or "none" of a box? */
function shades(wall, low, high) {
  const { toX, toZ, off, east, north, lampY, start, end, bottom, top, softStart, softEnd, softBottom, softTop } = wall;
  // Most walls have the lamp and the whole box on one side. Rule those out first.
  if ((toX > 0 ? low[0] : high[0]) * toX + (toZ > 0 ? low[2] : high[2]) * toZ + off > -2 * OFF_THE_WALL) return 'none';
  let [left, right, under, over] = [0, 0, 0, 0]; // corners whose light passes the wall on that side
  let [same, through] = [0, 0];
  for (let corner = 0; corner < 8; corner++) {
    const x = corner & 1 ? low[0] : high[0];
    const y = corner & 2 ? low[1] : high[1];
    const z = corner & 4 ? low[2] : high[2];
    const ofPoint = sideOf(wall, x, z);
    // On the wall itself is no obstacle: a surface facing away gets no light anyway.
    if (ofPoint > -2 * OFF_THE_WALL) {
      same++;
      continue;
    }
    const share = ofPoint / (ofPoint - wall.lamp);
    const ownAlong = x * east + z * north;
    const along = ownAlong + (wall.ofLamp - ownAlong) * share - wall.along;
    const up = y + (lampY - y) * share;
    if (along < start - softStart * share) left++;
    if (along > end + softEnd * share) right++;
    if (up < bottom - softBottom * share) under++;
    if (up > top + softTop * share) over++;
    if (along >= start + softStart * share && along <= end - softEnd * share && up >= bottom + softBottom * share && up <= top - softTop * share) through++;
  }
  if (through === 8) return 'all';
  return same === 8 || left === 8 || right === 8 || under === 8 || over === 8 ? 'none' : 'some';
}
