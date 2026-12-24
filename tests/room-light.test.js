import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';

const room = (things = {}) => ({
  room: {
    ambient: '#303030',
    floors: [{ area: [-6, -6, 6, 6], color: '#a08060', shine: 0.3 }],
    walls: [{ from: [-6, 5], to: [6, 5], height: 4, color: '#c0b0a0', doorways: [{ along: 4, width: 2, height: 2 }] }, { from: [2, 1], to: [2, 5], height: 3, color: '#8090a0' }],
    lights: [
      { at: [-3, 3, 2], reach: 9, color: '#ffe0b0' },
      { at: [0, 5, 0], reach: 12, color: '#ffffff', aim: [0, 0, 2], spread: 80, bounce: 0.2, shadows: true },
    ],
    things: { table: { shape: 'box', size: [1, 0.8, 1], at: [0, 0, 2], color: '#907050' }, ...things },
    spots: { here: { at: [0, -4], look: [0, 1, 2] } },
  },
});
const stageIn = (rooms) => {
  const stage = new Stage(rooms);
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const drawn = (renderer, stage) => renderer.draw(stage, new Map(), { standIns: false }).pixels.slice();
/** The most any colour differs between two pictures, and how much of the picture differs at all visibly. */
const between = (a, b) => {
  const off = [...a].map((paint, i) => Math.max(...[0, 8, 16].map((shift) => Math.abs(((paint >> shift) & 255) - ((b[i] >> shift) & 255)))));
  return { visible: off.filter((value) => value > 3).length / off.length };
};

test('a picture of the same view comes out the same from memory', () => {
  const stage = stageIn(room());
  const renderer = new Renderer(160, 90);
  const first = drawn(renderer, stage);
  assert.deepEqual(drawn(renderer, stage), first);
  assert.deepEqual(drawn(renderer, stage), drawn(new Renderer(160, 90), stage));
});

test('whatever moves, turns on or walks past is lit as if there were no memory', () => {
  const stage = stageIn(room({ lamp: { shape: 'box', size: [0.2, 0.2, 0.2], at: [-2, 1, 3], color: '#ffcc66', glow: true, hidden: true, light: { reach: 5 } } }));
  const renderer = new Renderer(160, 90);
  const steps = [
    () => {},
    () => (stage.thing('table').at = [0.4, 0, 2]),
    () => (stage.thing('table').at = [-0.5, 0, 2.5]),
    () => (stage.thing('lamp').hidden = false),
    () => (stage.camera.yaw = 8),
    () => (stage.camera.at = [0.5, 0, -3.5]),
    () => (stage.thing('lamp').at = [-1, 1, 3]),
    () => (stage.thing('lamp').hidden = true),
  ];
  for (const [i, step] of steps.entries()) {
    step();
    const { visible } = between(drawn(renderer, stage), drawn(new Renderer(160, 90), stage));
    assert.ok(visible < 0.002, `step ${i}: ${(visible * 100).toFixed(2)}% of the picture is off`);
  }
});
