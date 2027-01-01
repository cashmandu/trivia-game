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
export const HANDS = ['open', 'spread', 'point', 'grip', 'hold', 'pinch', 'take', 'press', 'steer', 'cup', 'drop', 'tug', 'palm', 'pen', 'drum'];

// Every picture of a hand has its wrist in the same place, and so has every picture of an arm.
const WRIST = 94 / 144; // of the way down a picture of a hand
const BARE_WRIST = 14 / 262; // and of a bare arm, whose elbow and shoulder are as far below that as the bones are long
const BARE = [64 / 116, 262 / 144]; // the size of a bare arm, compared with that of a hand

const FOREARM = 0.25; // metres from the elbow to the wrist
const UPPER = 0.29; // and from the shoulder to the elbow
const STRETCHED = 0.97; // how straight an arm gets before the body leans along
const DEEP = 0.09; // metres from the front of a purse to the back of it, with room for a hand in between
const CUFF = 0.05; // metres of the arm that the glove or cuff hides, which would come through the hand where that is bent far
const LEAN = 0.12; // metres the shoulder and the body go along at most, as long as that is enough
const BOWS = 0.13; // and how much further someone bends forward for what is still out of reach, if the arm says "bows"
const GOES_ALONG = 0.38; // metres from the shoulder; for anything further away it starts to go along
const SHOULDER = [0.17, -0.25, -0.08]; // metres to the side, up and ahead of the eyes
const RESTING = [0.21, -0.78, 0.12]; // where a hand hangs when it is not doing anything
const STRIDE = 1.2; // metres she walks while an arm swings from back to front
const SWINGS = 0.13; // metres a hanging hand swings to the front and back
const ELBOW = [0.45, -1, -0.25]; // which way elbows point: aside, up, ahead
const TWIST = 50; // degrees the head can turn before the shoulders come along
const CATCHING_UP = 5; // how quickly the shoulders turn to where someone walks
const WITH_HANDS = 12; // and to what her hands are doing
const BEYOND = 0.15; // metres an arm goes on past the shoulder, so that its end is never seen
const BENDS = 0.032; // metres on each side of a joint that bend with it
const PIECE = 0.02; // metres; an arm is drawn in strips no longer than this
const NEAR = 0.06; // metres in front of the eye
const AHEAD = { point: 50, pinch: 20, take: 20 }; // degrees that a hand which touches things with its fingertips points away from the viewer, unless its look has an "ahead" of its own
const THICK = { grip: 0.025, hold: 0.025 }; // metres that the back of a closed hand is nearer than that of an open one, so that it hides what goes through it
const LIFT = 0.05; // metres a hand rises on its way, for every metre it goes
const ASIDE = 0.07; // and metres it swings out to its own side
const FULL_CURVE = 0.4; // metres; on a shorter way than this it comes over things less
const CLEARS = 0.012; // metres a hand stays in front of what it holds
const FOLLOWS = 0.6; // how much of the turning of a wheel or a handle the wrist of a hand on it goes along with
const LEVEL = 0.25; // how much the hand rises when something heavy hangs from it, 0 being level and 1 straight up
const HANGS = 0.05; // metres that something which hangs from a hand comes above the spot the hand holds, at most
const HIGH_UP = [0.35, 0.75]; // how far up the eyes look at a hand that starts to be too high for that, and at one that is, 1 being straight up
const MOST_AHEAD = Math.PI / 3; // how far a hand points away for that; a flat picture turned any further is only a line
const TURNS = 9; // how quickly it gets that way
const SWAY = 0.0035; // metres a hand that is held up moves about, unless it is "steady"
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

/** Someone's shoulders stay where they are while they look about, up to a point, and follow when they walk or do something with their hands. Call it once a frame. */
export function followHead(camera, seconds, { busy = false, shows = false } = {}) {
  const { at, before = at, yaw } = camera;
  camera.body ??= yaw;
  let off = turnBetween(0, camera.body - yaw, 1);
  const walked = camera.carried ? 0 : Math.hypot(at[0] - before[0], at[2] - before[2]);
  const walks = walked > 0.2 * seconds;
  if (walks || busy) off *= Math.exp(-(busy ? WITH_HANDS : CATCHING_UP) * seconds);
  camera.showed = shows;
  camera.strides = (camera.strides ?? 0) + walked / STRIDE;
  camera.pace = (camera.pace ?? 0) + (Number(walks) - (camera.pace ?? 0)) * (1 - Math.exp(-CATCHING_UP * seconds));
  camera.body = yaw + Math.min(TWIST, Math.max(-TWIST, off));
  camera.before = [...at];
}

/** Does someone hold something in front of their eyes, or reach for a spot in the room? Not in a seat: there the shoulders stay. */
export const usesHands = ({ things, camera }) =>
  !camera.carried && [...things.values()].some(({ shape, visible, reach }) => shape === 'arm' && visible && Boolean(reach.to.inFront || (reach.to.at && !reach.to.on)));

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
  const sway = [Math.sin(time * 1.7 + seed), Math.sin(time * 2.3 + seed * 2), 0].map((value) => value * (thing.steady ? 0 : SWAY));
  return end.inFront ? fromEyes(camera, camera.yaw, camera.pitch, add(point, sway)) : fromEyes(camera, camera.body ?? camera.yaw, 0, point);
}

/** Put every hand where it has got to. */
export function moveHands(stage, place) {
  // Nobody saw her shoulders until now, so a hand comes up from the right place at once.
  if (!stage.camera.showed && usesHands(stage)) stage.camera.body = stage.camera.yaw;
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

/** A hand grips what hangs from it from above, so its wrist is not in the way of that. Call it once a frame. */
export function carryLevel(stage, seconds) {
  for (const arm of stage.things.values()) {
    if (arm.shape !== 'arm') continue;
    const holds = ({ visible, mount, size }) => visible && mount?.by === arm && mount.at[1] + size[1] < HANGS; // and nothing of it is over the hand
    const helps = arm.reach.to.on?.mount?.by.shape === 'arm'; // it holds what is in the other hand
    const carries = arm.grasp.to === 'grip' && (helps || [...stage.things.values()].some(holds));
    arm.level = arm.visible ? arm.level + (Number(carries) - arm.level) * (1 - Math.exp(-TURNS * seconds)) : 0;
  }
}

/** Point a hand away from the viewer until it is level, or part of the way. Not one that is held high up: the arm is under that. up: which way it points without this. */
function levelled(up, ray, share) {
  const most = Math.hypot(up[1], ray[1]);
  const low = Math.min(1, Math.max(0, (HIGH_UP[1] - ray[1]) / (HIGH_UP[1] - HIGH_UP[0])));
  const by = Math.min(MOST_AHEAD, Math.max(0, Math.atan2(ray[1], up[1]) + Math.acos(Math.min(1, LEVEL / most)))) * share * low;
  return add(up.map((value) => value * Math.cos(by)), ray, Math.sin(by));
}

/** Does a hand show one of the pictures of its strip, for a take? */
const playing = ({ piece, strip }) => Boolean(strip) && piece !== null;

/** How far from the wrist a hand holds things now, as metres to the right and up. */
const holdsNow = ({ piece, strip, grasp: { from, to, amount }, looks }) =>
  playing({ piece, strip }) ? (strip.holds ?? [0, 0.1]) : mixed(lookOf(looks[from])?.holds ?? [0, 0.1], lookOf(looks[to])?.holds ?? [0, 0.1], amount);

/** How many metres an arm is too short for where its hand should be. */
export function shortOf(thing, camera) {
  const holds = holdsNow(thing);
  const { wrist, up } = bonesOf(thing, camera, camera.view(FEED.width, FEED.height), holds);
  return Math.max(0, Math.hypot(...less(add(wrist, up, holds[1]), thing.at)) - Math.hypot(CLEARS, holds[0]));
}

/**
 * The picture of a hand now, how far from the wrist it holds things, as metres to the right and up, how many
 * degrees it points ahead, how many metres its back is nearer than when it is open, how many metres the picture
 * goes on above those of other hands, for something long in the hand, and how wide it is, for something wide.
 * within: the picture of what is behind whatever goes into the thing it holds, such as the back of an open purse.
 */
function handNow(thing, art) {
  const { grasp: { from, to, amount }, looks, art: everyday, strip, piece, size: [width, height] } = thing;
  if (playing(thing)) {
    const held = art.get(strip.art);
    const [wide, tall] = held ? strip.size : [width, height];
    return { picture: (held ?? art.get(everyday))?.piece(piece), holds: holdsNow(thing), ahead: strip.ahead ?? 0, thick: 0, above: tall - height, wide, within: art.get(strip.inside)?.piece(piece) };
  }
  const looksLike = (pose, share) => {
    const look = lookOf(looks[pose]) ?? { art: everyday };
    const { frames = 1 } = look;
    return { picture: (art.get(look.art) ?? art.get(everyday))?.piece(Math.round(share * (frames - 1))) };
  };
  const holds = holdsNow(thing);
  const aheadIn = (pose) => lookOf(looks[pose])?.ahead ?? AHEAD[pose] ?? 0;
  const ahead = aheadIn(from) * (1 - amount) + aheadIn(to) * amount;
  let [pose, share] = [to, amount]; // which of its looks a hand has, and how far it is closed
  if (from !== to && to === 'open') [pose, share] = [from, 1 - amount];
  else if (from !== to && from !== 'open') [pose, share] = amount < 0.5 ? [from, 1 - 2 * amount] : [to, 2 * amount - 1];
  return { ...looksLike(pose, share), holds, ahead, thick: (THICK[pose] ?? 0) * share, above: 0, wide: width };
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
    far -= lean;
    if (thing.bows && far > longest) {
      const bow = Math.min(BOWS, far - longest);
      shoulder = add(shoulder, line, bow);
      far -= bow;
    }
    if (far > longest) wrist = add(wrist, line, longest - far); // does not get there
    far = Math.min(longest, far);
    const along = (UPPER ** 2 - FOREARM ** 2 + far ** 2) / (2 * far);
    const aside = unit(add(pole, line, -dot(pole, line)));
    elbow = add(add(shoulder, line, along), aside, Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2)));
    const fore = unit(less(wrist, elbow));
    // Seen from behind, a forearm has hardly any direction. The hand is upright then.
    const [x, y] = [dot(fore, right), dot(fore, upright) + 0.2];
    const angle = Math.atan2(x, y) + toRadians(thing.turn + thing.follows);
    const flat = add(right.map((value) => value * Math.sin(angle)), upright, Math.cos(angle));
    up = add(flat.map((value) => value * Math.cos(toRadians(ahead))), ray, Math.sin(toRadians(ahead)));
    if (thing.level > 0) up = levelled(up, ray, thing.level);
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
  const { picture, holds, ahead, thick, above, wide, within } = handNow(thing, art);
  const { shoulder, elbow, wrist, up } = bonesOf(thing, camera, view, holds, ahead);
  const [upper, fore] = [unit(less(elbow, shoulder)), unit(less(wrist, elbow))];
  const [width, height] = thing.size;
  const inAMetre = view.focal / Math.max(toView(view, wrist)[2], 0.2) / renderer.looks; // of the feed, how many there are in a metre
  const [handUp, handDown] = [height * WRIST + above, height * (1 - WRIST)];
  const hand = bent(wrist, fore, up, -handDown, handUp).map((spot) => ({ ...spot, v: (handUp - spot.along) / (height + above) }));
  const [bareWidth, bareHeight] = [width * BARE[0], height * BARE[1]];
  const top = BARE_WRIST * bareHeight;
  const bare = bent(elbow, upper, fore, FOREARM + top - bareHeight - BEYOND, FOREARM + top - (top + CUFF) * Math.max(thing.level, Math.min(1, ahead / AHEAD.point))).map((spot) => ({ ...spot, v: (FOREARM + top - spot.along) / bareHeight }));
  const skin = art.get(thing.limb)?.frame() ?? plain(thing.color, 0.75);
  ribbon(renderer, bare, bareWidth, skin, bareHeight * inAMetre, CLEARS * 1.5);
  ribbon(renderer, hand, wide, picture ?? plain(thing.color, 0.4), (height + above) * inAMetre, -thick);
  if (within) ribbon(renderer, hand, wide, within, (height + above) * inAMetre, DEEP, true);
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
 * from the picture itself, evened out, and the colours from a copy with pixels as large as those of the feed.
 * onScreen: how many of those it is tall. back: metres to put it further away. fits: it stays as large on
 * screen as it would be without that, so that two pictures of one thing still meet.
 */
function ribbon(renderer, spots, width, outline, onScreen, back, fits = false) {
  const { view } = renderer;
  const picture = widened(shrunk(outline, 2 ** (Math.round(Math.log2(onScreen / COARSE) * SIZES) / SIZES)));
  const shape = roundness(picture);
  const even = evened(outline);
  const edge = spots.map(({ at, way, v }) => {
    const ray = unit(less(at, view.eye));
    const side = unit(cross(way, ray));
    const larger = fits ? 1 + back / Math.hypot(...less(at, view.eye)) : 1;
    const [left, right] = [-0.5, 0.5].map((share) => {
      const [x, y, forward] = toView(view, add(add(at, side, share * width * larger), ray, back));
      return { x: view.centerX + (x * view.focal) / forward, y: view.centerY - (y * view.focal) / forward, d: 1 / forward, u: share + 0.5, v, near: forward < NEAR };
    });
    return { left, right, side, facing: cross(side, way) };
  });
  for (let i = 1; i < edge.length; i++) {
    const [below, above] = [edge[i - 1], edge[i]];
    if (below.left.near || below.right.near || above.left.near || above.right.near) continue;
    // Towards the viewer is away along the ray.
    const lights = { side: above.side, way: spots[i].way, out: unit(less(view.eye, spots[i].at)) };
    fill(renderer, [below.left, below.right, above.right], even, picture, shape, lights);
    fill(renderer, [below.left, above.right, above.left], even, picture, shape, lights);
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
  // This runs for every pixel of an arm, so everything it needs is taken out of its lists first.
  const { width, pixels } = surface;
  const [acx, acy, abx, aby] = [c.x - a.x, c.y - a.y, b.x - a.x, b.y - a.y];
  const [au, bu, cu, av, bv, cv] = [a.u, b.u, c.u, a.v, b.v, c.v];
  const [ad, bd, cd] = [a.d, b.d, c.d];
  const [sideX, sideY, sideZ] = side;
  const [wayX, wayY, wayZ] = way;
  const [outX, outY, outZ] = out;
  const { painted, width: wide, height: tall } = outline;
  for (let row = top; row <= bottom; row++) {
    const dy = (row + 0.5) * looks - a.y;
    let entered = false;
    for (let column = left; column <= right; column++) {
      const dx = (column + 0.5) * looks - a.x;
      const wb = (dx * acy - acx * dy) / area;
      const wc = (abx * dy - dx * aby) / area;
      const wa = 1 - wb - wc;
      if (wa < 0 || wb < 0 || wc < 0) {
        if (entered) break; // out on the other side
        continue;
      }
      entered = true;
      const d = wa * ad + wb * bd + wc * cd;
      const u = (wa * au * ad + wb * bu * bd + wc * cu * cd) / d;
      const v = (wa * av * ad + wb * bv * bd + wc * cv * cd) / d;
      // In between four pixels of the outline, more than half of what is around has to be painted.
      const x = Math.min(wide - 1, Math.max(0, u * wide - 0.5));
      const y = Math.min(tall - 1, Math.max(0, v * tall - 0.5));
      const corner = Math.floor(y) * wide + Math.floor(x);
      const [next, below] = [x < wide - 1 ? 1 : 0, y < tall - 1 ? wide : 0];
      const [aside, down] = [x % 1, y % 1];
      const high = painted[corner] * (1 - aside) + painted[corner + next] * aside;
      const low = painted[corner + below] * (1 - aside) + painted[corner + below + next] * aside;
      if (high * (1 - down) + low * down < 0.5) continue;
      const from = pixelAt(picture, u, v);
      const paint = picture.pixels[from];
      if (paint === CLEAR) continue;
      const across = shape[from * 2];
      const along = shape[from * 2 + 1];
      const ahead = Math.sqrt(1 - across * across - along * along);
      const facesX = sideX * across + wayX * along + outX * ahead;
      const facesY = sideY * across + wayY * along + outY * ahead;
      const facesZ = sideZ * across + wayZ * along + outZ * ahead;
      for (let look = 0; look < looks * looks; look++) {
        const index = (row * looks + Math.floor(look / looks)) * width + column * looks + (look % looks);
        if (d <= depth[index]) continue;
        pixels[index] = paint;
        depth[index] = d;
        owner[index] = drawing;
        glow[index] = ground[index] = shine[index] = mirror[index] = facing[index] = 0;
        slopes[index * 3] = facesX;
        slopes[index * 3 + 1] = facesY;
        slopes[index * 3 + 2] = facesZ;
      }
    }
  }
}

const evens = new WeakMap(); // for each picture, how much is painted around each of its pixels

/** How much is painted around each pixel of a picture, 0 to 1. Where that is more than half is inside an outline that runs evenly at any angle, without the odd pixel that sticks out. */
function evened(picture) {
  if (!evens.has(picture)) {
    const { width, height, pixels } = picture;
    const painted = new Float32Array(width * height);
    for (let i = 0; i < painted.length; i++) {
      const x = i % width;
      for (const [aside, counts] of [[-1, 1], [0, 2], [1, 1]]) {
        if (x + aside < 0 || x + aside >= width) continue;
        // Above the top and below the bottom a picture goes on: a glove goes on in its sleeve.
        const above = i < width ? i : i - width;
        const under = i + width < painted.length ? i + width : i;
        for (const [from, weighs] of [[above, 1], [i, 2], [under, 1]]) if (pixels[from + aside] !== CLEAR) painted[i] += (counts * weighs) / 16;
      }
    }
    evens.set(picture, { width, height, painted });
  }
  return evens.get(picture);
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

/** Put a hand somewhere in the room at once, for a take that says where it is in each picture. */
export function holdAt(arm, at) {
  arm.reach = { from: { at }, to: { at }, amount: 1, over: 0 };
}

/** The same for its fingers. closed: 0 to 1, how far they are along in the pictures of that pose. */
export function grasps(arm, pose, closed) {
  arm.piece = null;
  arm.grasp = { from: pose, to: pose, amount: closed };
}

/** What an arm starts out with, on top of what every thing has. */
export const newArm = ({ hand = 'right', limb, bows = false, steady = false }) => ({
  hand,
  limb, // the picture of its bare arm
  bows, // whether the person bends forward for what is out of reach
  steady, // whether a hand that is held up stays where it is, and does not move about a little
  reach: { from: {}, to: {}, amount: 1, over: 0 }, // the journey its hand is on, and the metres it comes over things
  grasp: { from: 'open', to: 'open', amount: 1 }, // and what its fingers are doing
  turn: 0, // degrees the hand is bent aside at the wrist
  level: 0, // 0 to 1, how far it has turned level, over something that hangs from it
  follows: 0, // and how many more because what it holds turns
});
