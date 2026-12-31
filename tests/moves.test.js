import test from 'node:test';
import assert from 'node:assert/strict';
import { startBeat } from '../engine/beats.js';
import { FEED } from '../engine/config.js';
import { toDegrees, turnBetween } from '../engine/camera.js';
import { isShown } from '../engine/mounts.js';
import { Renderer, place } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';
import { middleOf } from '../moves/launch.js';

const room = {
  ambient: '#404040',
  floors: [{ area: [-9, -9, 9, 9], color: '#808080' }],
  spots: { here: { at: [0, 0] }, below: { at: [0, 4], floor: -2 } },
  things: {
    car: { shape: 'box', size: [2, 1.5, 4], at: [0, 8] },
    man: { size: [0.6, 1.8], at: [3, 4] },
    case: { size: [0.4, 0.3], at: [3.4, 0.6, 4] },
    vase: { shape: 'box', size: [0.5, 1, 0.5], at: [-3, 1, 3] },
    van: { shape: 'box', size: [2, 2, 4], at: [0, -8], facing: 'north' },
    'front wheel': { shape: 'box', size: [0.8, 0.8, 0.2], on: 'van', part: 'front wheel', at: [0.9, 0, -1.4], facing: 'east' },
    'back wheel': { shape: 'box', size: [0.8, 0.8, 0.2], on: 'van', part: 'wheel', at: [0.9, 0, 1.4], facing: 'east' },
    'steering wheel': { shape: 'box', size: [0.4, 0.4, 0.1], on: 'van', part: 'steering wheel', at: [0.4, 1, -0.6] },
  },
};
const stageWith = () => {
  const stage = new Stage({ room });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const start = (stage, beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));
/** Every value of something, a frame at a time, while a move plays at its usual pace. */
const frames = (stage, beat, value) => {
  const settings = withDefaults(moves[beat.move], beat);
  const seconds = settings.seconds ?? moves[beat.move].pace(stage, settings);
  const step = moves[beat.move].start(stage, { ...settings, seconds });
  return Array.from({ length: Math.ceil(seconds * 12) + 1 }, (_, i) => {
    step(Math.min(1, i / (seconds * 12)));
    return value(stage);
  });
};
/** How fast it went from each frame to the next, each second, with standing still before and after. */
const speeds = (values) => [0, ...values.slice(1).map((value, i) => (value - values[i]) * 12), 0];
const biggestChange = (list) => Math.max(...list.slice(1).map((speed, i) => Math.abs(speed - list[i])));
const near = (actual, expected) =>
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-6, `${actual} is not ${expected}`));

test('a charging box stops with its front just short of the person, still on the ground', () => {
  const stage = stageWith();
  start(stage, { move: 'charge', thing: 'car' })(1);
  near(stage.thing('car').at, [0, 0, 2.3]);
});

test('a walk faces ahead until near the end, or turns to look the whole way if asked', () => {
  const headingAt = (time, settings) => {
    const stage = stageWith();
    start(stage, { move: 'walk', to: [0, 8], look: [9, 8], ...settings })(time);
    return stage.camera.yaw;
  };
  assert.equal(headingAt(0.6, {}), 0);
  assert.ok(headingAt(0.6, { lookOver: 1 }) > 5);
});

test('a walk goes round its corners, looking where it goes', () => {
  const stage = stageWith();
  const walk = start(stage, { move: 'walk', via: [[0, 8]], to: [8, 8], seconds: 6 });
  let before = [...stage.camera.at];
  for (let i = 1; i <= 60; i++) {
    walk(i / 60);
    const [x, , z] = stage.camera.at;
    const going = (Math.atan2(x - before[0], z - before[2]) * 180) / Math.PI;
    assert.ok(Math.abs(going - stage.camera.yaw) < 46, `looks ${stage.camera.yaw} while going ${going}`);
    before = [x, 0, z];
  }
  near(stage.camera.at, [8, 0, 8]);
  assert.ok(Math.abs(stage.camera.yaw - 90) < 1e-6);
});

test('nobody walks sideways: a big turn finishes on the spot', () => {
  const stage = stageWith();
  const walk = start(stage, { move: 'walk', to: [0, 8], look: [-9, 8], lookOver: 1, seconds: 4 });
  for (let i = 1; i <= 48; i++) {
    const before = stage.camera.at[2];
    walk(i / 48);
    if (stage.camera.at[2] - before > 0.15) assert.ok(stage.camera.yaw >= -46, `${stage.camera.yaw}`);
  }
  assert.ok(Math.abs(stage.camera.yaw + 90) < 1e-6);
});

test('a big turn at the end of a walk is one smooth movement', () => {
  const turning = speeds(frames(stageWith(), { move: 'walk', to: [0, 8], look: [-9, 8] }, ({ camera }) => camera.yaw));
  assert.ok(turning.every((speed) => speed < 0.01 && speed > -160), `${Math.min(...turning)} degrees a second`);
  assert.ok(biggestChange(turning) < 40, `jerks by ${biggestChange(turning)}`);
});

test('on a stroll they look at one sight after the other, never sideways, and end up looking where asked', () => {
  const stage = stageWith();
  const seen = frames(stage, { move: 'walk', to: [0, 12], sights: [[0, 6, 14], [9, 1.6, 8], [-9, 1.6, 12]], look: [3, 1.6, 15], seconds: 10 }, ({ camera }) => [camera.yaw, camera.pitch]);
  const [yaw, pitch] = [0, 1].map((i) => seen.map((angles) => angles[i]));
  assert.ok(Math.max(...pitch.slice(0, 36)) > 15, 'looks up first');
  assert.ok(Math.max(...yaw) > 40 && Math.min(...yaw) < -40, `looks right and left: ${Math.max(...yaw)}, ${Math.min(...yaw)}`);
  assert.ok(yaw.every((angle) => Math.abs(angle) < 45.01), 'never further aside than 45 degrees');
  assert.ok(yaw.indexOf(Math.max(...yaw)) < yaw.indexOf(Math.min(...yaw)), 'in the order given');
  assert.ok(Math.abs(yaw.at(-1) - 45) < 0.01 && Math.abs(pitch.at(-1)) < 0.01, `ends at ${yaw.at(-1)}, ${pitch.at(-1)}`);
  for (const angles of [yaw, pitch]) {
    const turning = speeds(angles);
    assert.ok(turning.every((speed) => Math.abs(speed) < 160), `${Math.max(...turning.map(Math.abs))} degrees a second`);
    assert.ok(biggestChange(turning) < 40, `jerks by ${biggestChange(turning)}`);
  }
});

test('someone facing the wrong way turns before setting off', () => {
  const stage = stageWith();
  stage.camera.yaw = 180;
  const seen = frames(stage, { move: 'walk', to: [0, 8] }, ({ camera }) => ({ yaw: camera.yaw, north: camera.at[2] }));
  for (const { yaw, north } of seen) if (north > 0.01) assert.ok(Math.abs(yaw) < 46, `walks north looking ${yaw}`);
  assert.ok(biggestChange(speeds(seen.map(({ yaw }) => yaw))) < 40);
});

test('everyone walks at the same even pace, and gets going and stops gently', () => {
  for (const metres of [3, 8, 20]) {
    for (const [beat, value] of [
      [{ move: 'walk', to: [0, metres] }, ({ camera }) => camera.at[2]],
      [{ move: 'slide', thing: 'man', to: [3, 4 + metres] }, (stage) => stage.thing('man').at[2]],
    ]) {
      const pace = speeds(frames(stageWith(), beat, value));
      assert.ok(Math.abs(Math.max(...pace) - 2.4) < 0.15, `${beat.move} ${metres} m at ${Math.max(...pace)} m a second`);
      assert.ok(biggestChange(pace) < 0.7, `${beat.move} jerks by ${biggestChange(pace)}`);
    }
  }
});

test('a hurry is twice as fast', () => {
  for (const beat of [{ move: 'walk', to: [0, 8], look: 'man' }, { move: 'look', at: 'man' }, { move: 'slide', thing: 'man', to: [3, 9] }]) {
    const time = (hurry) => moves[beat.move].pace(stageWith(), withDefaults(moves[beat.move], { ...beat, hurry }));
    assert.ok(Math.abs(time(false) - 2 * time(true)) < 1e-9);
  }
  const pace = speeds(frames(stageWith(), { move: 'walk', to: [0, 20], hurry: true }, ({ camera }) => camera.at[2]));
  assert.ok(Math.abs(Math.max(...pace) - 4.8) < 0.5, `runs at ${Math.max(...pace)} m a second`);
});

test('the view bobs slightly in time with every other footstep, and is level before and after', () => {
  const stage = stageWith();
  const bobs = frames(stage, { move: 'walk', to: [0, 12] }, ({ camera }) => camera.view(320, 180).eye[1] - 1.6);
  assert.ok(Math.abs(bobs[0]) < 1e-9 && Math.abs(bobs.at(-1)) < 1e-9, 'level at both ends');
  assert.ok(Math.max(...bobs.map(Math.abs)) < 0.03, 'only slight');
  const dips = bobs.flatMap((bob, i) => (bob < -0.02 && bob <= bobs[i - 1] && bob < bobs[i + 1] ? [i] : []));
  assert.deepEqual(dips, [12, 24, 36, 48, 60], 'once a second, from the first step');
  assert.equal(stage.camera.eye[1], 1.6); // where things aim for stays put
});

test('someone who only turns, or is no longer walking, does not bob', () => {
  const turning = frames(stageWith(), { move: 'walk', to: 'here', look: 'man' }, ({ camera }) => camera.bob);
  assert.ok(turning.every((bob) => bob === 0));
  const stage = stageWith();
  start(stage, { move: 'walk', to: [0, 12], seconds: 5.6 })(0.5);
  assert.notEqual(stage.camera.bob, 0);
  stage.update(1 / 12);
  assert.equal(stage.camera.bob, 0);
});

test('a look never jerks, however far it turns', () => {
  for (const at of [[1, 1.6, 8], [8, 1.6, 0], [1, 1.6, -8], [0.2, 9, 0.2]]) {
    const turning = speeds(frames(stageWith(), { move: 'look', at }, ({ camera }) => Math.hypot(camera.yaw, camera.pitch)));
    assert.ok(Math.max(...turning) < 160 && biggestChange(turning) < 40, `${at}`);
  }
});

test('looking down at a place while passing over it does not spin the view', () => {
  const stage = stageWith();
  stage.camera.at = [0, 9, -2];
  const look = start(stage, { move: 'look', at: [0, 0, 0] });
  for (let i = 0; i <= 24; i++) {
    stage.camera.at = [0, 9, -2 + i / 11];
    look(i / 24);
    assert.equal(stage.camera.yaw, 0);
  }
});

test('people round their corners without stopping', () => {
  const stage = stageWith();
  const places = frames(stage, { move: 'slide', thing: 'man', via: [[3, 10]], to: [-3, 10] }, () => stage.thing('man').at);
  const pace = places.slice(1).map((at, i) => Math.hypot(at[0] - places[i][0], at[2] - places[i][2]) * 12);
  assert.ok(Math.min(...pace.slice(8, -8)) > 2);
  near(stage.thing('man').at, [-3, 0, 10]);
});

test('walking to a spot with a floor of its own climbs up to it', () => {
  const stage = stageWith();
  const heights = frames(stage, { move: 'walk', to: 'below' }, ({ camera }) => camera.at[1]);
  assert.equal(heights.at(-1), -2);
  assert.ok(biggestChange(speeds(heights)) < 0.7);
});

test('something that leans as it falls still lands with its middle on the lens', () => {
  const stage = stageWith();
  start(stage, { move: 'fall', thing: 'car', onto: 'camera', lean: 90 })(1);
  const { at, tip } = stage.thing('car');
  assert.equal(tip, 90);
  near([at[0], at[1]], [0, 1.6]); // lying on its front, its middle is level with its base
});

test('circling comes back round, as close as asked', () => {
  const stage = stageWith();
  start(stage, { move: 'circle', thing: 'man', turns: 1, closeTo: 1 })(1);
  near(stage.thing('man').at, [0.6, 0, 0.8]);
});

test('a carried thing follows, and stays behind once let go', () => {
  const stage = stageWith();
  start(stage, { move: 'carry', thing: 'case', by: 'man' })(1);
  const walk = start(stage, { move: 'slide', thing: 'man', to: [0, 6] });
  walk(0.5);
  stage.settle();
  walk(1);
  stage.settle();
  near(stage.thing('case').at, [0.4, 0.6, 6]);
  start(stage, { move: 'carry', thing: 'case' })(1);
  start(stage, { move: 'slide', thing: 'man', to: [5, 5] })(1);
  stage.settle();
  near(stage.thing('case').at, [0.4, 0.6, 6]);
});

test('something carried by the person turns with them', () => {
  const stage = stageWith();
  stage.thing('case').at = [0, 1, 1];
  start(stage, { move: 'carry', thing: 'case', by: 'camera' })(1);
  stage.camera.yaw = 90;
  stage.settle();
  near(stage.thing('case').at, [1, 1, 0]);
});

test('the person can ride on a thing, but nothing can carry its own carrier', () => {
  const stage = stageWith();
  start(stage, { move: 'carry', by: 'car' })(1);
  start(stage, { move: 'slide', thing: 'car', to: [2, 8] })(1);
  stage.settle();
  near(stage.camera.at, [2, 0, 0]);
  assert.throws(() => start(stage, { move: 'carry', thing: 'car', by: 'camera' }), /cannot be carried/);
});

test('throwing or dropping a carried thing lets go of it', () => {
  for (const move of ['throw', 'fall']) {
    const stage = stageWith();
    start(stage, { move: 'carry', thing: 'case', by: 'man' })(1);
    start(stage, { move, thing: 'case' })(1);
    assert.equal(stage.thing('case').carried, null);
  }
});

test('a tumble ends lying on the ground of the place, looking up', () => {
  const stage = stageWith();
  start(stage, { move: 'tumble', to: 'below', turns: 2 })(1);
  near(stage.camera.eye, [0, -1.7, 4]);
  assert.equal(stage.camera.pitch, 30);
});

test('a blow throws the head back at once, and then the body goes over stiffly onto its back', () => {
  const stage = stageWith();
  const { camera } = stage;
  const [x, high, z] = camera.eye;
  const step = start(stage, { move: 'tumble', to: [x, z - 1.5], turns: 0, headBack: 40, facing: 88 });
  step(0.15);
  assert.ok(camera.pitch > 38 && camera.pitch < 50, `the head is back already: ${camera.pitch}`);
  assert.ok(high - camera.eye[1] < 0.05, 'the body is still up');
  let before = { pitch: camera.pitch, eye: camera.eye };
  for (let t = 0.2; t <= 1.001; t += 0.05) {
    step(Math.min(1, t));
    assert.ok(camera.pitch >= before.pitch && camera.eye[1] <= before.eye[1] && camera.eye[2] <= before.eye[2], 'it only ever goes back and down');
    before = { pitch: camera.pitch, eye: camera.eye };
  }
  step(1);
  near(camera.eye, [x, 0.3, z - 1.5]);
  assert.equal(camera.pitch, 88);
});

test('someone who keels over slides aside first, then lies on their side looking where they are told', () => {
  const stage = stageWith();
  const { camera } = stage;
  const [x, , z] = camera.at;
  const step = start(stage, { move: 'keel', to: [2, 1], look: [2, 0.24, 5], slip: 0.4 });
  step(0.42);
  near(camera.at, [x + 0.4 * Math.cos((camera.yaw * Math.PI) / 180), camera.at[1], z - 0.4 * Math.sin((camera.yaw * Math.PI) / 180)]);
  assert.equal(camera.lean, 0);
  step(1);
  near(camera.eye, [2, camera.eye[1], 1]);
  assert.ok(camera.eye[1] < 0.4);
  assert.equal(camera.lean, 90);
  near([camera.yaw % 360, camera.pitch], [0, 0]);
});

test('a head that is cut off slides aside, falls, and rolls over from one ear to the other, looking where it is told', () => {
  for (const slip of [0.13, -0.13]) {
    const stage = stageWith();
    const { camera } = stage;
    const [x, , z] = camera.at;
    const side = Math.sign(slip);
    const step = start(stage, { move: 'behead', to: [2, 1], look: [2, 0.11, 5], slip });
    step(0.24);
    near(camera.at, [x + slip * Math.cos((camera.yaw * Math.PI) / 180), camera.at[1], z - slip * Math.sin((camera.yaw * Math.PI) / 180)]);
    assert.ok(camera.lean * side > 0, 'it tips over to the side it slides to');
    let lean = camera.lean * side;
    for (let t = 0.26; t < 1.02; t += 0.02) {
      step(Math.min(1, t));
      assert.ok(camera.lean * side >= lean, 'it rolls on one way only');
      assert.ok(camera.eye[1] > 0.1, 'and never through the floor');
      lean = camera.lean * side;
    }
    near(camera.eye, [2, 0.11, 1]);
    assert.equal(lean, 270);
    near([camera.yaw % 360, camera.pitch], [0, 0]);
  }
});

test('a head that one sees struck comes off at once, goes up and aside, and leans more and more until it lands', () => {
  const stage = stageWith();
  const { camera } = stage;
  const before = [...camera.at];
  const step = start(stage, { move: 'behead', to: [2, 1], look: [2, 0.11, 5], struck: true, seconds: 3.8 });
  step(1 / 12 / 3.8); // the first picture after the blow
  assert.ok(camera.at[1] > before[1] + 0.02, 'it is knocked up');
  assert.ok(camera.lean > 3, 'and tips over already');
  let { lean } = camera;
  for (let t = 0.04; t < 1.02; t += 0.02) {
    step(Math.min(1, t));
    assert.ok(camera.lean >= lean, 'it rolls on one way only');
    assert.ok(camera.eye[1] > 0.1, 'and never through the floor');
    lean = camera.lean;
  }
  near([camera.eye[0], camera.eye[2], camera.lean], [2, 1, 270]);
});

test('whoever fell gets up again: onto their feet and upright, with no jump and no stop on the way', () => {
  for (const fall of [{ move: 'keel', to: [2, 1], look: [2, 0.24, 5] }, { move: 'tumble', turns: 0, facing: 60 }]) {
    const stage = stageWith();
    const { camera } = stage;
    start(stage, fall)(1);
    const heights = frames(stage, { move: 'rise', to: [1, 1], look: [1, 1.6, 9] }, () => camera.eye[1]);
    near(camera.at, [1, 0, 1]);
    near([camera.lean, camera.pitch, turnBetween(0, camera.yaw, 1)], [0, 0, 0]);
    const climbing = speeds(heights).slice(1, -1);
    assert.ok(climbing.every((speed) => speed >= 0), 'they only ever go up');
    assert.ok(climbing.slice(3, -4).every((speed) => speed > 0.05), 'without stopping half way');
    assert.ok(Math.max(...climbing) < 1.6, 'at a pace that somebody can manage');
  }
});

test('whoever gets up in a place with a floor of its own stands on that', () => {
  const stage = stageWith();
  start(stage, { move: 'tumble', to: 'below', turns: 0 })(1);
  start(stage, { move: 'rise', to: 'below' })(1);
  near(stage.camera.at, [0, -2, 4]);
});

test('a head can be tilted while it looks, and stays that way until the next look says otherwise', () => {
  const stage = stageWith();
  const { camera } = stage;
  start(stage, { move: 'look', at: [0, 1.6, 9], lean: 180 })(1);
  assert.equal(camera.lean, 180);
  start(stage, { move: 'look', at: [9, 1.6, 0] })(1);
  assert.equal(camera.lean, 180);
  const seconds = moves.look.pace(stage, { at: [9, 1.6, 0], lean: 0 });
  assert.ok(seconds > 1, 'and that takes as long as any other turn');
});

test('a shower drops exactly the count asked for', () => {
  const stage = stageWith();
  const step = start(stage, { move: 'shower', count: 50 });
  for (const t of [0, 0.3, 0.7, 1]) step(t);
  assert.equal(stage.bits.length, 50);
});

test('a flash brightens the room, then is gone', () => {
  const stage = stageWith();
  const renderer = new Renderer(FEED.width, FEED.height);
  const brightness = () => {
    const paint = renderer.draw(stage, new Map(), { standIns: false }).get(20, 170);
    return paint & 255;
  };
  const before = brightness();
  const step = start(stage, { move: 'flash', at: [0, 1, 2] });
  step(0);
  assert.ok(brightness() > before);
  step(1);
  assert.equal(brightness(), before);
});

test('fire at full covers the whole lens', () => {
  const stage = stageWith();
  const renderer = new Renderer(FEED.width, FEED.height);
  start(stage, { move: 'cover', with: 'fire' })(1);
  const flames = new Set(renderer.draw(stage, new Map()).pixels);
  assert.ok(flames.size <= 5, `${flames.size} colours, so the room still shows`);
});

test('something falling on a person who looks up at it stays in the middle of their view', () => {
  const stage = stageWith();
  const crate = stage.thing('case');
  Object.assign(crate, { carried: null, at: [0, 7, 2] });
  start(stage, { move: 'look', at: 'case' })(1);
  const step = start(stage, { move: 'fall', thing: 'case', onto: 'camera' });
  for (const t of [0, 0.5, 0.9, 1]) {
    step(t);
    const { yaw, pitch } = stage.camera.anglesTo(stage.place('case'));
    assert.ok(Math.abs(pitch - stage.camera.pitch) < 0.01 && Math.abs(yaw - stage.camera.yaw) < 0.01, `at ${t}`);
  }
});

test('something launched slows down, turns back and speeds up as gravity has it, and stops at the lens', () => {
  const stage = stageWith();
  const vase = stage.thing('vase');
  const seconds = 1.2;
  const fly = start(stage, { move: 'launch', thing: 'vase', lean: 60, seconds });
  const step = 0.1;
  const heights = Array.from({ length: 13 }, (_, i) => {
    fly((i * step) / seconds);
    return place(vase, [0, 0.5, 0], stage.camera)[1];
  });
  for (let i = 1; i < 12; i++) assert.ok(Math.abs((heights[i + 1] - 2 * heights[i] + heights[i - 1]) / step ** 2 + 9.8) < 1e-6);
  assert.ok(Math.max(...heights) > heights[0] + 1);
  const away = Math.hypot(...place(vase, [0, 0.5, 0], stage.camera).map((value, i) => value - stage.camera.eye[i]));
  assert.ok(away > 0.3 && away < 1, `${away} m from the eye`);
});

test('something shattered leaves pieces that bounce, land on what is there and lie still', () => {
  const stage = stageWith();
  stage.thing('vase').at = [0, 1.6, 8]; // over the car
  start(stage, { move: 'shatter', thing: 'vase', count: 20 })(1);
  assert.equal(stage.thing('vase').visible, false);
  const pieces = [...stage.things.values()].filter((thing) => thing.shard);
  assert.equal(pieces.length, 20);
  for (let i = 0; i < 60; i++) stage.update(1 / 12);
  for (const { at, shard } of pieces) {
    assert.ok(shard.resting);
    const overCar = Math.abs(at[0]) < 1 && Math.abs(at[2] - 8) < 2;
    assert.ok(at[1] > (overCar ? 1.5 : 0), `${at} is inside something`);
  }
  assert.ok(pieces.some(({ at }) => at[1] > 1.5));
});

test('a spin by some degrees stops there by itself, and stays in step with a look that leans as far', () => {
  const stage = stageWith();
  const car = stage.thing('car');
  car.roll = 10;
  car.spin = 40;
  const spin = start(stage, { move: 'spin', thing: 'car', degrees: 90, seconds: 1.4 });
  const look = start(stage, { move: 'look', at: [0, 1.6, 8], lean: 90, seconds: 1.4 });
  for (const t of [0.1, 0.35, 0.5, 0.8, 1]) {
    spin(t);
    look(t);
    assert.ok(Math.abs(car.roll - 10 - stage.camera.lean) < 1e-9);
  }
  assert.equal(car.roll, 100);
  assert.equal(car.spin, 0);
});

test('something tilting turns about its own middle, which stays put or drifts to a place', () => {
  const stage = stageWith();
  const vase = stage.thing('vase');
  const middle = () => place(vase, [0, 0.5, 0], stage.camera);
  const before = middle();
  const tilt = start(stage, { move: 'tilt', thing: 'vase', degrees: 90 });
  for (const t of [0.3, 0.7, 1]) {
    tilt(t);
    near(middle(), before);
  }
  assert.equal(vase.tip, 90);
  start(stage, { move: 'tilt', thing: 'vase', degrees: 0, to: [1, 2, 3] })(1);
  near(middle(), [1, 2, 3]);
});

test('something that ricochets drops as gravity has it, strikes with its edge and arrives flat, spinning all the way', () => {
  const stage = new Stage({ yard: { things: { saw: { shape: 'box', size: [2, 2, 0.1], at: [0, 1, 0], facing: 'south' } } } });
  stage.enter('yard');
  const saw = stage.thing('saw');
  const seconds = 1;
  const fly = start(stage, { move: 'ricochet', thing: 'saw', over: [0, 0, -1], to: [0, 1, -6], lean: 30, seconds });
  const bounce = Math.sqrt((2 * (2 - Math.cos(Math.PI / 6))) / 9.8);
  const lowest = () => middleOf(saw)[1] - Math.abs(Math.cos((saw.tip * Math.PI) / 180));
  fly(bounce / 2);
  assert.ok(Math.abs(middleOf(saw)[1] - (2 - (9.8 * (bounce / 2) ** 2) / 2)) < 1e-9);
  fly(bounce);
  assert.ok(Math.abs(lowest()) < 1e-6, 'its edge is on the floor');
  assert.ok(Math.abs(middleOf(saw)[2] + 1) < 1e-6);
  let before = saw.roll;
  for (let t = bounce + 0.01; t <= 1; t += 0.01) {
    fly(t);
    assert.ok(lowest() > -1e-6, `above the floor at ${t}`);
    assert.ok(saw.roll > before);
    before = saw.roll;
  }
  fly(1);
  assert.ok(Math.abs(saw.tip - 90) < 1e-6, 'flat');
  middleOf(saw).forEach((value, i) => assert.ok(Math.abs(value - [0, 1, -6][i]) < 1e-6));
});

test('a vehicle drives with its nose along the road, and ends up where and how it is asked to', () => {
  const stage = stageWith();
  const van = stage.thing('van');
  const beat = { move: 'drive', thing: 'van', via: [[1, 4]], to: [6, 20], facing: 180 };
  const ways = frames(stage, beat, () => ({ at: [...van.at], yaw: van.yaw }));
  near(van.at, [6, 0, 20]);
  assert.ok(Math.abs(turnBetween(van.yaw, 180, 1) - van.yaw) < 1e-6);
  ways.slice(1).forEach(({ at, yaw }, i) => {
    const [east, north] = [at[0] - ways[i].at[0], at[2] - ways[i].at[2]];
    if (Math.hypot(east, north) < 0.1) return;
    const heading = toDegrees(Math.atan2(east, north));
    assert.ok(Math.abs(turnBetween(0, yaw - 180 - heading, 1)) < 5, `faces ${yaw} on its way to ${heading}`);
  });
  const far = ways.map(({ at }) => at[2]);
  assert.ok(biggestChange(speeds(far)) < 1, 'it starts or stops with a jolt');
});

test('wheels roll as far as the road goes, and the front ones and the steering wheel turn into the bend', () => {
  const stage = stageWith();
  const [front, back, steering] = ['front wheel', 'back wheel', 'steering wheel'].map((name) => stage.thing(name));
  const drive = { move: 'drive', thing: 'van', to: [0, 10], facing: 180 };
  frames(stage, drive, () => {});
  assert.ok(Math.abs(Math.abs(back.roll) - toDegrees(18 / 0.4)) < 1);
  assert.ok(Math.abs(steering.roll) < 1e-6);
  const turns = frames(stage, { move: 'drive', thing: 'van', to: [10, 24] }, () => [steering.roll, front.mount.yaw]);
  const [most] = [...turns].sort(([a], [b]) => a - b);
  assert.ok(most[0] < -10, 'the top of the steering wheel goes to the right');
  assert.ok(most[1] > turns[0][1] + 1, 'the front wheels point to the right');
});

test('a needle goes up with the speed, and falls back to where it was as the van stops', () => {
  const stage = new Stage({ room: { ...room, things: { ...room.things, needle: { size: [0.1, 0.1], on: 'van', part: 'needle', at: [0.4, 1, -0.7], roll: -28 } } } });
  stage.enter('room');
  stage.standAt('here');
  const needle = stage.thing('needle');
  const turns = frames(stage, { move: 'drive', thing: 'van', to: [0, 20] }, () => needle.roll);
  assert.ok(Math.min(...turns) < -65, 'it goes round clockwise');
  assert.ok(Math.abs(needle.roll + 28) < 3, `it stops at ${needle.roll}`);
  frames(stage, { move: 'drive', thing: 'van', to: [0, 30] }, () => {});
  assert.ok(Math.abs(needle.roll + 28) < 3, 'and there again after the next drive');
});

test('the needle of a speedometer points to how fast the van really goes, and that of a rev counter goes through the gears', () => {
  const needle = { size: [0.1, 0.1], on: 'van', part: 'needle', at: [0.4, 1, -0.7] };
  const dials = { speed: { ...needle, roll: 10, fastest: 40 }, revs: { ...needle, roll: -28, gears: [12, 26, 45] } };
  const stage = new Stage({ room: { ...room, things: { ...room.things, ...dials } } });
  stage.enter('room');
  stage.standAt('here');
  const van = stage.thing('van');
  let before = [...van.at];
  const seen = frames(stage, { move: 'drive', thing: 'van', to: [0, 30] }, () => {
    const metres = Math.hypot(van.at[0] - before[0], van.at[2] - before[2]);
    before = [...van.at];
    return { real: metres * 12 * 3.6, speed: 10 - stage.thing('speed').roll, revs: -28 - stage.thing('revs').roll };
  });
  for (const { real, speed } of seen.slice(1, -1)) assert.ok(Math.abs(speed - (real / 40) * 270) < 10, `it points to ${(speed / 270) * 40} at ${real}`);
  assert.ok(Math.max(...seen.map(({ speed }) => speed)) > 135);
  assert.deepEqual([seen.at(-1).speed, seen.at(-1).revs], [0, 0], 'parked, the car stands still and the engine idles');
  const upTo = (kmh) => seen.findIndex(({ real }) => real > kmh);
  assert.ok(seen[upTo(10)].revs > seen[upTo(15)].revs + 15, 'the engine slows down when the car changes gear');
  assert.ok(seen[upTo(23)].revs > seen[upTo(15)].revs + 15, 'and gathers speed again in the next one');
  for (const [i, { revs }] of seen.entries()) assert.ok(!i || Math.abs(revs - seen[i - 1].revs) < 30, 'no needle jumps');
});

test('a car that is told its speed is that fast at once if it is driving already, and brakes in time', () => {
  const stage = stageWith();
  const van = stage.thing('van');
  const beat = { move: 'drive', thing: 'van', to: [0, 130], rollingIn: true, speed: 65 };
  const north = frames(stage, beat, () => van.at[2]);
  const kmh = speeds(north).slice(1, -1).map((metres) => metres * 3.6);
  assert.ok(Math.abs(kmh[0] - 65) < 1, `it starts at ${kmh[0]}`);
  assert.ok(Math.max(...kmh) < 66);
  assert.ok(Math.max(...kmh.slice(1).map((now, i) => kmh[i] - now)) < 2, 'and brakes hard, but gently enough to stay in its seat'); // 2 km/h in a picture are 6.7 metres a second in a second
  near(van.at, [0, 0, 130]);
  const time = (more) => moves.drive.pace(stageWith(), withDefaults(moves.drive, { ...beat, ...more }));
  assert.ok(time({ speed: 40 }) > time({}) * 1.3 && time({ speed: undefined }) > time({}) * 2);
});

test('a car slows down before a bend, goes through it as fast as it is told and speeds up behind it', () => {
  const stage = stageWith();
  const van = stage.thing('van');
  const beat = { move: 'drive', thing: 'van', via: [[0, 20], [0, 60], [10, 73]], to: [26, 74], facing: 270, rollingIn: true, rollingOut: true, speed: 65, bends: 24, onward: 36, brakes: 'slows.mp3' };
  const seen = frames(stage, beat, () => [...van.at, van.yaw]);
  const kmh = seen.slice(1).map(([x, , z], i) => Math.hypot(x - seen[i][0], z - seen[i][2]) * 12 * 3.6);
  assert.ok(Math.abs(kmh[0] - 65) < 1, `it comes in at ${kmh[0]}`);
  const slowest = kmh.indexOf(Math.min(...kmh.slice(0, -4)));
  assert.ok(Math.abs(kmh[slowest] - 24) < 2, `through the bend at ${kmh[slowest]}`);
  const turning = seen.findIndex(([, , , yaw]) => Math.abs(turnBetween(seen[0][3], yaw, 1) - seen[0][3]) > 45);
  assert.ok(Math.abs(slowest - turning) < 12, 'and it is slowest where it turns the most');
  assert.ok(Math.abs(kmh.at(-2) - 36) < 2.5, `it goes on at ${kmh.at(-2)}`);
  assert.ok(Math.abs(van.going * 3.6 - 36) < 2.5, 'and it remembers how fast');
  assert.ok(biggestChange(kmh.slice(0, -1)) < 2, 'without a jolt');
  const settings = { ...withDefaults(moves.drive, beat) };
  const sounds = (stage) => moves.drive.sounds(stage, { ...settings, seconds: moves.drive.pace(stage, settings) });
  const [[from, recording]] = sounds(stageWith());
  assert.equal(recording, 'slows.mp3');
  assert.ok(kmh[Math.floor(from * 12) + 6] < 65 && kmh[Math.max(0, Math.floor(from * 12) - 2)] > 60, 'the brakes are heard when it begins to slow down');
});

test('the next drive goes on at the speed the last one ended with, and stops where it is told to', () => {
  const stage = stageWith();
  const van = stage.thing('van');
  frames(stage, { move: 'drive', thing: 'van', to: [0, 40], rollingIn: true, rollingOut: true, speed: 60, onward: 36 }, () => {});
  const north = frames(stage, { move: 'drive', thing: 'van', to: [0, 70], rollingIn: true, speed: 36, bends: 28 }, () => van.at[2]);
  const kmh = speeds(north).slice(1).map((metres) => metres * 3.6);
  assert.ok(Math.abs(kmh[0] - 36) < 2.5, `it goes on at ${kmh[0]}`);
  assert.ok(Math.max(...kmh) < 38, 'a straight road is no bend, and it does not race off either');
  assert.ok(kmh[10] > 34, 'nor does it slow down where there is no bend');
  near(van.at, [0, 0, 70]);
  assert.equal(van.going, null, 'and stands still in the end');
});

test('one drive runs on into the next without standing still for a picture, and the steering wheel does not jump', () => {
  const stage = stageWith();
  const [van, wheel] = [stage.thing('van'), stage.thing('steering wheel')];
  const on = { move: 'drive', thing: 'van', rollingIn: true, rollingOut: true, speed: 60 };
  const step = startBeat({ inOrder: [{ ...on, to: [0, 30] }, { ...on, to: [0, 61] }, { ...on, via: [[0, 90], [6, 104]], to: [20, 110], facing: 270 }, { ...on, to: [60, 110] }] }, { stage, sound: {}, onMove: () => {} });
  const seen = [];
  for (let over = false; !over; ) {
    over = step(1 / 12);
    stage.settle();
    seen.push([van.at[0], van.at[2], wheel.roll]);
  }
  const kmh = seen.slice(1).map(([x, z], i) => Math.hypot(x - seen[i][0], z - seen[i][1]) * 12 * 3.6);
  assert.ok(Math.min(...kmh) > 57 && Math.max(...kmh) < 61, `between ${Math.min(...kmh)} and ${Math.max(...kmh)}`);
  assert.ok(biggestChange(seen.map(([, , roll]) => roll)) < 25);
});

test('whoever drives has the lamps on', () => {
  const stage = stageWith();
  assert.equal(stage.thing('van').lampsOn, false);
  start(stage, { move: 'drive', thing: 'van', to: [0, 40] });
  assert.equal(stage.thing('van').lampsOn, true);
});

test('a car goes up a curb at the end of its drive, and stays up there', () => {
  const stage = stageWith();
  const van = stage.thing('van');
  const heights = frames(stage, { move: 'drive', thing: 'van', to: [0, 30], rollingIn: true, rollingOut: true, up: 0.13 }, () => van.at[1]);
  assert.equal(heights[Math.floor(heights.length / 2)], 0, 'halfway there it is still on the road');
  assert.ok(heights.every((height, i) => i === 0 || height >= heights[i - 1]), 'then it only goes up');
  near(van.at, [0, 0.13, 30]);
});

test('something already driving, or driving on, does not slow down for it', () => {
  const stage = stageWith();
  const north = frames(stage, { move: 'drive', thing: 'van', to: [0, 20], rollingIn: true, rollingOut: true }, () => stage.thing('van').at[2]);
  const pace = speeds(north).slice(1, -2);
  assert.ok(Math.max(...pace) - Math.min(...pace) < 0.1);
});

test('parts stay where they are on what they are on, and hide with it', () => {
  const stage = stageWith();
  const wheel = stage.thing('front wheel');
  near(wheel.at, [-0.9, 0, -6.6]); // the van faces north, so its left is in the west
  start(stage, { move: 'slide', thing: 'van', to: [5, 0] })(1);
  stage.settle();
  near(wheel.at, [4.1, 0, 1.4]);
  assert.ok(isShown(wheel));
  start(stage, { move: 'hide', thing: 'van' })(1);
  assert.ok(!isShown(wheel));
});

test('what is with something comes and goes with it, and keeps its own place and a hidden of its own', () => {
  const box = { size: [1, 1], at: [3, 3] };
  const stage = new Stage({ room: { things: { front: { ...box, at: [0, 0] }, house: { ...box, with: 'front' }, ghost: { ...box, with: 'front', hidden: true } } } });
  stage.enter('room');
  const shown = () => ['front', 'house', 'ghost'].filter((name) => isShown(stage.thing(name)));
  assert.deepEqual(shown(), ['front', 'house']);
  start(stage, { move: 'hide', thing: 'front' })(1);
  assert.deepEqual(shown(), []);
  start(stage, { move: 'appear', thing: 'front' })(1);
  assert.deepEqual(shown(), ['front', 'house']);
  start(stage, { move: 'slide', thing: 'front', to: [5, 0] })(1);
  assert.deepEqual(stage.thing('house').at, [3, 0, 3]);
});

test('a part that slides goes to a place on what it is on, and stays there as that moves on', () => {
  const stage = stageWith();
  const wheel = stage.thing('front wheel');
  const [x, y, z] = wheel.mount.at;
  start(stage, { move: 'slide', thing: 'front wheel', to: [x, y + 0.5, z] })(1);
  stage.settle();
  near(wheel.at, [-0.9, 0.5, -6.6]);
  start(stage, { move: 'slide', thing: 'van', to: [5, 0] })(1);
  stage.settle();
  near(wheel.at, [4.1, 0.5, 1.4]);
});

test('climbing out of something low goes through with the head down, and ends standing up', () => {
  const stage = stageWith();
  const { camera } = stage;
  Object.assign(camera, { at: [0, -0.2, 0], yaw: 90, pitch: -10 });
  const down = frames(stage, { move: 'duck', to: 'here', look: 'man' }, () => camera.at[1]);
  assert.ok(Math.min(...down) < -0.2);
  assert.ok(biggestChange(speeds(down)) < 1);
  near(camera.at, [0, 0, 0]);
  near([camera.pitch], [camera.anglesTo(stage.place('man')).pitch]);
});

test('climbing out, somebody with a body looks from their hands to their feet to what comes next, and never up in between', () => {
  const stage = stageWith();
  const { camera } = stage;
  stage.room = { ...stage.room, lifelike: true };
  Object.assign(camera, { at: [0, -0.5, -3], yaw: 0, pitch: -19 });
  const pitches = frames(stage, { move: 'duck', to: 'here', look: [0.5, 1, 0.5] }, () => camera.pitch);
  assert.ok(camera.pitch < -30, 'down at what is close by');
  assert.ok(Math.max(...pitches) < -15, 'at their feet on the way');
});

test('a vehicle in a hurry takes half the time, and still pulls away and stops gently', () => {
  const beat = { move: 'drive', thing: 'van', to: [0, 30] };
  const time = (more) => moves.drive.pace(stageWith(), withDefaults(moves.drive, { ...beat, ...more }));
  assert.ok(Math.abs(time({ hurry: true }) - time({}) / 2) < 1e-6);
  const stage = stageWith();
  const north = frames(stage, { ...beat, hurry: true }, () => stage.thing('van').at[2]);
  assert.ok(biggestChange(speeds(north)) < 2);
});

test('someone who runs dips in time with quicker steps than someone who walks', () => {
  const dips = (hurry) => {
    const stage = stageWith();
    const seen = frames(stage, { move: 'walk', to: [0, 60], hurry }, () => stage.camera.bob);
    return (seen.filter((bob, i) => i > 0 && i < seen.length - 1 && bob < seen[i - 1] && bob <= seen[i + 1]).length * 12) / seen.length;
  };
  assert.ok(Math.abs(dips(false) - 1) < 0.1 && Math.abs(dips(true) - 1.85) < 0.15, `${dips(false)} and ${dips(true)} dips a second`);
});

test('hands on a table are there while the person they belong to holds the pose, and not on the way to it', () => {
  const clerk = { size: [1, 1.8], at: [0, 3], idle: true, art: 'clerk.png', looks: { grip: 'types.png' }, changes: [{ from: 'clerk.png', to: 'types.png', art: 'on-the-way.png', frames: 3 }] };
  const stage = new Stage({ room: { things: { clerk, hands: { shape: 'panel', size: [0.6, 0.4], at: [0, 1.1, 2.6], tip: -70, art: 'hands.png', with: 'clerk', during: 'grip' } } } });
  stage.enter('room');
  const seen = [];
  const watch = () => { stage.update(1 / 12); seen.push(isShown(stage.thing('hands'))); };
  watch();
  start(stage, { move: 'pose', thing: 'clerk', pose: 'grip', seconds: 0.3 })(1);
  for (let i = 0; i < 6; i++) watch();
  assert.deepEqual(seen, [false, false, false, false, true, true, true]);
  start(stage, { move: 'pose', thing: 'clerk', pose: 'stand', seconds: 0.3 })(1);
  watch();
  assert.equal(seen.at(-1), false);
});

test('hands on a table stay there while only the head comes up: in several poses, and on a way that keeps them', () => {
  const clerk = { size: [1, 1.8], at: [0, 3], idle: true, art: 'types.png', looks: { raise: 'looks.png', wave: 'waves.png' }, changes: [
    { from: 'types.png', to: 'looks.png', art: 'head-half-way.png', frames: 2, keeps: true }, { from: 'looks.png', to: 'waves.png', art: 'arm-half-way.png', frames: 2 }] };
  const stage = new Stage({ room: { things: { clerk, hands: { shape: 'panel', size: [0.6, 0.4], at: [0, 1.1, 2.6], tip: -70, art: 'hands.png', with: 'clerk', during: ['stand', 'raise'] } } } });
  stage.enter('room');
  const during = (pose) => { start(stage, { move: 'pose', thing: 'clerk', pose, seconds: 0.2 })(1); return Array.from({ length: 6 }, () => { stage.update(1 / 12); return isShown(stage.thing('hands')); }); };
  assert.deepEqual([...new Set(during('stand')), ...new Set(during('raise')), ...new Set(during('stand')), ...new Set(during('raise'))], [true, true, true, true]);
  assert.ok(!during('wave').includes(true));
});
