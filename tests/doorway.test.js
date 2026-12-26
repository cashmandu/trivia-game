import test from 'node:test';
import assert from 'node:assert/strict';
import { startBeat } from '../engine/beats.js';
import { throughDoor } from '../engine/doorway.js';
import { Stage } from '../engine/stage.js';
import { heelsFor } from '../moves/heels.js';
import { FOOTSTEP } from '../moves/pace.js';
import { moves, withDefaults } from '../moves/index.js';

const arm = (hand, more) => ({ shape: 'arm', hand, size: [0.25, 0.31], at: [0, 0], hidden: true, looks: { grip: { art: 'grip.png', frames: 6 } }, ...more });
const stageWith = ({ facing = 'south', side = 1, swing = 95, from = [0, -5], more = {} } = {}) => {
  const stage = new Stage({
    room: {
      spots: { start: { at: from }, inside: { at: [0, 3] } },
      things: {
        'cup in hand': arm('right', { looks: { cup: { art: 'cup.png' } } }),
        'left arm': arm('left'),
        'right arm': arm('right'),
        door: { shape: 'model', size: [1, 2.2, 0.06], at: [0, 0], facing, swing },
        'door handle': { shape: 'model', size: [0.2, 0.2, 0.1], at: [0.4 * side, 1, -0.05], on: 'door' },
        ...more,
      },
    },
  });
  stage.enter('room');
  stage.standAt('start');
  return stage;
};
const beat = { through: 'door', to: 'inside', heels: true };
const partsOf = (stage, more) => {
  const { together: [come, { inOrder: [pause, reach, { together: [sound, unlatch, { inOrder: [, go] }] }] }] } = throughDoor({ ...beat, ...more }, stage);
  return { come, pause, reach, sound, unlatch, go };
};

test('the hand goes for the handle a second before the feet arrive', () => {
  const stage = stageWith();
  const { come, pause, reach, unlatch, go } = partsOf(stage);
  assert.ok(Math.abs(moves.walk.pace(stage, withDefaults(moves.walk, come)) - pause.pause - 1) < 1e-9);
  assert.equal(reach.on, 'door handle');
  assert.equal(unlatch.by, reach.thing);
  assert.equal(go.to, 'inside');
});

test('they stop in front of the door, on the side of its middle, whichever way it faces', () => {
  for (const [facing, from, stands] of [['south', [0, -5], ([, z]) => z < -0.3 && z > -0.6], ['west', [-5, 0], ([x]) => x < -0.3 && x > -0.6]]) {
    const { come } = partsOf(stageWith({ facing, from }));
    assert.ok(stands(come.to), `${facing}: ${come.to}`);
  }
});

test('the hand nearest to the handle opens it, and never one that holds something else', () => {
  assert.equal(partsOf(stageWith({ side: 1 })).reach.thing, 'right arm');
  assert.equal(partsOf(stageWith({ side: -1 })).reach.thing, 'left arm');
  assert.equal(partsOf(stageWith({ side: 1 }), { by: 'left arm' }).reach.thing, 'left arm');
});

test('a door that cannot be gone through says why', () => {
  assert.throws(() => partsOf(stageWith({ swing: -95 })), /opens towards them/);
  assert.throws(() => partsOf(stageWith({ more: { 'door handle': { shape: 'model', size: [0.2, 0.2, 0.1], at: [0, 0] } } })), /has no handle/);
});

test('they end up inside, with the door open and the sounds played in order', () => {
  const stage = stageWith();
  const played = [];
  const step = startBeat(beat, { stage, sound: { play: (file) => played.push([stage.time, file]) } });
  let done = false;
  for (let i = 0; i < 12 * 20 && !done; i++) {
    done = step(1 / 12);
    stage.update(1 / 12);
  }
  assert.ok(done);
  assert.ok(Math.hypot(stage.camera.at[0], stage.camera.at[2] - 3) < 0.01);
  assert.ok(stage.thing('door').open > 0.4);
  assert.equal(played.filter(([, file]) => /door-open/.test(file)).length, 1);
  assert.ok(played.filter(([, file]) => /heels/.test(file)).length >= 2);
});

test('footsteps fit any walk: one every half second, the last one just before it ends', () => {
  const stepsIn = (file) => Number(/heels-(\d+)-steps/.exec(file)[1]);
  for (let seconds = 1.5; seconds < 25; seconds += 0.37) {
    const played = heelsFor(1, 1 + seconds);
    let next = 1.25;
    for (const [second, file] of played) {
      assert.ok(Math.abs(second - next) < 1e-9, 'each recording begins where the one before ends');
      next = second + stepsIn(file) * FOOTSTEP;
    }
    const last = next - FOOTSTEP;
    assert.ok(last <= 1 + seconds - 0.1 + 1e-9, `a step after the walk of ${seconds} s`);
    assert.ok(1 + seconds - last < 3 * FOOTSTEP, `${seconds} s: silent at the end`);
  }
  assert.deepEqual(heelsFor(0, 0.4), []);
});
