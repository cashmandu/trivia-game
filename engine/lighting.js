// Where light comes from and how much of it reaches a point. Light fades
// smoothly, spots have a soft edge, and walls and shut doors stop it.

import { color } from './surface.js';

export const SWING = 88; // degrees a door turns to be fully open
export const BOUNCE = 0.42; // how much of a lamp's light also comes back off floors and walls
const BRIGHTEST = 0.35; // how far past its painted colour the light can push something
const FROM_THE_SIDE = 0.6; // what a flat picture of a person keeps of light from beside or above
const GLOSS = 14; // higher makes the glints on polished things smaller
const TRIM = 0.25; // metres; beams and shelves smaller than this do not block light
const OFF_THE_WALL = 0.01; // metres; a point on a wall is judged from just in front of it

/** Every lamp in the room now: fixed lights, lit things and flashes. */
export function lampsIn(stage) {
  const { room, things, flashes } = stage;
  const fromThings = [...things.values()]
    .filter((thing) => thing.light && thing.visible && thing.held === null)
    .map((thing) => ({
      color: thing.color,
      ...thing.light,
      at: [thing.at[0], thing.at[1] + (thing.light.up ?? thing.size[1] / 2), thing.at[2]],
    }));
  const blocking = (room.walls ?? []).filter((wall) => !wall.glow).flatMap(solidParts);
  for (const thing of things.values()) if (thing.shape === 'panel' && thing.visible && !thing.glow) blocking.push(panelPart(thing));
  return [...(room.lights ?? []), ...fromThings, ...flashes].map((lamp) => lampFrom(lamp, stage, blocking));
}

function lampFrom({ at, reach, color: paint, strength = 1, aim, spread = 60 }, stage, blocking) {
  const [x, y, z] = at;
  let toward = null;
  if (aim) {
    const line = stage.place(aim).map((value, i) => value - at[i]);
    const length = Math.hypot(...line) || 1;
    toward = line.map((value) => value / length);
  }
  const half = (spread * Math.PI) / 360;
  return {
    x,
    y,
    z,
    reach,
    tint: parts(paint).map((value) => value * strength),
    toward,
    inner: Math.cos(half * 0.35), // full strength inside this
    outer: Math.cos(half), // nothing outside this
    walls: blocking.filter((wall) => isNear(wall, x, z, reach)),
  };
}

/** Each colour of a paint, from 0 to 1. */
export const parts = (paint) => [0, 8, 16].map((shift) => ((color(paint) >> shift) & 255) / 255);

/**
 * How much of a lamp's light reaches a point, from 0 to 1. [nx, ny, nz] is the
 * way the surface there faces. `upright` is for flat pictures of round things,
 * which catch some light from every side. `round` is for models: light that
 * comes back off the room also reaches a little way round to their far side.
 */
export function reaching(lamp, x, y, z, nx, ny, nz, upright, walls = lamp.walls, round = false) {
  const dx = lamp.x - x;
  const dy = lamp.y - y;
  const dz = lamp.z - z;
  const squared = dx * dx + dy * dy + dz * dz;
  const far = squared / (lamp.reach * lamp.reach);
  if (far >= 1) return 0;
  const distance = Math.sqrt(squared) || 0.001;
  const facing = (dx * nx + dy * ny + dz * nz) / distance;
  if (facing <= 0 && !upright && !round) return 0; // the lamp is behind this surface
  let straight = upright ? FROM_THE_SIDE + (1 - FROM_THE_SIDE) * facing : Math.max(0, facing);
  if (lamp.toward) {
    const along = -(dx * lamp.toward[0] + dy * lamp.toward[1] + dz * lamp.toward[2]) / distance;
    straight *= smooth((along - lamp.outer) / (lamp.inner - lamp.outer));
  }
  const bounced = BOUNCE * (upright ? 0.75 : round ? 0.64 + 0.36 * facing : 0.5 + 0.5 * facing);
  const fromX = x + nx * OFF_THE_WALL;
  const fromZ = z + nz * OFF_THE_WALL;
  for (let i = 0; i < walls.length; i++) if (blocks(walls[i], lamp, fromX, y, fromZ)) return 0;
  return (1 - far) * (1 - far) * (straight + bounced);
}

/** How much of a lamp glints off a polished surface into the eye, from 0 to 1. */
export function gleam(lamp, x, y, z, nx, ny, nz, eye) {
  const [lx, ly, lz] = [lamp.x - x, lamp.y - y, lamp.z - z];
  const [vx, vy, vz] = [eye[0] - x, eye[1] - y, eye[2] - z];
  const toLamp = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
  const toEye = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
  // A glint is brightest where the surface faces halfway between the two.
  const [hx, hy, hz] = [lx / toLamp + vx / toEye, ly / toLamp + vy / toEye, lz / toLamp + vz / toEye];
  const along = (hx * nx + hy * ny + hz * nz) / (Math.sqrt(hx * hx + hy * hy + hz * hz) || 1);
  return along > 0 ? along ** GLOSS : 0;
}

/** The lamps that can reach into a box, from corner low to corner high, each with the walls that may block it. */
export function lampsReaching(lamps, low, high) {
  const found = [];
  for (const lamp of lamps) {
    const gaps = [lamp.x, lamp.y, lamp.z].map((value, i) => Math.max(low[i] - value, 0, value - high[i]));
    if (Math.hypot(...gaps) >= lamp.reach) continue;
    const walls = [];
    let reaches = true;
    for (const wall of lamp.walls) {
      const shade = shades(wall, lamp, low, high);
      if (shade === 'all') reaches = false;
      if (shade === 'some') walls.push(wall);
      if (!reaches) break;
    }
    if (reaches) found.push({ lamp, walls });
  }
  return found;
}

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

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

/** The solid parts of a wall: between its doorways, and above them. */
function solidParts({ from, to, height, base = 0, doorways = [] }) {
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
  return parts.filter(({ start, end, bottom, top }) => end - start > TRIM && top - bottom > TRIM);
}

/** A door, curtain or screen. A door blocks light from wherever it has swung to. */
function panelPart({ at: [x, y, z], size: [width, height], yaw, open }) {
  const shut = (yaw * Math.PI) / 180;
  const angle = shut - (open * SWING * Math.PI) / 180;
  return {
    x: x - (Math.cos(shut) * width) / 2, // the hinge, on its left
    z: z + (Math.sin(shut) * width) / 2,
    east: Math.cos(angle),
    north: -Math.sin(angle),
    start: 0,
    end: width,
    bottom: y,
    top: y + height,
  };
}

/** Is any of this part of a wall within reach of a lamp? */
function isNear({ x, z, east, north, start, end }, lampX, lampZ, reach) {
  const along = Math.min(end, Math.max(start, (lampX - x) * east + (lampZ - z) * north));
  return Math.hypot(x + east * along - lampX, z + north * along - lampZ) < reach;
}

/** Metres to one side of the wall, or the other side when negative. */
const sideOf = (wall, x, z) => wall.east * (z - wall.z) - wall.north * (x - wall.x);

/** Is it in the way between the lamp and a point? */
function blocks(wall, lamp, x, y, z) {
  const ofLamp = sideOf(wall, lamp.x, lamp.z);
  const ofPoint = sideOf(wall, x, z);
  if (ofLamp > 0 === ofPoint > 0) return false;
  const share = ofPoint / (ofPoint - ofLamp); // of the way from the point to the lamp
  const along = (x + (lamp.x - x) * share - wall.x) * wall.east + (z + (lamp.z - z) * share - wall.z) * wall.north;
  if (along < wall.start || along > wall.end) return false;
  const up = y + (lamp.y - y) * share;
  return up >= wall.bottom && up <= wall.top;
}

/** Does a wall keep a lamp's light from "all", "some" or "none" of a box? */
function shades(wall, lamp, low, high) {
  const ofLamp = sideOf(wall, lamp.x, lamp.z);
  // Most walls have the lamp and the whole box on one side. Rule those out first.
  const corners = [sideOf(wall, low[0], low[2]), sideOf(wall, low[0], high[2]), sideOf(wall, high[0], low[2]), sideOf(wall, high[0], high[2])];
  if (ofLamp > 0 ? Math.min(...corners) > -2 * OFF_THE_WALL : Math.max(...corners) < 2 * OFF_THE_WALL) return 'none';
  const past = [0, 0, 0, 0]; // corners whose light passes left, right, under and over the wall
  let [same, through] = [0, 0];
  for (let corner = 0; corner < 8; corner++) {
    const x = corner & 1 ? low[0] : high[0];
    const y = corner & 2 ? low[1] : high[1];
    const z = corner & 4 ? low[2] : high[2];
    const ofPoint = sideOf(wall, x, z);
    // On the wall itself is no obstacle: a surface facing away gets no light anyway.
    if (ofLamp > 0 === ofPoint > 0 || Math.abs(ofPoint) < 2 * OFF_THE_WALL) {
      same++;
      continue;
    }
    const share = ofPoint / (ofPoint - ofLamp);
    const along = (x + (lamp.x - x) * share - wall.x) * wall.east + (z + (lamp.z - z) * share - wall.z) * wall.north;
    const up = y + (lamp.y - y) * share;
    const misses = [along < wall.start, along > wall.end, up < wall.bottom, up > wall.top];
    misses.forEach((miss, i) => (past[i] += miss));
    if (!misses.includes(true)) through++;
  }
  if (through === 8) return 'all';
  return same === 8 || past.includes(8) ? 'none' : 'some';
}
