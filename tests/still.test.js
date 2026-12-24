import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../engine/renderer.js';
import { solidFrom } from '../engine/solids.js';
import { Stage } from '../engine/stage.js';

const planks = Array.from({ length: 24 }, (_, i) => ({ block: [3, 0.02, 0.05], at: [0, i * 0.09, (i % 3) * 0.1], turn: [i * 5, i * 11, i * 7], color: i % 2 ? '#c08040' : '#604020' }));
const art = new Map([['planks.json', { solid: solidFrom({ parts: planks }) }]]);
const room = {
  ambient: '#ffffff', // even light, so that this is only about what is drawn
  spots: { here: { at: [0, 0] } },
  floors: [{ area: [-6, -6, 6, 9], color: '#808080' }],
  walls: [{ from: [-6, 8], to: [6, 8], height: 4, color: '#a0a0ff' }],
  things: {
    lamp: { shape: 'box', size: [0.2, 0.2, 0.2], at: [1, 3, 3], glow: true },
    planks: { shape: 'model', model: 'planks.json', size: [3, 2.2, 1], at: [-0.5, 0, 6] },
    crate: { shape: 'box', size: [0.8, 0.8, 0.8], at: [1.5, 0, 5], color: '#c04020' },
    ball: { shape: 'box', size: [0.4, 0.4, 0.4], at: [-1.5, 0.2, 4], color: '#20c040' },
    guest: { shape: 'card', size: [0.8, 1.7], at: [0.2, 0, 4.5], color: '#2040c0' },
  },
};
const stageFor = () => {
  const stage = new Stage({ room });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const SIZE = [160, 90];

/** What can happen between one picture and the next. */
const STORY = [
  ...Array(6).fill(() => {}),
  (stage) => (stage.thing('guest').at[0] += 0.3),
  ...Array(3).fill((stage) => (stage.thing('crate').at[0] -= 0.2)),
  ...Array(6).fill(() => {}),
  (stage) => (stage.thing('lamp').at[0] -= 1),
  (stage) => (stage.thing('ball').visible = false),
  () => {},
  (stage) => (stage.thing('ball').visible = true),
  ...Array(6).fill(() => {}),
  (stage) => (stage.thing('crate').color = '#ffff00'),
  (stage) => (stage.camera.yaw += 3),
  ...Array(3).fill(() => {}),
  (stage) => (stage.thing('planks').turn = 40),
  ...Array(3).fill(() => {}),
];

test('a renderer that remembers the picture before draws the same as one that starts afresh', () => {
  const stage = stageFor();
  const remembering = new Renderer(...SIZE);
  let kept = 0;
  STORY.forEach((change, i) => {
    change(stage);
    const afresh = new Renderer(...SIZE).draw(stage, art, { standIns: false }).pixels;
    const pixels = remembering.draw(stage, art, { standIns: false }).pixels;
    assert.deepEqual(pixels, afresh, `picture ${i}`);
    if (remembering.still.kept) kept++;
  });
  assert.ok(kept > STORY.length / 2, `kept in ${kept} of ${STORY.length} pictures`);
});

test('what stands still is drawn once, and what moves or is alive every time', () => {
  const stage = stageFor();
  const renderer = new Renderer(...SIZE);
  const drawn = [];
  for (const way of ['model', 'thing']) {
    const usual = renderer[way].bind(renderer);
    renderer[way] = (thing, ...rest) => {
      drawn.push(thing.name);
      usual(thing, ...rest);
    };
  }
  const next = () => {
    drawn.length = 0;
    stage.thing('ball').at[0] += 0.1;
    renderer.draw(stage, art, { standIns: false });
  };
  for (let i = 0; i < 5; i++) next();
  assert.deepEqual(drawn.sort(), ['ball', 'guest']);
  stage.camera.yaw += 5;
  next();
  assert.deepEqual(drawn.sort(), ['ball', 'crate', 'guest', 'lamp', 'planks']);
});
