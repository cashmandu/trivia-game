// Draws a Stage onto a Surface. Shapes are filled one pixel at a time with a
// depth check, then lit in steps, so every pixel ends up one solid colour.

import { Surface, CLEAR, color, pack, mix } from './surface.js';
import { drawText, textWidth } from './font.js';
import { lettering } from './lettering.js';
import { edgesPast, isOutside, toView, turnedToView, project, toRadians } from './camera.js';
import { drawBag } from './bag.js';
import { drawLens, openRows } from './lens.js';
import { artFor, lookOf } from './looks.js';
import { crisped, holeless, shrunk } from './shrink.js';
import { sharpen } from './crisp.js';
import { Casting, casterKey, piecesOf } from './casting.js';
import { covering } from './covering.js';
import { brokenUp, dazzling, fromAfar, inItsColor, litUp, puffedUp, solidFrom, withPicture } from './solids.js';
import { hanging } from './curtains.js';
import { clothAlong } from './cloth.js';
import { turned } from './shards.js';
import { BOUNCE, lampsIn, lightAt } from './lighting.js';
import { RoomLight, solidOf } from './room-light.js';
import { alive, lifeOf } from './idle.js';
import { drawArm } from './arms.js';
import { withEyes, withHead } from './heads.js';
import { bentBySwimming } from './shoal.js';
import { coarseness, speckleAt, speckled } from './speckle.js';
import { drawTunnel, lightOfTunnel, tunnelOf } from './tunnel.js';
import { drawWarp } from './warp.js';
import { drawPuddles } from './puddles.js';
import { drawReflections } from './reflections.js';
import { drawWater } from './water.js';
import { drawStain } from './stains.js';
import { drawStrip } from './paper.js';
import { drawGlass } from './glass.js';
import { drawSteam } from './steam.js';
import { drawMirrors } from './mirrors.js';
import { Fence } from './fence.js';
import { Hidden } from './hidden.js';
import { Rows } from './rows.js';
import { Still } from './still.js';
import { masonry, stoneAt } from './masonry.js';
import { stretched, textureAt } from './textures.js';
import { facingOf, isShown, ontoCarrier, rollOf } from './mounts.js';
import { swayed } from './ride.js';
import { HIGHEST, groundedAt, rimOf, shadowOf, solesOf } from './shading.js';

const SMALLEST_LABELLED = 24; // pixels tall
const MURKY = 2; // metres; under water, things further off than this are lost
const SPARE = 0.1; // of its size, for a model that bends
const SMALLEST_PIECE = 3; // pixels tall; smaller loose bits are plain dots
const NARROW = 8; // pixels; in a triangle no wider than this, trying them all is quicker than working out where to begin
const BIG = 2000; // triangles; for a model with more, a second look at whether it can be seen pays off
const PAPER = 0.002; // metres; a box thinner than this is a sheet, or a picture that was cut out
const SQUARE_TO = { front: 2, back: 2, right: 0, left: 0, top: 1, bottom: 1 }; // which way the sides of a box look: across, up or deep
const THREAD = 1.42; // pixels; a square rod thinner than this can slip between two rows of pixels
const ARCH_HALF = 6; // straight pieces in half a round top
const ARCH = Array.from({ length: ARCH_HALF * 2 + 1 }, (_, i) => (Math.PI * i) / (ARCH_HALF * 2)).map((turn) => [-Math.cos(turn), Math.sin(turn)]); // its corners, across from -1 to 1 and up from 0 to 1
const INSET = 0.01; // metres; where the end of a thick wall meets another wall, the other one shows
const CUBE = solidFrom({ parts: [{ block: [1, 1, 1] }] }); // the shape of a box
const LETTERS = '#0b0b12'; // the colour of the letters on a sign
const [SPOT, BEFORE] = [1.75, 0.2]; // half as wide as a lamp that is on looks at least, in pixels, and the metres it is drawn in front of itself, so that its car doesn't cover it
const LIT_ALREADY = 2; // in glow, for a sign: the light is in its paint, but it gives none, as what glows does
const ORNATE = 220; // how many times the size of its dots away a sign with "either" lettering is still ornate
const FACING = { south: 0, west: 90, north: 180, east: -90 };

export const facingDegrees = (facing = 'south') => (typeof facing === 'number' ? facing : FACING[facing]);

/** The room, in the light that the rings of its tunnel throw on it now. */
function litRoom({ room, flight }) {
  const tunnel = tunnelOf(room);
  return tunnel?.light ? { ...room, ambient: lightOfTunnel(flight, tunnel, room.ambient) } : room;
}

/** Which way the end of the tunnel is. */
const wayThrough = ({ tunnel }, stage) => (tunnel.toward ? stage.place(tunnel.toward).map((value, i) => value - stage.camera.eye[i]) : [0, 0, 1]);

export class Renderer {
  /** looks: how many of its pixels go side by side in one of the picture on the feed. */
  constructor(width, height, { looks = 1 } = {}) {
    this.looks = looks;
    this.surface = new Surface(width, height);
    this.hidden = new Hidden(width, height);
    this.fence = new Fence(width, height);
    this.rows = new Rows();
    this.still = new Still();
    const size = width * height;
    this.depth = new Float32Array(size);
    this.glow = new Uint8Array(size); // 1 for what shines by itself, LIT_ALREADY for signs, and more for a lamp that shines in our eyes; see dazzling() in solids.js
    this.ground = new Uint8Array(size); // floors and the tops of boxes
    this.owner = new Uint16Array(size); // which thing, counted from 1
    this.facing = new Uint16Array(size); // which of this.normals
    this.slopes = new Float32Array(size * 3); // which way each pixel of a model faces
    this.shine = new Float32Array(size); // 0 for dull, up to 1 for polished
    this.mirror = new Float32Array(size); // and how much of the room shows in it
    this.casting = new Casting();
    this.lighting = new RoomLight(width, height);
    this.store = new Float64Array(1 << 20);
    this.used = 0; // how many of those are taken
  }

  /** standIns: draw name labels on things that have no art yet. */
  draw(stage, art, options) {
    this.drawRoom(stage, art);
    return this.drawOver(stage, art, options);
  }

  /**
   * The room, what is in it, and the light. For what is seen in a mirror, `shows`
   * says which things to draw, and `lamps` are the ones already worked out.
   */
  drawRoom(stage, art, { shows, lamps = lampsIn(stage, art) } = {}) {
    const { surface } = this;
    const room = litRoom(stage);
    this.view = stage.camera.view(surface.width, surface.height);
    this.film = room.cinematic === true;
    this.hidden.clear();
    this.used = 0;
    this.drawing = 0;
    this.unpainted = []; // walls and floors, by surface, whose pixels get their paint once it is clear which of them show
    const { ids, held, inRoom } = sorted(stage, shows);
    this.ids = ids; // the number of each thing, as in this.owner
    this.lamps = lamps;
    const { still } = this;
    const layers = [surface.pixels, this.depth, this.glow, this.ground, this.owner, this.facing, this.slopes, this.shine, this.mirror];
    const { eye, ...way } = this.view;
    const pictures = [room.floors, room.ceilings, room.walls].map((parts = []) => parts.map((part) => art.get(part.art)?.frame(stage.time)));
    const lightOn = (at) => lightAt(at, room.ambient, lamps, [0, 1, 0]);
    const scene = [...Object.values(way), ...eye, stage.room, ...pictures.flat()];
    if (still.begin(scene, () => inRoom.map((thing) => [thing, lookNow(thing, ids.get(thing), art, stage)]), lightOn)) {
      const { normals, panes } = still.restore(layers);
      this.normals = [...normals];
      this.panes = [...panes];
    } else {
      surface.fill(room.sky ?? '#000000');
      for (const layer of [this.depth, this.glow, this.ground, this.owner, this.shine, this.mirror]) layer.fill(0);
      this.panes = []; // glass, for when the rest is done
      this.normals = [null]; // which way each flat shape faces; 0 is for models, whose pixels each face their own way
      this.tints = []; // where the light is part of the paint
      (room.floors ?? []).forEach((floor, i) => this.flat(floor, floor.height ?? 0, pictures[0][i], true));
      (room.ceilings ?? []).forEach((ceiling, i) => this.flat(ceiling, ceiling.height, pictures[1][i]));
      (room.walls ?? []).forEach((wall, i) => this.wall(wall, pictures[2][i], lightOn));
    }
    const seen = new Map(inRoom.map((thing) => [thing, still.inSight(thing) ?? (thing.shape !== 'mirror' && (thing.shape === 'arm' || !this.isOutOfSight(thing)))]));
    const inSight = inRoom.filter((thing) => seen.get(thing));
    const draw = (thing) => {
      this.drawing = ids.get(thing);
      const solid = solidFor(thing, art, stage.time);
      if (thing.shape === 'arm') drawArm(this, thing, art, stage.camera);
      else if (solid) {
        // By now more is in front of it than walls. Working out all its corners takes longer than looking once more.
        if (solid.paints.length > BIG && thing.held === null && this.isOutOfSight(thing)) return;
        this.model(thing, solid.fewer ? fromAfar(solid, this.pixelAt(thing)) : solid, stage.camera);
      } else this.thing(thing, { ...artFor(thing, art, eye, stage.time), usual: art.get(thing.art) }, stage, (side) => sideOf(thing, side, art)?.frame(stage.time, thing));
    };
    // What passes on an endless street shows up to where that ends for the eye, so it waits for what stands further on.
    const isWaiting = this.fence.put(stage, this.view) ? (thing) => thing.passes : () => false;
    // First what stands still, to keep for the next picture. Then what moves.
    const joining = [...seen].filter(([thing]) => !isWaiting(thing) && still.joins(thing));
    if (joining.some(([, shown]) => shown) || (still.steady && !still.kept)) {
      for (const [thing, shown] of joining) if (shown) draw(thing);
      this.paint();
      still.keep(layers, joining, { normals: [...this.normals], panes: [...this.panes], tints: this.tints });
    }
    for (const thing of inSight) if (!still.keeps(thing) && !isWaiting(thing)) draw(thing);
    this.fence.within(this.depth, () => {
      for (const thing of inSight) if (isWaiting(thing)) draw(thing);
    });
    if (this.fence.stands) this.hidden.clear(); // it knows depths that are gone again
    for (const thing of held) {
      if (!solidFor(thing, art, stage.time)) continue;
      const near = heldUp(thing, stage.camera, this.view);
      ids.set(near, ids.get(thing));
      inSight.push(near);
      draw(near);
    }
    this.paint();
    if (!shows && lamps.some((lamp) => lamp.shadows)) {
      this.casters = inRoom.filter((thing) => !thing.swims).map((thing) => casterFor(thing, ids.get(thing), art, stage)).filter(Boolean);
      this.casting.light(lamps, this.casters);
    }
    // Something behind what was drawn after it needs no shadow or rim, and then no lamp has to look at it either.
    const showing = inSight.filter((thing) => thing.held !== null || thing.shape === 'arm' || !this.isOutOfSight(thing));
    const shadows = showing
      .filter((thing) => !thing.shard && !thing.swims && thing.shape !== 'arm' && thing.held === null)
      .flatMap((thing) => {
        const { picture, mirrored } = artFor(thing, art, eye, stage.time);
        const grounded = picture && room.soles ? groundedAt(thing, stage.camera) : 0;
        return [
          shadowOf(thing, artFor(thing, art).picture?.frame(stage.time, thing), lamps, solidFor(thing, art, stage.time)?.foot, grounded, this.film),
          ...(grounded ? solesOf(thing, picture.frame(stage.time, thing), mirrored, stage.camera, grounded) : []),
        ];
      })
      .filter(Boolean);
    const rims = new Array(ids.size + 1).fill(null); // by number, the light on the edges of each thing
    this.soft = new Uint8Array(ids.size + 1); // by number, the solid things that are lit as people are
    for (const thing of showing) if (thing.soft) this.soft[ids.get(thing)] = 1;
    this.hangs = new Uint8Array(ids.size + 1); // by number, the curtains in a cinematic room, which let hardly any light through
    if (room.cinematic) for (const thing of showing) if (thing.gathers) this.hangs[ids.get(thing)] = 1;
    for (const thing of showing) if (!thing.swims) rims[ids.get(thing)] = rimOf(thing, stage.camera, this.view.focal, lamps);
    this.lighting.draw(this, room, lamps, shadows, rims);
    for (const sign of signsOf(stage)) {
      this.drawing = sign.on ? ids.get(stage.thing(sign.on)) : 0; // it belongs to what it is on
      this.sign(sign, room.ambient, lamps, stage);
    }
    if (!shows) {
      const mirrors = inRoom.filter((thing) => thing.shape === 'mirror').map((thing) => ({ thing, id: ids.get(thing) }));
      drawMirrors(this, mirrors, { stage, art, lamps, place, another: (width, height) => new Renderer(width, height) });
    }
    if (room.tunnel) drawTunnel(this, room, stage.flight, { toward: wayThrough(room, stage), art });
    if (!shows) drawReflections(this, room);
    drawWater(this, stage, lamps);
    if (!shows) drawPuddles(this, stage, art, lamps);
    drawGlass(this, this.panes, stage, lamps);
    drawSteam(this, stage.puffs, room.ambient, lamps);
    this.drawing = 0;
    const lit = (place, normal) => lightAt(place, room.ambient, lamps, normal);
    for (const bit of stage.bits.map((one) => (one.form === 'drop' ? { ...one, color: shaded(color(one.color), lit(one.at)) } : one))) {
      for (const at of bit.streaks ? streakOf(bit, this.view) : [bit.at]) this.bit(bit.streaks ? { ...bit, at } : bit, art.get(bit.art), lit);
    }
    if (stage.warp && !shows) drawWarp(this, stage, (thing) => place(thing, [0, thing.size[1] / 2, 0], stage.camera), art);
  }

  /**
   * What goes over the room pixel for pixel: small lettering, labels, things
   * held up and what happens to the lens.
   */
  drawOver(stage, art, { standIns = true, lamps = lampsIn(stage, art) } = {}) {
    const { surface } = this;
    const { room } = stage;
    const { ids, held, inRoom } = sorted(stage);
    const steady = !(stage.warp?.amount > 0); // letters cannot twist along with the room, so they are gone
    if (steady) for (const sign of signsOf(stage)) this.lettersOn(sign, room.ambient, lamps, stage);
    if (standIns && steady) this.labels(inRoom.filter((thing) => thing.shape !== 'mirror' && !artFor(thing, art).picture && !hasSides(thing, art) && !solidFor(thing, art)), stage.camera, ids);
    for (const thing of held) if (!solidFor(thing, art, stage.time)) this.held(thing, artFor(thing, art).picture, stage, lamps, standIns);
    const { bag } = stage.lens;
    if (bag) drawBag(surface, bag, stage.time, art.get(bag.art), openRows(stage.lens, surface.height));
    drawLens(
      surface,
      stage.lens,
      (style) => art.get(stage.lens.pictures[style])?.frame(stage.time),
      (index) => (this.owner[index] === 0 ? 1 : Math.min(1, 1 / this.depth[index] / MURKY)),
    );
    return surface;
  }

  /**
   * Is a thing, and any shadow it drops, out of the picture or behind what is
   * drawn already? When in doubt it says no.
   */
  isOutOfSight(thing) {
    const { view, surface, depth } = this;
    const [width, height, deep = 0] = thing.size;
    const swung = thing.tip || thing.roll || thing.open || thing.shape === 'card' ? 2 : 1;
    const reach = Math.hypot(width, height, deep) * 0.75 * swung + 0.5 + Math.min(HIGHEST, Math.max(0, thing.at[1]));
    const [right, up, forward] = toView(view, [thing.at[0], thing.at[1] + height / 2, thing.at[2]]);
    if (forward < view.near - reach) return true;
    const nearest = forward - reach;
    if (nearest <= view.near) return false; // the eye may be right beside it
    const scale = view.focal / nearest;
    const left = Math.max(0, Math.floor(view.centerX + Math.min(right * scale, (right * view.focal) / forward) - reach * scale));
    const end = Math.min(surface.width - 1, Math.ceil(view.centerX + Math.max(right * scale, (right * view.focal) / forward) + reach * scale));
    const top = Math.max(0, Math.floor(view.centerY - Math.max(up * scale, (up * view.focal) / forward) - reach * scale));
    const bottom = Math.min(surface.height - 1, Math.ceil(view.centerY - Math.min(up * scale, (up * view.focal) / forward) + reach * scale));
    return this.hidden.isBehind(left, top, end, bottom, depth, 1 / nearest);
  }

  /** Something held up to the lens: copied on pixel for pixel, lit by the room. */
  held(thing, art, stage, lamps, standIns) {
    const { surface, view } = this;
    const source = art ? art.frame(stage.time, thing) : heldStandIn(thing, view.focal, standIns);
    // Light a copy: an image file hands out the same picture every frame.
    const picture = new Surface(source.width, source.height);
    const tint = thing.glow ? [1, 1, 1] : lightAt(view.eye, litRoom(stage).ambient, lamps);
    picture.pixels = source.pixels.map((paint) => (paint === CLEAR ? CLEAR : shaded(paint, tint)));
    const top = surface.height - Math.round(picture.height * thing.held);
    surface.copy(picture, Math.round((surface.width - picture.width) / 2), top);
  }

  flat({ area: [x1, z1, x2, z2], color: base, tiles, speckle, grain, stones, repeat, glow, shine, reflects }, height, image, ground = false) {
    const corners = [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
    if (image) {
      // Seen from above with north up, starting in the north-west corner.
      const { focal, eye } = this.view;
      const paint = covering(image, { covers: [x2 - x1, z2 - z1], repeat, away: Math.abs(eye[1] - height), focal, turned: [this.view.sinYaw, this.view.cosYaw] });
      return this.shape(corners.map(([x, z]) => ({ at: [x, height, z], u: x - x1, v: z2 - z })), paint, glow, ground, false, shine, holeless(image), reflects);
    }
    const { view } = this;
    const paint = stones
      ? paved(masonry(stones), view, Math.abs(view.eye[1] - height))
      : speckle ? scattered(speckled({ colors: speckle, grain }), view.focal) : tiles ? tiled(base, tiles) : solid(base);
    this.shape(corners.map(([x, z]) => ({ at: [x, height, z], u: x, v: z })), paint, glow, ground, false, shine, true, reflects);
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
    const box = [0, thick].flatMap((deep) => [[0, base], [length, base], [length, top], [0, top]].map(([along, y]) => toView(this.view, corner(along, y, deep).at)));
    if (isOutside(box, this.view, this.surface)) return;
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
    // What someone sees who looks up in it, from one place along the wall to another.
    const under = ([start, low], [stop, high]) => {
      const y = (low + high) / 2;
      const facing = (eye[1] - low) * (stop - start) - (beside - start) * (high - low); // below it, square to it
      if (thick === 0 || facing >= 0 || y >= top) return;
      const corners = [corner(start, low, 0), corner(stop, high, 0), corner(stop, high, thick, stop, high + thick), corner(start, low, thick, start, low + thick)];
      // With the light of a film, what comes back off floors and walls has lamps of its own, and they light it like the rest of the wall.
      if (this.film) return this.shape(corners, paintFrom(y - eye[1]), glow, false, false, 0, full);
      // Lamps hang above it, so all it gets is what comes back up off the floor.
      const { at } = corner((start + stop) / 2, 0, thick / 2);
      const light = lightOn(at);
      this.tints.push({ at, tint: light });
      const tint = light.map((value) => value * BOUNCE);
      const paint = paintFrom(y - eye[1]);
      this.shape(corners, glow ? paint : (u, v, forward) => lit(paint(u, v, forward), tint), true);
    };
    // The round top of a doorway: the two corners of wall beside it, and the inside of the arch.
    const arch = ({ along, width, height: open }) => {
      const spring = Math.max(base, base + open - width / 2);
      const points = ARCH.map(([across, up]) => [along + (across * width) / 2, spring + up * (base + open - spring)]);
      for (let i = 1; i < points.length; i++) {
        const [[start, low], [stop, high]] = [points[i - 1], points[i]];
        if (seen) {
          const edge = along + (Math.sign(i - ARCH_HALF - 0.5) * width) / 2;
          const corners = [[edge, base + open], [start, low], [stop, high]].map(([x, y]) => corner(x, Math.min(y, top), near));
          this.shape(corners, paint, glow, false, false, 0, full);
        }
        under([start, low], [stop, high]);
      }
      return spring;
    };
    let done = 0;
    for (const gap of [...doorways].sort((a, b) => a.along - b.along)) {
      piece(done, gap.along - gap.width / 2, base, top);
      piece(gap.along - gap.width / 2, gap.along + gap.width / 2, base + gap.height, top);
      const straight = gap.round ? arch(gap) : base + gap.height; // how high its sides go straight up
      end(gap.along - gap.width / 2, 1, base, Math.min(top, straight));
      end(gap.along + gap.width / 2, -1, base, Math.min(top, straight));
      if (!gap.round) under([gap.along - gap.width / 2, straight], [gap.along + gap.width / 2, straight]);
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
    const life = small && thing.shape === 'card' && lifeOf(thing, stage.time, whole.height);
    const living = life && alive(small, mirrored, life, height);
    const paint = living ? living.paint : small ? picture(small, mirrored) : standIn(thing);
    const thin = this.film ? thinWay(thing.size) : -1;
    const face = (points, side, shade = 1) => {
      if (thin >= 0 && side && SQUARE_TO[side] !== thin) return; // the edges of a sheet of paper would only show as loose dots
      const own = side && sidePicture(side);
      const tall = side === 'top' || side === 'bottom' ? deep : height;
      const covered = own ? picture(shrunk(own, tall * perMetre, this.narrowed(thing, points, stage.camera, perMetre))) : paint;
      this.shape(
        points.map(([x, y, z, u, v]) => ({ at: place(thing, [x, y, z], stage.camera), u, v })),
        shade === 1 || thing.glow ? covered : darker(covered, shade),
        thing.glow,
        side === 'top',
        thing.shape === 'card' || thing.soft,
      );
    };
    const w = width / 2;
    const d = deep / 2;
    const front = [[-w, 0, -d, 0, 1], [w, 0, -d, 1, 1], [w, height, -d, 1, 0], [-w, height, -d, 0, 0]];
    if (living || !isDeep(thing)) {
      const { beside } = living || { beside: 0 };
      const flat = front.map(([x, y, z, u, v]) => [x * (1 + 2 * beside), y, z, u + (u * 2 - 1) * beside, v]);
      face(flat);
      if (!thing.crisp || !whole || this.looks === 1) return;
      const copy = crisped(whole, (height * perMetre) / this.looks);
      const points = this.onScreen(flat.map(([x, y, z, u, v]) => ({ at: place(thing, [x, y, z], stage.camera), u, v })));
      return sharpen(this, points, (living && alive(copy, mirrored, life, height)?.paint) || picture(copy, mirrored));
    }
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

  /** How many metres of a thing are in a pixel, where it is nearest. */
  pixelAt({ at: [east, floor, north], size: [width, , deep] }) {
    const { view } = this;
    return Math.max(view.near, toView(view, [east, floor, north])[2] - Math.max(width, deep) / 2) / view.focal;
  }

  /** A 3D model. Its triangles share corners, so work each corner out once. */
  model(thing, { size: made, places: still, normals, kept, corners, paints, shines, mirrors, glows, specks, glasses, hasGlass, speckles, woven, threads, picture: art, textures, laid, shining }, camera) {
    const { view, surface, depth, slopes, hidden, rows } = this;
    const places = thing.swims ? bentBySwimming(still, thing.swims, thing.size[2] / thing.size[0]) : still;
    // Everything a thing can do to its points is a turn and a shift, so four points tell the whole story.
    const base = place(thing, [0, 0, 0], camera);
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => place(thing, axis, camera).map((value, i) => value - base[i]));
    const [width, height, deep] = thing.size;
    const middle = toView(view, base.map((value, i) => value + (axes[1][i] * height) / 2));
    const centre = toView(view, base);
    // What one step along each side of the thing adds to right, up and forward.
    const steps = axes.map(([x, y, z], k) => turnedToView(view, x, y, z).map((value) => value * thing.size[k]));
    const [[xr, xu, xf], [yr, yu, yf], [zr, zu, zf]] = steps;
    let past = 31; // the edges of the picture that all its corners are past
    for (const [x, y, z] of boundsOf(still)) {
      past &= edgesPast(centre[0] + x * xr + y * yr + z * zr, centre[1] + x * xu + y * yu + z * zu, centre[2] + x * xf + y * yf + z * zf, view, surface);
    }
    if (past) return;

    const count = places.length / 3;
    const seen = this.numbers(count * 3); // across, down, 1 / distance
    const facing = this.numbers(count * 3);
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
    if (inView || hasGlass) {
      // Slopes are for the size it was made in, those where a piece broke off for a box of 1 by 1 by 1.
      const turned = this.film && made && !thing.gathers ? (kept ?? count) * 3 : 0;
      if (turned) turnSlopes(facing, normals, 0, turned, axes, thing.size, made);
      turnSlopes(facing, normals, turned, count * 3, axes, thing.size);
    }

    const tall = height * (view.focal / Math.max(middle[2], view.near));
    // Pieces tumble about at every distance, so they share a few sizes of their picture.
    const across = Math.max(middle[2], 0.4) / view.focal; // metres in a pixel
    const grains = speckles?.map((speckle) => (speckle.joint === undefined ? coarseness(speckle, across) : across));
    const grained = woven ?? places; // the grain of cloth goes along with it, however it hangs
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
      const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
      const right = Math.min(surface.width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
      const bottom = Math.min(surface.height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      if (left > right || top > bottom) continue; // it falls between the pixels, as most of something small does
      if (hidden.covers(ax, ay, ad, bx, by, bd, cx, cy, cd)) continue;
      const texture = textures?.[face] ? stretched(textures[face], [[ax, ay, ad, ...laid[a]], [bx, by, bd, ...laid[b]], [cx, cy, cd, ...laid[c]]], area) : null;
      const wide = right - left > NARROW;
      if (wide) rows.with(ax, ay, bx, by, cx, cy, area, left, right);
      const [a3, b3, c3] = [a * 3, b * 3, c * 3];
      const [bAcross, bDown, cAcross, cDown] = [bx - ax, by - ay, cx - ax, cy - ay];
      for (let y = top; y <= bottom; y++) {
        if (wide) rows.on(y);
        const last = wide ? rows.last : right;
        const down = y + 0.5 - ay;
        const [ofB, ofC] = [cAcross * down, bAcross * down];
        let inside = false;
        for (let x = wide ? rows.first : left; x <= last; x++) {
          const wb = ((x + 0.5 - ax) * cDown - ofB) / area;
          const wc = (ofC - (x + 0.5 - ax) * bDown) / area;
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
            const u = sa * places[a3] + sb * places[b3] + sc * places[c3] + 0.5;
            const v = 1 - (sa * places[a3 + 1] + sb * places[b3 + 1] + sc * places[c3 + 1]);
            const px = Math.min(small.width - 1, Math.max(0, Math.floor(u * small.width)));
            const py = Math.min(small.height - 1, Math.max(0, Math.floor(v * small.height)));
            paint = small.pixels[py * small.width + px];
            if (paint === CLEAR) continue;
          } else if (speckles && specks[face]) {
            const which = specks[face] - 1;
            const px = (sa * grained[a3] + sb * grained[b3] + sc * grained[c3]) * width;
            const py = (sa * grained[a3 + 1] + sb * grained[b3 + 1] + sc * grained[c3 + 1]) * height;
            const pz = (sa * grained[a3 + 2] + sb * grained[b3 + 2] + sc * grained[c3 + 2]) * deep;
            paint = grainAt(speckles[which], px, py, pz, grains[which], normals, a3);
            if (paint === CLEAR) continue;
          }
          depth[index] = d;
          surface.pixels[index] = texture ? textureAt(texture, x, y, d) : paint;
          this.glow[index] = glows[face] || (thing.glow ? 1 : 0);
          this.ground[index] = 0;
          this.owner[index] = this.drawing;
          this.shine[index] = shines[face];
          this.mirror[index] = mirrors[face];
          this.facing[index] = 0;
          const i = index * 3;
          slopes[i] = sa * facing[a3] + sb * facing[b3] + sc * facing[c3];
          slopes[i + 1] = sa * facing[a3 + 1] + sb * facing[b3 + 1] + sc * facing[c3 + 1];
          slopes[i + 2] = sa * facing[a3 + 2] + sb * facing[b3 + 2] + sc * facing[c3 + 2];
        }
      }
    }
    if (threads) for (const thread of threads) this.thread(thread, seen, places, base, axes, thing);
    if (shining) for (const bulb of shining) this.spot(bulb, base, axes, thing);
  }

  /**
   * A lamp that is on and too small to see from here. Light finds its way to
   * the eye all the same, so it is drawn as a spot that never gets smaller.
   */
  spot({ at, half, ahead, paint }, base, axes, thing) {
    const { view, surface, depth, slopes } = this;
    const { width, height } = surface;
    const place = base.map((value, axis) => value + axes.reduce((sum, way, k) => sum + way[axis] * thing.size[k] * at[k], 0));
    const toEye = view.eye.map((value, axis) => value - place[axis]);
    if ((toEye[0] * axes[2][0] + toEye[1] * axes[2][1] + toEye[2] * axes[2][2]) * ahead <= 0) return; // it shines the other way
    const [right, up, forward] = toView(view, place);
    const size = (half * view.focal) / forward;
    if (forward < 1 || size > SPOT * 2) return; // its triangles do
    const [x, y] = [view.centerX + (right * view.focal) / forward, view.centerY - (up * view.focal) / forward];
    const d = 1 / (forward - BEFORE);
    if (x < 0 || y < 0 || x >= width || y >= height || depth[Math.floor(y) * width + Math.floor(x)] >= d) return; // something is in front of it
    const round = [];
    for (let py = Math.max(0, Math.floor(y - SPOT)); py < Math.min(height, y + SPOT); py++) {
      for (let px = Math.max(0, Math.floor(x - SPOT)); px < Math.min(width, x + SPOT); px++) {
        if (Math.hypot(px + 0.5 - x, py + 0.5 - y) <= SPOT) round.push(py * width + px);
      }
    }
    const share = (Math.PI * SPOT * SPOT) / round.length; // so that it doesn't twinkle as it moves over the pixels
    const glow = dazzling(paint, Math.sqrt(Math.min(1, size / SPOT)) * share); // the further away, the weaker
    for (const index of round) {
      if (depth[index] >= d) continue;
      depth[index] = d;
      surface.pixels[index] = paint;
      this.glow[index] = glow;
      this.ground[index] = 0;
      this.owner[index] = this.drawing;
      this.shine[index] = this.mirror[index] = this.facing[index] = 0;
      for (let k = 0; k < 3; k++) slopes[index * 3 + k] = toEye[k];
    }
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
      glows[face] || thing.glow,
    );
  }

  /** Where the corners of a flat shape are on screen. What is behind the viewer is cut off. */
  onScreen(corners) {
    const { view } = this;
    return clipNear(
      corners.map(({ at, u, v }) => [...toView(view, at), u, v]),
      view.near,
    ).map(([right, up, forward, u, v]) => ({
      x: view.centerX + (right * view.focal) / forward,
      y: view.centerY - (up * view.focal) / forward,
      d: 1 / forward,
      u: u / forward,
      v: v / forward,
    }));
  }

  /**
   * Fill a flat shape. paint(u, v, distance ahead) returns a colour, or CLEAR
   * for a hole. Something full has no holes, so it can wait for its paint until everything is drawn.
   */
  shape(corners, paint, glow = false, ground = false, upright = false, shine = 0, full = false, reflects = 0) {
    const { view, surface, depth, rows } = this;
    const facing = this.normals.push({ normal: normalOf(corners, view.eye), upright, reflects }) - 1;
    const points = this.onScreen(corners);
    if (full) this.unpainted[facing] = { paint, points };
    for (let i = 2; i < points.length; i++) {
      const [a, b, c] = [points[0], points[i - 1], points[i]];
      const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      if (Math.abs(area) < 1e-9) continue;
      const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
      const right = Math.min(surface.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
      const top = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
      const bottom = Math.min(surface.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
      const wide = right - left > NARROW;
      if (wide) rows.with(a.x, a.y, b.x, b.y, c.x, c.y, area, left, right);
      for (let y = top; y <= bottom; y++) {
        if (wide) rows.on(y);
        const last = wide ? rows.last : right;
        const py = y + 0.5;
        let inside = false;
        for (let x = wide ? rows.first : left; x <= last; x++) {
          const px = x + 0.5;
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
          this.glow[index] = glow ? Number(glow) : 0;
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
    if (!unpainted.length) return;
    this.unpainted = [];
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

  /** The plate of a sign. Ornate lettering is part of the plate and fills it. */
  sign(sign, ambient, lamps, stage) {
    const { text, font, size, color: paint = LETTERS, light, shade, plate = '#eae1c6' } = sign;
    const lights = sign.glow ? 1 : LIT_ALREADY;
    const { yaw, corner, tint } = signIn(sign, ambient, lamps, stage);
    const [w, h] = [size[0] / 2, size[1] / 2];
    if (plate) {
      this.shape(
        [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => ({ at: corner(x, y), u: 0, v: 0 })),
        solid(shaded(color(plate), tint)),
        lights,
      );
    }
    if (font === undefined || (font === 'either' && !this.closeTo(sign, corner))) return;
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
      lights,
    );
  }

  /** Is a sign near enough for ornate capitals? Plain letters are clearer until then. Turning the eyes makes no difference. */
  closeTo({ text, size, color: paint = LETTERS }, corner) {
    const { width, height } = lettering(text, { color: paint });
    const away = Math.hypot(...corner(0, 0).map((value, i) => value - this.view.eye[i]));
    return away < ORNATE * Math.min(size[0] / width, size[1] / height);
  }

  /** Plain lettering stays at its real pixel size and appears once it fits its plate. */
  lettersOn(sign, ambient, lamps, stage) {
    const { text, font, size, color: paint = LETTERS } = sign;
    if (font === 'ornate') return;
    const { corner, tint } = signIn(sign, ambient, lamps, stage);
    if (font === 'either' && this.closeTo(sign, corner)) return;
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
  bit(whole, art, lightOn) {
    const { at, color: paint, size, piece, form, seed, landed } = whole;
    if (form === 'drop' && landed) return drawStain(this, whole, paint);
    if (form === 'strip') return drawStrip(this, whole, lightOn, (light) => shaded(color(paint), light));
    const spot = project(this.view, at);
    if (!spot) return;
    if (art && size * spot.scale >= SMALLEST_PIECE * this.looks) return this.piece(art.piece(piece), size * spot.scale, spot, lightOn(at));
    const width = Math.max(this.looks, Math.min(24 * this.looks, Math.round(size * spot.scale)));
    const left = Math.round(spot.x - width / 2);
    const top = Math.round(spot.y - width / 2);
    // From about four pixels on it is worth showing what shape it has.
    const cut = form && width > 3 * this.looks ? outlineOf(form, seed, landed, at) : null;
    const seen = form === 'shard' ? glinting(paint, seed, landed, at) : paint;
    const middle = left + width / 2;
    const centre = top + width / 2;
    for (let y = top; y < top + width; y++) {
      for (let x = left; x < left + width; x++) {
        if (cut && !cut((x + 0.5 - middle) / (width / 2), (y + 0.5 - centre) / (width / 2))) continue;
        if (x < 0 || y < 0 || x >= this.surface.width || y >= this.surface.height) continue;
        if (this.depth[y * this.surface.width + x] <= spot.depth) this.surface.set(x, y, seen);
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

/** Which places within a loose bit, from -1 to 1 across and down, are part of it. A leaf and a shard turn over as they go. */
function outlineOf(form, seed, landed, at) {
  if (form === 'ball' || form === 'drop') return (x, y) => x * x + y * y <= 1;
  if (form === 'shard') return shardOf(seed, landed, at);
  const [sin, cos] = [Math.sin(seed * 2.4), Math.cos(seed * 2.4)];
  const thin = landed ? 0.38 : 0.14 + 0.44 * Math.abs(Math.sin(seed + (at[0] + at[1] + at[2]) * 5));
  return (x, y) => (x * cos + y * sin) ** 2 + ((y * cos - x * sin) / thin) ** 2 <= 1;
}

/** How far a shard of glass has turned over, in radians. It spins faster than a leaf, and lies still once it is down. */
const spun = (seed, at) => seed * 1.7 + (at[0] + at[1] + at[2]) * 9;

/** A splinter of glass: three corners, no two splinters alike, wide when it shows its face and a sliver from the side. */
function shardOf(seed, landed, at) {
  const turn = seed * 2.4 + (landed ? 0 : spun(seed, at) * 0.4);
  const flat = landed ? 0.4 : 0.22 + 0.78 * Math.abs(Math.sin(spun(seed, at)));
  const corners = [0, 1.7 + 0.7 * Math.sin(seed * 5.1), 3.9 + 0.7 * Math.sin(seed * 3.3)].map((away, i) => {
    const long = i ? 0.75 + 0.25 * Math.sin(seed * 7.7 + i) : 1;
    // It turns over around a line of its own, so that is the way it gets narrow. On the ground it is seen at a slant.
    return landed ? [Math.cos(turn + away) * long, Math.sin(turn + away) * long * flat] : leaning(Math.cos(away) * long, Math.sin(away) * long * flat, turn);
  });
  const way = Math.sign(crossing(corners[0], corners[1], corners[2])) || 1;
  return (x, y) => corners.every((corner, i) => crossing(corner, corners[(i + 1) % 3], [x, y]) * way >= -0.06);
}

const leaning = (x, y, turn) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
const crossing = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);

/** The color of a shard: it flashes for a moment when it turns its face to the light, and is darker from the side. */
function glinting(paint, seed, landed, at) {
  const faces = Math.abs(Math.sin(landed ? seed * 1.7 : spun(seed, at)));
  if (faces > 0.93) return mix(paint, '#ffffff', 0.8);
  return faces > 0.45 ? paint : mix(paint, '#3b3a44', 0.3);
}

const MOST_DOTS = 24; // in one streak

/** The places of a quick bit from where it is back to where it was a moment ago, one for each of its own widths. */
function streakOf({ at, velocity, landed, streaks, size }, view) {
  if (landed) return [at];
  const back = velocity.map((speed) => -speed * streaks);
  const [here, there] = [project(view, at), project(view, at.map((value, i) => value + back[i]))];
  if (!here || !there) return [at];
  const dots = Math.min(MOST_DOTS, 1 + Math.floor(Math.hypot(there.x - here.x, there.y - here.y) / Math.max(1, size * here.scale)));
  return Array.from({ length: dots }, (_, i) => at.map((value, k) => value + (back[k] * i) / dots));
}

/** Everything to draw, and the number each has in Renderer.owner. */
const bounds = new WeakMap();

/** The eight corners of the box a model fits in, with a little to spare for one that bends. */
function boundsOf(places) {
  if (!bounds.has(places)) {
    const ends = [0, 1, 2].map((k) => {
      let [low, high] = [Infinity, -Infinity];
      for (let i = k; i < places.length; i += 3) {
        if (places[i] < low) low = places[i];
        if (places[i] > high) high = places[i];
      }
      return [low - SPARE, high + SPARE];
    });
    bounds.set(places, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [ends[0][i & 1], ends[1][(i >> 1) & 1], ends[2][i >> 2]]));
  }
  return bounds.get(places);
}

function sorted(stage, shows = () => true) {
  const everything = [...stage.things.values()];
  const ids = new Map(everything.map((thing, i) => [thing, i + 1])); // hiding one thing leaves the others theirs
  const visible = everything.filter((thing) => isShown(thing) && shows(thing));
  return { ids, held: visible.filter((thing) => thing.held !== null), inRoom: visible.filter((thing) => thing.held === null) };
}

const SIDES = ['front', 'back', 'left', 'right', 'top', 'bottom'];

/** All that decides how an object looks from where the eye is, before the light falls on it. Null for people, arms and fish, who are hardly ever still. */
function lookNow(thing, id, art, { camera, time }) {
  if (thing.shape === 'card' || thing.shape === 'arm' || thing.swims) return null;
  // As in model(), four points tell where all the others are.
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].flatMap((corner) => place(thing, corner, camera));
  const solid = solidFor(thing, art, time);
  const look = [id, solid, Boolean(thing.glow), ...thing.size, ...corners];
  if (solid) return look;
  const { picture, mirrored } = artFor(thing, art, camera.eye, time);
  return [...look, thing.shape, thing.color, mirrored, picture?.frame(time, thing), ...SIDES.map((side) => sideOf(thing, side, art)?.frame(time, thing))];
}

/** Which way a sign faces, where places on it are in the room, and the light on it. */
function signIn({ at, facing, on, glow = false }, ambient, lamps, stage) {
  const board = on && stage.thing(on);
  const turned = toRadians(facingDegrees(facing));
  const yaw = turned + (board ? toRadians(facingOf(board)) : 0);
  const outward = [-Math.sin(turned) * 0.04, -Math.cos(turned) * 0.04];
  const corner = (x, y) => {
    const point = [at[0] + x * Math.cos(turned) + outward[0], at[1] + y, at[2] - x * Math.sin(turned) + outward[1]];
    return board ? place(board, point, stage.camera) : point;
  };
  return { yaw, corner, tint: glow ? [1, 1, 1] : lightAt(corner(0, 0), ambient, lamps, [-Math.sin(yaw), 0, -Math.cos(yaw)]) };
}

/** The signs to be seen. One that is on a thing comes and goes with it, also in a puddle, which leaves out most things. */
const signsOf = ({ room, things }) => (room.signs ?? []).filter(({ on }) => !on || (things.has(on) && isShown(things.get(on))));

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

const lit = (paint, tint) => (paint === CLEAR ? CLEAR : shaded(paint, tint));

const shaded = (paint, [r, g, b]) => solidOf((paint & 255) * r, ((paint >> 8) & 255) * g, ((paint >> 16) & 255) * b);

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

/** Which way a box is as thin as paper: 0 across, 1 up, 2 deep. -1 for none, and for a wire, which is thin two ways. */
function thinWay(size) {
  const thin = size.findIndex((metres) => metres < PAPER);
  return thin === size.findLastIndex((metres) => metres < PAPER) ? thin : -1;
}

/**
 * Which way corners of a model face in the room. Stretching a solid one way
 * flattens its slopes the other way, so it matters how big it was `made`.
 */
function turnSlopes(facing, normals, from, to, axes, size, made = [1, 1, 1]) {
  const [[xe, xh, xn], [ye, yh, yn], [ze, zh, zn]] = axes.map((axis, k) => axis.map((value) => (value * made[k]) / size[k]));
  for (let i = from; i < to; i += 3) {
    const nx = normals[i];
    const ny = normals[i + 1];
    const nz = normals[i + 2];
    facing[i] = nx * xe + ny * ye + nz * ze;
    facing[i + 1] = nx * xh + ny * yh + nz * zh;
    facing[i + 2] = nx * xn + ny * yn + nz * zn;
  }
}

/** Is it a solid thing with a depth, even before its model has loaded? */
const isDeep = ({ shape }) => shape === 'box' || shape === 'model';

/** The solid to draw a model with: from its model file, or else its picture puffed up. */
function solidFor(thing, art, time = 0) {
  if (thing.gathers) return hanging(solidFor({ ...thing, gathers: null }, art, time), thing);
  if (thing.shard) return brokenUp(solidFor({ ...thing, shard: null }, art, time) ?? plainEgg(thing.color), thing.shard);
  if (thing.shape !== 'model' && !thing.model) return null; // a panel can have a model too
  if (thing.line) return thing.cloth ? hungAlong(thing) : ropeThrough(thing);
  const whole = art.get(thing.model)?.solid;
  const made = inItsColor(thing.lampsOn ? litUp(whole) : whole, thing.color); // in this order, so that the lamps of far away get the car's color round them
  if (made && thing.shaped) return reshaped(thing, made, art);
  if (made ? !made.pictured.length : thing.model) return made ?? null;
  const picture = artFor(thing, art).picture?.frame(time, thing);
  if (made) return picture ? withPicture(made, picture) : made;
  return picture ? puffedUp(picture) : null;
}

const latest = new Map(); // the last solid made for each thing that changes shape, by its name

/** A solid that only stays the same for as long as key does. */
function lasting({ name }, key, make) {
  if (latest.get(name)?.key !== key) latest.set(name, { key, solid: make() });
  return latest.get(name).solid;
}

/** A rope or leash, through the points it runs through now. */
const ropeThrough = (thing) =>
  lasting(thing, thing.line.join(), () => solidFrom({
    size: thing.size,
    parts: [{ tube: thing.line.map((point) => [...point, thing.rope]), round: 6, steps: 2, color: thing.color, thin: true }],
  }));

/** Cloth that hangs along its line now. */
const hungAlong = (thing) => lasting(thing, thing.line, () => clothAlong(thing.line, { size: thing.size, color: thing.color, drawn: thing.drawn, ...thing.cloth }));

/** Something soft, part of the way to its other shapes. They have the same corners, so each corner moves on its own. */
const reshaped = (thing, usual, art) =>
  lasting(thing, thing.shaped.join(), () => {
    const others = thing.shapes.map((path) => art.get(path)?.solid);
    const mixed = (list) => usual[list].map((value, i) => others.reduce((sum, other, k) => sum + (other ? (other[list][i] - value) * thing.shaped[k] : 0), value));
    return { ...usual, places: mixed('places'), normals: mixed('normals') };
  });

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
  if (thing.glow || thing.shape === 'panel' || thing.shape === 'arm' || thing.shape === 'mirror') return null; // panels block light as walls do
  const [width, height, deep = 0] = thing.size;
  const reach = Math.hypot(width, height, deep) / 2;
  const at = [thing.at[0], thing.at[1] + (thing.shard ? 0 : height / 2), thing.at[2]];
  if (thing.shape === 'card') {
    const { picture } = artFor(thing, art);
    return picture && { name: thing.name, id, key: casterKey(thing, id, thing.pose), at, reach, size: thing.size, picture: picture.frame(stage.time, thing) };
  }
  const solid = thing.shape === 'model' ? solidFor(thing, art, stage.time) : CUBE;
  if (!solid) return null;
  const key = casterKey(thing, id, thing.line?.at(-1).map((value) => value.toFixed(2)).join(' '));
  if (!worldly.has(solid)) worldly.set(solid, new Map());
  const known = worldly.get(solid);
  return {
    name: thing.name,
    id,
    key,
    loose: Boolean(thing.shard),
    at,
    reach: thing.tip || thing.roll || thing.open || thing.ride ? reach * 2 : reach, // it may have swung out
    order: solid.blocking,
    /** Its points where they are now, and the pieces they make. */
    get placed() {
      const last = known.get(thing.name);
      if (last?.key === key && last.size === thing.size.join()) return last;
      const { places } = solid;
      // As in model(), four points tell where all the others are.
      const base = place(thing, [0, 0, 0], stage.camera);
      const [x, y, z] = [[width, 0, 0], [0, height, 0], [0, 0, deep]].map((side) => place(thing, side, stage.camera).map((value, k) => value - base[k]));
      const points = new Float64Array(places.length);
      for (let i = 0; i < places.length; i += 3) {
        for (let k = 0; k < 3; k++) points[i + k] = base[k] + places[i] * x[k] + places[i + 1] * y[k] + places[i + 2] * z[k];
      }
      const placed = { key, size: thing.size.join(), points, pieces: piecesOf(points, solid.blocking) };
      known.set(thing.name, placed);
      return placed;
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
  const yaw = toRadians(card && !thing.flat ? camera.yaw : thing.yaw);
  return [
    thing.at[0] + x * Math.cos(yaw) + z * Math.sin(yaw),
    thing.at[1] + y,
    thing.at[2] - x * Math.sin(yaw) + z * Math.cos(yaw),
  ];
}

/** Where opening, rolling and tipping take a point on a thing, before the thing itself is put in its place. */
function turnedInPlace(thing, [x, y, z]) {
  const [width, height] = thing.size;
  if (thing.twist) {
    const angle = toRadians(thing.twist);
    [x, z] = [x * Math.cos(angle) + z * Math.sin(angle), z * Math.cos(angle) - x * Math.sin(angle)];
  }
  if (thing.open && thing.hinge === 'back') {
    // A lid: up and over, round the back of its base.
    const angle = toRadians(thing.open * thing.swing);
    const reach = (thing.size[2] ?? 0) / 2 - z;
    [y, z] = [y * Math.cos(angle) + reach * Math.sin(angle), z + reach * (1 - Math.cos(angle)) + y * Math.sin(angle)];
  } else if (thing.open) {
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
  if (thing.ride) return swayed(thing.ride, [x, y, z], height);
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
