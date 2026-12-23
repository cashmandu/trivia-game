import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const room = {
  ambient: '#404040',
  floors: [{ area: [-9, -9, 9, 9], color: '#808080' }],
  spots: { here: { at: [0, 0] }, below: { at: [0, 4], floor: -2 } },
  things: {
    car: { shape: 'box', size: [2, 1.5, 4], at: [0, 8] },
    man: { size: [0.6, 1.8], at: [3, 4] },
    case: { size: [0.4, 0.3], at: [3.4, 0.6, 4] },
  },
};
const stageWith = () => {
  const stage = new Stage({ room });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const start = (stage, beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));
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
  assert.equal(headingAt(0.4, {}), 0);
  assert.ok(headingAt(0.5, { lookOver: 1 }) > 20);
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
  const stage = stageWith();
  const seconds = 6;
  const walk = start(stage, { move: 'walk', to: [0, 8], look: [-9, 8], seconds });
  const headings = Array.from({ length: seconds * 12 + 1 }, (_, i) => {
    walk(i / (seconds * 12));
    return stage.camera.yaw;
  });
  const speeds = headings.slice(1).map((yaw, i) => (headings[i] - yaw) * 12); // degrees a second
  assert.ok(speeds.every((speed) => speed > -0.01 && speed < 90), `${Math.max(...speeds)} degrees a second`);
  speeds.slice(1).forEach((speed, i) => assert.ok(Math.abs(speed - speeds[i]) < 15, `jerks from ${speeds[i]} to ${speed}`));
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
