import test from 'node:test';
import assert from 'node:assert/strict';
import { puddleAt } from '../engine/puddles.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const FRAME = 1 / 12;
const PUDDLE = { at: [0, 0], size: [1.6, 1.2] };
const stageWith = (things = {}, puddles = [PUDDLE]) => {
  const floors = [{ area: [-20, -20, 20, 20], color: '#c0a070' }];
  const stage = new Stage({ room: { sky: '#102040', ambient: '#ffffff', floors, puddles, spots: { here: { at: [0, -2], look: [0, 0, 0] } }, things } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const drawn = (stage, renderer = new Renderer(320, 180)) => renderer.draw(stage, new Map(), { standIns: false }).pixels.slice();
const middle = 90 * 320 + 160; // the pixel that shows the middle of the puddle
const red = (paint) => paint & 255;

test('a puddle is dark, with damp ground round it, and leaves the rest of the floor alone', () => {
  const [wet, dry] = [drawn(stageWith()), drawn(stageWith({}, []))];
  assert.ok(red(wet[middle]) < red(dry[middle]) * 0.7);
  assert.equal(wet[10 * 320 + 5], dry[10 * 320 + 5]);
  assert.equal(puddleAt({ puddles: [PUDDLE] }, 0, 0), PUDDLE);
  assert.equal(puddleAt({ puddles: [PUDDLE] }, 3, 0), null);
  assert.equal(puddleAt({}, 0, 0), null);
});

test('what stands behind a puddle shows in it, and people do not', () => {
  const plain = drawn(stageWith());
  const wall = { shape: 'box', size: [6, 5, 0.2], at: [0, 1.4], color: '#ff2010' };
  const [boxed, someone] = [drawn(stageWith({ wall })), drawn(stageWith({ someone: { ...wall, shape: 'card', size: [6, 5] } }))];
  assert.ok(red(boxed[middle]) > red(plain[middle]) + 25, 'red from the wall');
  assert.ok(red(someone[middle]) <= red(plain[middle]), 'nothing from the person');
});

test('a thing that stands in a puddle is not covered by it', () => {
  const post = { shape: 'box', size: [0.3, 0.5, 0.3], at: [0, 0], color: '#40ff40' };
  assert.equal(drawn(stageWith({ post }))[middle], drawn(stageWith({ post }, []))[middle]);
});

test('rings spread from what falls in, bend what shows, and are gone after a while', () => {
  const wall = { shape: 'box', size: [6, 5, 0.2], at: [0, 1.4], color: '#ff2010' };
  const key = { shape: 'box', size: [0.03, 0.03, 0.03], at: [0, 1, 0] };
  const stage = stageWith({ wall, key });
  const step = moves.fall.start(stage, withDefaults(moves.fall, { move: 'fall', thing: 'key' }));
  step(0.5);
  assert.equal(stage.rings.length, 0);
  step(1);
  assert.equal(stage.rings.length, 1);
  const calm = drawn(stageWith({ wall, key: { ...key, at: [0, 0, 0] } }));
  for (let i = 0; i < 6; i++) stage.update(FRAME);
  const ringed = drawn(stage);
  assert.ok(ringed.filter((paint, i) => paint !== calm[i]).length > 100);
  for (let i = 0; i < 30; i++) stage.update(FRAME);
  assert.equal(stage.rings.length, 0);
  stage.ripple([5, 0, 5], 1);
  assert.equal(stage.rings.length, 0, 'none on dry ground');
});

test('drops send out rings too, but only so many at a time', () => {
  const stage = stageWith();
  stage.burst({ at: [0, 0.2, 0], wet: true, count: 60, speed: 1, size: 0.03, color: '#ffffff' });
  for (let i = 0; i < 10; i++) stage.update(FRAME);
  assert.ok(stage.rings.length > 3 && stage.rings.length < 12, `${stage.rings.length} rings`);
});
