// What the body of the person on the feed does to their view, in a "lifelike"
// room. Moves say where the eyes go and look, and this adds what a real neck,
// real weight and real lungs make of that:
//   weight   the view sinks as they stop, and dips as they sit down or stand up
//   a seat   they tip forward when it brakes, go into its bends with their head, and feel the road
//   bangs    a short jolt from whatever falls, crashes or slams near them
//   breath   hardly to be seen, and stronger for a while after they ran
//   running  the head leans a little into a bend
//   eyes     a glare for a moment when they come from the dark into the light
// Nobody has to say when. It all follows from how they move and what is around
// them, as it does for a car in ride.js. The moves never notice: it is only
// added to the picture. stage.js calls it once a frame.

import { toRadians } from './camera.js';
import { scatter } from './lens.js';
import { lampsIn, lightAt, parts } from './lighting.js';
import { isShown } from './mounts.js';
import { sprung } from './ride.js';
import { spaceOf } from './shards.js';

const STEPS = 6; // for each frame
const PUT = { onFoot: 14, inSeat: 45 }; // metres a second; faster than this they were put there and did not travel
const HARDEST = { onFoot: 9, inSeat: 14 }; // metres a second gained in a second; more is a crash, which a jolt is for
const GOING = 0.3; // metres a second; slower than this nobody can say which way they go
const RESTS = [0.02, 0.0004, 0.4, 0.008]; // degrees, metres, and each of them a second; less than this is standing still

// How far the body gives, for each metre a second gained or lost in a second.
const FEET = { tips: 0.2, sinks: 0.0045, dips: 0.005 }; // degrees forward and metres down as they stop, and metres for going up or down
const SEAT = { tips: 0.32, slides: 0.005, dips: 0.005 }; // degrees and metres
const INTO_BENDS = { onFoot: 0.24, inSeat: 0.7 }; // degrees, running and in a seat. Drivers lean their head into a bend, though the car leans out of it
const NECK = { spring: 95, damping: 11, most: 3.2 }; // degrees; it is still after one swing
const KNEES = { spring: 80, damping: 9.5, most: 0.06 }; // metres
const [WALKS, RUNS] = [2.6, 4.6]; // metres a second between which they begin to lean into bends, and to get out of breath

const JOLT = { spring: 380, damping: 14 }; // furthest after one picture, and over after four
const FELT = 9; // metres from which a bang is felt
const [NODS, SIDEWAYS, DROPS] = [52, 34, 0.32]; // degrees a second, and metres a second, that a bang right beside them gives their head
const FAINT = 0.03; // a bang weaker than this is only heard

const [BUMPS, APART] = [0.11, [5, 14]]; // metres a second a bump in the road gives them at full speed, and how many metres lie between two
const FULL_SPEED = 14; // metres a second

const [CALM, SPENT] = [0.24, 0.9]; // degrees the view goes up and down with each breath: standing about, and more after running
const CHEST = 0.012; // metres that the head goes along with that, out of breath
const BREATHS = [0.25, 0.42]; // a second, and more after running
const [TIRES, RECOVERS] = [3.5, 9]; // seconds of running until they are out of breath, and until most of that has gone
const [IN, OUT] = [0.4, 0.9]; // part of a breath at which the lungs are full, and at which they are empty again
const GETS_UP = 0.2; // metres; higher than this over where they lay they breathe again
export const FINE = 0.16; // degrees that the picture can be moved by without drawing it again: half a pixel, see smooth.js

const AGAIN = 0.4; // metres they have to go before the light around them is looked at again
const OUTSIDE = 0.2; // under the open sky, how much of what they see is lit by lamps. The rest is the sky
const DARKEST = 0.12;
const [OVERHEAD, COVERS, SKY] = [0.5, 3, 100]; // metres over the eyes, square metres and metres: a vault counts as a roof, a lamp and a painted sky don't
const [NOTICING, TO_BRIGHT, TO_DARK] = [0.15, 1.4, 1.8]; // seconds the eyes take to see how bright it is, and to get used to more light and to less
const UNNOTICED = 0.95; // how many times it has to double before anyone notices anything. From lamp to lamp in one building it does not
const [GLARE, DIM] = [2.2, 0.22]; // how much too bright or too dark everything looks for each time after that
const [BRIGHTEST, DIMMEST] = [2, 0.7];

/** What somebody's body starts out with. It is a plain object, so it can be copied along with the stage. */
const newFeeling = () => ({
  // What it adds to the view:
  at: [0, 0, 0], // metres
  pitch: 0, // degrees
  lean: 0,
  shift: 0, // degrees up, for a breath so slight that the picture only has to be moved
  glare: 1, // times as bright as it is

  time: null, // when all this was worked out last
  tips: [0, 0], // degrees the head has gone to the east and the north
  moved: [0, 0, 0], // metres
  shaken: [0, 0], // degrees, up and to the right
  speeds: { tips: [0, 0], moved: [0, 0, 0], shaken: [0, 0] }, // how fast each of those changes, for each second
  was: null, // where they were a frame ago
  went: null, // how fast they were going
  way: null, // and which way, on the ground
  road: 0, // metres they have been driven
  bump: 0, // how many bumps that were
  bangs: 0,
  effort: 0, // 0 to 1, how much out of breath they are
  breath: 0, // 0 to 1, how far through one they are
  lies: null, // metres up that their eyes are since they were knocked down. They hold their breath until they get up
  light: { at: null, there: null, seen: null, used: null }, // where it was measured, how bright it was, how bright it seems and what the eyes are used to
});

/** They are somewhere else at once. Their breath and their eyes stay as they are. */
export const elsewhere = (felt) => felt && { ...newFeeling(), effort: felt.effort, breath: felt.breath, light: { ...felt.light, at: null } };

const clamp = (value, most) => Math.max(-most, Math.min(most, value));
const nearer = (seconds, takes) => 1 - Math.exp(-seconds / takes);

/** Work out what their body adds to the view, once everything is in its place for this frame. */
export function feel(stage) {
  const { camera, time, room } = stage;
  if (!room.lifelike) {
    camera.felt = null;
    return;
  }
  const felt = (camera.felt ??= newFeeling());
  const seconds = felt.time === null ? 0 : time - felt.time;
  felt.time = time;
  if (seconds <= 0) return;
  const riding = Boolean(camera.carried);
  const gains = travel(felt, camera.at, seconds, riding ? 'inSeat' : 'onFoot');
  const speed = felt.went ? Math.hypot(felt.went[0], felt.went[2]) : 0;
  if (riding && drivesOnRoad(camera)) overBumps(felt, speed, seconds);
  give(felt, gains, seconds, riding ? 0 : between(WALKS, RUNS, speed), riding);
  if (felt.lies !== null && camera.eye[1] > felt.lies + GETS_UP) felt.lies = null;
  const breath = breathe(felt, riding ? 0 : speed, seconds);
  if (!riding) lookAround(stage, felt);
  adjust(felt.light, seconds);

  const [sin, cos] = [Math.sin(toRadians(camera.yaw)), Math.cos(toRadians(camera.yaw))];
  const [east, north] = felt.tips;
  felt.shift = clamp(breath * CALM, FINE);
  felt.pitch = felt.shaken[0] - (east * sin + north * cos) + breath * (CALM + SPENT * felt.effort) - felt.shift;
  felt.lean = felt.shaken[1] + east * cos - north * sin;
  felt.at = [felt.moved[0], felt.moved[1] + breath * CHEST * felt.effort, felt.moved[2]];
  felt.glare = glareOf(felt.light);
}

const between = (low, high, value) => Math.min(1, Math.max(0, (value - low) / (high - low)));

/** How much speed they gain in a second each way: east, up and north. */
function travel(felt, at, seconds, how) {
  const goes = felt.was && at.map((value, i) => (value - felt.was[i]) / seconds);
  const travels = goes && Math.hypot(...goes) < PUT[how];
  let gains = travels && felt.went ? goes.map((value, i) => (value - felt.went[i]) / seconds) : [0, 0, 0];
  const much = Math.hypot(...gains);
  if (much > HARDEST[how]) gains = gains.map((value) => (value * HARDEST[how]) / much);
  [felt.was, felt.went] = [[...at], travels ? goes : null];
  const speed = travels ? Math.hypot(goes[0], goes[2]) : 0;
  if (speed > GOING) felt.way = [goes[0] / speed, goes[2] / speed];
  return gains;
}

/** The neck and the knees give under the weight of the body, and come back. */
function give(felt, [east, up, north], seconds, runs, riding) {
  const way = felt.way ?? [0, 0];
  const along = east * way[0] + north * way[1]; // more than 0 is getting faster
  const across = [east - along * way[0], north - along * way[1]]; // to the inside of a bend
  const brakes = Math.max(0, -along);
  const forward = riding ? -along * SEAT.tips : brakes * FEET.tips;
  const inward = riding ? INTO_BENDS.inSeat : INTO_BENDS.onFoot * runs;
  const tips = way.map((value, i) => value * forward + across[i] * inward);
  const moved = riding ? [-east * SEAT.slides, -up * SEAT.dips, -north * SEAT.slides] : [0, -up * FEET.dips - brakes * FEET.sinks, 0];
  const { speeds } = felt;
  for (let step = 0; step < STEPS; step++) {
    const lasts = seconds / STEPS;
    for (const i of [0, 1]) [felt.tips[i], speeds.tips[i]] = sprung(felt.tips[i], speeds.tips[i], clamp(tips[i], NECK.most), NECK, lasts);
    for (const i of [0, 1, 2]) [felt.moved[i], speeds.moved[i]] = sprung(felt.moved[i], speeds.moved[i], clamp(moved[i], KNEES.most), KNEES, lasts);
    for (const i of [0, 1]) [felt.shaken[i], speeds.shaken[i]] = sprung(felt.shaken[i], speeds.shaken[i], 0, JOLT, lasts);
  }
  // Once it hardly moves it stands still, so that the picture can be kept.
  for (const [name, near, slow] of [['tips', RESTS[0], RESTS[2]], ['moved', RESTS[1], RESTS[3]], ['shaken', RESTS[0], RESTS[2]]]) {
    if (felt[name].some((value) => Math.abs(value) > near) || speeds[name].some((value) => Math.abs(value) > slow)) continue;
    felt[name].fill(0);
    speeds[name].fill(0);
  }
}

/** Something bangs at a place. power is 0 to 1. */
export function jolt(stage, at, power) {
  const { camera, room } = stage;
  const { felt } = camera;
  if (!room.lifelike || !felt) return;
  const away = at.map((value, i) => value - camera.eye[i]);
  const strength = power * Math.max(0, 1 - Math.hypot(...away) / FELT) ** 2;
  if (strength < FAINT) return;
  felt.bangs++;
  const yaw = toRadians(camera.yaw);
  const aside = away[0] * Math.cos(yaw) - away[2] * Math.sin(yaw);
  const side = Math.abs(aside) > 0.3 ? -Math.sign(aside) : scatter(felt.bangs, 31) < 0.5 ? -1 : 1; // away from it
  // Twenty planks that break at once are one bang, as strong as the strongest of them.
  const { shaken, moved } = felt.speeds;
  shaken[0] = Math.min(shaken[0], -NODS * strength);
  if (Math.abs(shaken[1]) < SIDEWAYS * strength) shaken[1] = SIDEWAYS * strength * side;
  moved[1] = Math.min(moved[1], -DROPS * strength);
}

/** They hit the ground themselves, and lie there. */
export function lands(stage) {
  jolt(stage, stage.camera.eye, 1);
  if (stage.camera.felt) stage.camera.felt.lies = stage.camera.eye[1];
}

/** Are they in something with springs that is on the road? */
function drivesOnRoad({ carried }) {
  let { by } = carried;
  while (by.carried) by = by.carried.by;
  return by.ride?.kind === 'springs' && !by.ride.hangs;
}

/** No road is quite even. Each bump gives a push, up or down, and none is like another. */
function overBumps(felt, speed, seconds) {
  felt.road += speed * seconds;
  const next = APART[0] + (APART[1] - APART[0]) * scatter(felt.bump, 32);
  if (felt.road < next) return;
  felt.road = 0;
  felt.bump++;
  const push = Math.min(1, speed / FULL_SPEED) * (0.4 + 0.6 * scatter(felt.bump, 33));
  felt.speeds.moved[1] += BUMPS * push;
  felt.speeds.shaken[0] += NODS * 0.12 * push;
}

/** How far up their breath takes the view now, from -0.5 to 0.5. */
function breathe(felt, speed, seconds) {
  if (felt.lies !== null) return 0;
  const runs = between(WALKS, RUNS, speed);
  felt.effort += runs ? (1 - felt.effort) * runs * nearer(seconds, TIRES) : -felt.effort * nearer(seconds, RECOVERS);
  if (felt.effort < 0.01) felt.effort = 0;
  felt.breath = (felt.breath + (BREATHS[0] + BREATHS[1] * felt.effort) * seconds) % 1;
  const full = felt.breath < IN ? smooth(felt.breath / IN) : 1 - smooth(Math.min(1, (felt.breath - IN) / (OUT - IN)));
  return full - 0.5;
}

const smooth = (t) => t * t * (3 - 2 * t);

/** Measure how bright it is where they are, if they have gone far enough since last time. */
function lookAround(stage, { light }) {
  const { eye } = stage.camera;
  if (light.at && Math.hypot(...eye.map((value, i) => value - light.at[i])) < AGAIN) return;
  light.at = eye;
  const { ambient, sky } = stage.room;
  const lit = brightness(lightAt(eye, ambient, lampsIn(stage, null)));
  light.there = Math.max(DARKEST, isOutside(stage, eye) ? lit * OUTSIDE + brightness(parts(sky ?? '#000000')) * (1 - OUTSIDE) : lit);
}

/** Is there nothing over them, neither a ceiling nor something large, such as a vault? */
function isOutside(stage, eye) {
  if (stage.roofOver(eye) !== null) return false;
  for (const thing of stage.things.values()) {
    if ((thing.shape !== 'model' && thing.shape !== 'box') || thing.held !== null || thing.shard || !isShown(thing)) continue;
    const { low, high } = spaceOf(thing);
    const over = eye[0] > low[0] && eye[0] < high[0] && eye[2] > low[2] && eye[2] < high[2];
    if (over && high[1] > eye[1] + OVERHEAD && high[1] < SKY && (high[0] - low[0]) * (high[2] - low[2]) > COVERS) return false;
  }
  return true;
}

const brightness = ([red, green, blue]) => red * 0.3 + green * 0.55 + blue * 0.15;

/** The eyes get used to how bright it is. */
function adjust(light, seconds) {
  if (light.there === null) return;
  light.seen ??= light.there;
  light.used ??= light.there;
  light.seen += (light.there - light.seen) * nearer(seconds, NOTICING);
  light.used *= (light.seen / light.used) ** nearer(seconds, light.seen > light.used ? TO_BRIGHT : TO_DARK);
}

/** How many times as bright as it is everything looks to eyes that are used to something else. */
function glareOf({ seen, used }) {
  if (seen === null) return 1;
  const doubled = Math.log2(seen / used);
  const noticed = Math.sign(doubled) * Math.max(0, Math.abs(doubled) - UNNOTICED);
  return Math.min(BRIGHTEST, Math.max(DIMMEST, 1 + noticed * (noticed > 0 ? GLARE : DIM)));
}

/** A picture as it looks with a glare, or too dark. White stays white and black stays black. */
export function dazzled({ pixels }, glare) {
  if (glare === 1) return;
  const table = Uint8Array.from({ length: 256 }, (_, value) => Math.round((value * glare) / (1 + (value / 255) * (glare - 1))));
  for (let i = 0; i < pixels.length; i++) {
    const paint = pixels[i];
    pixels[i] = (0xff000000 | (table[(paint >>> 16) & 255] << 16) | (table[(paint >>> 8) & 255] << 8) | table[paint & 255]) >>> 0;
  }
}
