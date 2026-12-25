import test from 'node:test';
import assert from 'node:assert/strict';
import { artFor } from '../engine/looks.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const BED = { shape: 'box', size: [2, 0.9, 0.8], at: [0, 1, 0] };
const stageWith = (bed = {}) => {
  const stage = new Stage({ room: { spots: { here: { at: [-1.7, 0] } }, things: { bed: { ...BED, ...bed }, man: { size: [0.6, 1.8], at: [-1.6, 1, 0] } } } });
  stage.enter('room');
  return stage;
};
/** Some values 60 times a second, while something is pushed. */
const values = (stage, beat, value) => {
  const settings = withDefaults(moves.push, { move: 'push', thing: 'bed', ...beat });
  const seconds = settings.seconds ?? moves.push.pace(stage, settings);
  const step = moves.push.start(stage, { ...settings, seconds });
  return Array.from({ length: Math.ceil(seconds * 60) + 1 }, (_, i) => {
    step(Math.min(1, i / (seconds * 60)));
    return value(stage);
  });
};
const look = (stage) => {
  const [bed, man] = [stage.thing('bed'), stage.thing('man')];
  return { at: [...bed.at], yaw: bed.yaw, roll: bed.roll, tip: bed.tip, man: [...man.at], view: { at: [...stage.camera.at], yaw: stage.camera.yaw } };
};
const near = (a, b, most = 0.02) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) <= most, `${a} is not ${b}`));

test('what is pushed sets off from where it stands, and its front end stops where it should', () => {
  const run = values(stageWith(), { by: 'man', to: [6, 1, 0] }, look);
  near(run[0].at, [0, 1, 0]);
  near(run.at(-1).at, [5, 1, 0]);
  near(run.at(-1).man, [5 - 1 - 0.55, 1, 0]);
  for (const { yaw, roll } of run) near([yaw, roll], [0, 0], 0.01);
});

test('it trails round a corner without a jerk, and whoever pushes stays right behind it', () => {
  const run = values(stageWith(), { by: 'man', via: [[5, 1, 0]], to: [5, 1, 7] }, look);
  let before = 0;
  for (let i = 1; i < run.length; i++) {
    const turns = (run[i].yaw - run[i - 1].yaw) * 60;
    assert.ok(Math.abs(turns - before) < 12, `from ${before} to ${turns} degrees a second`);
    before = turns;
    const { at, man } = run[i];
    assert.ok(Math.abs(Math.hypot(at[0] - man[0], at[2] - man[2]) - 1.55) < 0.02);
  }
  assert.ok(Math.abs(run.at(-1).yaw + 90) < 6); // its long side is along the way now
  assert.ok(Math.max(...run.map(({ at }) => at[0])) < 5.01); // it takes the inside
});

test('it tips on a ramp, whichever way it stands, and goes faster down it', () => {
  const ramp = { via: [[3, 1, 0], [7, 0, 0]], to: [14, 0, 0], rollingOut: true };
  const run = values(stageWith(), { by: 'man', ...ramp }, look);
  const slope = (Math.atan2(1, 4) * 180) / Math.PI;
  assert.ok(Math.abs(Math.min(...run.map(({ roll }) => roll)) + slope) < 0.5);
  near([run.at(-1).roll, run.at(-1).at[1], run.at(-1).man[1]], [0, 0, 0]);
  const speeds = run.slice(1).map(({ at }, i) => Math.hypot(...at.map((value, k) => value - run[i].at[k])) * 60);
  assert.ok(Math.max(...speeds) > 2.4 && Math.abs(speeds.at(-10) - 1.8) < 0.3);
  const lengthwise = values(stageWith({ size: [0.8, 0.9, 2], facing: 'west' }), { by: 'man', ...ramp }, look);
  assert.ok(Math.abs(Math.max(...lengthwise.map(({ tip }) => Math.abs(tip))) - slope) < 0.5);
});

test('whoever pushes faces it from the first moment, and is free again at the end', () => {
  const stage = stageWith();
  const step = moves.push.start(stage, { thing: 'bed', by: 'man', via: [], to: [9, 0, 0], seconds: 5 });
  step(0);
  near(stage.thing('man').pushing, [1, 0]);
  stage.camera.at = [stage.thing('man').at[0], 0, -5];
  const { away, across, way } = stage.walkOf(stage.thing('man'), 1 / 12); // they stand still, seen from the south
  near([away, across], [0, 1]);
  assert.equal(way, 'across');
  step(1);
  assert.equal(stage.thing('man').pushing, null);
});

test('the person on the feed gets behind it and goes along', () => {
  const stage = stageWith();
  stage.stand?.('here');
  const run = values(stage, { to: [9, 1, 0] }, look);
  const { at, yaw } = run.at(-1).view;
  near([at[0], at[2], yaw], [9 - 2 - 0.72, 0, 90], 0.05);
  for (let i = 1; i < run.length; i++) assert.ok(Math.abs(run[i].view.yaw - run[i - 1].view.yaw) * 60 < 330);
});

test('whoever has pictures of it is seen pushing, sideways and from behind, and never in between', () => {
  const looks = { cross: 'art/cross.png', leave: 'art/leave.png', push: { art: 'art/push.png', left: 'art/push-left.png' }, pushAway: 'art/push-away.png' };
  const seen = (way) => {
    const stage = new Stage({ room: { spots: {}, things: { bed: { ...BED, at: [0, 0, 8] }, man: { size: [0.6, 1.8], at: [-1.55 * way, 0, 8], art: 'art/man.png', stride: 0.9, looks } } } });
    stage.enter('room');
    const art = new Map(['art/man.png', 'art/cross.png', 'art/leave.png', 'art/push.png', 'art/push-left.png', 'art/push-away.png'].map((path) => [path, path]));
    const settings = withDefaults(moves.push, { move: 'push', thing: 'bed', by: 'man', via: [[4 * way, 0, 8]], to: [4 * way, 0, 16], rollingOut: true });
    const seconds = moves.push.pace(stage, settings);
    const step = moves.push.start(stage, { ...settings, seconds });
    const pictures = Array.from({ length: Math.floor(seconds * 12) }, (_, i) => {
      step((i + 1) / (seconds * 12));
      stage.update(1 / 12);
      return artFor(stage.thing('man'), art, stage.camera.eye, stage.time).picture;
    });
    return pictures.slice(3).filter((picture, i, all) => picture !== all[i - 1]);
  };
  assert.deepEqual(seen(1), ['art/push.png', 'art/push-away.png']);
  assert.deepEqual(seen(-1), ['art/push-left.png', 'art/push-away.png']);
});
