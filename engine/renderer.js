// Draws a Stage onto a Surface. Shapes are filled one pixel at a time with a
// depth check, then lit in steps, so every pixel ends up one solid colour.

import { Surface, CLEAR, color, pack, mix } from './surface.js';
import { drawText, textWidth } from './font.js';
import { toView, project, toRadians } from './camera.js';
import { drawLens } from './lens.js';
import { artFor, lookOf } from './looks.js';
import { shrunk } from './shrink.js';
import { covering } from './covering.js';
import { inShadow, rimOf, shadowOf } from './shading.js';

const LIGHT_STEP = 1.22; // each band of light is this many times brighter than the last
const SHADOW = LIGHT_STEP ** -3; // a shadow is three bands darker
const RIM = 0.55; // how much of the lamp's own colour a rim adds
const NO_RIM = [0, 0, 0];
const SMALLEST_LABELLED = 24; // pixels tall
const SMALLEST_PIECE = 3; // pixels tall; smaller loose bits are plain dots
const FACING = { south: 0, west: 90, north: 180, east: -90 };

export const facingDegrees = (facing = 'south') => (typeof facing === 'number' ? facing : FACING[facing]);

export class Renderer {
  constructor(width, height) {
    this.surface = new Surface(width, height);
    this.depth = new Float32Array(width * height);
    this.glow = new Uint8Array(width * height);
    this.ground = new Uint8Array(width * height); // floors and the tops of boxes
    this.owner = new Uint16Array(width * height); // which thing, counted from 1
  }

  /** standIns: draw name labels on things that have no art yet. */
  draw(stage, art, { standIns = true } = {}) {
    const { surface } = this;
    const { room } = stage;
    this.view = stage.camera.view(surface.width, surface.height);
    surface.fill(room.sky ?? '#000000');
    this.depth.fill(0);
    this.glow.fill(0);
    this.ground.fill(0);
    this.owner.fill(0);
    this.drawing = 0;

    const pictureOn = (part) => art.get(part.art)?.frame(stage.time);
    for (const floor of room.floors ?? []) this.flat(floor, floor.height ?? 0, pictureOn(floor), true);
    for (const ceiling of room.ceilings ?? []) this.flat(ceiling, ceiling.height, pictureOn(ceiling));
    for (const wall of room.walls ?? []) this.wall(wall, pictureOn(wall));
    const visible = [...stage.things.values()].filter((thing) => thing.visible);
    const held = visible.filter((thing) => thing.held !== null);
    const inRoom = visible.filter((thing) => thing.held === null);
    inRoom.forEach((thing, i) => {
      this.drawing = i + 1;
      this.thing(thing, artFor(thing, art), stage, (side) => sideOf(thing, side, art)?.frame(stage.time, thing));
    });
    const lamps = [...(room.lights ?? []), ...stage.flashes];
    const shadows = inRoom.map((thing) => shadowOf(thing, artFor(thing, art).picture?.frame(stage.time, thing), lamps)).filter(Boolean);
    const rims = inRoom.map((thing) => rimOf(thing, stage.camera, this.view.focal, lamps));
    this.light(room, lamps, shadows, rims);
    this.drawing = 0;
    for (const sign of room.signs ?? []) this.sign(sign);
    for (const bit of stage.bits) this.bit(bit, art.get(bit.art));
    if (standIns) this.labels(inRoom.filter((thing) => !artFor(thing, art).picture && !hasSides(thing, art)), stage.camera);
    for (const thing of held) this.held(thing, artFor(thing, art).picture, stage, standIns);
    drawLens(surface, stage.lens, (style) => art.get(stage.lens.pictures[style])?.frame(stage.time));
    return surface;
  }

  /** Something held up to the lens: copied on pixel for pixel, lit by the room. */
  held(thing, art, stage, standIns) {
    const { surface, view } = this;
    const source = art ? art.frame(stage.time, thing) : heldStandIn(thing, view.focal, standIns);
    // Light a copy: an image file hands out the same picture every frame.
    const picture = new Surface(source.width, source.height);
    const tint = thing.glow ? [1, 1, 1] : lightAt(view.eye, stage);
    picture.pixels = source.pixels.map((paint) => (paint === CLEAR ? CLEAR : shaded(paint, tint)));
    const top = surface.height - Math.round(picture.height * thing.held);
    surface.copy(picture, Math.round((surface.width - picture.width) / 2), top);
  }

  flat({ area: [x1, z1, x2, z2], color: base, tiles, repeat, glow }, height, image, ground = false) {
    const corners = [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
    if (image) {
      // Seen from above with north up, starting in the north-west corner.
      const { focal, eye } = this.view;
      const paint = covering(image, { covers: [x2 - x1, z2 - z1], repeat, away: Math.abs(eye[1] - height), focal });
      return this.shape(corners.map(([x, z]) => ({ at: [x, height, z], u: x - x1, v: z2 - z })), paint, glow, ground);
    }
    const paint = tiles ? tiled(base, tiles) : solid(base);
    this.shape(corners.map(([x, z]) => ({ at: [x, height, z], u: x, v: z })), paint, glow, ground);
  }

  wall({ from, to, height, base = 0, color: main, trim, doorways = [], repeat, glow }, image) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const top = base + height;
    let paint = trim ? skirted(main, trim, base) : solid(main);
    if (image) {
      const { focal, eye } = this.view;
      const away = Math.abs((to[0] - from[0]) * (eye[2] - from[1]) - (to[1] - from[1]) * (eye[0] - from[0])) / length;
      // Rows of copies sit on the floor, so a skirting board lands at the bottom.
      const start = repeat ? Math.ceil(height / repeat[1] - 0.001) * repeat[1] - height : 0;
      const cover = covering(image, { covers: [length, height + start], repeat, away, focal });
      paint = (along, y, forward) => cover(along, top - y + start, forward);
    }
    const piece = (start, end, bottom, upTo) => {
      if (end <= start || upTo <= bottom) return;
      const corner = (along, y) => ({
        at: [from[0] + ((to[0] - from[0]) * along) / length, y, from[1] + ((to[1] - from[1]) * along) / length],
        u: along,
        v: y,
      });
      this.shape([corner(start, bottom), corner(end, bottom), corner(end, upTo), corner(start, upTo)], paint, glow);
    };
    let done = 0;
    for (const gap of [...doorways].sort((a, b) => a.along - b.along)) {
      piece(done, gap.along - gap.width / 2, base, top);
      piece(gap.along - gap.width / 2, gap.along + gap.width / 2, base + gap.height, top);
      done = gap.along + gap.width / 2;
    }
    piece(done, length, base, top);
  }

  /** sidePicture(name) gives the picture for one side of a box, if it has one. */
  thing(thing, { picture: art, mirrored }, stage, sidePicture) {
    const [width, height, deep = 0] = thing.size;
    const [, , ahead] = toView(this.view, place(thing, [0, height / 2, 0], stage.camera));
    const perMetre = this.view.focal / Math.max(ahead, this.view.near);
    const paint = art ? picture(shrunk(art.frame(stage.time, thing), height * perMetre), mirrored) : standIn(thing);
    const face = (points, side, shade = 1) => {
      const own = side && sidePicture(side);
      const tall = side === 'top' || side === 'bottom' ? deep : height;
      const covered = own ? picture(shrunk(own, tall * perMetre)) : paint;
      this.shape(
        points.map(([x, y, z, u, v]) => ({ at: place(thing, [x, y, z], stage.camera), u, v })),
        shade === 1 ? covered : darker(covered, shade),
        thing.glow,
        side === 'top',
      );
    };
    const w = width / 2;
    const d = deep / 2;
    const front = [[-w, 0, -d, 0, 1], [w, 0, -d, 1, 1], [w, height, -d, 1, 0], [-w, height, -d, 0, 0]];
    if (thing.shape !== 'box') return face(front);
    face(front, 'front');
    face([[w, 0, d, 0, 1], [-w, 0, d, 1, 1], [-w, height, d, 1, 0], [w, height, d, 0, 0]], 'back');
    face([[w, 0, -d, 0, 1], [w, 0, d, 1, 1], [w, height, d, 1, 0], [w, height, -d, 0, 0]], 'right', 0.8);
    face([[-w, 0, d, 0, 1], [-w, 0, -d, 1, 1], [-w, height, -d, 1, 0], [-w, height, d, 0, 0]], 'left', 0.8);
    face([[-w, height, -d, 0, 1], [w, height, -d, 1, 1], [w, height, d, 1, 0], [-w, height, d, 0, 0]], 'top', 1.15);
    face([[-w, 0, -d, 0, 1], [w, 0, -d, 1, 1], [w, 0, d, 1, 0], [-w, 0, d, 0, 0]], 'bottom', 0.6);
  }

  /** Fill a flat shape. paint(u, v, distance ahead) returns a colour, or CLEAR for a hole. */
  shape(corners, paint, glow = false, ground = false) {
    const { view, surface, depth } = this;
    const points = clipNear(
      corners.map(({ at, u, v }) => [...toView(view, at), u, v]),
      view.near,
    ).map(([right, up, forward, u, v]) => ({
      x: view.centerX + (right * view.focal) / forward,
      y: view.centerY - (up * view.focal) / forward,
      d: 1 / forward,
      u: u / forward,
      v: v / forward,
    }));
    for (let i = 2; i < points.length; i++) {
      const [a, b, c] = [points[0], points[i - 1], points[i]];
      const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      if (Math.abs(area) < 1e-9) continue;
      const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
      const right = Math.min(surface.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
      const top = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
      const bottom = Math.min(surface.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const px = x + 0.5;
          const py = y + 0.5;
          const wb = ((px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y)) / area;
          const wc = ((b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y)) / area;
          const wa = 1 - wb - wc;
          if (wa < 0 || wb < 0 || wc < 0) continue;
          const d = wa * a.d + wb * b.d + wc * c.d;
          const index = y * surface.width + x;
          if (d <= depth[index]) continue;
          const value = paint((wa * a.u + wb * b.u + wc * c.u) / d, (wa * a.v + wb * b.v + wc * c.v) / d, 1 / d);
          if (value === CLEAR) continue;
          depth[index] = d;
          surface.pixels[index] = value;
          this.glow[index] = glow ? 1 : 0;
          this.ground[index] = ground ? 1 : 0;
          this.owner[index] = this.drawing;
        }
      }
    }
  }

  /** Turn up, or down, every pixel by the lamps and shadows that reach it. */
  light({ ambient = '#ffffff' }, allLamps, shadows, rims) {
    const { surface, depth, glow, ground, owner, view } = this;
    const split = (paint) => [color(paint) & 255, (color(paint) >> 8) & 255, (color(paint) >> 16) & 255];
    const [ar, ag, ab] = split(ambient).map((n) => n / 255);
    const lamps = allLamps.map(({ at: [x, y, z], reach, color: paint, strength = 1 }) => ({
      x,
      y,
      z,
      reach,
      tint: split(paint).map((n) => (n / 255) * strength),
    }));
    const edges = rims.map((rim) => rim && { ...rim, add: split(rim.color).map((n) => n * RIM * (Math.ceil(rim.near * 3) / 3)) });
    // Is the next pixel over something further away than this one?
    const open = (index, next) => owner[next] !== owner[index] && depth[next] < depth[index];
    for (let index = 0; index < depth.length; index++) {
      if (depth[index] === 0 || glow[index]) continue;
      const x = index % surface.width;
      const y = (index - x) / surface.width;
      const forward = 1 / depth[index];
      const right = ((x + 0.5 - view.centerX) * forward) / view.focal;
      const up = ((view.centerY - y - 0.5) * forward) / view.focal;
      const ahead = forward * view.cosPitch - up * view.sinPitch;
      const worldX = view.eye[0] + right * view.cosYaw + ahead * view.sinYaw;
      const worldY = view.eye[1] + up * view.cosPitch + forward * view.sinPitch;
      const worldZ = view.eye[2] - right * view.sinYaw + ahead * view.cosYaw;
      let r = ar;
      let g = ag;
      let b = ab;
      for (let i = 0; i < lamps.length; i++) {
        const { x: lampX, y: lampY, z: lampZ, reach, tint } = lamps[i];
        const dx = worldX - lampX;
        const dy = worldY - lampY;
        const dz = worldZ - lampZ;
        const squared = dx * dx + dy * dy + dz * dz;
        if (squared >= reach * reach) continue;
        const strength = 1 - Math.sqrt(squared) / reach;
        r += tint[0] * strength;
        g += tint[1] * strength;
        b += tint[2] * strength;
      }
      let band = toBand(r, g, b);
      if (ground[index] && shadows.some((shadow) => inShadow(shadow, worldX, worldY, worldZ))) band *= SHADOW;
      const edge = edges[owner[index] - 1];
      const inLight =
        edge &&
        ((edge.side && x + edge.side >= 0 && x + edge.side < surface.width && open(index, index + edge.side)) ||
          (edge.top && y > 0 && open(index, index - surface.width)));
      const [addR, addG, addB] = inLight ? edge.add : NO_RIM;
      const paint = surface.pixels[index];
      surface.pixels[index] = pack(
        Math.min(255, (paint & 255) * r * band + addR),
        Math.min(255, ((paint >> 8) & 255) * g * band + addG),
        Math.min(255, ((paint >> 16) & 255) * b * band + addB),
      );
    }
  }

  /** Lettering stays at its real pixel size and appears once it fits its plate. */
  sign({ text, at, facing, size, color: paint = '#0b0b12', plate = '#eae1c6' }) {
    const yaw = toRadians(facingDegrees(facing));
    const outward = [-Math.sin(yaw) * 0.04, -Math.cos(yaw) * 0.04];
    const corner = (x, y) => [
      at[0] + x * Math.cos(yaw) + outward[0],
      at[1] + y,
      at[2] - x * Math.sin(yaw) + outward[1],
    ];
    const [w, h] = [size[0] / 2, size[1] / 2];
    this.shape(
      [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => ({ at: corner(x, y), u: 0, v: 0 })),
      solid(plate),
      true,
    );
    const left = project(this.view, corner(-w, 0));
    const right = project(this.view, corner(w, 0));
    const middle = project(this.view, corner(0, 0));
    if (!left || !right || right.x - left.x < textWidth(text) + 2 || size[1] * middle.scale < 9) return;
    this.overlayText(text, middle, paint);
  }

  /** Name the stand-ins, nearest first, skipping any that would overlap. */
  labels(things, camera) {
    const spots = things
      .map((thing) => ({ thing, spot: project(this.view, place(thing, [0, thing.size[1] / 2, 0], camera)) }))
      .filter(({ thing, spot }) => spot && thing.size[1] * spot.scale >= SMALLEST_LABELLED)
      .sort((a, b) => b.spot.depth - a.spot.depth);
    const taken = [];
    for (const { thing, spot } of spots) {
      const text = standInLabel(thing);
      const width = textWidth(text) + 4;
      const [x, y] = [Math.round(spot.x), Math.round(spot.y)];
      const clash = taken.some((other) => Math.abs(other.x - x) < (other.width + width) / 2 && Math.abs(other.y - y) < 11);
      if (clash || !this.inFront(x, y, spot.depth)) continue;
      taken.push({ x, y, width });
      this.surface.rect(x - width / 2, y - 5, width, 11, '#0b0b12');
      this.surface.textCentered(text, x, y - 3, '#fff1cc');
    }
  }

  overlayText(text, { x, y, depth }, paint) {
    const start = Math.round(x - textWidth(text) / 2);
    const guard = { set: (px, py, value) => this.inFront(px, py, depth * 0.97) && this.surface.set(px, py, value) };
    drawText(guard, text, start, Math.round(y) - 3, color(paint));
  }

  inFront(x, y, depth) {
    const { surface } = this;
    if (x < 0 || y < 0 || x >= surface.width || y >= surface.height) return false;
    return this.depth[y * surface.width + x] <= depth * 1.12;
  }

  bit({ at, color: paint, size, piece }, art) {
    const spot = project(this.view, at);
    if (!spot) return;
    if (art && size * spot.scale >= SMALLEST_PIECE) return this.piece(art.piece(piece), size * spot.scale, spot);
    const width = Math.max(1, Math.min(24, Math.round(size * spot.scale)));
    const left = Math.round(spot.x - width / 2);
    const top = Math.round(spot.y - width / 2);
    for (let y = top; y < top + width; y++) {
      for (let x = left; x < left + width; x++) {
        if (x < 0 || y < 0 || x >= this.surface.width || y >= this.surface.height) continue;
        if (this.depth[y * this.surface.width + x] <= spot.depth) this.surface.set(x, y, paint);
      }
    }
  }

  /** A loose bit with a picture, copied at the size it looks from here. */
  piece(whole, tall, { x, y, depth }) {
    const { surface } = this;
    const copy = shrunk(whole, tall);
    const [left, top] = [Math.round(x - copy.width / 2), Math.round(y - copy.height / 2)];
    copy.pixels.forEach((paint, i) => {
      const [px, py] = [left + (i % copy.width), top + Math.floor(i / copy.width)];
      if (paint === CLEAR || px < 0 || py < 0 || px >= surface.width || py >= surface.height) return;
      if (this.depth[py * surface.width + px] <= depth) surface.pixels[py * surface.width + px] = paint;
    });
  }
}

/** The loaded art for one side of a box, such as "front". */
const sideOf = ({ sides }, side, art) => sides[side] && art.get(lookOf(sides[side]).art);

const hasSides = (thing, art) => Object.keys(thing.sides).some((side) => sideOf(thing, side, art));

/** How bright each colour is at a point: 1 leaves it as it was painted. */
function lightAt([x, y, z], { room, flashes }) {
  const parts = (paint) => [0, 8, 16].map((shift) => ((color(paint) >> shift) & 255) / 255);
  const total = parts(room.ambient ?? '#ffffff');
  for (const { at, reach, color: paint, strength = 1 } of [...(room.lights ?? []), ...flashes]) {
    const near = Math.max(0, 1 - Math.hypot(at[0] - x, at[1] - y, at[2] - z) / reach);
    parts(paint).forEach((value, i) => (total[i] += value * near * strength));
  }
  const band = toBand(...total);
  return total.map((value) => value * band);
}

/**
 * What to multiply light by to put it in a band. All the lamps are added up
 * first and only brightness is stepped, so bands never cross or change hue.
 */
function toBand(r, g, b) {
  const bright = Math.max(r, g, b, 0.001);
  return LIGHT_STEP ** Math.round(Math.log(bright) / Math.log(LIGHT_STEP)) / bright;
}

const shaded = (paint, [r, g, b]) =>
  pack(Math.min(255, (paint & 255) * r), Math.min(255, ((paint >> 8) & 255) * g), Math.min(255, ((paint >> 16) & 255) * b));

/** A labelled box, as big as the thing would look at half a metre. */
function heldStandIn(thing, focal, labelled) {
  const { size, color: paint } = thing;
  const box = new Surface(...size.slice(0, 2).map((metres) => Math.max(1, Math.round((metres * focal) / 0.5))));
  box.fill(paint);
  box.frame(0, 0, box.width, box.height, mix(paint, '#0b0b12', 0.55));
  if (labelled) box.textCentered(standInLabel(thing), box.width / 2, box.height / 2 - 3, '#fff1cc');
  return box;
}

/** The name of a stand-in, and what its art would be showing. */
function standInLabel({ label, pose, talking }) {
  const doing = [pose !== 'stand' && pose, talking && 'talking'].filter(Boolean);
  return [label, ...doing].join(': ').toUpperCase();
}

/** Turn a point on a thing into a point in the room. */
function place(thing, [x, y, z], camera) {
  const [width, height] = thing.size;
  if (thing.open) {
    // Swing round the left edge, away from whoever is in front.
    const angle = toRadians(thing.open * 88);
    const reach = x + width / 2;
    x = -width / 2 + reach * Math.cos(angle) - z * Math.sin(angle);
    z = reach * Math.sin(angle) + z * Math.cos(angle);
  }
  if (thing.roll) {
    const pivot = thing.hangs ? height : height / 2;
    const angle = toRadians(thing.roll);
    const [dx, dy] = [x, y - pivot];
    x = dx * Math.cos(angle) - dy * Math.sin(angle);
    y = pivot + dx * Math.sin(angle) + dy * Math.cos(angle);
  }
  if (thing.tip) {
    const angle = toRadians(thing.tip);
    [y, z] = [y * Math.cos(angle) + z * Math.sin(angle), z * Math.cos(angle) - y * Math.sin(angle)];
  }
  // Cards turn to face the viewer, so flat art never looks squashed.
  const yaw = toRadians(thing.shape === 'card' ? camera.yaw : thing.yaw);
  return [
    thing.at[0] + x * Math.cos(yaw) + z * Math.sin(yaw),
    thing.at[1] + y,
    thing.at[2] - x * Math.sin(yaw) + z * Math.cos(yaw),
  ];
}

function clipNear(points, near) {
  const kept = [];
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length];
    if (point[2] >= near) kept.push(point);
    if (point[2] >= near !== next[2] >= near) {
      const t = (near - point[2]) / (next[2] - point[2]);
      kept.push(point.map((value, k) => value + (next[k] - value) * t));
    }
  });
  return kept;
}

const solid = (paint) => {
  const value = color(paint);
  return () => value;
};

const tiled = (base, { color: other, size }) => {
  const [first, second] = [color(base), color(other)];
  return (u, v) => ((Math.floor(u / size) + Math.floor(v / size)) & 1 ? second : first);
};

const skirted = (main, trim, base) => {
  const [top, bottom] = [color(main), color(trim)];
  return (u, v) => (v - base < 0.25 ? bottom : top);
};

const picture = (surface, mirrored) => (u, v) => {
  const along = Math.min(surface.width - 1, Math.max(0, Math.floor(u * surface.width)));
  const x = mirrored ? surface.width - 1 - along : along;
  const y = Math.min(surface.height - 1, Math.max(0, Math.floor(v * surface.height)));
  return surface.pixels[y * surface.width + x];
};

/** The labelled box shown until a thing has art: flat colour, darker edge. */
const standIn = (thing) => {
  const fill = color(thing.color);
  const edge = mix(thing.color, '#0b0b12', 0.55);
  const [width, height] = thing.size;
  const border = Math.min(0.06, width / 6, height / 6);
  return (u, v) => {
    const across = Math.min(u, 1 - u) * width;
    const down = Math.min(v, 1 - v) * height;
    return across < border || down < border ? edge : fill;
  };
};

const darker = (paint, shade) => (u, v) => {
  const value = paint(u, v);
  if (value === CLEAR) return CLEAR;
  const channel = (shift) => Math.min(255, ((value >> shift) & 255) * shade);
  return pack(channel(0), channel(8), channel(16));
};
