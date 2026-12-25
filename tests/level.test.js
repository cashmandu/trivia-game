import test from 'node:test';
import assert from 'node:assert/strict';
import { bonesOf } from '../engine/arms.js';
import { FEED } from '../engine/config.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const arm = { shape: 'arm', hand: 'right', size: [0.25, 0.31], at: [0, 0], color: '#c08040', hidden: true };
const suitcase = { shape: 'model', size: [0.4, 0.36, 0.2], at: [0, -0.335, 0], on: 'right arm', color: '#c0a040' };

/** How far the wrist is under the spot that the hand holds, in metres. */
const wristUnder = (things, inFront = [0.1, -0.2, 0.5]) => {
  const stage = new Stage({ room: { spots: {}, things: { 'right arm': arm, ...things } } });
  stage.enter('room');
  moves.reach.start(stage, withDefaults(moves.reach, { move: 'reach', thing: 'right arm', inFront, pose: 'grip' }))(1);
  for (let i = 0; i < 12; i++) stage.update(1 / 12);
  stage.settle();
  const hand = stage.thing('right arm');
  const { wrist } = bonesOf(hand, stage.camera, stage.camera.view(FEED.width, FEED.height), [0, 0.1]);
  return hand.at[1] - wrist[1];
};

test('a hand that carries a case by its handle has its wrist over the case, not in it', () => {
  assert.ok(wristUnder({ suitcase }) < 0.04);
  assert.ok(wristUnder({}) > 0.07, 'an empty hand stays as it was');
});

test('something that is held up, such as a paddle, leaves the wrist under it', () => {
  assert.ok(wristUnder({ paddle: { ...suitcase, at: [0, -0.05, 0] } }) > 0.07);
});

test('an arm that holds something high up is under it', () => {
  assert.ok(wristUnder({ suitcase }, [0.1, 0.45, 0.2]) > 0.1);
});

test('a case swings less in a fist than from a hand that only holds it', () => {
  const swings = (pose) => {
    const stage = new Stage({ room: { spots: {}, things: { 'right arm': arm, suitcase: { ...suitcase, dangles: 0.3 } } } });
    stage.enter('room');
    moves.reach.start(stage, withDefaults(moves.reach, { move: 'reach', thing: 'right arm', inFront: [0.1, -0.2, 0.5], pose }))(1);
    const goOn = (step) => {
      stage.camera.at[2] -= step;
      stage.update(1 / 12);
      stage.settle();
      return Math.abs(stage.thing('suitcase').ride.pitch);
    };
    for (let i = 0; i < 60; i++) goOn(0); // until it hangs still
    return Math.max(...[0.02, 0.05, 0.08, 0.08, 0.08, 0.03, 0, 0, 0, 0, 0, 0].map(goOn)); // a few steps, and she stops
  };
  assert.ok(swings('hold') > 15);
  assert.ok(swings('grip') < swings('hold') * 0.7);
});

test('her shoulders turn to what she does with her hands', () => {
  const twisted = (reach) => {
    const stage = new Stage({ room: { spots: {}, things: { 'right arm': arm } } });
    stage.enter('room');
    moves.reach.start(stage, withDefaults(moves.reach, { move: 'reach', thing: 'right arm', ...reach }))(reach.away ? 0.5 : 1);
    stage.update(1 / 12);
    stage.camera.yaw += 40;
    for (let i = 0; i < 6; i++) stage.update(1 / 12);
    return Math.abs(stage.camera.yaw - stage.camera.body);
  };
  assert.equal(Math.round(twisted({ away: true })), 40);
  assert.ok(twisted({ inFront: [0.1, -0.2, 0.5] }) < 1);
  assert.ok(twisted({ to: [1, 1, 2] }) < 1);
});

test('a hand that comes up does so from shoulders that face the way she looks', () => {
  const stage = new Stage({ room: { spots: {}, things: { 'right arm': arm } } });
  stage.enter('room');
  stage.update(1 / 12);
  stage.camera.yaw += 40;
  stage.update(1 / 12);
  assert.equal(Math.round(stage.camera.yaw - stage.camera.body), 40);
  moves.reach.start(stage, withDefaults(moves.reach, { move: 'reach', thing: 'right arm', inFront: [0.1, -0.2, 0.5] }))(0.1);
  assert.equal(stage.camera.body, stage.camera.yaw);
});
