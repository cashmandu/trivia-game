import test from 'node:test';
import assert from 'node:assert/strict';
import { turnBetween } from '../engine/camera.js';
import { Stage } from '../engine/stage.js';
import { headIn } from '../moves/head.js';
import { moves, withDefaults } from '../moves/index.js';

const stageIn = (room = {}, things = {}) => {
  const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1.6, 5] } }, things, ...room } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
/** Play a beat and note the way they look in every picture, in degrees from the first. */
function yaws(stage, beat, each = () => {}) {
  const move = moves[beat.move];
  const settings = withDefaults(move, beat);
  settings.seconds ??= move.pace(stage, settings);
  const [first, step] = [stage.camera.yaw, move.start(stage, settings)];
  const frames = Math.ceil(settings.seconds * 12 - 1e-6);
  return Array.from({ length: frames + 1 }, (_, i) => {
    each(i / 12, stage);
    step(Math.min(1, i / 12 / settings.seconds));
    return turnBetween(0, stage.camera.yaw - first, 1);
  });
}
const RIGHT = [5, 1.6, 0];

test('in a lifelike room a head turns 90 degrees in two thirds of a second, and elsewhere it takes as long as ever', () => {
  const look = { move: 'look', at: RIGHT };
  assert.equal(moves.look.pace(stageIn({ lifelike: true }), look).toFixed(2), '0.67');
  assert.equal(moves.look.pace(stageIn(), look), 1.25);
});

test('it goes off at once, is slower toward the end, and goes a hair too far and back', () => {
  const { amount, when } = headIn({ lifelike: true });
  assert.ok(amount(1 / 3, 90) > 0.5, 'half the way in a third of the time');
  const all = Array.from({ length: 101 }, (_, i) => amount(i / 100, 90));
  const furthest = Math.max(...all);
  assert.ok(furthest > 1.005 && (furthest - 1) * 90 < 1.3, `too far by ${(furthest - 1) * 90} degrees`);
  assert.deepEqual([all[0], all.at(-1)], [0, 1]);
  assert.ok(Math.abs(amount(when(0.5), 0) - 0.5) < 1e-3);
  const even = headIn({});
  assert.ok(Math.max(...Array.from({ length: 101 }, (_, i) => even.amount(i / 100, 90))) === 1);
});

test('a look that lasts longer is not a slower one: the eyes stay on whatever it is, wherever it goes', () => {
  const stage = stageIn({ lifelike: true }, { ball: { size: [0.2, 0.2], at: [5, 5] } });
  const ways = yaws(stage, { move: 'look', at: 'ball', seconds: 3 }, (time) => {
    stage.thing('ball').at = [5, 1.5, 5 - time];
  });
  const target = (time) => 90 - (Math.atan2(5 - time, 5) * 180) / Math.PI;
  for (const i of [8, 20, 36]) assert.ok(Math.abs(ways[i] - target(i / 12)) < 0.5, `picture ${i}: ${ways[i]}`);
});

test('a look at what they look at already lets the eyes follow it from the start', () => {
  for (const seconds of [0.1, 0.41, 2]) {
    const stage = stageIn({ lifelike: true }, { ball: { size: [0.2, 0.2], at: [0, 5] } });
    Object.assign(stage.camera, stage.camera.anglesTo(stage.place('ball')));
    const ways = yaws(stage, { move: 'look', at: 'ball', seconds }, (time) => {
      stage.thing('ball').at = [time, 1.5, 5];
    });
    assert.ok(ways.every(Number.isFinite), `${seconds} seconds: ${ways}`);
    if (seconds > 0.3) assert.ok(Math.abs(ways.at(-1) - (Math.atan2((ways.length - 1) / 12, 5) * 180) / Math.PI) < 0.5, `${seconds} seconds: ${ways}`);
  }
});

test('on a winding way they turn into the bends without swinging back and forth', () => {
  const swings = (room) => {
    const ways = yaws(stageIn(room), { move: 'walk', to: [0.3, 9], via: [[0.8, 2], [0, 4], [0.8, 6]] });
    return ways.slice(1).reduce((sum, way, i) => sum + Math.abs(way - ways[i]), 0);
  };
  assert.ok(swings({ lifelike: true }) < swings({}) * 0.8);
});

test('whoever strolls does not turn their head slowly', () => {
  const way = { move: 'walk', to: [0, 6], look: [6, 1.6, 6], seconds: 10 };
  const fastest = (room) => {
    const ways = yaws(stageIn(room), way);
    return Math.max(...ways.slice(1).map((yaw, i) => (yaw - ways[i]) * 12));
  };
  assert.ok(fastest({ lifelike: true }) > 2 * fastest({}));
});
