// Draws a Stage onto a Surface. Shapes are filled one pixel at a time with a
// depth check, then lit in steps, so every pixel ends up one solid colour.

import { Surface, CLEAR, color, pack, mix } from './surface.js';
import { drawText, textWidth } from './font.js';
import { toView, project, toRadians } from './camera.js';
import { drawLens } from './lens.js';
import { artFor, lookOf } from './looks.js';
import { shrunk } from './shrink.js';
import { covering } from './covering.js';
import { BOUNCE, SWING, eased, lampsIn, lampsReaching, lightAt, parts, reaching } from './lighting.js';
import { isOver, rimOf, shadowAt, shadowOf } from './shading.js';

const BLOCK = 20; // pixels; lamps are chosen for one block of the picture at a time
const NO_RIM = [0, 0, 0];
const SMALLEST_LABELLED = 24; // pixels tall
const MURKY = 2; // metres; under water, things further off than this are lost
const SMALLEST_PIECE = 3; // pixels tall; smaller loose bits are plain dots
const INSET = 0.01; // metres; where the end of a thick wall meets another wall, the other one shows
const FACING = { south: 0, west: 90, north: 180, east: -90 };

export const facingDegrees = (facing = 'south') => (typeof facing === 'number' ? facing : FACING[facing]);

export class Renderer {
  constructor(width, height) {
    this.surface = new Surface(width, height);
    this.depth = new Float32Array(width * height);
    this.glow = new Uint8Array(width * height);
    this.ground = new Uint8Array(width * height); // floors and the tops of boxes
    this.owner = new Uint16Array(width * height); // which thing, counted from 1
    this.places = new Float64Array(width * height * 3); // where in the room, in metres
    this.lit = new Float32Array(width * height * 3); // how much light each pixel gets
    this.facing = new Uint16Array(width * height); // which of this.normals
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
    this.normals = []; // which way each flat shape faces
    const lamps = lampsIn(stage);

    const pictureOn = (part) => art.get(part.art)?.frame(stage.time);
    for (const floor of room.floors ?? []) this.flat(floor, floor.height ?? 0, pictureOn(floor), true);
    for (const ceiling of room.ceilings ?? []) this.flat(ceiling, ceiling.height, pictureOn(ceiling));
    for (const wall of room.walls ?? []) this.wall(wall, pictureOn(wall), (at) => lightAt(at, room.ambient, lamps, [0, 1, 0]));
    const visible = [...stage.things.values()].filter((thing) => thing.visible);
    const held = visible.filter((thing) => thing.held !== null);
    const inRoom = visible.filter((thing) => thing.held === null);
    inRoom.forEach((thing, i) => {
      this.drawing = i + 1;
      this.thing(thing, artFor(thing, art), stage, (side) => sideOf(thing, side, art)?.frame(stage.time, thing));
    });
    const shadows = inRoom.map((thing) => shadowOf(thing, artFor(thing, art).picture?.frame(stage.time, thing), lamps)).filter(Boolean);
    const rims = inRoom.map((thing) => rimOf(thing, stage.camera, this.view.focal, lamps));
    this.light(room, lamps, shadows, rims);
    this.drawing = 0;
    for (const sign of room.signs ?? []) this.sign(sign, room.ambient, lamps);
    for (const bit of stage.bits) this.bit(bit, art.get(bit.art), (at) => lightAt(at, room.ambient, lamps));
    if (standIns) this.labels(inRoom.filter((thing) => !artFor(thing, art).picture && !hasSides(thing, art)), stage.camera);
    for (const thing of held) this.held(thing, artFor(thing, art).picture, stage, lamps, standIns);
    drawLens(
      surface,
      stage.lens,
      (style) => art.get(stage.lens.pictures[style])?.frame(stage.time),
      (index) => (this.owner[index] === 0 ? 1 : Math.min(1, 1 / this.depth[index] / MURKY)),
    );
    return surface;
  }

  /** Something held up to the lens: copied on pixel for pixel, lit by the room. */
  held(thing, art, stage, lamps, standIns) {
    const { surface, view } = this;
    const source = art ? art.frame(stage.time, thing) : heldStandIn(thing, view.focal, standIns);
    // Light a copy: an image file hands out the same picture every frame.
    const picture = new Surface(source.width, source.height);
    const tint = thing.glow ? [1, 1, 1] : lightAt(view.eye, stage.room.ambient, lamps);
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

  /** A wall and the inside of its doorways. lightOn(place) tells how lit the floor is there. */
  wall(wall, image, lightOn) {
    const { from, to, height, base = 0, color: main, trim, doorways = [], repeat, glow, thick = 0 } = wall;
    const { focal, eye } = this.view;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [east, north] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const [back, side] = [backOf(wall), [eye[0] - from[0], eye[2] - from[1]]];
    const behind = side[0] * back[0] + side[1] * back[1]; // metres the eye is behind the wall's front
    const beside = side[0] * east + side[1] * north; // and along it
    const top = base + height;
    const paintFrom = (away) => {
      if (!image) return trim ? skirted(main, trim, base) : solid(main);
      // Rows of copies sit on the floor, so a skirting board lands at the bottom.
      const start = repeat ? Math.ceil(height / repeat[1] - 0.001) * repeat[1] - height : 0;
      const cover = covering(image, { covers: [length, height + start], repeat, away: Math.abs(away), focal });
      return (along, y, forward) => cover(along, top - y + start, forward);
    };
    // `deep` is how far back into the wall a corner is. u and v are its place in the picture.
    const corner = (along, y, deep, u = along, v = y) => ({
      at: [from[0] + east * along + back[0] * deep, y, from[1] + north * along + back[1] * deep],
      u,
      v,
    });
    const near = behind > 0 ? thick : 0; // a thick wall shows its front or its back
    const seen = thick === 0 || behind <= 0 || behind >= thick;
    const paint = paintFrom(behind - near);
    const piece = (start, end, bottom, upTo) => {
      if (!seen || end <= start || upTo <= bottom) return;
      this.shape([corner(start, bottom, near), corner(end, bottom, near), corner(end, upTo, near), corner(start, upTo, near)], paint, glow);
    };
    // The inside of the wall, where it stops: its picture carries on round the corner.
    const end = (along, way, bottom, upTo) => {
      if (thick === 0 || (beside - along) * way <= 0 || upTo <= bottom) return;
      const inside = along - way * thick;
      const corners = [corner(along, bottom, 0), corner(along, bottom, thick, inside), corner(along, upTo, thick, inside), corner(along, upTo, 0)];
      this.shape(corners, paintFrom(beside - along), glow);
    };
    const over = (start, stop, y) => {
      if (thick === 0 || eye[1] >= y || y >= top) return;
      const corners = [corner(start, y, 0), corner(stop, y, 0), corner(stop, y, thick, stop, y + thick), corner(start, y, thick, start, y + thick)];
      // Lamps hang above it, so all it gets is what comes back up off the floor.
      const tint = lightOn(corner((start + stop) / 2, 0, thick / 2).at).map((value) => value * BOUNCE);
      const paint = paintFrom(y - eye[1]);
      this.shape(corners, glow ? paint : (u, v, forward) => lit(paint(u, v, forward), tint), true);
    };
    let done = 0;
    for (const gap of [...doorways].sort((a, b) => a.along - b.along)) {
      piece(done, gap.along - gap.width / 2, base, top);
      piece(gap.along - gap.width / 2, gap.along + gap.width / 2, base + gap.height, top);
      end(gap.along - gap.width / 2, 1, base, Math.min(top, base + gap.height));
      end(gap.along + gap.width / 2, -1, base, Math.min(top, base + gap.height));
      over(gap.along - gap.width / 2, gap.along + gap.width / 2, base + gap.height);
      done = gap.along + gap.width / 2;
    }
    piece(done, length, base, top);
    end(INSET, -1, base, top);
    end(length - INSET, 1, base, top);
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
        shade === 1 || thing.glow ? covered : darker(covered, shade),
        thing.glow,
        side === 'top',
        thing.shape === 'card',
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
  shape(corners, paint, glow = false, ground = false, upright = false) {
    const { view, surface, depth } = this;
    const facing = this.normals.push({ normal: normalOf(corners, view.eye), upright }) - 1;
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
          this.facing[index] = facing;
        }
      }
    }
  }

  /** Turn up, or down, every pixel by the lamps and shadows that reach it. */
  light({ ambient = '#ffffff' }, lamps, shadows, rims) {
    const { surface, depth, glow, ground, owner, view, facing, normals } = this;
    const [ar, ag, ab] = parts(ambient);
    // Is the next pixel over something further away than this one?
    const open = (index, next) => owner[next] !== owner[index] && depth[next] < depth[index];
    const { places, lit } = this;
    // Work in blocks, so that each pixel only asks the lamps near it.
    for (let top = 0; top < surface.height; top += BLOCK) {
      for (let left = 0; left < surface.width; left += BLOCK) {
        const [right, bottom] = [Math.min(left + BLOCK, surface.width), Math.min(top + BLOCK, surface.height)];
        const low = [Infinity, Infinity, Infinity];
        const high = [-Infinity, -Infinity, -Infinity];
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const index = y * surface.width + x;
            if (depth[index] === 0 || glow[index]) continue;
            const forward = 1 / depth[index];
            const across = ((x + 0.5 - view.centerX) * forward) / view.focal;
            const up = ((view.centerY - y - 0.5) * forward) / view.focal;
            const ahead = forward * view.cosPitch - up * view.sinPitch;
            places[index * 3] = view.eye[0] + across * view.cosYaw + ahead * view.sinYaw;
            places[index * 3 + 1] = view.eye[1] + up * view.cosPitch + forward * view.sinPitch;
            places[index * 3 + 2] = view.eye[2] - across * view.sinYaw + ahead * view.cosYaw;
            for (let i = 0; i < 3; i++) {
              const value = places[index * 3 + i];
              if (value < low[i]) low[i] = value;
              if (value > high[i]) high[i] = value;
            }
          }
        }
        if (low[0] > high[0]) continue; // nothing here to light
        const near = lampsReaching(lamps, low, high);
        const edges = near.some(({ walls }) => walls.length > 0); // of light past a wall or door
        const dark = shadows.filter((shadow) => isOver(shadow, low, high));
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const index = y * surface.width + x;
            if (depth[index] === 0 || glow[index]) continue;
            const worldX = places[index * 3];
            const worldY = places[index * 3 + 1];
            const worldZ = places[index * 3 + 2];
            const { normal, upright } = normals[facing[index]];
            // On open, flat ground light barely changes from one pixel to the
            // next, so ask the lamps once for every two by two.
            const first = (y & ~1) * surface.width + (x & ~1);
            const same =
              !edges &&
              first !== index &&
              facing[first] === facing[index] &&
              !glow[first] &&
              Math.abs(depth[first] - depth[index]) < depth[index] * 0.01;
            if (same) {
              lit[index * 3] = lit[first * 3];
              lit[index * 3 + 1] = lit[first * 3 + 1];
              lit[index * 3 + 2] = lit[first * 3 + 2];
            } else {
              let r = ar;
              let g = ag;
              let b = ab;
              for (let i = 0; i < near.length; i++) {
                const { lamp, walls } = near[i];
                const amount = reaching(lamp, worldX, worldY, worldZ, normal[0], normal[1], normal[2], upright, walls);
                if (amount === 0) continue;
                r += lamp.tint[0] * amount;
                g += lamp.tint[1] * amount;
                b += lamp.tint[2] * amount;
              }
              const ease = eased(r, g, b);
              lit[index * 3] = r * ease;
              lit[index * 3 + 1] = g * ease;
              lit[index * 3 + 2] = b * ease;
            }
            let kept = 1; // what shadows leave of it
            if (ground[index]) {
              for (let i = 0; i < dark.length; i++) kept *= 1 - shadowAt(dark[i], worldX, worldY, worldZ);
            }
            const rim = rims[owner[index] - 1];
            let edge = NO_RIM;
            if (rim) {
              if (x > 0 && open(index, index - 1)) edge = rim.left;
              else if (x < surface.width - 1 && open(index, index + 1)) edge = rim.right;
              else if (y > 0 && open(index, index - surface.width)) edge = rim.top;
            }
            const paint = surface.pixels[index];
            surface.pixels[index] = solidOf(
              (paint & 255) * lit[index * 3] * kept + edge[0],
              ((paint >> 8) & 255) * lit[index * 3 + 1] * kept + edge[1],
              ((paint >> 16) & 255) * lit[index * 3 + 2] * kept + edge[2],
            );
          }
        }
      }
    }
  }

  /** Lettering stays at its real pixel size and appears once it fits its plate. */
  sign({ text, at, facing, size, color: paint = '#0b0b12', plate = '#eae1c6' }, ambient, lamps) {
    const yaw = toRadians(facingDegrees(facing));
    const outward = [-Math.sin(yaw) * 0.04, -Math.cos(yaw) * 0.04];
    const corner = (x, y) => [
      at[0] + x * Math.cos(yaw) + outward[0],
      at[1] + y,
      at[2] - x * Math.sin(yaw) + outward[1],
    ];
    const [w, h] = [size[0] / 2, size[1] / 2];
    const tint = lightAt(corner(0, 0), ambient, lamps, [-Math.sin(yaw), 0, -Math.cos(yaw)]);
    this.shape(
      [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => ({ at: corner(x, y), u: 0, v: 0 })),
      solid(shaded(color(plate), tint)),
      true,
    );
    const left = project(this.view, corner(-w, 0));
    const right = project(this.view, corner(w, 0));
    const middle = project(this.view, corner(0, 0));
    if (!left || !right || right.x - left.x < textWidth(text) + 2 || size[1] * middle.scale < 9) return;
    this.overlayText(text, middle, shaded(color(paint), tint));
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
      if (clash || !(this.inFront(x, y, spot.depth) || this.showsAt(x, y, thing, camera))) continue;
      taken.push({ x, y, width });
      this.surface.rect(x - width / 2, y - 5, width, 11, '#0b0b12');
      this.surface.textCentered(text, x, y - 3, '#fff1cc');
    }
  }

  /** Whether a pixel shows the box itself: nothing there is nearer than its nearest corner. */
  showsAt(x, y, thing, camera) {
    if (thing.shape !== 'box') return false;
    const [width, height, deep] = thing.size;
    const corners = [-1, 1].flatMap((i) => [0, 1].flatMap((j) => [-1, 1].map((k) => [(i * width) / 2, j * height, (k * deep) / 2])));
    const nearest = Math.min(...corners.map((corner) => toView(this.view, place(thing, corner, camera))[2]));
    return nearest > this.view.near && this.inFront(x, y, 0.91 / nearest);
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

  /** A loose bit. One with a picture is lit by the room, which lightOn(place) tells it. */
  bit({ at, color: paint, size, piece }, art, lightOn) {
    const spot = project(this.view, at);
    if (!spot) return;
    if (art && size * spot.scale >= SMALLEST_PIECE) return this.piece(art.piece(piece), size * spot.scale, spot, lightOn(at));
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
  piece(whole, tall, { x, y, depth }, tint) {
    const { surface } = this;
    const copy = shrunk(whole, tall);
    const [left, top] = [Math.round(x - copy.width / 2), Math.round(y - copy.height / 2)];
    copy.pixels.forEach((paint, i) => {
      const [px, py] = [left + (i % copy.width), top + Math.floor(i / copy.width)];
      if (paint === CLEAR || px < 0 || py < 0 || px >= surface.width || py >= surface.height) return;
      if (this.depth[py * surface.width + px] <= depth) surface.pixels[py * surface.width + px] = shaded(paint, tint);
    });
  }
}

/** Which way is into a wall from its front, as [east, north]. */
function backOf({ from, to, facing }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [east, north] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const yaw = toRadians(facingDegrees(facing));
  return -north * Math.sin(yaw) + east * Math.cos(yaw) < 0 ? [north, -east] : [-north, east];
}

/** The loaded art for one side of a box, such as "front". */
const sideOf = ({ sides }, side, art) => sides[side] && art.get(lookOf(sides[side]).art);

const hasSides = (thing, art) => Object.keys(thing.sides).some((side) => sideOf(thing, side, art));

/** Which way a flat shape faces, on the side the eye can see. */
function normalOf([a, b, c], eye) {
  const [p, q] = [b, c].map((corner) => corner.at.map((value, i) => value - a.at[i]));
  const cross = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const length = Math.hypot(...cross) || 1;
  const toEye = cross.reduce((sum, value, i) => sum + value * (eye[i] - a.at[i]), 0);
  return cross.map((value) => (toEye < 0 ? -value : value) / length);
}

const lit = (paint, tint) => (paint === CLEAR ? CLEAR : shaded(paint, tint));

const shaded = (paint, [r, g, b]) => solidOf((paint & 255) * r, ((paint >> 8) & 255) * g, ((paint >> 16) & 255) * b);

/** Too bright for the screen? Turn all three down together, to keep the hue. */
function solidOf(r, g, b) {
  const over = Math.max(1, r / 255, g / 255, b / 255);
  return pack(r / over, g / over, b / over);
}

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

const UPRIGHT = 35; // degrees up someone can look before cards lean towards them

/** Turn a point on a thing into a point in the room. */
function place(thing, [x, y, z], camera) {
  const [width, height] = thing.size;
  if (thing.open) {
    // Swing round the left edge, away from whoever is in front.
    const angle = toRadians(thing.open * SWING);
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
  // Cards turn to face the viewer, so flat art never looks squashed. They stay
  // upright until the viewer looks steeply up, then lean over to meet the look.
  const card = thing.shape === 'card';
  if (card && camera.pitch > UPRIGHT) {
    const lean = toRadians(camera.pitch - UPRIGHT);
    const dy = y - height / 2;
    [y, z] = [height / 2 + dy * Math.cos(lean), z - dy * Math.sin(lean)];
  }
  const yaw = toRadians(card ? camera.yaw : thing.yaw);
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
