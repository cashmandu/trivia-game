// The room Carter (or whoever) is standing in: its things, camera, loose bits
// and lens. Moves change the stage; the renderer draws it.

import { Camera, toDegrees, toRadians } from './camera.js';
import { sway } from './curtains.js';
import { carryLevel, followHead, moveHands, newArm, usesHands } from './arms.js';
import { facingDegrees, place } from './renderer.js';
import { clearLens, scatter } from './lens.js';
import { SWING } from './lighting.js';
import { FIRST, liven } from './idle.js';
import { elsewhere, feel, jolt, lands } from './lifelike.js';
import { isSomeone, speak, startle } from './body.js';
import { changeOf, wayOf } from './looks.js';
import { asDealt, deal, dealAgain, deckOf } from './mixes.js';
import { cruiseOn } from './endless.js';
import { facingOf, isShown, mount, roomNow } from './mounts.js';
import { fishIn, swimOn } from './shoal.js';
import { enterTunnel, flyThrough, tunnelOf } from './tunnel.js';
import { driftOn } from './steam.js';
import { surfaceOver } from './water.js';
import { isOver, newRing, puddleAt } from './puddles.js';
import { dragged, newRide, rideOn, shake } from './ride.js';
import { flyOn, isWithin, piecesOf, spaceOf } from './shards.js';
import { flutter } from './paper.js';

const GRAVITY = 9.8;
const FACE = 0.84; // of somebody's height, how far up it is
const FASTEST = 5; // metres a second anyone runs; more than this is being put somewhere
const QUICKEST = 5.8; // steps a second
const BOUNCES = 0.8; // metres a second; a loose bit that lands slower than this stays where it is
const MOST_RINGS = 9;
const SPLASHES = 14; // how strong a ring a drop of a metre would send out over a puddle
const GRIP = 0.7; // how much of its speed along the ground it keeps when it bounces
const HEAD = 0.4; // metres; no loose piece gets closer to the lens than this
const KEPT = 0.12; // how much of its speed something keeps when it hits and breaks
const SINCE = 0.06; // seconds since something burst, in the first picture that shows it

/** Whose face "dealer's face" is, if one of these things has that name. */
export function ownerOf(place, things) {
  const [, name] = /^(.+)['’]s face$/.exec(place) ?? [];
  return name && things.has(name) ? name : null;
}

export class Stage {
  /** rooms: the "rooms" part of a scenario's stage.json. pick(name, entries) decides what is in a mix instead of chance. */
  constructor(rooms, pick) {
    this.rooms = rooms;
    this.pick = pick;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.camera = new Camera();
    this.lens = clearLens();
    this.bits = [];
    this.puffs = []; // of steam and smoke
    this.flashes = new Set(); // lights that come and go
    this.swarms = {}; // what each shoal of fish is after
    this.spills = []; // clouds of something in the water
    this.rings = []; // on the puddles
    this.warp = null; // where the picture is draining away to, and how far it has got
    this.flight = null; // through which tunnel, how far and how fast
    this.pull = null; // where everything loose is being dragged to, and how hard
    this.vista = null; // who is on an endless street, and how far what stands beyond it has come along; see endless.js
    this.things = new Map();
    this.dealt = {}; // by room, what the things in a mix are in this game
    this.redealt = {}; // by thing, what it is by now, if it has come round on an endless street
    this.decks = {}; // by mix, what comes next there
    this.room = {};
    this.roomName = null;
    this.nextGesture = 0; // when a guest may next make a gesture
    this.gestureCount = 0;
    this.linesSaid = 0;
    this.face = 'calm'; // the look on the face of the person on the feed
  }

  /** The room as it is now. Walls and floors can come and go with a thing. */
  get room() {
    return roomNow(this.wholeRoom, this.things);
  }

  set room(room) {
    this.wholeRoom = room;
  }

  /** A copy of how everything stands now, to go back to with restore(). */
  snapshot() {
    const { wholeRoom: room, roomName, face, state } = this;
    // Copied in one go, so things being carried stay with their carrier.
    return { ...structuredClone(state), room, roomName, face };
  }

  /** All that changes as the story goes on, not copied. */
  get state() {
    const { time, camera, lens, bits, puffs, flashes, swarms, spills, rings, warp, flight, pull, vista, things, dealt, redealt, decks, nextGesture, gestureCount, linesSaid } = this;
    return { time, camera, lens, bits, puffs, flashes, swarms, spills, rings, warp, flight, pull, vista, things, dealt, redealt, decks, nextGesture, gestureCount, linesSaid };
  }

  restore(snapshot) {
    const { room, roomName, ...state } = snapshot;
    Object.assign(this, structuredClone(state), { room, roomName });
    Object.setPrototypeOf(this.camera, Camera.prototype); // copying drops its methods
  }

  /** Take over the state of another stage with the same rooms, already copied on its way here. */
  receive({ state, roomName }) {
    Object.assign(this, state, { roomName, room: this.rooms[roomName] ?? {} });
    Object.setPrototypeOf(this.camera, Camera.prototype); // copying drops its methods
  }

  enter(name) {
    const room = this.rooms[name];
    if (!room) throw new Error(`There is no room called "${name}"`);
    this.room = room;
    this.roomName = name;
    this.bits = litterIn(room);
    this.puffs = [];
    this.flashes.clear();
    this.swarms = {};
    this.spills = [];
    this.rings = [];
    // A flight seen through a warp goes on without a break in the room of the tunnel.
    if (room.tunnel && !(this.warp && this.flight?.room === name)) this.flight = enterTunnel(name, room);
    this.warp = null;
    this.pull = null;
    this.vista = null;
    this.camera.carried = null;
    this.camera.felt = elsewhere(this.camera.felt);
    this.lens = clearLens();
    this.nextGesture = this.time + FIRST;
    this.face = 'calm';
    const hand = (this.dealt[name] ??= deal(room, this.pick));
    this.redealt = {};
    this.decks = {};
    this.things = new Map([...Object.entries(room.things ?? {}), ...fishIn(room)].map(([key, def]) => [key, makeThing(key, asDealt(def.gathers ? { ...def, swing: 0 } : def, room, hand[key]))]));
    mount(this.things, room.things ?? {});
    this.settle();
  }

  /** Something that belongs to a mix has come round to the far end of an endless street: it is something else from now on. */
  dealAgain({ name }) {
    const { mixes, things } = this.wholeRoom;
    const { mix } = things[name] ?? {};
    if (!mix) return;
    const hand = this.dealt[this.roomName];
    const was = this.redealt[name] ?? hand[name];
    this.decks[mix] ??= deckOf(Object.fromEntries(Object.entries(hand).filter(([thing]) => things[thing].mix === mix)));
    this.redealt[name] = dealAgain(this.wholeRoom, mix, this.decks[mix]);
    const [old, fresh] = [was, this.redealt[name]].map((card) => makeThing(name, asDealt({ ...things[name], hidden: false }, { mixes }, card)));
    const thing = this.thing(name);
    const at = thing.at.map((value, i) => value + fresh.at[i] - old.at[i]);
    const { cruises, lampsOn, mount, carried } = thing;
    Object.assign(thing, fresh, { at, before: [...at], cruises, lampsOn, mount, with: thing.with, carried, visible: fresh.visible && (thing.visible || !old.visible) });
  }

  /** Put the camera on a named spot at once, facing where the spot faces. */
  standAt(spotName) {
    const spot = this.room.spots?.[spotName];
    if (!spot) throw new Error(`There is no spot called "${spotName}" in ${this.roomName}`);
    this.camera.carried = null;
    this.camera.felt = elsewhere(this.camera.felt);
    this.camera.at = [spot.at[0], spot.floor ?? 0, spot.at[1]];
    this.camera.lean = 0;
    if (spot.look) Object.assign(this.camera, this.camera.anglesTo(this.place(spot.look)));
    this.camera.body = this.camera.yaw;
  }

  thing(name) {
    const thing = this.things.get(name);
    if (!thing) throw new Error(`There is no thing called "${name}" in ${this.roomName}`);
    return thing;
  }

  /**
   * Where something is, as [x, y, z]. Accepts "camera", a spot, a thing (its
   * middle), somebody's face, as "dealer's face", [x, z] on the floor, or [x, y, z].
   */
  place(target) {
    if (Array.isArray(target)) return target.length === 2 ? [target[0], 0, target[1]] : [...target];
    if (target === 'camera') return this.camera.eye;
    const spot = this.room.spots?.[target];
    if (spot) return [spot.at[0], spot.floor ?? 0, spot.at[1]];
    const owner = this.things.has(target) ? null : ownerOf(target, this.things);
    const { at: [x, y, z], size } = this.thing(owner ?? target);
    return [x, y + size[1] * (owner ? FACE : 1 / 2), z];
  }

  /** Throw loose pieces out from a point: rubble, splinters, gore. */
  burst({ at, count, color, speed, size, art, frames = 1, lasts, wet, bounces, streaks, form, flutters }) {
    for (let i = 0; i < count; i++) {
      const seed = this.bits.length + i * 7;
      const angle = scatter(seed, 1) * Math.PI * 2;
      const push = speed * (0.3 + scatter(seed, 2) * 0.7);
      const velocity = [Math.cos(angle) * push, push * scatter(seed, 3) * 1.4, Math.sin(angle) * push];
      this.bits.push({
        at: at.map((value, k) => value + velocity[k] * SINCE), // or the first picture would show them as one lump
        velocity,
        color,
        art,
        piece: Math.floor(scatter(seed, 8) * frames),
        size: size * (0.5 + scatter(seed, 4)),
        ...(lasts && { until: this.time + lasts * (0.4 + scatter(seed, 9) * 1.2) }),
        ...(wet && { wet }),
        ...(bounces && { bounces }),
        ...(streaks && { streaks }),
        ...light(seed, form, flutters),
      });
    }
  }

  /** Break a thing into pieces, which are things of their own from then on. */
  shatter(name, { from, count, speed }) {
    const thing = this.thing(name);
    const [width, height, deep = 0] = thing.size;
    const centre = ([x, y, z]) => place(thing, [x * width, y * height, z * deep], this.camera);
    const struck = from ?? centre([0, 0.5, 0]);
    const along = (thing.velocity ?? [0, 0, 0]).map((value) => value * KEPT);
    thing.visible = false;
    this.startle(struck, 0.8);
    const solids = this.solids();
    for (const piece of piecesOf(thing, { count, centre, from: struck, along, speed })) {
      piece.shard.within = solids.filter((space) => isWithin(piece.at, space)).map((space) => space.name);
      this.things.set(piece.name, piece);
    }
  }

  /** Rain pieces down at a steady pace from around a point. */
  shower({ at: [x, y, z], radius, count, color, speed, size, art, frames = 1, form, flutters }) {
    for (let i = 0; i < count; i++) {
      const seed = this.bits.length;
      const angle = scatter(seed, 1) * Math.PI * 2;
      const away = Math.sqrt(scatter(seed, 2)) * radius;
      this.bits.push({
        at: [x + Math.cos(angle) * away, y + scatter(seed, 3) * 0.5, z + Math.sin(angle) * away],
        velocity: [(scatter(seed, 4) - 0.5) * 0.6, -speed * (0.7 + scatter(seed, 5) * 0.6), (scatter(seed, 6) - 0.5) * 0.6],
        steady: true, // light enough that it does not speed up
        color,
        art,
        piece: Math.floor(scatter(seed, 8) * frames),
        size: size * (0.5 + scatter(seed, 7)),
        ...light(seed, form, flutters),
      });
    }
  }

  /** How someone is moving as seen from the camera, for art that walks. Whoever rides on something, or is put somewhere, doesn't walk. */
  walkOf({ at, before, walk, mount, pushing, headed, looks }, seconds) {
    const [east, north] = [(at[0] - before[0]) / seconds, (at[2] - before[2]) / seconds];
    const speed = Math.hypot(east, north);
    if (mount || !(speed > 0.01 || pushing || headed) || speed > FASTEST * 2) return { speed: 0, across: 0, away: 0 };
    const [right, ahead] = pushing ?? headed ?? [east / speed, north / speed];
    // What counts is the line from the eye to them, not the middle of the view: near its edge that is 40 degrees off.
    const { eye } = this.camera;
    const sight = Math.atan2(at[0] - eye[0], at[2] - eye[2]);
    const across = right * Math.cos(sight) - ahead * Math.sin(sight); // -1 left, 1 right
    const away = right * Math.sin(sight) + ahead * Math.cos(sight); // -1 toward, 1 away
    const way = wayOf({ looks, pushing }, toDegrees(Math.atan2(Math.abs(across), -away)), walk?.way);
    return { speed, across, away, way }; // the speed is in metres per second
  }

  /**
   * Someone starts or stops talking. A thing named after them moves its mouth.
   * said: the line, how many seconds it takes, and whether they are the person
   * on the feed, so that whoever is near can listen.
   */
  talk(person, talking, said) {
    const thing = this.things.get(person);
    if (thing) thing.hushing = thing.talking && !talking ? { since: this.time } : null;
    if (thing) thing.talking = talking;
    if (talking && said) speak(this, person, { ...said, at: thing?.visible ? thing.at : said.onFeed ? this.camera.at : null });
    if (thing) this.repose(thing);
  }

  /** Someone has just taken up another pose, or begun or stopped talking. Their arms start on the way there at once. */
  repose(thing) {
    if (isSomeone(thing)) thing.change = changeOf(thing, this.time);
  }

  /** Something falls into a puddle, if there is one here, and sends out rings. power is 0 to 1. */
  ripple(at, power) {
    if (!puddleAt(this.room, at[0], at[2])) return;
    this.rings.push(newRing(at, power, this.time));
    // More would only blur each other. The weakest makes room.
    if (this.rings.length > MOST_RINGS) this.rings.splice(this.rings.indexOf(this.rings.reduce((a, b) => (b.power < a.power ? b : a))), 1);
  }

  /** Something bangs, breaks or goes off at a point, and people near it flinch. power is 0 to 1, rocks how much of it a car feels, and jolts how much the person on the feed does. */
  startle(at, power, { rocks = 1, jolts = rocks } = {}) {
    startle(this, at, power);
    shake(this, at, power * rocks);
    jolt(this, at, power * jolts);
  }

  /** Something hits hard at a point, and only the person on the feed notices. */
  jolt(at, power) {
    jolt(this, at, power);
  }

  /** The person on the feed has fallen down, and hits the ground. */
  hitGround() {
    lands(this);
  }

  /** Something, or "camera", goes wherever `by` goes. No `by` lets it go. */
  carry(name, by) {
    const load = this.carrier(name);
    load.carried = null;
    if (!by) return;
    for (let above = this.carrier(by); above; above = above.carried?.by) {
      if (above === load) throw new Error(`"${name}" cannot be carried by "${by}", which it is carrying`);
    }
    const carrier = this.carrier(by);
    load.carried = { by: carrier, at: [...carrier.at], yaw: carrier.yaw };
  }

  carrier(name) {
    return name === 'camera' ? this.camera : this.thing(name);
  }

  /** Bring everything carried along, and the parts of things. Called after the moves of each frame. */
  settle() {
    const done = new Set();
    const bring = (load) => {
      if (!load.carried || done.has(load)) return;
      done.add(load);
      const { by, at, yaw } = load.carried;
      bring(by); // it may be carried itself
      const turn = by.yaw - yaw;
      const [sin, cos] = [Math.sin(toRadians(turn)), Math.cos(toRadians(turn))];
      const [east, up, north] = load.at.map((value, i) => value - at[i]);
      load.at = [by.at[0] + east * cos + north * sin, by.at[1] + up, by.at[2] + north * cos - east * sin];
      load.yaw += turn;
      if (load.body !== undefined) load.body += turn;
      load.carried = { by, at: [...by.at], yaw: by.yaw };
    };
    for (const thing of this.things.values()) bring(thing);
    const fit = () => {
      for (const thing of this.things.values()) {
        if (thing.mount) [thing.at, thing.yaw] = [place(thing, [0, 0, 0], this.camera), facingOf(thing)];
      }
    };
    fit();
    bring(this.camera); // it may ride on one of those
    feel(this);
    moveHands(this, place); // they reach for what has just been put in its place
    done.clear();
    for (const thing of this.things.values()) bring(thing); // and what is in them goes along
    fit();
  }

  /** How high the floor is under a point. */
  groundUnder([x, y, z]) {
    let highest = null;
    for (const { area: [x1, z1, x2, z2], height = 0 } of this.room.floors ?? []) {
      if (x < x1 || x > x2 || z < z1 || z > z2 || height > Math.max(0, y) + 0.05) continue;
      highest = Math.max(highest ?? -Infinity, height);
    }
    return highest ?? 0;
  }

  /** How high the ground is that a loose bit comes down on, which has just been `from` so high: the floor, or the top of what catches them. */
  landingUnder([x, y, z], from, tops) {
    let highest = this.groundUnder([x, y, z]);
    for (const { low, high } of tops) {
      if (high[1] > highest && high[1] <= from && x > low[0] && x < high[0] && z > low[2] && z < high[2]) highest = high[1];
    }
    return highest;
  }

  /** How high the ceiling is over a point, or null under the open sky. */
  roofOver([x, y, z]) {
    const over = (this.room.ceilings ?? []).filter(({ area: [x1, z1, x2, z2], height }) => x >= x1 && x <= x2 && z >= z1 && z <= z2 && height > y - 0.05);
    return over.length ? Math.min(...over.map(({ height }) => height)) : null;
  }

  /** The space taken up by everything that a loose piece can land on, the head of the person on the feed included. */
  solids() {
    const solid = ({ shape, shard, visible, held, with: other }) => visible && !shard && held === null && (!other || isShown(other)) && (shape === 'box' || shape === 'model');
    const { eye } = this.camera;
    const head = { name: 'camera', low: eye.map((value) => value - HEAD), high: eye.map((value) => value + HEAD) };
    return [head, ...[...this.things.values()].filter(solid).map(spaceOf)];
  }

  update(seconds) {
    this.time += seconds;
    this.camera.bob = 0; // a walk sets it again every frame
    followHead(this.camera, seconds, { busy: usesHands(this), shows: [...this.things.values()].some(({ shape, visible }) => shape === 'arm' && visible) });
    carryLevel(this, seconds);
    for (const thing of this.things.values()) {
      thing.roll += thing.spin * seconds;
      if (thing.drifts) drift(thing, this.time);
      if (thing.hem) sway(thing, seconds);
      thing.walk = this.walkOf(thing, seconds);
      thing.steps = thing.leaping ? Math.round(thing.steps) : thing.steps + stepsAt(thing.walk.speed, thing.stride) * seconds; // in the air their legs are far apart, as at the start of a step
      thing.before = [...thing.at];
    }
    const pieces = [...this.things.values()].filter((thing) => thing.shard && !thing.shard.resting);
    if (pieces.length) flyOn(pieces, this.solids(), seconds, { ground: (at) => this.groundUnder(at), water: (at) => surfaceOver(this.room, at[0], at[2]) });
    if (this.flight) flyThrough(this.flight, tunnelOf(this.rooms[this.flight.room]), seconds);
    rideOn(this, (thing, point) => place(thing, point, this.camera), seconds);
    cruiseOn(this, seconds); // after that, as the moves do: what gives feels it a frame later
    swimOn(this, seconds);
    liven(this, seconds);
    this.puffs = driftOn(this.puffs, seconds, { ground: (at) => this.groundUnder(at), roof: (at) => this.roofOver(at) });
    const tops = this.bits.some(({ landed }) => !landed) ? [...this.things.values()].filter(({ catches, visible }) => catches && visible).map(catching) : [];
    for (const bit of this.bits) {
      if (this.pull) dragged(bit, this.pull, seconds);
      if (bit.landed) continue;
      if (bit.flutters && !bit.steady) flutter(bit, seconds);
      else if (!bit.steady) bit.velocity[1] -= GRAVITY * seconds;
      const from = bit.at[1];
      bit.at = bit.at.map((value, i) => value + bit.velocity[i] * seconds);
      const lowest = this.landingUnder(bit.at, from, tops) + 0.02;
      if (bit.at[1] > lowest || bit.velocity[1] > 0) continue;
      bit.at[1] = lowest;
      if (bit.bounces && bit.velocity[1] < -BOUNCES) bit.velocity = [bit.velocity[0] * GRIP, -bit.velocity[1] * bit.bounces, bit.velocity[2] * GRIP];
      else bit.landed = true;
      if (bit.wet) this.ripple(bit.at, Math.min(0.5, bit.size * SPLASHES));
    }
    if (this.rings.length) this.rings = this.rings.filter((ring) => !isOver(ring, this.time));
    this.bits = this.bits.filter(({ until = Infinity, wet, landed, gone }) => this.time < until && !(wet && landed) && !gone);
    if (this.room.water) this.bits = this.bits.filter(({ at, velocity }) => velocity[1] > 0 || !(at[1] < (surfaceOver(this.room, at[0], at[2]) ?? -Infinity)));
  }
}

/** The space under the top of something that catches loose bits. */
const catching = (thing) => spaceOf(thing.catches === true ? thing : { ...thing, size: [thing.size[0], thing.catches, thing.size[2]] });

/** What a loose bit needs that has a form of its own, or is light enough to sink instead of fall. */
const light = (seed, form, flutters) => ({
  ...(flutters && { flutters: flutters * (0.8 + scatter(seed, 10) * 0.4) }),
  ...((flutters || (form && form !== 'chip')) && { form, seed }),
});

/** What hangs on a wire is never quite still: it turns a little this way and that, and never the same twice. */
function drift(thing, time) {
  const [degrees, seconds] = thing.drifts;
  const swing = (time / seconds) * Math.PI * 2;
  const turned = degrees * (0.7 * Math.sin(swing) + 0.3 * Math.sin(swing * 0.618 + 1));
  const on = thing.mount ?? thing;
  on.yaw += turned - thing.adrift;
  thing.adrift = turned;
}

/**
 * Steps someone takes in a second at some speed. With a stride, in metres, just
 * as many as keep their feet where they were put down. Otherwise the steps get
 * longer as well as quicker, as real ones do.
 */
const stepsAt = (speed, stride) => (stride ? Math.min(speed / stride, QUICKEST) : 1.7 * Math.sqrt(Math.min(speed, FASTEST)));

/** The leaves that lie about in a room from the start: bits that have landed. */
const litterIn = ({ litter = [] }) =>
  litter.flatMap(({ area: [x1, z1, x2, z2], height = 0, count, colors, size = 0.04 }, n) =>
    Array.from({ length: count }, (_, i) => {
      const seed = n * 97 + i;
      return {
        at: [x1 + scatter(seed, 21) * (x2 - x1), height + 0.02, z1 + scatter(seed, 22) * (z2 - z1)],
        velocity: [0, 0, 0],
        color: colors[Math.floor(scatter(seed, 23) * colors.length)],
        size: size * (0.6 + scatter(seed, 24) * 0.8),
        landed: true,
        form: 'leaf',
        seed,
      };
    }),
  );

function makeThing(name, def) {
  const [x, y, z] = def.at.length === 2 ? [def.at[0], 0, def.at[1]] : def.at;
  return {
    name,
    label: def.label ?? name,
    art: def.art,
    looks: def.looks ?? {}, // other pictures, for when it is doing something
    views: def.views ?? null, // pictures from other sides, for someone who faces one way
    sides: def.sides ?? {}, // pictures for the sides of a box
    shape: def.shape ?? 'card',
    model: def.model, // the file with the 3D shape of a "model"
    size: def.size,
    usual: def.size, // how large it is outside takes, whose pictures may be larger
    color: def.color ?? '#7a8794',
    glow: def.glow ?? false,
    light: def.light ?? null, // for lamps: reach, and maybe color, strength, aim, spread and up
    frames: def.frames ?? 1,
    framesPerSecond: def.framesPerSecond ?? 6,
    visible: !def.hidden,
    at: [x, y, z], // middle of the base
    yaw: def.facing === 'camera' ? 0 : facingDegrees(def.facing),
    facesCamera: def.facing === 'camera', // turns to whoever watches, except to go somewhere
    tip: def.tip ?? 0, // degrees leaning toward the viewer
    roll: def.roll ?? 0, // degrees turning like a wheel
    round: def.round ?? false, // for a mirror, with rounded corners
    wide: def.wide ?? 1, // and how many times more it shows, because it bulges
    hangs: def.hangs ?? false, // rolls round its top instead of its middle
    spin: def.spin ?? 0, // degrees of roll per second
    drifts: def.drifts ?? null, // [degrees, seconds]: how far it turns to and fro on its wire, and how long that takes
    adrift: 0, // degrees it is turned by that now
    open: 0, // 0 shut, 1 open, for doors and lids
    hinge: def.hinge ?? 'left', // or "back", for a lid
    swing: def.swing ?? SWING, // degrees it turns to be open; less than 0 is towards whoever is in front
    mount: null, // what it is a part of, and where on it
    with: null, // what it comes and goes with
    during: def.during ?? null, // the pose, or poses, of whom it is with that it is only there for
    part: def.part ?? null, // what it does as a part of a vehicle
    cruises: null, // how fast it keeps driving on, and how far it has got; see endless.js
    going: null, // metres a second it was still going when its last drive was over, for the next one
    passes: def.passes ?? false, // for what stands along the endless part of a room, and goes along when somebody starts over
    lampsOn: def.lampsOn ?? false, // whether the "lit" parts of its model shine; whoever drives has them on
    beyond: def.beyond ?? false, // for what stands past its end, and stays as far away while somebody cruises there
    fastest: def.fastest ?? null, // for the needle of a dial, the kilometres an hour at the far end of that dial
    gears: def.gears ?? null, // for the needle of a rev counter, the kilometres an hour at which the car changes up out of each gear
    covers: def.covers ?? null, // [width, depth] of the ground it keeps in shadow, for what stands on parts of its own
    inside: def.inside ?? null, // where in it the light outside hardly gets: { outline, letsIn }
    rests: null, // for a wheel or a needle that a drive turns, its "roll" before that
    ride: newRide(def), // how its body gives, for a car with springs, what hangs and what lies loose
    carried: null, // what it goes along with
    velocity: null, // metres a second, once it has been launched
    shard: null, // which piece of something broken it is, and how that flies
    catches: def.catches ?? false, // whether loose bits stay on top of it, or how high up they do, in metres
    floats: def.floats ?? false, // for pieces of it that end up in water
    swims: def.swims ? { ...def.swims } : null, // for a fish, what it is up to
    held: null, // 0 to 1 once held up to the lens, how far up it is
    // What someone is doing, for stand-in labels and for art drawn by code:
    walk: { speed: 0, across: 0, away: 0 },
    steps: 0, // how many it has taken, for pictures of someone walking
    leaping: false, // is it in the air, in the middle of a run?
    headed: null, // for whoever is about to set off, which way: [east, north]
    pushing: null, // the way [east, north] to what they push, while they do
    before: [x, y, z], // where it was a frame ago
    talking: false,
    pose: 'stand',
    idle: def.idle ?? false, // breathes and shifts about while standing still
    settles: def.settles ?? 0, // seconds they stand before they glance aside, after they walked, spoke or posed
    calmFrom: null, // and when those are over
    stride: def.stride ?? null, // metres of ground a step covers in the pictures of them walking
    pace: def.pace && [def.pace].flat(), // metres a second they walk and hurry, so that their legs go at a natural rate
    eyes: def.eyes ?? null, // where the eyes are on "art"
    glance: 0, // degrees turned aside, to look at someone
    gathers: def.gathers ?? null, // "left" or "right", for a curtain: the side it is drawn to as it opens, seen from its front
    hem: def.gathers ? { open: 0, drawn: 0, speed: 0 } : null, // how far that has come along at the bottom
    strip: def.strip ?? null, // every picture it needs for the takes it acts in
    piece: null, // which of the pictures in its strip shows, in a take
    flat: false, // whether a card keeps its yaw, instead of facing the viewer
    twist: 0, // degrees turned round its own upright middle, before anything else
    shapes: def.shapes ?? null, // other forms of its model, with the same parts
    shaped: null, // how much of each there is in it, 0 to 1
    line: null, // for a rope, the points it runs through, from its "at"
    cloth: def.cloth ?? null, // for cloth that hangs along its line, how deep its folds are, and its speckle and grain
    drawn: null, // for such cloth, how many points of its line are drawn, from the loose end; null for all
    rope: def.rope ?? null, // for a rope, how thick it is, in metres
    rim: def.rim ?? false, // for a solid thing that catches light on its edges, as people do
    shown: null, // for people with views, the side of them that shows
    head: null, // the side their head shows, once that turns before the rest
    turning: null, // since when they have been turning
    settingOff: null, // since when they have shown this side, while they turn to go or stop
    strides: false, // whether they were already on the move before that
    usualStride: def.stride ?? null, // "stride" changes when they run
    eyesTo: 0, // which way they look out of the corner of their eyes, -1 left and 1 right
    looking: null, // what they look at, from when, until when, and whether they turn all the way
    noticed: false, // that whoever is on the feed is close by
    nod: 0, // metres their head is down now
    ease: 1, // how much their breathing shows, 0 to 1
    saying: null, // since when, once they have said something
    hushing: null, // since when they have been silent, right after a line
    scare: null, // when they flinch, how badly and which way
    clock: null, // the time by which their moving pictures run
    changes: def.changes ?? [], // pictures between two others
    change: null, // which of those shows, and how far it is
    showing: null, // the picture of what they are up to
    hurried: null, // seconds for the next change, if it isn't the usual
    gestures: def.gestures ?? [], // what they do now and then
    gesture: null, // which of those it is doing, and since when
    restUntil: 0, // no other gesture before then
    blink: def.blink ?? null, // the front again, with the eyes shut
    blinking: false,
    poseFrom: 'stand',
    strip: def.strip ?? null, // every picture it needs for the takes it acts in
    piece: null, // which of the pictures in its strip shows, in a take
    flat: false, // whether a card keeps its yaw, instead of facing the viewer
    twist: 0, // degrees turned round its own upright middle, before anything else
    shapes: def.shapes ?? null, // other forms of its model, with the same parts
    shaped: null, // how much of each there is in it, 0 to 1
    line: null, // for a rope, the points it runs through, from its "at"
    rope: def.rope ?? null, // for a rope, how thick it is, in metres
    rim: def.rim ?? false, // for a solid thing that catches light on its edges, as people do
    soft: def.soft ?? false, // for a solid thing that is part of a person, lit from every side as their pictures are
    crisp: def.crisp ?? false, // whether the smoothing of the feed leaves the pixels of its picture clearer than the rest
    poseAmount: 1, // 0 to 1, how far it has got from one pose to the next
    ...(def.shape === 'arm' && newArm(def)),
  };
}
