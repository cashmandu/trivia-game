// How things with some give in them take being moved. The body of a car leans
// over in a bend, what hangs from something swings, and what lies loose on a
// seat slides about. Nobody has to say when: it all follows from how the thing,
// or what it is on, speeds up, slows down and turns. A thing asks for it with
// "springs", "dangles" or "slips" in stage.json. stage.js calls it once a frame.

import { toDegrees, toRadians } from './camera.js';
import { facingOf, isShown } from './mounts.js';

const GRAVITY = 9.8;
const STEPS = 6; // for each frame
const PUT = 45; // metres a second; faster than this it was put there and did not travel
const HARDEST = 60; // metres a second gained in a second; more is a crash, which bends metal instead
const STILL = 0.12; // the same; less than this is not felt
const RESTS = [0.02, 0.3]; // degrees, and degrees a second; less than this is standing still

// A car on its springs. It never bounces while it drives: it only leans over in
// a bend and comes back, and stays level as it sets off, brakes or meets a curb.
const LEANS = 0.5; // degrees to the side for each metre a second gained in a second. Real cars lean about 3 in a hard bend
const [CRASHES, DIPS] = [14, 0.55]; // metres a second gained in a second that only a crash is, and degrees its front dips for each of them
const BODY = { spring: 80, damping: 5, most: 3.6 }; // once something hit it, it rocks 1.4 times a second, and is still after two or three
const IN_BENDS = { ...BODY, damping: 18 }; // over and back, without swinging past
const HIGHEST = 0.07; // metres it goes up or down on them
const BUMP = 0.3; // how much of its speed it keeps when a spring is pressed all the way in

// What hangs.
const LOOSE = 0.07; // how soon it hangs still: 0 is never, 1 is without swinging past
const FURTHEST = 75; // degrees
const HELD = 0.45; // how much of that is left when a hand has closed round its handle

// What lies loose.
const [HOLDS, SLIDES] = [3.2, 2.4]; // metres a second gained in a second before it starts to slide, and that sliding costs it
const KNOCK = 0.25; // how much of its speed it keeps when it hits the edge
const TIPS = 28; // degrees a second it tips for each metre a second it hits that with
const UPRIGHT = { spring: 130, damping: 9, most: 12 };

// A car on a crane. It swings more slowly the longer the chain is.
const HUNG = { ease: 0.09, most: 10, gives: 5.5, middle: 0.8 }; // like LOOSE and FURTHEST, how far it hangs askew at the very hardest pull, and how high up the car it turns: beside the head of who sits in it

/** What a thing with some give starts out with, or null. It is a plain object, so it can be copied along with the stage. */
export const newRide = ({ springs, dangles, slips }) => {
  const kind = springs ? 'springs' : dangles ? 'dangles' : slips ? 'slips' : null;
  return kind && {
    kind,
    ease: typeof dangles === 'number' ? dangles : LOOSE,
    room: slips || null, // metres it can slide to each side, and to the front and back
    pitch: 0, // degrees its top has gone to its back
    roll: 0, // and to the right as seen from its front
    up: 0, // metres
    hangs: 0, // metres of chain above it, for a car that has been picked up
    knocked: false, // for a car, whether something hit it and it still rocks
    pitching: 0, // how fast each of those changes, for each second
    rolling: 0,
    rising: 0,
    slid: [0, 0], // metres to the side and back
    sliding: [0, 0],
    plumb: null, // degrees it hangs from what it is on when that is tipped over: pitch and roll
    was: null, // where it was a frame ago
    went: null, // and how fast it was going
  };
};

const pivotOf = ({ kind, hangs }, tall) => (hangs ? tall * HUNG.middle : kind === 'dangles' ? tall : 0);

/** Where its give takes a point on a thing, which is tall metres high. A car leans about the road, and what hangs about its top. */
export function swayed(ride, [x, y, z], tall) {
  const { pitch, roll, up } = ride;
  const pivot = pivotOf(ride, tall);
  const [lean, side] = [toRadians(pitch), toRadians(roll)];
  const high = y - pivot;
  const across = x * Math.cos(side) + high * Math.sin(side);
  const above = high * Math.cos(side) - x * Math.sin(side);
  return [across, pivot + up + above * Math.cos(lean) - z * Math.sin(lean), z * Math.cos(lean) + above * Math.sin(lean)];
}

/** The way back: the point that will be taken here. For wheels, which stay on the road under a body that leans. */
export function unswayed(ride, [x, y, z], tall) {
  const { pitch, roll, up } = ride;
  const pivot = pivotOf(ride, tall);
  const [lean, side] = [toRadians(pitch), toRadians(roll)];
  const high = y - pivot - up;
  const above = high * Math.cos(lean) + z * Math.sin(lean);
  return [x * Math.cos(side) - above * Math.sin(side), pivot + above * Math.cos(side) + x * Math.sin(side), z * Math.cos(lean) - high * Math.sin(lean)];
}

const clamp = (value, most) => Math.max(-most, Math.min(most, value));

/** Turn a way in the room into one to the side, up and back of a thing that faces so many degrees. */
function owned([x, y, z], yaw) {
  const [sin, cos] = [Math.sin(toRadians(yaw)), Math.cos(toRadians(yaw))];
  return [x * cos - z * sin, y, x * sin + z * cos];
}

/** One step of something that is pulled to a goal, and pressed no further than `most`. */
export function sprung(at, speed, goal, { spring, damping, most }, seconds) {
  speed += ((goal - at) * spring - speed * damping) * seconds;
  at += speed * seconds;
  return Math.abs(at) > most ? [clamp(at, most), -speed * BUMP] : [at, speed];
}

/**
 * Move everything with some give in it on by a frame. place(thing, point) is
 * where a point on a thing is in the room.
 */
export function rideOn(stage, place, seconds) {
  // What moves it: the hook it hangs from, the car that it lies in, or itself.
  const where = (thing) => {
    if (thing.ride.kind === 'dangles') return place(thing, [0, thing.size[1], 0]);
    return [...(thing.ride.kind === 'slips' && thing.mount ? thing.mount.by : thing).at];
  };

  for (const thing of stage.things.values()) {
    const { ride } = thing;
    if (!ride) continue;
    if (!isShown(thing)) {
      if (ride.was) Object.assign(ride, { pitch: 0, roll: 0, up: 0, pitching: 0, rolling: 0, rising: 0, plumb: null, was: null, went: null });
      continue;
    }
    const at = where(thing);
    const goes = ride.was && at.map((value, i) => (value - ride.was[i]) / seconds);
    const travels = goes && Math.hypot(...goes) < PUT;
    let gains = travels && ride.went ? goes.map((value, i) => (value - ride.went[i]) / seconds) : [0, 0, 0];
    const much = Math.hypot(...gains);
    if (much < STILL) gains = [0, 0, 0];
    else if (much > HARDEST) gains = gains.map((value) => (value * HARDEST) / much);
    [ride.was, ride.went] = [at, travels ? goes : null];
    const ways = ride.kind === 'dangles' && thing.mount ? waysOf(thing, place) : null;
    const own = (way) => (ways ? ways.map((axis) => axis.reduce((sum, value, i) => sum + value * way[i], 0)) : owned(way, facingOf(thing)));
    const up = ways ? own([0, 1, 0]) : [0, 1, 0];
    if (ways) staysUpright(ride, up);
    KINDS[ride.hangs ? 'hangs' : ride.kind](thing, own(gains), own(pulls(stage.pull, at)), seconds / STEPS, up);
    const [pitch, roll] = ride.plumb ?? [0, 0];
    if (Math.abs(ride.pitch - pitch) + Math.abs(ride.roll - roll) < RESTS[0] && Math.abs(ride.pitching) + Math.abs(ride.rolling) < RESTS[1]) Object.assign(ride, { pitch, roll, pitching: 0, rolling: 0, knocked: false });
    if (Math.abs(ride.up) < 0.0005 && Math.abs(ride.rising) < 0.005) ride.up = ride.rising = 0;
  }
}

/** Which ways are to the side, up and to the back for a part, on something that may be tipped over itself. */
function waysOf(thing, place) {
  const alone = { ...thing, ride: null, tip: 0, roll: 0, open: 0 };
  const base = place(alone, [0, 0, 0]);
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => place(alone, axis).map((value, i) => value - base[i]));
}

/** What hangs from something that is tipped over does not tip along with it. up: which way that is for the thing itself. */
function staysUpright(ride, up) {
  const plumb = [Math.atan2(up[2], up[1]), Math.atan2(up[0], up[1])].map(toDegrees);
  ride.plumb ??= [0, 0];
  ride.pitch += plumb[0] - ride.plumb[0];
  ride.roll += plumb[1] - ride.plumb[1];
  ride.plumb = plumb;
}

/** How hard a place is being dragged to where stage.pull goes, as metres a second gained in a second each way. */
export function pulls(pull, at) {
  if (!pull) return [0, 0, 0];
  const away = pull.at.map((value, i) => value - at[i]);
  const far = Math.hypot(...away) || 1;
  const strength = pull.strength / Math.max(0.6, far);
  return away.map((value) => (value / far) * strength);
}

const LIFT = 2.2; // metres a second gained in a second, sideways, before a leaf lets go of the ground
const SWIRLS = 0.55; // how much of the pull goes round the place instead of to it
const FASTEST = 9; // metres a second
const SWALLOWED = 0.09; // metres
const SHRINKS = 0.5; // metres from there at which things begin to look smaller

/** A loose bit is dragged along, round and round, until it is gone. */
export function dragged(bit, pull, seconds) {
  const push = pulls(pull, bit.at);
  if (bit.landed && Math.hypot(...push) < LIFT) return;
  bit.landed = false;
  bit.steady = true; // light enough to be carried
  delete bit.until;
  const round = [push[2] * SWIRLS, 0, -push[0] * SWIRLS];
  for (let k = 0; k < 3; k++) bit.velocity[k] += (push[k] + round[k]) * seconds;
  const speed = Math.hypot(...bit.velocity);
  const away = pull.at.map((value, i) => value - bit.at[i]);
  const far = Math.hypot(...away);
  // Close by there is no way past any more.
  if (far < SHRINKS) bit.velocity = away.map((value) => (value / far) * speed);
  if (speed > FASTEST) bit.velocity = bit.velocity.map((value) => (value * FASTEST) / speed);
  bit.whole ??= bit.size;
  bit.size = bit.whole * Math.min(1, 0.25 + far / SHRINKS);
  bit.gone = far < Math.max(SWALLOWED, speed * seconds);
}

/** A car that a crane lets go of hangs further askew than its springs would let it, and comes back from there. */
const upTo = (give, lean) => (Math.abs(lean) > give.most ? { ...give, most: Math.abs(lean) } : give);

const KINDS = {
  springs({ ride }, [aside, , back], pull, seconds) {
    const dips = Math.abs(back) > CRASHES ? clamp(-back * DIPS, BODY.most) : 0;
    for (let i = 0; i < STEPS; i++) {
      [ride.pitch, ride.pitching] = sprung(ride.pitch, ride.pitching, dips, upTo(BODY, ride.pitch), seconds);
      [ride.roll, ride.rolling] = sprung(ride.roll, ride.rolling, clamp(-aside * LEANS, BODY.most), upTo(ride.knocked ? BODY : IN_BENDS, ride.roll), seconds);
      [ride.up, ride.rising] = sprung(ride.up, ride.rising, 0, { ...BODY, most: HIGHEST }, seconds);
    }
  },

  dangles({ ride, size, mount, shape }, gains, pull, seconds, upward) {
    // Whatever swings is as heavy at the top as at the bottom, so it keeps the time of a weight on a string two thirds as long.
    const long = size[1] * 0.67;
    const [aside, down, back] = gains.map((gain, i) => gain + GRAVITY * upward[i] - pull[i]); // what it feels as its weight
    const free = mount?.by.grasp?.to === 'grip' ? HELD : 1;
    // A flat picture always faces the viewer, so it swings to the sides only. To the front or back it would be seen from its edge.
    const goals = [shape === 'card' ? 0 : back, aside].map((push, i) => {
      const straight = ride.plumb?.[i] ?? 0;
      return straight + (toDegrees(Math.atan2(push, Math.max(1, down))) - straight) * free;
    });
    const spring = Math.hypot(Math.max(1, down), gains[0], gains[2]) / long / free;
    const give = { spring, damping: 2 * ride.ease * Math.sqrt(spring), most: FURTHEST };
    for (let i = 0; i < STEPS; i++) {
      [ride.pitch, ride.pitching] = sprung(ride.pitch, ride.pitching, goals[0], give, seconds);
      [ride.roll, ride.rolling] = sprung(ride.roll, ride.rolling, goals[1], give, seconds);
    }
  },

  slips({ ride, mount, at, yaw }, [aside, , back], pull, seconds) {
    const push = [pull[0] - aside, pull[2] - back]; // it stays behind when what it is on goes ahead
    const moving = Math.hypot(...ride.sliding);
    const before = [...ride.slid];
    if (moving > 0.01 || Math.hypot(...push) > HOLDS) {
      for (let i = 0; i < STEPS; i++) {
        for (const k of [0, 1]) {
          const speed = ride.sliding[k] + push[k] * seconds;
          const rub = SLIDES * seconds * (Math.abs(speed) / (Math.hypot(...ride.sliding) || Math.abs(speed) || 1));
          ride.sliding[k] = Math.abs(speed) <= rub ? 0 : speed - Math.sign(speed) * rub;
          ride.slid[k] += ride.sliding[k] * seconds;
          if (Math.abs(ride.slid[k]) <= ride.room[k]) continue;
          // It hits the edge, and its top wants to go on.
          ride.slid[k] = clamp(ride.slid[k], ride.room[k]);
          ride[k ? 'pitching' : 'rolling'] += ride.sliding[k] * TIPS;
          ride.sliding[k] *= -KNOCK;
        }
      }
    }
    for (let i = 0; i < STEPS; i++) {
      [ride.pitch, ride.pitching] = sprung(ride.pitch, ride.pitching, 0, UPRIGHT, seconds);
      [ride.roll, ride.rolling] = sprung(ride.roll, ride.rolling, 0, UPRIGHT, seconds);
    }
    const holder = mount ?? { at, yaw };
    // The way it went is told from how it faces itself; its place, from how what it is on does.
    const [x, z] = ride.slid.map((value, k) => value - before[k]);
    const turn = toRadians(holder.yaw);
    holder.at[0] += x * Math.cos(turn) + z * Math.sin(turn);
    holder.at[2] += z * Math.cos(turn) - x * Math.sin(turn);
  },

  hangs({ ride }, [aside, up, back], pull, seconds) {
    const spring = GRAVITY / ride.hangs;
    const give = { spring, damping: 2 * HUNG.ease * Math.sqrt(spring), most: HUNG.most };
    const [toBack, toSide] = [back, aside].map((push) => HUNG.gives * Math.tanh(toDegrees(Math.atan2(push, Math.max(1, up + GRAVITY))) / HUNG.gives));
    for (let i = 0; i < STEPS; i++) {
      [ride.pitch, ride.pitching] = sprung(ride.pitch, ride.pitching, toBack, give, seconds);
      [ride.roll, ride.rolling] = sprung(ride.roll, ride.rolling, toSide, give, seconds);
    }
    [ride.up, ride.rising] = [ride.up * (1 - HUNG.ease), 0]; // nothing presses on its springs any more
  },
};

const SHAKEN = 6; // metres from a bang within which what hangs is set swinging
const SWUNG = 45; // degrees a second it does that right beside a bang
const ROCKS = [55, 0.25]; // degrees and metres a second that a car does when something bangs against it

/** Something bangs or hits the ground at a point: what hangs near it swings, and a car that it hit rocks. */
export function shake(stage, at, power) {
  for (const thing of stage.things.values()) {
    const { ride } = thing;
    if (!ride || ride.kind === 'slips' || !isShown(thing)) continue;
    const [aside, , back] = owned(thing.at.map((value, i) => value - at[i]), facingOf(thing));
    const far = Math.hypot(aside, back);
    if (ride.kind === 'dangles') {
      if (far > SHAKEN) continue;
      const push = SWUNG * power * (1 - far / SHAKEN);
      ride.pitching -= (push * back) / (far || 1);
      ride.rolling -= (push * aside) / (far || 1);
      continue;
    }
    const [wide, , long] = thing.size;
    if (Math.abs(aside) > wide / 2 + 0.2 || Math.abs(back) > long / 2 + 0.2) continue;
    ride.knocked = true;
    ride.rolling += (ROCKS[0] * power * aside) / (wide / 2);
    ride.pitching += (ROCKS[0] * power * back) / long;
    ride.rising -= ROCKS[1] * power;
  }
}
