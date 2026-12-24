// The arms of the person on the feed, seen from their own eyes. An arm is
// flat pictures on real bones: it hangs from the shoulder, bends at the elbow
// and the wrist, and ends where the hand is. So a hand has its true size and
// never comes without its arm, whatever it is doing. The light falls on it as
// on something round. The move "reach" says where a hand goes.

import { toRadians, toView, turnBetween } from './camera.js';
import { FEED } from './config.js';
import { CLEAR, Surface, color, mix } from './surface.js';
import { lookOf } from './looks.js';
import { facingOf } from './mounts.js';
import { shrunk } from './shrink.js';

/** What a hand can be doing. Each is a look of an arm; "open" is its everyday picture. */
export const HANDS = ['open', 'spread', 'point', 'grip', 'hold', 'pinch', 'take', 'press', 'steer', 'cup', 'drop', 'tug'];

// Every picture of a hand has its wrist in the same place, and so has every picture of an arm.
const WRIST = 94 / 144; // of the way down a picture of a hand
const BARE_WRIST = 14 / 262; // and of a bare arm, whose elbow and shoulder are as far below that as the bones are long
const BARE = [64 / 116, 262 / 144]; // the size of a bare arm, compared with that of a hand

const FOREARM = 0.25; // metres from the elbow to the wrist
const UPPER = 0.29; // and from the shoulder to the elbow
const STRETCHED = 0.97; // how straight an arm gets before the body leans along
const LEAN = 0.12; // metres the shoulder and the body go along at most; a hand that has to go further does not get there
const GOES_ALONG = 0.38; // metres from the shoulder; for anything further away it starts to go along
const SHOULDER = [0.17, -0.25, -0.08]; // metres to the side, up and ahead of the eyes
const RESTING = [0.21, -0.78, 0.12]; // where a hand hangs when it is not doing anything
const STRIDE = 1.2; // metres she walks while an arm swings from back to front
const SWINGS = 0.13; // metres a hanging hand swings to the front and back
const ELBOW = [0.45, -1, -0.25]; // which way elbows point: aside, up, ahead
const TWIST = 50; // degrees the head can turn before the shoulders come along
const CATCHING_UP = 5; // how quickly the shoulders turn to where someone walks
const BEYOND = 0.15; // metres an arm goes on past the shoulder, so that its end is never seen
const BENDS = 0.032; // metres on each side of a joint that bend with it
const PIECE = 0.02; // metres; an arm is drawn in strips no longer than this
const NEAR = 0.06; // metres in front of the eye
const AHEAD = { point: 50, pinch: 20, take: 20 }; // degrees that a hand which touches things with its fingertips points away from the viewer
const THICK = { grip: 0.025, hold: 0.025 }; // metres that the back of a closed hand is nearer than that of an open one, so that it hides what goes through it
const LIFT = 0.05; // metres a hand rises on its way, for every metre it goes
const ASIDE = 0.07; // and metres it swings out to its own side
const FULL_CURVE = 0.4; // metres; on a shorter way than this it comes over things less
const CLEARS = 0.012; // metres a hand stays in front of what it holds
const FOLLOWS = 0.6; // how much of the turning of a wheel or a handle the wrist of a hand on it goes along with
const SWAY = 0.0035; // metres a hand that holds nothing moves about
const ROUND = 9; // pixels from the edge of a picture before it faces the viewer
const COARSE = 1.5; // pixels of the feed for each pixel of an arm, about as many as for people close by
const SIZES = 12; // copies of a picture to choose from, for each time it gets twice as large; more would only take time to make
const FLATTER = 0.8; // how round an arm looks; the pictures have some shading of their own

const add = (a, b, by = 1) => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => add([0, 0, 0], a, 1 / (Math.hypot(...a) || 1));
const mixed = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
const sideways = (thing, [x, y, z]) => [thing.hand === 'left' ? -x : x, y, z];

/** Someone's shoulders stay where they are while they look about, up to a point, and follow when they walk. Call it once a frame. */
export function followHead(camera, seconds) {
  const { at, before = at, yaw } = camera;
  camera.body ??= yaw;
  let off = turnBetween(0, camera.body - yaw, 1);
  const walked = camera.carried ? 0 : Math.hypot(at[0] - before[0], at[2] - before[2]);
  const walks = walked > 0.2 * seconds;
  if (walks) off *= Math.exp(-CATCHING_UP * seconds);
  camera.strides = (camera.strides ?? 0) + walked / STRIDE;
  camera.pace = (camera.pace ?? 0) + (Number(walks) - (camera.pace ?? 0)) * (1 - Math.exp(-CATCHING_UP * seconds));
  camera.body = yaw + Math.min(TWIST, Math.max(-TWIST, off));
  camera.before = [...at];
}

/** A point given in metres to the right, up and ahead of the eyes, for a body that faces some way. */
function fromEyes(camera, yaw, pitch, [right, up, ahead]) {
  const [turn, lean] = [toRadians(yaw), toRadians(pitch)];
  const level = ahead * Math.cos(lean) - up * Math.sin(lean);
  const [x, y, z] = camera.viewpoint;
  return [x + right * Math.cos(turn) + level * Math.sin(turn), y + up * Math.cos(lean) + ahead * Math.sin(lean), z - right * Math.sin(turn) + level * Math.cos(turn)];
}

/** Where one end of a hand's journey is now: {} for hanging down, { inFront } of the eyes, { at } in the room, or { at, on } a thing. */
function whereIs(end, thing, { camera, time }, place) {
  if (end.on) return place(end.on, end.at, camera);
  if (end.at) return end.at;
  const swing = Math.sin(Math.PI * (camera.strides ?? 0)) * SWINGS * (camera.pace ?? 0) * (thing.hand === 'left' ? -1 : 1);
  const point = end.inFront ?? add(sideways(thing, RESTING), [0, 0, swing]);
  const seed = thing.hand === 'left' ? 2 : 0;
  const sway = [Math.sin(time * 1.7 + seed), Math.sin(time * 2.3 + seed * 2), 0].map((value) => value * SWAY);
  return end.inFront ? fromEyes(camera, camera.yaw, camera.pitch, add(point, sway)) : fromEyes(camera, camera.body ?? camera.yaw, 0, point);
}

/** Put every hand where it has got to. */
export function moveHands(stage, place) {
  for (const thing of stage.things.values()) {
    if (thing.shape !== 'arm' || !thing.visible) continue;
    const { from, to, amount, over = 0 } = thing.reach;
    const [start, end] = [from, to].map((point) => whereIs(point, thing, stage, place));
    const far = Math.hypot(...less(end, start));
    const half = Math.sin(Math.PI * amount);
    const landing = (amount ** 4 * (1 - amount)) / 0.08192; // 1 when four fifths of the way is done
    const body = toRadians(stage.camera.body ?? stage.camera.yaw);
    thing.at = mixed(start, end, amount);
    thing.at[1] += far * LIFT * half + over * Math.min(1, far / FULL_CURVE) * landing;
    thing.at = add(thing.at, [Math.cos(body), 0, -Math.sin(body)], far * ASIDE * half * (thing.hand === 'left' ? -1 : 1));
    thing.yaw = stage.camera.yaw;
    thing.follows = to.on ? turnedSince(to, stage.camera) * FOLLOWS * amount : 0;
  }
}

/** How many degrees what a hand is on has turned like a wheel since the hand went for it, clockwise as they see it. */
function turnedSince({ on, rolled }, { eye }) {
  const yaw = toRadians(facingOf(on));
  const inFront = (on.at[0] - eye[0]) * Math.sin(yaw) + (on.at[2] - eye[2]) * Math.cos(yaw) > 0;
  return (on.roll - rolled) * (inFront ? -1 : 1); // a thing rolls the other way for whoever is behind it
}

/** How far from the wrist a hand holds things now, as metres to the right and up. */
const holdsNow = ({ grasp: { from, to, amount }, looks }) => mixed(lookOf(looks[from])?.holds ?? [0, 0.1], lookOf(looks[to])?.holds ?? [0, 0.1], amount);

/** How many metres an arm is too short for where its hand should be. */
export function shortOf(thing, camera) {
  const holds = holdsNow(thing);
  const { wrist, up } = bonesOf(thing, camera, camera.view(FEED.width, FEED.height), holds);
  return Math.max(0, Math.hypot(...less(add(wrist, up, holds[1]), thing.at)) - Math.hypot(CLEARS, holds[0]));
}

/**
 * The picture of a hand now, how far from the wrist it holds things, as metres to the right and up, how many
 * degrees it points ahead, and how many metres its back is nearer than when it is open.
 */
function handNow({ grasp: { from, to, amount }, looks, art: everyday }, art) {
  const looksLike = (pose, share) => {
    const look = lookOf(looks[pose]) ?? { art: everyday };
    const { frames = 1 } = look;
    return { picture: (art.get(look.art) ?? art.get(everyday))?.piece(Math.round(share * (frames - 1))) };
  };
  const holds = holdsNow({ grasp: { from, to, amount }, looks });
  const ahead = (AHEAD[from] ?? 0) * (1 - amount) + (AHEAD[to] ?? 0) * amount;
  let [pose, share] = [to, amount]; // which of its looks a hand has, and how far it is closed
  if (from !== to && to === 'open') [pose, share] = [from, 1 - amount];
  else if (from !== to && from !== 'open') [pose, share] = amount < 0.5 ? [from, 1 - 2 * amount] : [to, 2 * amount - 1];
  return { ...looksLike(pose, share), holds, ahead, thick: (THICK[pose] ?? 0) * share };
}

/**
 * Where the joints of an arm are, from where its hand is. up: which way the
 * hand points. It faces the viewer, and goes on in line with the forearm,
 * apart from the degrees that it is turned at the wrist, and points ahead.
 */
export function bonesOf(thing, camera, view, holds, ahead = 0) {
  const body = camera.body ?? camera.yaw;
  const joint = fromEyes(camera, body, 0, sideways(thing, SHOULDER));
  let shoulder = joint;
  const pole = less(fromEyes(camera, body, 0, sideways(thing, ELBOW)), camera.viewpoint);
  const ray = unit(less(thing.at, view.eye));
  const held = add(thing.at, ray, -CLEARS);
  const { sinYaw, cosYaw, sinPitch, cosPitch } = view;
  const above = [-sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch];
  const right = unit(cross(above, ray));
  const upright = cross(ray, right);
  let up = upright;
  let wrist;
  let elbow;
  for (let tries = 0; tries < 5; tries++) {
    const side = unit(cross(up, ray));
    wrist = add(add(held, up, -holds[1]), side, -holds[0]);
    let line = less(wrist, joint);
    shoulder = joint;
    let far = Math.hypot(...line);
    const longest = (FOREARM + UPPER) * STRETCHED;
    line = unit(line);
    const stretch = Math.min(1, Math.max(0, (far - GOES_ALONG) / (longest + LEAN - GOES_ALONG)));
    const lean = LEAN * stretch * stretch * (3 - 2 * stretch);
    shoulder = add(joint, line, lean);
    if (far - lean > longest) wrist = add(wrist, line, longest + lean - far);
    far = Math.min(longest, far - lean);
    const along = (UPPER ** 2 - FOREARM ** 2 + far ** 2) / (2 * far);
    const aside = unit(add(pole, line, -dot(pole, line)));
    elbow = add(add(shoulder, line, along), aside, Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2)));
    const fore = unit(less(wrist, elbow));
    // Seen from behind, a forearm has hardly any direction. The hand is upright then.
    const [x, y] = [dot(fore, right), dot(fore, upright) + 0.2];
    const angle = Math.atan2(x, y) + toRadians(thing.turn + thing.follows);
    const flat = add(right.map((value) => value * Math.sin(angle)), upright, Math.cos(angle));
    up = add(flat.map((value) => value * Math.cos(toRadians(ahead))), ray, Math.sin(toRadians(ahead)));
  }
  return { shoulder, elbow, wrist, up };
}

/** Points along a line that turns a corner at a joint, each with the way it goes there. `from` and `to` are metres before and after the joint. */
function bent(joint, before, after, from, to) {
  const spots = [];
  const count = Math.max(1, Math.ceil((to - from) / PIECE));
  for (let i = 0; i <= count; i++) {
    const along = from + ((to - from) * i) / count;
    const t = Math.min(1, Math.max(0, (along + BENDS) / (2 * BENDS)));
    const way = unit(mixed(before, after, t));
    let at = add(joint, along < 0 ? before : after, along);
    if (Math.abs(along) < BENDS) at = add(add(joint, before, -BENDS * (1 - t) ** 2), after, BENDS * t ** 2);
    spots.push({ along, at, way });
  }
  return spots;
}

/** Draw an arm, from the shoulder to the fingertips. */
export function drawArm(renderer, thing, art, camera) {
  const { view } = renderer;
  const { picture, holds, ahead, thick } = handNow(thing, art);
  const { shoulder, elbow, wrist, up } = bonesOf(thing, camera, view, holds, ahead);
  const [upper, fore] = [unit(less(elbow, shoulder)), unit(less(wrist, elbow))];
  const [width, height] = thing.size;
  const inAMetre = view.focal / Math.max(toView(view, wrist)[2], 0.2) / renderer.looks; // of the feed, how many there are in a metre
  const [handUp, handDown] = [height * WRIST, height * (1 - WRIST)];
  const hand = bent(wrist, fore, up, -handDown, handUp).map((spot) => ({ ...spot, v: (handUp - spot.along) / height }));
  const [bareWidth, bareHeight] = [width * BARE[0], height * BARE[1]];
  const top = BARE_WRIST * bareHeight;
  const bare = bent(elbow, upper, fore, FOREARM + top - bareHeight - BEYOND, FOREARM + top).map((spot) => ({ ...spot, v: (FOREARM + top - spot.along) / bareHeight }));
  const skin = art.get(thing.limb)?.frame() ?? plain(thing.color, 0.75);
  ribbon(renderer, bare, bareWidth, skin, bareHeight * inAMetre, CLEARS * 1.5);
  ribbon(renderer, hand, width, picture ?? plain(thing.color, 0.4), height * inAMetre, -thick);
}

const plains = new Map();

/** A plain strip, for an arm that has no pictures yet. wide: how much of the picture it takes up. */
function plain(paint, wide) {
  const key = `${paint} ${wide}`;
  if (!plains.has(key)) {
    const strip = new Surface(40, 80);
    const across = Math.round(40 * wide);
    strip.rect((40 - across) / 2, 0, across, 80, paint);
    strip.frame((40 - across) / 2, 0, across, 80, mix(paint, '#0b0b12', 0.55));
    plains.set(key, strip);
  }
  return plains.get(key);
}

/**
 * A picture along a bent line, from its bottom to its top, turned to the viewer everywhere. The outline comes
 * from the picture itself, and the colours from a copy with pixels as large as those of the feed.
 * onScreen: how many of those it is tall. back: metres to put it further away.
 */
function ribbon(renderer, spots, width, outline, onScreen, back) {
  const { view } = renderer;
  const picture = widened(shrunk(outline, 2 ** (Math.round(Math.log2(onScreen / COARSE) * SIZES) / SIZES)));
  const shape = roundness(picture);
  const edge = spots.map(({ at, way, v }) => {
    const ray = unit(less(at, view.eye));
    const side = unit(cross(way, ray));
    const [left, right] = [-0.5, 0.5].map((share) => {
      const [x, y, forward] = toView(view, add(add(at, side, share * width), ray, back));
      return { x: view.centerX + (x * view.focal) / forward, y: view.centerY - (y * view.focal) / forward, d: 1 / forward, u: share + 0.5, v, near: forward < NEAR };
    });
    return { left, right, side, facing: cross(side, way) };
  });
  for (let i = 1; i < edge.length; i++) {
    const [below, above] = [edge[i - 1], edge[i]];
    if (below.left.near || below.right.near || above.left.near || above.right.near) continue;
    // Towards the viewer is away along the ray.
    const lights = { side: above.side, way: spots[i].way, out: unit(less(view.eye, spots[i].at)) };
    fill(renderer, [below.left, below.right, above.right], outline, picture, shape, lights);
    fill(renderer, [below.left, above.right, above.left], outline, picture, shape, lights);
  }
}

const pixelAt = ({ width, height }, u, v) => Math.min(height - 1, Math.max(0, Math.floor(v * height))) * width + Math.min(width - 1, Math.max(0, Math.floor(u * width)));

/** Paint a triangle. All the looks that fall in one pixel of the feed get the same colour, so an arm has pixels as clear as people have. */
function fill({ surface, depth, glow, ground, owner, shine, mirror, facing, slopes, drawing, looks }, [a, b, c], outline, picture, shape, { side, way, out }) {
  const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
  if (Math.abs(area) < 1e-9) return;
  const first = (...values) => Math.max(0, Math.floor(Math.min(...values) / looks) - 1);
  const last = (size, ...values) => Math.min(size / looks - 1, Math.ceil(Math.max(...values) / looks) + 1);
  const [left, right] = [first(a.x, b.x, c.x), last(surface.width, a.x, b.x, c.x)];
  const [top, bottom] = [first(a.y, b.y, c.y), last(surface.height, a.y, b.y, c.y)];
  for (let row = top; row <= bottom; row++) {
    const y = (row + 0.5) * looks;
    for (let column = left; column <= right; column++) {
      const x = (column + 0.5) * looks;
      const wb = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area;
      const wc = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area;
      const wa = 1 - wb - wc;
      if (wa < 0 || wb < 0 || wc < 0) continue;
      const d = wa * a.d + wb * b.d + wc * c.d;
      const u = (wa * a.u * a.d + wb * b.u * b.d + wc * c.u * c.d) / d;
      const v = (wa * a.v * a.d + wb * b.v * b.d + wc * c.v * c.d) / d;
      const own = outline.pixels[pixelAt(outline, u, v)];
      if (own === CLEAR) continue;
      const from = pixelAt(picture, u, v);
      const paint = picture.pixels[from] === CLEAR ? own : picture.pixels[from];
      const [across, along] = [shape[from * 2], shape[from * 2 + 1]];
      const ahead = Math.sqrt(1 - across * across - along * along);
      for (let look = 0; look < looks * looks; look++) {
        const index = (row * looks + Math.floor(look / looks)) * surface.width + column * looks + (look % looks);
        if (d <= depth[index]) continue;
        surface.pixels[index] = paint;
        depth[index] = d;
        owner[index] = drawing;
        glow[index] = ground[index] = shine[index] = mirror[index] = facing[index] = 0;
        for (let k = 0; k < 3; k++) slopes[index * 3 + k] = side[k] * across + way[k] * along + out[k] * ahead;
      }
    }
  }
}

const wider = new WeakMap(); // for each picture, the same one with a wider edge

/** The colours along the edge of a picture carry on one pixel further, so that its outline never cuts through empty ones. */
function widened(picture) {
  if (!wider.has(picture)) {
    const { width, height, pixels } = picture;
    const copy = new Surface(width, height);
    copy.pixels.set(pixels);
    for (let i = 0; i < pixels.length; i++) {
      if (pixels[i] !== CLEAR) continue;
      const x = i % width;
      const beside = [[-1, x > 0], [1, x < width - 1], [-width, i >= width], [width, i < pixels.length - width]];
      const [step] = beside.find(([by, inside]) => inside && pixels[i + by] !== CLEAR) ?? [0];
      copy.pixels[i] = pixels[i + step];
    }
    wider.set(picture, copy);
  }
  return wider.get(picture);
}

const shapes = new WeakMap(); // for each picture, which way its pixels face

/** Which way each pixel of a cut-out faces, to the right and up, as if it were round: more and more to the side near its edges. */
function roundness(picture) {
  if (shapes.has(picture)) return shapes.get(picture);
  const { width, height, pixels } = picture;
  const reach = (ROUND * height) / 144;
  const inside = new Float32Array(width * height);
  const step = (index, from, far) => (inside[index] = Math.min(inside[index], (from >= 0 ? inside[from] : 0) + far));
  for (let i = 0; i < pixels.length; i++) inside[i] = pixels[i] === CLEAR ? 0 : reach;
  // Metres to the nearest edge, worked out going down and then going up.
  for (const way of [1, -1]) {
    for (let n = 0; n < pixels.length; n++) {
      const i = way > 0 ? n : pixels.length - 1 - n;
      const x = i % width;
      if (x > 0 && x < width - 1) for (const [aside, far] of [[-way, 1], [-way * width, 1], [-way * (width + 1), 1.4], [-way * (width - 1), 1.4]]) if (i + aside >= 0 && i + aside < pixels.length) step(i, i + aside, far);
    }
  }
  const high = inside.map((far) => Math.sqrt(1 - (1 - far / reach) ** 2) * reach);
  const shape = new Float32Array(pixels.length * 2);
  const at = (x, y) => high[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];
  const off = Math.max(1, Math.round(height / 72)); // how far to the sides to look, so that coarse pictures are as round as fine ones
  const apart = 6 * off;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!(at(x, y) || at(x - off, y) || at(x + off, y) || at(x, y - off) || at(x, y + off))) continue; // empty all around
      let [dx, dy] = [0, 0];
      for (let k = -1; k <= 1; k++) {
        dx += at(x - off, y + k) - at(x + off, y + k);
        dy += at(x + k, y + off) - at(x + k, y - off);
      }
      const slope = Math.hypot(dx / apart, dy / apart, 1);
      shape[(y * width + x) * 2] = (FLATTER * dx) / apart / slope;
      shape[(y * width + x) * 2 + 1] = (FLATTER * dy) / apart / slope;
    }
  }
  shapes.set(picture, shape);
  return shape;
}

/** What an arm starts out with, on top of what every thing has. */
export const newArm = ({ hand = 'right', limb }) => ({
  hand,
  limb, // the picture of its bare arm
  reach: { from: {}, to: {}, amount: 1, over: 0 }, // the journey its hand is on, and the metres it comes over things
  grasp: { from: 'open', to: 'open', amount: 1 }, // and what its fingers are doing
  turn: 0, // degrees the hand is bent aside at the wrist
  follows: 0, // and how many more because what it holds turns
});
