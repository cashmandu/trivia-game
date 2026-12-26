// Carter's car in Lot 13: a long sedan in black and tan, with quilted tan leather inside. It runs as it is, from the game's folder:
//
//   node workshop/archive/models/lot-13/sedan/build.mjs scenarios/lot-13/models
//
// It writes sedan-body, sedan-door, sedan-wheel, sedan-steering-wheel, sedan-needle, sedan-screens and sedan-lamps,
// and prints where what hangs on the car belongs in stage.json. shape.mjs has its outline, outside.mjs its paint, chrome and
// glass, and inside.mjs its seats, dashboard and doors.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Model, r3, rad, tidy, text } from './lib.mjs';
import { DOOR_A, EYE, SIZE, WHEEL, sideX } from './shape.mjs';
import { doorOutside, lamps, outside, wheel } from './outside.mjs';
import { DIALS, LEVER, card, doorInside, inside, needle, onGlass, screens, steeringWheel } from './inside.mjs';

const folder = process.argv[2] ?? 'scenarios/lot-13/models';
const save = (name, model) => {
  writeFileSync(join(folder, `${name}.json`), text(model));
  console.log(`${name}: ${model.parts.length} parts, ${(text(model).length / 1000).toFixed(0)} kB`);
};

// ---- The mirrors. The glass is a thing of its own in stage.json; what holds it belongs to the car.
const unit = (v) => v.map((value) => value / Math.hypot(...v));
/** How a mirror has to be turned, so that whoever drives sees in it what is that way behind them. */
function aim(middle, behind) {
  const to = unit(EYE.map((value, i) => value - middle[i]));
  const f = unit(unit(behind).map((value, i) => value + to[i]));
  return [(Math.atan2(-f[0], -f[2]) * 180) / Math.PI, (-Math.asin(f[1]) * 180) / Math.PI];
}
const HINGE = [sideX(DOOR_A, 0.7) - 0.05, 0, DOOR_A];
const DOOR = { wide: 1.3, at: [r3(HINGE[0]), 0, r3(DOOR_A + 0.65)] };
const MIRRORS = {
  'rear-view mirror': { on: 'suv', middle: [0, 1.325, -0.437], behind: [0, -0.04, 1], size: [0.235, 0.07], wide: 1.35, deep: 0.04 },
  'left wing mirror': { on: 'driver door', middle: [1.055, 1.0, -0.78], behind: [0.12, -0.01, 1], size: [0.2, 0.12], wide: 2.2, deep: 0.11 },
  'right wing mirror': { on: 'suv', middle: [-1.055, 1.0, -0.78], behind: [-0.12, -0.01, 1], size: [0.2, 0.12], wide: 2.2, deep: 0.11 },
};
function housing(model, { middle, size: [wide, tall], deep, yaw, tip }, shell) {
  const [a, t] = [rad(yaw), rad(tip)];
  const at = (x, up, out) => {
    const [y, z] = [up * Math.cos(t) + out * Math.sin(t), out * Math.cos(t) - up * Math.sin(t)];
    return [middle[0] + x * Math.cos(a) + z * Math.sin(a), middle[1] + y, middle[2] + z * Math.cos(a) - x * Math.sin(a)];
  };
  const ring = (w, h, z) => Array.from({ length: 17 }, (_, i) => {
    const [c, s] = [Math.cos((2 * Math.PI * i) / 16), Math.sin((2 * Math.PI * i) / 16)];
    return at((Math.sign(c) * Math.sqrt(Math.abs(c)) * w) / 2, (Math.sign(s) * Math.sqrt(Math.abs(s)) * h) / 2, z);
  });
  const [W, H] = [wide + 0.014, tall + 0.014];
  model.skin('mirror housing', null, [ring(W, H, -0.0035), ...[[1, 0.22], [0.96, 0.52], [0.82, 0.8], [0.52, 0.965], [0.02, 1]].map(([k, z]) => ring(W * k, H * k, deep * z))].toReversed(), shell);
  model.skin('mirror housing rim', null, [ring(wide, tall, 0.002), ring(wide, tall, -0.0035), ring(W, H, -0.0035)].toReversed(), { color: '#121316', shine: 0.3 });
  model.skin('mirror housing plate', null, [ring(wide, tall, 0.002), ring(0.002, 0.002, 0.002)], { color: '#46505f', shine: 0.6 });
}

const body = outside();
doorInside(body, -1);
inside(body);
const door = new Model();
doorOutside(door, 1);
doorInside(door, 1);

const SHELL = { color: '#15161b', shine: 1, mirror: 0.5 };
const placed = {};
for (const [name, mirror] of Object.entries(MIRRORS)) {
  const [yaw, tip] = aim(mirror.middle, mirror.behind);
  Object.assign(mirror, { yaw, tip });
  const inDoor = mirror.on === 'driver door';
  housing(inDoor ? door : body, mirror, name.startsWith('rear') ? { color: '#121317', shine: 0.3 } : SHELL);
  // In stage.json a thing's "at" is the middle of its lower edge.
  const [w, h] = mirror.size;
  const facing = (((yaw + (inDoor ? 90 : 0) + 180) % 360) + 360) % 360 - 180;
  const middle = inDoor ? [mirror.middle[2] - DOOR.at[2], mirror.middle[1], DOOR.at[0] - mirror.middle[0]] : mirror.middle;
  const [down, off] = [(-h / 2) * Math.cos(rad(tip)), (h / 2) * Math.sin(rad(tip))];
  placed[name] = { size: [w, h], on: mirror.on, at: [middle[0] + off * Math.sin(rad(facing)), middle[1] + down, middle[2] + off * Math.cos(rad(facing))].map((v) => Math.round(v * 1e4) / 1e4), facing: Math.round(facing * 10) / 10, tip: Math.round(tip * 10) / 10 };
}
const arm = (side) => ({ tube: [[side * 0.87, 0.925, -0.8, 0.045], [side * 0.99, 0.965, -0.8, 0.026]], round: 6, steps: 1, color: '#121317', shine: 0.3 });
body.add('mirror arm', arm(-1));
door.add('mirror arm', arm(1));

/** The door as a thing of its own that faces the driver's side, with its hinge at its left edge. */
const inDoor = ([x, y, z]) => [z - HINGE[2] - DOOR.wide / 2, y, HINGE[0] - x];
door.parts = door.parts.map((part) => {
  const p = structuredClone(part);
  if (p.skin) p.skin = p.skin.map((row) => row.map(inDoor));
  if (p.tube) p.tube = p.tube.map((q) => [...inDoor(q), ...q.slice(3)]);
  if (p.ball || p.block) {
    const kind = p.ball ? 'ball' : 'block';
    const [w, h, d] = p[kind];
    p[kind] = [d, h, w];
    p.at = inDoor(p.at);
  }
  return p;
});

// What is nearest to the driver's eyes comes first, so the game paints less that something else then covers.
const fromEye = (part) => {
  const at = part.at ?? [0, 0, 0];
  const points = part.skin?.flat() ?? part.tube ?? part.loft?.map(([up, , , east = 0, north = 0]) => [at[0] + east, at[1] + up, at[2] + north]) ?? [at];
  return points.reduce((sum, [x, y, z]) => sum + Math.hypot(x - EYE[0], y - EYE[1], z - EYE[2]), 0) / points.length;
};
body.parts.sort((a, b) => fromEye(a) - fromEye(b));

save('sedan-body', { about: "Carter's car: a long sedan, black above and tan below, without its wheels, its steering wheel, its needles, whatever is lit and the door on the driver's side, which are things of their own. Its nose is at the front. Built after Cashus's pictures of one.", size: SIZE, parts: tidy(body.parts) });
save('sedan-door', { about: "The door on the driver's side of the sedan. Its hinge is at the left edge.", size: [DOOR.wide, SIZE[1], 0.5], parts: tidy(door.parts) });
save('sedan-wheel', { about: 'A wheel of the sedan, its outside at the front.', size: [WHEEL.radius * 2, WHEEL.radius * 2, 0.26], parts: tidy(wheel().parts) });
save('sedan-steering-wheel', { about: 'The steering wheel of the sedan, its face at the front.', size: [0.4, 0.4, 0.1], parts: tidy(steeringWheel().parts) });
save('sedan-needle', { about: 'The needle of a dial in the sedan. It points down to the left at zero.', size: [0.11, 0.11, 0.012], parts: tidy(needle().parts) });

/** What is lit on the dashboard, with its own middle, so that nothing more than the dashboard is looked through for it. */
const LIT = { at: [-0.03, 0.64, -0.62], size: [1.2, 0.3, 0.14] };
const lit = screens().parts.map((part) => {
  const moved = ([x, y, z, ...more]) => [x - LIT.at[0], y - LIT.at[1], z - LIT.at[2], ...more];
  return part.skin ? { ...part, skin: part.skin.map((row) => row.map(moved)) } : { ...part, tube: part.tube.map(moved) };
});
save('sedan-screens', { about: 'What is lit on the dashboard of the sedan: its dials and both screens. Without it they are black glass.', size: LIT.size, parts: tidy(lit) });
save('sedan-lamps', { about: 'The lamps at the front and the back of the sedan while they are lit. It belongs where the body is.', size: SIZE, parts: tidy(lamps().parts) });

const [leverX] = card(LEVER.z, 0.76, 0.012);
const [keyX, keyY, keyZ] = onGlass(0.13, 0.7, 0.012);
console.log(JSON.stringify({
  door: { at: DOOR.at },
  lever: { at: [r3(LEVER.z - DOOR.at[2]), LEVER.y, r3(HINGE[0] - leverX + 0.024)] },
  needles: [1, -1].map((side) => [r3(DIALS.x + side * DIALS.apart), r3(DIALS.y - 0.055), r3(DIALS.z + 0.0035)]),
  screens: LIT,
  key: [r3(keyX), r3(keyY), r3(keyZ)],
  mirrors: placed,
}, null, 1));
