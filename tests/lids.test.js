import test from 'node:test';
import assert from 'node:assert/strict';
import { place } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const things = {
  box: { shape: 'box', size: [0.4, 0.1, 0.3], at: [0, 0.8, 2], color: '#808080' },
  lid: { shape: 'box', size: [0.4, 0.04, 0.3], at: [0, 0.1, 0], on: 'box', hinge: 'back', swing: 90, color: '#808080' },
  lamp: { shape: 'box', size: [0.1, 0.2, 0.1], at: [0, 1, 0], on: 'box', color: '#ffffff', light: { reach: 2, strength: 0.8 } },
  door: { shape: 'box', size: [1, 2, 0.05], at: [2, 0, 2], color: '#808080' },
};
const setUp = () => {
  const stage = new Stage({ room: { spots: { here: { at: [0, 0] } }, things } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const run = (stage, beat, until = 1) => {
  const step = moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));
  step(until);
  stage.settle();
};
const near = (actual, expected) => actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-6, `${actual} is not ${expected}`));

test('a lid turns up and over round its back edge, which stays put', () => {
  const stage = setUp();
  const lid = stage.thing('lid');
  const at = (point) => place(lid, point, stage.camera);
  const back = at([0, 0, 0.15]);
  const front = at([0, 0, -0.15]);
  run(stage, { move: 'open', thing: 'lid' });
  near(at([0, 0, 0.15]), back);
  const raised = at([0, 0, -0.15]);
  assert.ok(Math.abs(raised[1] - front[1]) > 0.29 && Math.abs(raised[2] - back[2]) < 1e-6);
  run(stage, { move: 'shut', thing: 'lid' });
  near(at([0, 0, -0.15]), front);
});

test('a door can open only part of the way', () => {
  const stage = setUp();
  run(stage, { move: 'open', thing: 'door', amount: 0.1 });
  assert.ok(Math.abs(stage.thing('door').open - 0.1) < 1e-9);
  run(stage, { move: 'open', thing: 'door' });
  assert.equal(stage.thing('door').open, 1);
});

test('a door that closes evenly moves as far in every second', () => {
  const stage = setUp();
  const door = stage.thing('door');
  door.open = 1;
  const step = moves.open.start(stage, withDefaults(moves.open, { move: 'open', thing: 'door', amount: 0, evenly: true }));
  for (const part of [0.1, 0.5, 0.9]) {
    step(part);
    assert.ok(Math.abs(door.open - (1 - part)) < 1e-9);
  }
});

test('something that swells keeps its middle where it is, and its light grows with it', () => {
  const stage = setUp();
  const lamp = stage.thing('lamp');
  const middle = () => lamp.at[1] + lamp.size[1] / 2;
  const before = middle();
  run(stage, { move: 'swell', thing: 'lamp', from: 0, times: 2 }, 0);
  assert.ok(lamp.size[1] < 0.001 && lamp.light.strength < 0.001);
  const again = setUp();
  run(again, { move: 'swell', thing: 'lamp', times: 2 });
  const big = again.thing('lamp');
  near(big.size, [0.2, 0.4, 0.2]);
  assert.ok(Math.abs(big.light.strength - 1.6) < 1e-9);
  assert.ok(Math.abs(big.at[1] + big.size[1] / 2 - before) < 1e-6);
});

test('something that lies on its face swells about its middle too', () => {
  const stage = setUp();
  const lamp = stage.thing('lamp');
  Object.assign(lamp, { tip: 90, yaw: 90 });
  const middle = () => place(lamp, [0, lamp.size[1] / 2, 0], stage.camera);
  const before = middle();
  run(stage, { move: 'swell', thing: 'lamp', from: 0.1, times: 3 }, 0.4);
  near(middle(), before);
});

test('a part can turn over on what it belongs to, such as a car window going down into its door', () => {
  const stage = setUp();
  const lamp = stage.thing('lamp');
  const middle = () => place(lamp, [0, 0.1, 0], stage.camera);
  const box = stage.thing('box');
  run(stage, { move: 'tilt', thing: 'lamp', degrees: 30, to: [0, 0.4, 0.05] });
  assert.equal(lamp.tip, 30);
  near(middle(), place({ ...box, tip: 0, roll: 0 }, [0, 0.4, 0.05], stage.camera));
  near(box.at, [0, 0.8, 2]);
});

test('someone lies back round their hips: the head goes back before it goes down, and both ways end where they should', () => {
  const spots = { sitting: { at: [0, 0], floor: -0.4 }, lying: { at: [0.7, 0], floor: -1 } };
  const stage = new Stage({ room: { spots, things: {} } });
  stage.enter('room');
  stage.standAt('sitting');
  stage.camera.at = [0, -0.4, 0];
  run(stage, { move: 'recline', to: 'lying', look: [-5, 3, 0] }, 0.5);
  const [aside, up] = stage.camera.at;
  assert.ok(aside / 0.7 > 0.6 && (up + 0.4) / -0.6 < 0.4);
  stage.camera.at = [0, -0.4, 0];
  run(stage, { move: 'recline', to: 'lying', look: [-5, 3, 0] });
  near(stage.camera.at, [0.7, -1, 0]);
  assert.ok(stage.camera.pitch > 20);
  run(stage, { move: 'recline', to: 'sitting' });
  near(stage.camera.at, [0, -0.4, 0]);
});
