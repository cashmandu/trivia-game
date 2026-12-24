// Fish that swim about by themselves in a room's water, and close in on
// something when a move tells them to. Each one is a thing with a mind of its
// own: it glides and kicks, keeps its distance from the others and turns no
// faster than a fish can. When feeding they take turns, the way piranhas do:
// circle, dart in, bite, shake, and veer off to make room for the next.

import { toDegrees } from './camera.js';
import { scatter } from './lens.js';

const STEPS = 3; // for each frame
const TURN = { calm: 3.2, quick: 11 }; // radians a second
const APART = 1.3; // lengths each keeps from the next
const GLIDE = 1.4; // seconds from one kick of the tail to the next, when calm
const BEAT = { slow: 1.1, each: 1.7, most: 5 }; // beats of the tail a second: at rest, for each metre a second, and at most
const RING = [0.65, 1.4]; // metres from what they are after while they circle it
const BITING_AT_ONCE = 7;
const MOUTH = 0.34; // metres from the middle of what they bite, so that nothing swims through the lens
const SHAKE = 0.3; // seconds
const AWAY = 0.55;
const FULL_CIRCLE = Math.PI * 2;

/** The fish of every shoal in a room, as the things a stage.json would list. */
export function fishIn(room) {
  return Object.entries(room.shoals ?? {}).flatMap(([name, shoal]) =>
    Array.from({ length: shoal.count }, (_, i) => {
      const size = 1 + (scatter(i, 21) - 0.5) * 0.35;
      const [x, z] = spotIn(shoal, i, 0.85);
      return [
        `${name} ${i + 1}`,
        {
          label: shoal.label ?? name,
          shape: 'model',
          model: shoal.model,
          size: shoal.size.map((metres) => metres * size),
          at: [x, depthOf(shoal, i), z],
          color: shoal.color,
          swims: { shoal: name, number: i, heading: scatter(i, 22) * FULL_CIRCLE, speed: 0.3, beat: scatter(i, 23) * FULL_CIRCLE, doing: 'cruise', left: 0 },
        },
      ];
    }),
  );
}

const depthOf = ({ depths: [low, high] }, i) => low + (high - low) * scatter(i, 24);

function spotIn({ area: [x1, z1, x2, z2] }, i, share) {
  const angle = scatter(i, 25) * FULL_CIRCLE;
  const out = Math.sqrt(scatter(i, 26)) * share;
  return [(x1 + x2) / 2 + (Math.cos(angle) * out * (x2 - x1)) / 2, (z1 + z2) / 2 + (Math.sin(angle) * out * (z2 - z1)) / 2];
}

/** Move every fish on. stage.swarms says which shoals are after something. */
export function swimOn(stage, seconds) {
  for (const [name, shoal] of Object.entries(stage.room.shoals ?? {})) {
    const fish = [...stage.things.values()].filter((thing) => thing.swims?.shoal === name && thing.visible);
    const swarm = stage.swarms[name];
    const prey = swarm && { ...swarm, at: stage.place(swarm.around) };
    for (let i = 0; i < STEPS; i++) for (const one of fish) swim(one, fish, shoal, prey, stage.time + (seconds * i) / STEPS, seconds / STEPS);
    for (const one of fish) pose(one);
  }
}

function swim(one, fish, shoal, prey, time, seconds) {
  const { swims, at } = one;
  const { number } = swims;
  const [length, base] = [one.size[2], depthOf(shoal, number)];
  const want = { x: 0, z: 0, y: base, speed: 0.3, quick: false };
  swims.left -= seconds;

  if (!prey) cruise(want, one, shoal, time);
  else hunt(want, one, fish, prey, shoal, time);

  // Keep clear of the others, unless it is going in for a bite.
  const crowd = swims.doing === 'dart' || swims.doing === 'shake' ? 0.25 : 1;
  for (const other of fish) {
    if (other === one) continue;
    const [east, up, north] = [at[0] - other.at[0], (at[1] - other.at[1]) * 1.5, at[2] - other.at[2]];
    const far = Math.sqrt(east * east + up * up + north * north) || 0.01;
    const near = 1 - far / (length * APART);
    if (near <= 0) continue;
    want.x += (east / far) * near * 1.6 * crowd;
    want.z += (north / far) * near * 1.6 * crowd;
    want.y += Math.sign(up || 1) * near * 0.1 * crowd;
  }

  const turn = ((Math.atan2(want.x, want.z) - swims.heading + Math.PI * 3) % FULL_CIRCLE) - Math.PI;
  const most = (want.quick ? TURN.quick : TURN.calm) * seconds;
  if (swims.doing !== 'shake') swims.heading += Math.max(-most, Math.min(most, turn * Math.min(1, seconds * 14)));
  swims.speed += (want.speed - swims.speed) * Math.min(1, seconds * (want.quick ? 9 : 2.5));
  const rise = Math.max(-0.9, Math.min(0.9, (want.y - at[1]) * (want.quick ? 6 : 1.4)));
  swims.rise = (swims.rise ?? 0) + (rise - (swims.rise ?? 0)) * Math.min(1, seconds * 8);
  at[0] += Math.sin(swims.heading) * swims.speed * seconds;
  at[1] = Math.min(shoal.depths[1] + (prey ? 0.12 : 0), at[1] + swims.rise * seconds);
  at[2] += Math.cos(swims.heading) * swims.speed * seconds;
  if (prey) {
    const [east, north] = [at[0] - prey.at[0], at[2] - prey.at[2]];
    const far = Math.hypot(east, north) || 0.01;
    if (far < MOUTH) [at[0], at[2]] = [prey.at[0] + (east / far) * MOUTH, prey.at[2] + (north / far) * MOUTH];
  }
  swims.beat += Math.min(BEAT.most, BEAT.slow + BEAT.each * swims.speed) * FULL_CIRCLE * seconds;
}

/** Nothing to eat: the shoal drifts round the pond, and each one kicks, glides and wanders a little. */
function cruise(want, one, { area: [x1, z1, x2, z2] }, time) {
  const { swims, at } = one;
  const { number } = swims;
  const [middleX, middleZ, wide, deep] = [(x1 + x2) / 2, (z1 + z2) / 2, (x2 - x1) / 2, (z2 - z1) / 2];
  const lead = time * 0.16;
  const own = (scatter(number, 27) - 0.5) * 2.6;
  const goal = [
    middleX + Math.cos(lead + own) * wide * (0.35 + 0.4 * scatter(number, 28)),
    middleZ + Math.sin(lead + own) * deep * (0.35 + 0.4 * scatter(number, 29)),
  ];
  const far = Math.hypot(goal[0] - at[0], goal[1] - at[2]) || 1;
  const drift = Math.sin(time * (0.5 + scatter(number, 30) * 0.5) + number) * 0.9;
  const heading = Math.atan2(goal[0] - at[0], goal[1] - at[2]) + drift;
  want.x = Math.sin(heading);
  want.z = Math.cos(heading);
  const out = Math.hypot((at[0] - middleX) / wide, (at[2] - middleZ) / deep);
  if (out > 0.9) {
    want.x += ((middleX - at[0]) / wide) * 4 * (out - 0.8);
    want.z += ((middleZ - at[2]) / deep) * 4 * (out - 0.8);
  }
  const kick = (time / GLIDE + scatter(number, 31)) % 1; // a kick, then a glide that slows
  want.speed = kick < 0.3 ? 0.75 : 0.22 + Math.min(0.3, far * 0.08);
  swims.doing = 'cruise';
}

/** Something to eat, or to look over first if they are not to bite yet. */
function hunt(want, one, fish, prey, shoal, time) {
  const { swims, at } = one;
  const { number } = swims;
  const [east, north] = [prey.at[0] - at[0], prey.at[2] - at[2]];
  const far = Math.hypot(east, north) || 0.01;
  const level = Math.min(shoal.depths[1] + 0.08, prey.at[1] - one.size[1] * 0.4);
  if (swims.doing === 'cruise') [swims.doing, swims.left] = ['circle', 0.2 + scatter(number, 32) * 1.6];
  want.quick = prey.bite || far > RING[1] * 2;

  if (swims.doing === 'dart') {
    [want.x, want.z, want.y, want.speed, want.quick] = [east / far, north / far, level, 2.9, true];
    if (far < MOUTH + one.size[2] * 0.45) [swims.doing, swims.left] = ['shake', SHAKE];
    else if (swims.left <= 0) [swims.doing, swims.left] = ['away', AWAY];
    return;
  }
  if (swims.doing === 'shake') {
    want.speed = 0.05;
    want.y = level;
    swims.speed *= 0.6;
    swims.heading += Math.sin(swims.left * 45) * 0.16;
    if (swims.left <= 0) {
      [swims.doing, swims.left] = ['away', AWAY * (0.7 + scatter(number + Math.floor(time * 7), 33) * 0.6)];
      swims.side = scatter(number + Math.floor(time * 5), 34) < 0.5 ? -1 : 1;
    }
    return;
  }
  if (swims.doing === 'away') {
    const heading = Math.atan2(-east, -north) + (swims.side ?? 1) * 0.8;
    [want.x, want.z, want.y, want.speed, want.quick] = [Math.sin(heading), Math.cos(heading), depthOf(shoal, number), 2.2, true];
    if (swims.left <= 0) [swims.doing, swims.left] = ['circle', 0.15 + scatter(number + Math.floor(time * 3), 35) * 1.1];
    return;
  }
  // Round it, all the same way, each at its own distance.
  const ring = RING[0] + (RING[1] - RING[0]) * scatter(number, 36);
  const inward = Math.max(-1, Math.min(1, (far - ring) * 1.5));
  want.x = (north / far) * (1 - Math.abs(inward) * 0.8) + (east / far) * inward;
  want.z = (-east / far) * (1 - Math.abs(inward) * 0.8) + (north / far) * inward;
  want.speed = far > ring * 2 ? 2 : prey.bite ? 1.5 : 0.85;
  want.y = prey.bite ? Math.max(shoal.depths[0], level - 0.25 * scatter(number, 37)) : depthOf(shoal, number) * 0.5 + shoal.depths[1] * 0.5;
  const biting = fish.filter(({ swims: { doing } }) => doing === 'dart' || doing === 'shake').length;
  if (prey.bite && swims.left <= 0 && far < RING[1] * 1.6 && biting < BITING_AT_ONCE) [swims.doing, swims.left] = ['dart', 0.9];
}

/** Point it the way it swims. Its front faces south, like every model's. */
function pose(one) {
  const { heading, speed, rise = 0 } = one.swims;
  one.yaw = toDegrees(heading) + 180;
  one.tip = -toDegrees(Math.atan2(rise, Math.max(0.5, speed))) * 0.7;
}

/**
 * The shape of a swimming body: a wave runs back along it, hardly moving the
 * head and swinging the tail. places are the corners of a model, front south,
 * and slim is how many times longer than wide it is.
 */
export function bentBySwimming(places, { beat, speed }, slim) {
  const bent = Float64Array.from(places);
  const swing = 0.1 + Math.min(0.16, speed * 0.07); // of its length
  for (let i = 0; i < bent.length; i += 3) {
    const back = bent[i + 2] + 0.5; // 0 at the nose, 1 at the tip of the tail
    bent[i] += Math.sin(beat - back * 4.2) * swing * (0.12 + back * back) * slim;
  }
  return bent;
}
