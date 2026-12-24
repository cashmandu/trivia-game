// Draws a Stage onto a Surface. Shapes are filled one pixel at a time with a
// depth check, then lit in steps, so every pixel ends up one solid colour.

import { Surface, CLEAR, color, pack, mix } from './surface.js';
import { drawText, textWidth } from './font.js';
import { lettering } from './lettering.js';
import { toView, turnedToView, project, toRadians } from './camera.js';
import { drawLens } from './lens.js';
import { artFor, lookOf } from './looks.js';
import { holeless, shrunk } from './shrink.js';
import { Casting, casterKey } from './casting.js';
import { covering } from './covering.js';
import { brokenUp, puffedUp, solidFrom } from './solids.js';
import { turned } from './shards.js';
import { BOUNCE, eased, gleam, lampsIn, lampsReaching, lightAt, misses, parts, reachingSpot, stillReaching } from './lighting.js';
import { alive, lifeOf } from './idle.js';
import { drawArm } from './arms.js';
import { withEyes, withHead } from './heads.js';
import { bentBySwimming } from './shoal.js';
import { coarseness, speckleAt, speckled } from './speckle.js';
import { drawWater } from './water.js';
import { drawGlass } from './glass.js';
import { Hidden } from './hidden.js';
import { masonry, stoneAt } from './masonry.js';
import { isShown, ontoCarrier, rollOf } from './mounts.js';
import { HIGHEST, isOver, rimOf, shadowAt, shadowOf } from './shading.js';

const BLOCK = 20; // pixels; lamps are chosen for one block of the picture at a time
const AREA = 80; // pixels; and first for a few blocks together
const NO_RIM = [0, 0, 0];
const SMALLEST_LABELLED = 24; // pixels tall
const GLINT = 150; // how bright a glint on something polished can get, out of 255
const ALIKE = 0.998; // two spots on a model this close to facing the same way get the same even light
const MURKY = 2; // metres; under water, things further off than this are lost
const SMALLEST_PIECE = 3; // pixels tall; smaller loose bits are plain dots
const THREAD = 1.42; // pixels; a square rod thinner than this can slip between two rows of pixels
const INSET = 0.01; // metres; where the end of a thick wall meets another wall, the other one shows
const CUBE = solidFrom({ parts: [{ block: [1, 1, 1] }] }); // the shape of a box
const LETTERS = '#0b0b12'; // the colour of the letters on a sign
const FACING = { south: 0, west: 90, north: 180, east: -90 };

export const facingDegrees = (facing = 'south') => (typeof facing === 'number' ? facing : FACING[facing]);

export class Renderer {
  /** looks: how many of its pixels go side by side in one of the picture on the feed. */
  constructor(width, height, { looks = 1 } = {}) {
    this.looks = looks;
    this.surface = new Surface(width, height);
    this.hidden = new Hidden(width, height);
    const size = width * height;
    this.depth = new Float32Array(size);
    this.glow = new Uint8Array(size);
    this.ground = new Uint8Array(size); // floors and the tops of boxes
    this.owner = new Uint16Array(size); // which thing, counted from 1
    this.places = new Float64Array(size * 3); // where in the room, in metres
    this.soft = new Float32Array(size * 3); // light each pixel gets from lamps with nothing in their way
    this.sheen = new Float32Array(size * 3); // and what of theirs shines off it
    this.spot = new Float64Array(7); // where the pixel being worked on is, which way it faces, and what a lamp gives it
    this.sum = new Float64Array(3); // the light on the pixel being worked on
    this.glint = new Float64Array(3); // and what shines off it
    this.facing = new Uint16Array(size); // which of this.normals
    this.slopes = new Float32Array(size * 3); // which way each pixel of a model faces
    this.shine = new Float32Array(size); // 0 for dull, up to 1 for polished
    this.mirror = new Float32Array(size); // and how much of the room shows in it
    this.casting = new Casting();
    this.store = new Float64Array(1 << 20);
    this.used = 0; // how many of those are taken
  }

  /** standIns: draw name labels on things that have no art yet. */
  draw(stage, art, options) {
    this.drawRoom(stage, art);
    return this.drawOver(stage, art, options);
  }

  /** The room, what is in it, and the light. */
  drawRoom(stage, art) {
    const { surface } = this;
    const { room } = stage;
    this.view = stage.camera.view(surface.width, surface.height);
    surface.fill(room.sky ?? '#000000');
    this.depth.fill(0);
    this.glow.fill(0);
    this.ground.fill(0);
    this.owner.fill(0);
    this.shine.fill(0);
    this.mirror.fill(0);
    this.hidden.clear();
    this.used = 0;
    this.drawing = 0;
    this.unpainted = []; // walls and floors, by surface, whose pixels get their paint once it is clear which of them show
    this.panes = []; // glass, for when the rest is done
    this.normals = [null]; // which way each flat shape faces; 0 is for models, whose pixels each face their own way
    const lamps = lampsIn(stage);

    const { eye } = stage.camera;
    const pictureOn = (part) => art.get(part.art)?.frame(stage.time);
    for (const floor of room.floors ?? []) this.flat(floor, floor.height ?? 0, pictureOn(floor), true);
    for (const ceiling of room.ceilings ?? []) this.flat(ceiling, ceiling.height, pictureOn(ceiling));
    for (const wall of room.walls ?? []) this.wall(wall, pictureOn(wall), (at) => lightAt(at, room.ambient, lamps, [0, 1, 0]));
    const { ids, held, inRoom } = sorted(stage);
    const inSight = inRoom.filter((thing) => thing.shape === 'arm' || !this.isOutOfSight(thing));
    for (const thing of held) {
      if (!solidFor(thing, art, stage.time)) continue;
      const near = heldUp(thing, stage.camera, this.view);
      ids.set(near, ids.get(thing));
      inSight.push(near);
    }
    inSight.forEach((thing) => {
      this.drawing = ids.get(thing);
      const solid = solidFor(thing, art, stage.time);
      if (thing.shape === 'arm') drawArm(this, thing, art, stage.camera);
      else if (solid) this.model(thing, solid, stage.camera);
      else this.thing(thing, { ...artFor(thing, art, eye, stage.time), usual: art.get(thing.art) }, stage, (side) => sideOf(thing, side, art)?.frame(stage.time, thing));
    });
    this.paint();
    if (lamps.some((lamp) => lamp.shadows)) {
      this.casters = inRoom.filter((thing) => !thing.swims).map((thing) => casterFor(thing, ids.get(thing), art, stage)).filter(Boolean);
      this.casting.light(lamps, this.casters);
    }
    const shadows = inSight
      .filter((thing) => !thing.shard && !thing.swims && thing.shape !== 'arm' && thing.held === null)
      .map((thing) => shadowOf(thing, artFor(thing, art).picture?.frame(stage.time, thing), lamps, solidFor(thing, art, stage.time)?.foot))
      .filter(Boolean);
    const rims = [];
    for (const thing of inSight) if (!thing.swims) rims[ids.get(thing) - 1] = rimOf(thing, stage.camera, this.view.focal, lamps);
    this.light(room, lamps, shadows, rims);
    drawWater(this, stage, lamps);
    drawGlass(this, this.panes, stage, lamps);
    this.drawing = 0;
    for (const sign of room.signs ?? []) this.sign(sign, room.ambient, lamps);
    for (const bit of stage.bits) this.bit(bit, art.get(bit.art), (at) => lightAt(at, room.ambient, lamps));
  }

  /**
   * What goes over the room pixel for pixel: small lettering, labels, things
   * held up and what happens to the lens.
   */
  drawOver(stage, art, { standIns = true } = {}) {
    const { surface } = this;
    const { room } = stage;
    const { ids, held, inRoom } = sorted(stage);
    const lamps = lampsIn(stage);
    for (const sign of room.signs ?? []) this.lettersOn(sign, room.ambient, lamps);
    if (standIns) this.labels(inRoom.filter((thing) => !artFor(thing, art).picture && !hasSides(thing, art) && !solidFor(thing, art)), stage.camera, ids);
    for (const thing of held) if (!solidFor(thing, art, stage.time)) this.held(thing, artFor(thing, art).picture, stage, lamps, standIns);
    drawLens(
      surface,
      stage.lens,
      (style) => art.get(stage.lens.pictures[style])?.frame(stage.time),
      (index) => (this.owner[index] === 0 ? 1 : Math.min(1, 1 / this.depth[index] / MURKY)),
    );
    return surface;
  }

  /**
   * Is a thing, and any shadow it drops, out of the picture or behind walls and
   * floors? Asked once those are drawn. When in doubt it says no.
   */
  isOutOfSight(thing) {
    const { view, surface, depth } = this;
    const [width, height, deep = 0] = thing.size;
    const swung = thing.tip || thing.roll || thing.open || thing.shape === 'card' ? 2 : 1;
    const reach = Math.hypot(width, height, deep) * 0.75 * swung + 0.5 + Math.min(HIGHEST, Math.max(0, thing.at[1]));
    const [right, up, forward] = toView(view, [thing.at[0], thing.at[1] + height / 2, thing.at[2]]);
    if (forward < -reach) return true;
    const nearest = forward - reach;
    if (nearest <= view.near) return false; // the eye may be right beside it
    const scale = view.focal / nearest;
    const left = Math.max(0, Math.floor(view.centerX + Math.min(right * scale, (right * view.focal) / forward) - reach * scale));
    const end = Math.min(surface.width - 1, Math.ceil(view.centerX + Math.max(right * scale, (right * view.focal) / forward) + reach * scale));
    const top = Math.max(0, Math.floor(view.centerY - Math.max(up * scale, (up * view.focal) / forward) - reach * scale));
    const bottom = Math.min(surface.height - 1, Math.ceil(view.centerY - Math.min(up * scale, (up * view.focal) / forward) + reach * scale));
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= end; x++) if (depth[y * surface.width + x] < 1 / nearest) return false;
    }
    return true;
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

  flat({ area: [x1, z1, x2, z2], color: base, tiles, speckle, grain, stones, repeat, glow, shine }, height, image, ground = false) {
    const corners = [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
    if (image) {
      // Seen from above with north up, starting in the north-west corner.
      const { focal, eye } = this.view;
      const paint = covering(image, { covers: [x2 - x1, z2 - z1], repeat, away: Math.abs(eye[1] - height), focal, turned: [this.view.sinYaw, this.view.cosYaw] });
      return this.shape(corners.map(([x, z]) => ({ at: [x, height, z], u: x - x1, v: z2 - z })), paint, glow, ground, false, shine, holeless(image));
    }
    const { view } = this;
    const paint = stones
      ? paved(masonry(stones), view, Math.abs(view.eye[1] - height))
      : speckle ? scattered(speckled({ colors: speckle, grain }), view.focal) : tiles ? tiled(base, tiles) : solid(base);
    this.shape(corners.map(([x, z]) => ({ at: [x, height, z], u: x, v: z })), paint, glow, ground, false, shine, true);
  }

  /** A wall and the inside of its doorways. lightOn(place) tells how lit the floor is there. */
  wall(wall, image, lightOn) {
    const { from, to, height, base = 0, color: main, trim, stones, doorways = [], repeat, glow, thick = 0 } = wall;
    const { focal, eye } = this.view;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [east, north] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const [back, side] = [backOf(wall), [eye[0] - from[0], eye[2] - from[1]]];
    const behind = side[0] * back[0] + side[1] * back[1]; // metres the eye is behind the wall's front
    const beside = side[0] * east + side[1] * north; // and along it
    const top = base + height;
    const paintFrom = (away) => {
      if (!image && stones) return walled(masonry(stones), focal, Math.abs(away));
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
    const full = !image || holeless(image);
    const piece = (start, end, bottom, upTo) => {
      if (!seen || end <= start || upTo <= bottom) return;
      this.shape([corner(start, bottom, near), corner(end, bottom, near), corner(end, upTo, near), corner(start, upTo, near)], paint, glow, false, false, 0, full);
    };
    // The inside of the wall, where it stops: its picture carries on round the corner.
    const end = (along, way, bottom, upTo) => {
      if (thick === 0 || (beside - along) * way <= 0 || upTo <= bottom) return;
      const inside = along - way * thick;
      const corners = [corner(along, bottom, 0), corner(along, bottom, thick, inside), corner(along, upTo, thick, inside), corner(along, upTo, 0)];
      this.shape(corners, paintFrom(beside - along), glow, false, false, 0, full);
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

  /** How much of a flat side's width is left from where the eye is: 1 seen straight on, near 0 from the side. */
  narrowed(thing, [a, b], camera, perMetre) {
    const [left, right] = [a, b].map(([x, y, z]) => toView(this.view, place(thing, [x, y, z], camera)));
    if (Math.min(left[2], right[2]) <= this.view.near) return 1;
    const across = Math.hypot(left[0] / left[2] - right[0] / right[2], left[1] / left[2] - right[1] / right[2]) * this.view.focal;
    return across / (Math.hypot(a[0] - b[0], a[2] - b[2]) * perMetre);
  }

  /** sidePicture(name) gives the picture for one side of a box, if it has one. */
  thing(thing, { picture: art, mirrored, head, eyes, usual }, stage, sidePicture) {
    const [, height, deep = 0] = thing.size;
    const [, , ahead] = toView(this.view, place(thing, [0, height / 2, 0], stage.camera));
    const perMetre = this.view.focal / Math.max(ahead, this.view.near);
    let whole = art?.frame(stage.time, thing);
    if (head) whole = withHead(whole, head.picture.frame(stage.time, thing), head.mirrored !== mirrored);
    if (eyes && thing.eyes) whole = withEyes(whole, thing.eyes, eyes);
    const width = whole ? widthOf(thing, whole, usual) : thing.size[0];
    const small = whole && shrunk(whole, height * perMetre);
    const life = small && thing.shape === 'card' && lifeOf(thing, stage.time);
    const living = life && alive(small, mirrored, life, height);
    const paint = living ? living.paint : small ? picture(small, mirrored) : standIn(thing);
    const face = (points, side, shade = 1) => {
      const own = side && sidePicture(side);
      const tall = side === 'top' || side === 'bottom' ? deep : height;
      const covered = own ? picture(shrunk(own, tall * perMetre, this.narrowed(thing, points, stage.camera, perMetre))) : paint;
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
    if (living) {
      const { above, beside } = living;
      return face(front.map(([x, y, z, u, v]) => [x * (1 + 2 * beside), y * (1 + above), z, u + (u * 2 - 1) * beside, v - (1 - v) * above]));
    }
    if (!isDeep(thing)) return face(front);
    face(front, 'front');
    face([[w, 0, d, 0, 1], [-w, 0, d, 1, 1], [-w, height, d, 1, 0], [w, height, d, 0, 0]], 'back');
    face([[w, 0, -d, 0, 1], [w, 0, d, 1, 1], [w, height, d, 1, 0], [w, height, -d, 0, 0]], 'right', 0.8);
    face([[-w, 0, d, 0, 1], [-w, 0, -d, 1, 1], [-w, height, -d, 1, 0], [-w, height, d, 0, 0]], 'left', 0.8);
    face([[-w, height, -d, 0, 1], [w, height, -d, 1, 1], [w, height, d, 1, 0], [-w, height, d, 0, 0]], 'top', 1.15);
    face([[-w, 0, -d, 0, 1], [w, 0, -d, 1, 1], [w, 0, d, 1, 0], [-w, 0, d, 0, 0]], 'bottom', 0.6);
  }

  /** Room for some numbers, zero at first, that are only needed until the next picture. */
  numbers(count) {
    if (this.used + count > this.store.length) {
      this.store = new Float64Array(Math.max(count, this.store.length * 2)); // what was handed out before stays good
      this.used = 0;
    }
    this.used += count;
    return this.store.subarray(this.used - count, this.used).fill(0);
  }

  /** A 3D model. Its triangles share corners, so work each corner out once. */
  model(thing, { places: still, normals, corners, paints, shines, mirrors, glows, specks, glasses, hasGlass, speckles, threads, picture: art }, camera) {
    const { view, surface, depth, slopes, hidden } = this;
    const places = thing.swims ? bentBySwimming(still, thing.swims, thing.size[2] / thing.size[0]) : still;
    // Everything a thing can do to its points is a turn and a shift, so four points tell the whole story.
    const base = place(thing, [0, 0, 0], camera);
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => place(thing, axis, camera).map((value, i) => value - base[i]));
    const [width, height, deep] = thing.size;
    const middle = toView(view, base.map((value, i) => value + (axes[1][i] * height) / 2));
    const reach = Math.hypot(width, height, deep) / 2;
    if (middle[2] < -reach) return;
    const wide = surface.width / 2 / view.focal; // skip it when it is out of the picture
    if (Math.abs(middle[0]) > (middle[2] + reach) * wide + reach * Math.hypot(1, wide)) return;

    const count = places.length / 3;
    const seen = this.numbers(count * 3); // across, down, 1 / distance
    const facing = this.numbers(count * 3);
    const centre = toView(view, base);
    // What one step along each side of the thing adds to right, up and forward.
    const steps = axes.map(([x, y, z], k) => turnedToView(view, x, y, z).map((value) => value * thing.size[k]));
    const [[xr, xu, xf], [yr, yu, yf], [zr, zu, zf]] = steps;
    // Stretching a solid one way flattens its slopes the other way.
    const [[xe, xh, xn], [ye, yh, yn], [ze, zh, zn]] = axes.map((axis, k) => axis.map((value) => value / thing.size[k]));
    for (let i = 0; i < count * 3; i += 3) {
      const x = places[i];
      const y = places[i + 1];
      const z = places[i + 2];
      const forward = centre[2] + x * xf + y * yf + z * zf;
      if (forward > view.near) {
        seen[i] = view.centerX + ((centre[0] + x * xr + y * yr + z * zr) * view.focal) / forward;
        seen[i + 1] = view.centerY - ((centre[1] + x * xu + y * yu + z * zu) * view.focal) / forward;
        seen[i + 2] = 1 / forward;
      }
    }
    const inView = hidden.look(seen, paints.length, depth);
    for (let i = 0; (inView || hasGlass) && i < count * 3; i += 3) {
      const nx = normals[i];
      const ny = normals[i + 1];
      const nz = normals[i + 2];
      facing[i] = nx * xe + ny * ye + nz * ze;
      facing[i + 1] = nx * xh + ny * yh + nz * zh;
      facing[i + 2] = nx * xn + ny * yn + nz * zn;
    }

    const tall = height * (view.focal / Math.max(middle[2], view.near));
    // Pieces tumble about at every distance, so they share a few sizes of their picture.
    const across = Math.max(middle[2], 0.4) / view.focal; // metres in a pixel
    const grains = speckles?.map((speckle) => (speckle.joint === undefined ? coarseness(speckle, across) : across));
    const small = art && shrunk(art, thing.shard ? 2 ** Math.round(Math.log2(tall)) : tall);
    for (let face = 0; (inView || hasGlass) && face < paints.length; face++) {
      const a = corners[face * 3];
      const b = corners[face * 3 + 1];
      const c = corners[face * 3 + 2];
      if (hasGlass && glasses[face]) {
        this.panes.push(paneOf([a, b, c], places, facing, base, axes, thing.size, glasses[face], paints[face]));
        continue;
      }
      const ad = seen[a * 3 + 2];
      const bd = seen[b * 3 + 2];
      const cd = seen[c * 3 + 2];
      if (!ad || !bd || !cd) {
        if (ad || bd || cd) this.sliver([a, b, c], face, { places, paints, glows, normals: facing, picture: small }, thing, camera);
        continue;
      }
      const ax = seen[a * 3];
      const ay = seen[a * 3 + 1];
      const bx = seen[b * 3];
      const by = seen[b * 3 + 1];
      const cx = seen[c * 3];
      const cy = seen[c * 3 + 1];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (area < 1e-9) continue; // its back is turned
      if (hidden.covers(ax, ay, ad, bx, by, bd, cx, cy, cd)) continue;
      const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
      const right = Math.min(surface.width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
      const bottom = Math.min(surface.height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      if (left > right) continue;
      for (let y = top; y <= bottom; y++) {
        let inside = false;
        for (let x = left; x <= right; x++) {
          const wb = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / area;
          const wc = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / area;
          const wa = 1 - wb - wc;
          if (wa < 0 || wb < 0 || wc < 0) {
            if (inside) break; // past its right side
            continue;
          }
          inside = true;
          const d = wa * ad + wb * bd + wc * cd;
          const index = y * surface.width + x;
          if (d <= depth[index]) continue;
          const sa = (wa * ad) / d;
          const sb = (wb * bd) / d;
          const sc = (wc * cd) / d;
          let paint = paints[face];
          if (small && paint === CLEAR) {
            const u = sa * places[a * 3] + sb * places[b * 3] + sc * places[c * 3] + 0.5;
            const v = 1 - (sa * places[a * 3 + 1] + sb * places[b * 3 + 1] + sc * places[c * 3 + 1]);
            const px = Math.min(small.width - 1, Math.max(0, Math.floor(u * small.width)));
            const py = Math.min(small.height - 1, Math.max(0, Math.floor(v * small.height)));
            paint = small.pixels[py * small.width + px];
            if (paint === CLEAR) continue;
          } else if (speckles && specks[face]) {
            const which = specks[face] - 1;
            const px = (sa * places[a * 3] + sb * places[b * 3] + sc * places[c * 3]) * width;
            const py = (sa * places[a * 3 + 1] + sb * places[b * 3 + 1] + sc * places[c * 3 + 1]) * height;
            const pz = (sa * places[a * 3 + 2] + sb * places[b * 3 + 2] + sc * places[c * 3 + 2]) * deep;
            paint = grainAt(speckles[which], px, py, pz, grains[which], normals, a * 3);
            if (paint === CLEAR) continue;
          }
          depth[index] = d;
          surface.pixels[index] = paint;
          this.glow[index] = thing.glow || glows[face] ? 1 : 0;
          this.ground[index] = 0;
          this.owner[index] = this.drawing;
          this.shine[index] = shines[face];
          this.mirror[index] = mirrors[face];
          this.facing[index] = 0;
          slopes[index * 3] = sa * facing[a * 3] + sb * facing[b * 3] + sc * facing[c * 3];
          slopes[index * 3 + 1] = sa * facing[a * 3 + 1] + sb * facing[b * 3 + 1] + sc * facing[c * 3 + 1];
          slopes[index * 3 + 2] = sa * facing[a * 3 + 2] + sb * facing[b * 3 + 2] + sc * facing[c * 3 + 2];
        }
      }
    }
    if (threads) for (const thread of threads) this.thread(thread, seen, places, base, axes, thing);
  }

  /**
   * A cord or rod that is thinner than a pixel from here. Its triangles would
   * miss most pixels and flicker as the camera moves, so it is drawn as a line
   * one pixel wide. From close by its triangles do.
   */
  thread({ from, to, thick, paint, shine, mirror, glow }, seen, places, base, axes, thing) {
    const { view, surface, depth, slopes } = this;
    const ad = seen[from * 3 + 2];
    const bd = seen[to * 3 + 2];
    if (!ad || !bd || Math.min(ad, bd) * thick * view.focal > THREAD) return;
    const ax = seen[from * 3];
    const ay = seen[from * 3 + 1];
    const bx = seen[to * 3];
    const by = seen[to * 3 + 1];
    if (Math.max(ax, bx) < 0 || Math.max(ay, by) < 0 || Math.min(ax, bx) > surface.width || Math.min(ay, by) > surface.height) return;
    const middle = (axis) => axes.reduce((sum, way, k) => sum + (way[axis] * thing.size[k] * (places[from * 3 + k] + places[to * 3 + k])) / 2, base[axis]);
    const toEye = view.eye.map((value, axis) => value - middle(axis));
    const steep = Math.abs(by - ay) > Math.abs(bx - ax);
    const [start, end] = steep ? [ay, by] : [ax, bx];
    const last = Math.min(steep ? surface.height : surface.width, Math.ceil(Math.max(start, end) - 0.5));
    for (let step = Math.max(0, Math.ceil(Math.min(start, end) - 0.5)); step < last; step++) {
      const share = (step + 0.5 - start) / (end - start);
      const other = Math.floor(steep ? ax + (bx - ax) * share : ay + (by - ay) * share);
      if (other < 0 || other >= (steep ? surface.width : surface.height)) continue;
      const middleAt = ad + (bd - ad) * share;
      if (middleAt * thick * view.focal > THREAD) continue;
      const d = middleAt / (1 - Math.min(0.5, thick * middleAt * 0.6)); // its near side
      const index = steep ? step * surface.width + other : other * surface.width + step;
      if (d <= depth[index]) continue;
      depth[index] = d;
      surface.pixels[index] = paint;
      this.glow[index] = thing.glow || glow ? 1 : 0;
      this.ground[index] = 0;
      this.owner[index] = this.drawing;
      this.shine[index] = shine;
      this.mirror[index] = mirror;
      this.facing[index] = 0;
      for (let k = 0; k < 3; k++) slopes[index * 3 + k] = toEye[k];
    }
  }

  /** A triangle of a model that is partly behind the eye. It is cut off there and drawn flat. */
  sliver(corners, face, { places, paints, glows, normals, picture: art }, thing, camera) {
    const [width, height, deep] = thing.size;
    const at = corners.map((i) => place(thing, [places[i * 3] * width, places[i * 3 + 1] * height, places[i * 3 + 2] * deep], camera));
    const toEye = this.view.eye.map((value, k) => value - at[0][k]);
    const facing = [0, 1, 2].map((k) => corners.reduce((sum, i) => sum + normals[i * 3 + k], 0));
    if (toEye[0] * facing[0] + toEye[1] * facing[1] + toEye[2] * facing[2] <= 0) return; // its back is turned
    this.shape(
      at.map((point, i) => ({ at: point, u: places[corners[i] * 3] + 0.5, v: 1 - places[corners[i] * 3 + 1] })),
      art && paints[face] === CLEAR ? picture(art) : () => paints[face],
      thing.glow || glows[face] === 1,
    );
  }

  /**
   * Fill a flat shape. paint(u, v, distance ahead) returns a colour, or CLEAR
   * for a hole. Something full has no holes, so it can wait for its paint until everything is drawn.
   */
  shape(corners, paint, glow = false, ground = false, upright = false, shine = 0, full = false) {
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
    if (full) this.unpainted[facing] = { paint, points };
    for (let i = 2; i < points.length; i++) {
      const [a, b, c] = [points[0], points[i - 1], points[i]];
      const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      if (Math.abs(area) < 1e-9) continue;
      const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
      const right = Math.min(surface.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
      const top = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
      const bottom = Math.min(surface.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
      for (let y = top; y <= bottom; y++) {
        let inside = false;
        for (let x = left; x <= right; x++) {
          const px = x + 0.5;
          const py = y + 0.5;
          const wb = ((px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y)) / area;
          const wc = ((b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y)) / area;
          const wa = 1 - wb - wc;
          if (wa < 0 || wb < 0 || wc < 0) {
            if (inside) break; // past its right side
            continue;
          }
          inside = true;
          const d = wa * a.d + wb * b.d + wc * c.d;
          const index = y * surface.width + x;
          if (d <= depth[index]) continue;
          if (!full) {
            const value = paint((wa * a.u + wb * b.u + wc * c.u) / d, (wa * a.v + wb * b.v + wc * c.v) / d, 1 / d);
            if (value === CLEAR) continue;
            surface.pixels[index] = value;
          }
          depth[index] = d;
          this.glow[index] = glow ? 1 : 0;
          this.ground[index] = ground ? 1 : 0;
          this.owner[index] = this.drawing;
          this.shine[index] = shine;
          this.mirror[index] = 0;
          this.facing[index] = facing;
        }
      }
    }
  }

  /** Paint the pixels of walls and floors that are still in sight. Much of a room is behind the people and things in it. */
  paint() {
    const { surface, facing, unpainted } = this;
    const { width, pixels } = surface;
    for (let index = 0; index < pixels.length; index++) {
      const late = unpainted[facing[index]];
      if (late === undefined) continue;
      const px = (index % width) + 0.5;
      const py = Math.floor(index / width) + 0.5;
      const { points } = late;
      const a = points[0];
      for (let i = points.length - 1; i > 1; i--) {
        const b = points[i - 1];
        const c = points[i];
        const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
        if (Math.abs(area) < 1e-9) continue;
        const wb = ((px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y)) / area;
        const wc = ((b.x - a.x) * (py - a.y) - (px - a.x) * (b.y - a.y)) / area;
        const wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const d = wa * a.d + wb * b.d + wc * c.d;
        pixels[index] = late.paint((wa * a.u + wb * b.u + wc * c.u) / d, (wa * a.v + wb * b.v + wc * c.v) / d, 1 / d);
        break;
      }
    }
  }

  /** Turn up, or down, every pixel by the lamps and shadows that reach it. */
  light({ ambient = '#ffffff' }, lamps, shadows, rims) {
    const { surface, depth, glow, view, places } = this;
    const base = parts(ambient);
    const [eyeX, eyeY, eyeZ] = view.eye;
    // Work in blocks, so that each pixel only asks the lamps near it. Each
    // block picks from the lamps that were found for a bigger one around it.
    const { width, height } = surface;
    const blocks = [];
    for (let top = 0; top < height; top += BLOCK) {
      for (let left = 0; left < width; left += BLOCK) {
        const [right, bottom] = [Math.min(left + BLOCK, width), Math.min(top + BLOCK, height)];
        const low = [Infinity, Infinity, Infinity];
        const high = [-Infinity, -Infinity, -Infinity];
        const locate = (index, x, y) => {
          if (depth[index] === 0 || glow[index]) return;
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
        };
        for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) locate(y * width + x, x, y);
        if (low[0] <= high[0]) blocks.push({ left, top, right, bottom, low, high });
      }
    }
    const areas = new Map();
    for (const block of blocks) {
      const name = `${Math.floor(block.left / AREA)},${Math.floor(block.top / AREA)}`;
      areas.set(name, [...(areas.get(name) ?? []), block]);
    }
    for (const area of areas.values()) {
      const [low, high] = [[0, 1, 2].map((k) => Math.min(...area.map((block) => block.low[k]))), [0, 1, 2].map((k) => Math.max(...area.map((block) => block.high[k])))];
      const around = lampsReaching(lamps, low, high);
      for (const { left, top, right, bottom, low, high } of area) {
        const near = stillReaching(around, low, high);
        const edged = near.filter(({ lamp, walls }) => walls.length > 0 || lamp.view); // by a wall, a door or a thing
        const even = near.filter(({ lamp, walls }) => walls.length === 0 && !lamp.view);
        const dark = shadows.filter((shadow) => isOver(shadow, low, high));
        for (let y = top; y < bottom; y++) {
          for (let x = left; x < right; x++) {
            const index = y * width + x;
            if (depth[index] === 0 || glow[index]) continue;
            // Away from the edges of light it barely changes from one pixel to
            // the next, so ask those lamps once for every two by two.
            const first = (y & ~1) * width + (x & ~1);
            surface.pixels[index] = this.litAt(index, first, surface.pixels[index], this.rimAt(index, x, y, rims), base, even, edged, dark);
          }
        }
      }
    }
  }

  /** The light that a pixel at the edge of someone or something gets from behind it. */
  rimAt(index, x, y, rims) {
    const { owner, depth, surface } = this;
    const rim = rims[owner[index] - 1];
    if (!rim) return NO_RIM;
    // Is the next pixel over something further away than this one?
    const open = (next) => owner[next] !== owner[index] && depth[next] < depth[index];
    if (x > 0 && open(index - 1)) return rim.left;
    if (x < surface.width - 1 && open(index + 1)) return rim.right;
    if (y > 0 && open(index - surface.width)) return rim.top;
    return NO_RIM;
  }

  /** The colour of one pixel in the light. first: the pixel that has worked out the even light already, or itself. */
  litAt(index, first, paint, edge, base, even, edged, dark) {
    const { depth, glow, ground, owner, view, facing, normals, shine, mirror, slopes, places, soft, sheen, sum, glint, spot } = this;
    const worldX = places[index * 3];
    const worldY = places[index * 3 + 1];
    const worldZ = places[index * 3 + 2];
    const round = facing[index] === 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let upright = false;
    if (round) {
      nx = slopes[index * 3];
      ny = slopes[index * 3 + 1];
      nz = slopes[index * 3 + 2];
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= length;
      ny /= length;
      nz /= length;
    } else {
      const flat = normals[facing[index]];
      const { normal } = flat;
      nx = normal[0];
      ny = normal[1];
      nz = normal[2];
      upright = flat.upright;
    }
    spot[0] = worldX;
    spot[1] = worldY;
    spot[2] = worldZ;
    spot[3] = nx;
    spot[4] = ny;
    spot[5] = nz;
    const polish = shine[index];
    const self = upright ? owner[index] : 0;
    glint[0] = glint[1] = glint[2] = 0;
    const same =
      first !== index &&
      facing[first] === facing[index] &&
      owner[first] === owner[index] &&
      !glow[first] &&
      !polish === !shine[first] &&
      Math.abs(depth[first] - depth[index]) < depth[index] * 0.01 &&
      (!round || alike(nx, ny, nz, slopes[first * 3], slopes[first * 3 + 1], slopes[first * 3 + 2]));
    if (same) {
      soft[index * 3] = soft[first * 3];
      soft[index * 3 + 1] = soft[first * 3 + 1];
      soft[index * 3 + 2] = soft[first * 3 + 2];
      if (polish) for (let i = 0; i < 3; i++) glint[i] = sheen[first * 3 + i];
    } else {
      sum[0] = sum[1] = sum[2] = 0;
      for (let i = 0; i < even.length; i++) {
        if (!misses(even[i].lamp, spot)) this.reach(even[i], upright, round, self, polish);
      }
      soft[index * 3] = sum[0];
      soft[index * 3 + 1] = sum[1];
      soft[index * 3 + 2] = sum[2];
      if (polish) for (let i = 0; i < 3; i++) sheen[index * 3 + i] = glint[i];
    }
    sum[0] = base[0] + soft[index * 3];
    sum[1] = base[1] + soft[index * 3 + 1];
    sum[2] = base[2] + soft[index * 3 + 2];
    for (let i = 0; i < edged.length; i++) {
      if (!misses(edged[i].lamp, spot)) this.reach(edged[i], upright, round, self, polish);
    }
    const ease = eased(sum[0], sum[1], sum[2]);
    let kept = 1; // what shadows leave of it
    if (ground[index]) {
      for (let i = 0; i < dark.length; i++) kept *= 1 - shadowAt(dark[i], worldX, worldY, worldZ);
    }
    if (mirror[index]) kept *= 1 - mirror[index] + mirror[index] * mirrored(nx, ny, nz, worldX - view.eye[0], worldY - view.eye[1], worldZ - view.eye[2]);
    return solidOf(
      (paint & 255) * sum[0] * ease * kept + edge[0] + glint[0] * GLINT,
      ((paint >> 8) & 255) * sum[1] * ease * kept + edge[1] + glint[1] * GLINT,
      ((paint >> 16) & 255) * sum[2] * ease * kept + edge[2] + glint[2] * GLINT,
    );
  }

  /** Add what one lamp gives the pixel at this.spot to this.sum, and its glint if the pixel is polished. */
  reach(light, upright, round, self, polish) {
    const { spot, sum, glint } = this;
    const { lamp } = light;
    reachingSpot(lamp, spot, upright, light.walls, round, self);
    const amount = spot[6];
    if (amount === 0) return;
    const { tint } = lamp;
    sum[0] += tint[0] * amount;
    sum[1] += tint[1] * amount;
    sum[2] += tint[2] * amount;
    if (polish === 0) return;
    const share = amount * polish * gleam(lamp, spot, this.view.eye);
    glint[0] += tint[0] * share;
    glint[1] += tint[1] * share;
    glint[2] += tint[2] * share;
  }

  /** The plate of a sign. Ornate lettering is part of the plate and fills it. */
  sign(sign, ambient, lamps) {
    const { text, font, size, color: paint = LETTERS, light, shade, plate = '#eae1c6' } = sign;
    const { yaw, corner, tint } = signIn(sign, ambient, lamps);
    const [w, h] = [size[0] / 2, size[1] / 2];
    if (plate) {
      this.shape(
        [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => ({ at: corner(x, y), u: 0, v: 0 })),
        solid(shaded(color(plate), tint)),
        true,
      );
    }
    if (font !== 'ornate') return;
    const { width, height, pixels } = lettering(text, { color: paint, light, shade });
    const dot = Math.min(size[0] / width, size[1] / height); // metres
    const [across, up] = [(width * dot) / 2, (height * dot) / 2];
    const proud = [-Math.sin(yaw) * 0.004, 0, -Math.cos(yaw) * 0.004]; // so that it lies on the plate
    this.shape(
      [[-across, -up, 0, height], [across, -up, width, height], [across, up, width, 0], [-across, up, 0, 0]].map(([x, y, u, v]) => ({
        at: corner(x, y).map((value, i) => value + proud[i]),
        u,
        v,
      })),
      (u, v) => {
        const dotted = pixels[Math.min(height - 1, Math.max(0, Math.floor(v))) * width + Math.min(width - 1, Math.max(0, Math.floor(u)))];
        return dotted === CLEAR ? CLEAR : shaded(dotted, tint);
      },
      true,
    );
  }

  /** Plain lettering stays at its real pixel size and appears once it fits its plate. */
  lettersOn(sign, ambient, lamps) {
    const { text, font, size, color: paint = LETTERS } = sign;
    if (font === 'ornate') return;
    const { corner, tint } = signIn(sign, ambient, lamps);
    const left = project(this.view, corner(-size[0] / 2, 0));
    const right = project(this.view, corner(size[0] / 2, 0));
    const middle = project(this.view, corner(0, 0));
    if (!left || !right || right.x - left.x < textWidth(text) + 2 || size[1] * middle.scale < 9) return;
    this.overlayText(text, middle, shaded(color(paint), tint));
  }

  /** Name the stand-ins, nearest first, skipping any that would overlap. */
  labels(things, camera, ids) {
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
      if (this.owner[y * this.surface.width + x] !== ids.get(thing)) continue; // just behind a wall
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
    if (art && size * spot.scale >= SMALLEST_PIECE * this.looks) return this.piece(art.piece(piece), size * spot.scale, spot, lightOn(at));
    const width = Math.max(this.looks, Math.min(24 * this.looks, Math.round(size * spot.scale)));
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

/** Everything to draw, and the number each has in Renderer.owner. */
function sorted(stage) {
  const everything = [...stage.things.values()];
  const ids = new Map(everything.map((thing, i) => [thing, i + 1])); // hiding one thing leaves the others theirs
  const visible = everything.filter(isShown);
  return { ids, held: visible.filter((thing) => thing.held !== null), inRoom: visible.filter((thing) => thing.held === null) };
}

/** Which way a sign faces, where places on it are in the room, and the light on it. */
function signIn({ at, facing, glow = false }, ambient, lamps) {
  const yaw = toRadians(facingDegrees(facing));
  const outward = [-Math.sin(yaw) * 0.04, -Math.cos(yaw) * 0.04];
  const corner = (x, y) => [
    at[0] + x * Math.cos(yaw) + outward[0],
    at[1] + y,
    at[2] - x * Math.sin(yaw) + outward[1],
  ];
  return { yaw, corner, tint: glow ? [1, 1, 1] : lightAt(corner(0, 0), ambient, lamps, [-Math.sin(yaw), 0, -Math.cos(yaw)]) };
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

/** The colour of a speckled or stone part at a place on it, in metres. Its normal is number i of normals. */
function grainAt(speckle, x, y, z, grain, normals, i) {
  if (speckle.joint === undefined) return speckleAt(speckle, x, y, z, grain);
  // Stones lie in rows on whichever side this is.
  const [nx, ny, nz] = [Math.abs(normals[i]), Math.abs(normals[i + 1]), Math.abs(normals[i + 2])];
  const flat = ny > nx && ny > nz;
  return stoneAt(speckle, nx > nz && !flat ? z : x, flat ? z : y, grain);
}

/** Do two directions agree, near enough? Only the first has to be one long. */
const alike = (ax, ay, az, bx, by, bz) => ax * bx + ay * by + az * bz > ALIKE * Math.sqrt(bx * bx + by * by + bz * bz);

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

/**
 * How many metres wide someone is in a picture. One that is as tall as their
 * everyday picture but wider, to make room for a long step, isn't squeezed.
 */
function widthOf({ shape, size }, picture, usual) {
  const everyday = shape === 'card' && usual ? usual.frame() : picture;
  return everyday.height === picture.height ? (size[0] * picture.width) / everyday.width : size[0];
}

/** The name of a stand-in, and what its art would be showing. */
function standInLabel({ label, pose, talking }) {
  const doing = [pose !== 'stand' && pose, talking && 'talking'].filter(Boolean);
  return [label, ...doing].join(': ').toUpperCase();
}

/** Is it a solid thing with a depth, even before its model has loaded? */
const isDeep = ({ shape }) => shape === 'box' || shape === 'model';

/** The solid to draw a model with: from its model file, or else its picture puffed up. */
function solidFor(thing, art, time = 0) {
  if (thing.shard) return brokenUp(solidFor({ ...thing, shard: null }, art, time) ?? plainEgg(thing.color), thing.shard);
  if (thing.shape !== 'model' && !thing.model) return null; // a panel can have a model too
  const made = art.get(thing.model)?.solid;
  if (made || thing.model) return made ?? null;
  const picture = artFor(thing, art).picture?.frame(time, thing);
  return picture ? puffedUp(picture) : null;
}

const ARM = 0.6; // metres in front of the lens that a solid thing is held

/**
 * Where a solid thing is when it is held up: its front to the lens, standing on
 * the bottom edge of the picture. `held` 0 is just out of sight.
 */
function heldUp(thing, { yaw, pitch }, { eye, focal, centerY }) {
  const [turn, lean] = [toRadians(yaw), toRadians(pitch)];
  const up = -(centerY / focal) * ARM + (thing.held - 1) * thing.size[1];
  const away = ARM - thing.size[2] / 2; // its back is at arm's length
  const ahead = away * Math.cos(lean) - up * Math.sin(lean);
  const at = [eye[0] + ahead * Math.sin(turn), eye[1] + away * Math.sin(lean) + up * Math.cos(lean), eye[2] + ahead * Math.cos(turn)];
  return { ...thing, at, yaw, tip: pitch };
}

const eggs = new Map(); // by colour

/** What something without art breaks into pieces of. */
function plainEgg(paint) {
  if (!eggs.has(paint)) eggs.set(paint, solidFrom({ parts: [{ ball: [1, 1, 1], color: paint, round: 18, steps: 12 }] }));
  return eggs.get(paint);
}

const worldly = new WeakMap(); // where the triangles of each solid were last, by the name of the thing

/** What a thing blocks light with: its solid shape, or its outline if it is flat. */
function casterFor(thing, id, art, stage) {
  if (thing.glow || thing.shape === 'panel' || thing.shape === 'arm') return null; // panels block light as walls do
  const [width, height, deep = 0] = thing.size;
  const reach = Math.hypot(width, height, deep) / 2;
  const at = [thing.at[0], thing.at[1] + (thing.shard ? 0 : height / 2), thing.at[2]];
  if (thing.shape === 'card') {
    const { picture } = artFor(thing, art);
    return picture && { name: thing.name, id, key: casterKey(thing, id, thing.pose), at, reach, size: thing.size, picture: picture.frame(stage.time, thing) };
  }
  const solid = thing.shape === 'model' ? solidFor(thing, art, stage.time) : CUBE;
  if (!solid) return null;
  const key = casterKey(thing, id);
  if (!worldly.has(solid)) worldly.set(solid, new Map());
  const known = worldly.get(solid);
  return {
    name: thing.name,
    id,
    key,
    loose: Boolean(thing.shard),
    at,
    reach: thing.tip || thing.roll || thing.open ? reach * 2 : reach, // it may have swung out
    get corners() {
      const last = known.get(thing.name);
      if (last?.key === key && last.size === thing.size.join()) return last.corners;
      const { places, blocking: order } = solid;
      // As in model(), four points tell where all the others are.
      const base = place(thing, [0, 0, 0], stage.camera);
      const [x, y, z] = [[width, 0, 0], [0, height, 0], [0, 0, deep]].map((side) => place(thing, side, stage.camera).map((value, k) => value - base[k]));
      const corners = new Float64Array(order.length * 3);
      for (let i = 0; i < order.length; i++) {
        const from = order[i] * 3;
        for (let k = 0; k < 3; k++) corners[i * 3 + k] = base[k] + places[from] * x[k] + places[from + 1] * y[k] + places[from + 2] * z[k];
      }
      known.set(thing.name, { key, size: thing.size.join(), corners });
      return corners;
    },
  };
}

const UPRIGHT = 35; // degrees up someone can look before cards lean towards them

/** Turn a point on a thing into a point in the room. */
export function place(thing, [x, y, z], camera) {
  if (thing.shard) {
    // A piece turns about its own middle, which is where the piece is.
    const { shard, size } = thing;
    const whole = { ...thing, shard: null, at: [0, 0, 0] };
    const middle = place(whole, shard.middle.map((value, i) => value * (size[i] ?? 0)), camera);
    const point = place(whole, [x, y, z], camera).map((value, i) => value - middle[i]);
    return turned(point, shard.axis, shard.angle).map((value, i) => value + thing.at[i]);
  }
  if (thing.mount) {
    // A part. Work it out where it would be on its own, and then on what it is on.
    const { by, at } = thing.mount;
    if (thing.shape !== 'card') return place(by, ontoCarrier(thing, turnedInPlace(thing, [x, y, z])), camera);
    // A flat picture still faces the viewer. What it is held by is the point it rolls round.
    const held = [0, thing.hangs ? thing.size[1] : thing.size[1] / 2, 0];
    const alone = { ...thing, mount: null, at: [0, 0, 0], roll: rollOf(thing) };
    const off = place(alone, held, camera);
    alone.at = place(by, at.map((value, i) => value + held[i]), camera).map((value, i) => value - off[i]);
    return place(alone, [x, y, z], camera);
  }
  [x, y, z] = turnedInPlace(thing, [x, y, z]);
  // Cards turn to face the viewer, so flat art never looks squashed. They stay
  // upright until the viewer looks steeply up, then lean over to meet the look.
  const card = thing.shape === 'card';
  if (card && camera.pitch > UPRIGHT) {
    const lean = toRadians(camera.pitch - UPRIGHT);
    const middle = thing.size[1] / 2;
    const dy = y - middle;
    [y, z] = [middle + dy * Math.cos(lean), z - dy * Math.sin(lean)];
  }
  const yaw = toRadians(card ? camera.yaw : thing.yaw);
  return [
    thing.at[0] + x * Math.cos(yaw) + z * Math.sin(yaw),
    thing.at[1] + y,
    thing.at[2] - x * Math.sin(yaw) + z * Math.cos(yaw),
  ];
}

/** Where opening, rolling and tipping take a point on a thing, before the thing itself is put in its place. */
function turnedInPlace(thing, [x, y, z]) {
  const [width, height] = thing.size;
  if (thing.open) {
    // Swing round the left edge, away from whoever is in front.
    const angle = toRadians(thing.open * thing.swing);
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
  return [x, y, z];
}

/** A pane of glass in the room: a triangle of a model, and which way it faces at each corner. */
function paneOf(corners, places, facing, base, axes, size, tint, paint) {
  const points = corners.map((i) => base.map((value, k) => value + axes.reduce((sum, axis, side) => sum + axis[k] * size[side] * places[i * 3 + side], 0)));
  const normals = corners.map((i) => {
    const long = Math.hypot(facing[i * 3], facing[i * 3 + 1], facing[i * 3 + 2]) || 1;
    return [facing[i * 3] / long, facing[i * 3 + 1] / long, facing[i * 3 + 2] / long];
  });
  return { points, normals, tint, paint };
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

/** A floor of small cells of a few colours. */
const scattered = (speckle, focal) => (u, v, forward) => speckleAt(speckle, u, 0, v, coarseness(speckle, forward / focal));

/** Paving seen from above. A pixel covers more of it the further off it is, most of all straight ahead. */
const paved = (stones, { focal, sinYaw, cosYaw }, away) => (u, v, forward) => {
  const pixel = forward / focal;
  const slant = Math.max(1, forward / Math.max(away, 0.01));
  const [east, north] = [Math.abs(sinYaw), Math.abs(cosYaw)];
  return stoneAt(stones, u, v, pixel * (north + slant * east), pixel * (east + slant * north));
};

/** The same for a wall, which is only ever seen at a slant sideways. */
const walled = (stones, focal, away) => (along, y, forward) => {
  const pixel = forward / focal;
  return stoneAt(stones, along, y, pixel * Math.max(1, forward / Math.max(away, 0.01)), pixel);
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

const darker = (paint, shade) => (u, v, forward) => {
  const value = paint(u, v, forward);
  if (value === CLEAR) return CLEAR;
  const channel = (shift) => Math.min(255, ((value >> shift) & 255) * shade);
  return pack(channel(0), channel(8), channel(16));
};
