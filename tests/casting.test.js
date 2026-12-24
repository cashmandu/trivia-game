import test from 'node:test';
import assert from 'node:assert/strict';
import { Casting, piecesOf } from '../engine/casting.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';

const lamp = (toward) => ({ x: 0, y: 3, z: 0, reach: 12, toward, half: 0.7, shadows: true });
/** Many small triangles all around the lamp, and one large one across them. */
const litter = () => {
  let seed = 5;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const points = [-9, 0, -9, 9, 0, -9, 0, 1, 9];
  for (let i = 0; i < 900; i++) {
    const at = [next() * 16 - 8, next() * 6, next() * 16 - 8];
    for (let corner = 0; corner < 3; corner++) points.push(...at.map((value) => value + next() * 0.6));
  }
  return { points: Float64Array.from(points), order: Uint32Array.from({ length: points.length / 3 }, (_, i) => i) };
};
const seenBy = (toward, { points, order }, pieces) => {
  const light = lamp(toward);
  new Casting().light([light], [{ name: 'litter', id: 1, key: 'litter', at: [0, 3, 0], reach: 20, order, placed: { points, pieces } }]);
  light.view.take();
  return light.view;
};

test('a lamp sees the same when it passes over what is out of its light', () => {
  const things = litter();
  const pieces = piecesOf(things.points, things.order);
  assert.ok(pieces.length > 10 && pieces.at(-1).end === things.order.length);
  const whole = [{ start: 0, end: things.order.length, first: 0, last: things.points.length / 3 - 1, middle: [0, 0, 0], half: [99, 99, 99] }];
  for (const toward of [[0, -1, 0], [1, 0, 0], [0.6, 0, -0.8]]) {
    const [quick, slow] = [seenBy(toward, things, pieces), seenBy(toward, things, whole)];
    assert.ok(slow.near.filter(Boolean).length > 1000);
    assert.deepEqual(quick.near, slow.near);
    assert.deepEqual(quick.tiles, slow.tiles);
  }
});

test('a lamp only looks at what is around it once some of its light shows', () => {
  const things = {
    lamp: { at: [0, 3, 7], size: [0.1, 0.1], color: '#ffffff', glow: true, light: { reach: 4.5, aim: [0, 0, 7], spread: 80, shadows: true } },
    crate: { shape: 'box', size: [1, 1, 1], at: [1, 0, 7], color: '#806040' },
    screen: { shape: 'box', size: [30, 20, 0.2], at: [0, -5, 2], color: '#808080', covers: false },
  };
  const floors = [{ area: [-9, -9, 9, 5], color: '#808080' }, { area: [-9, 5, 9, 9], height: -1, color: '#808080' }];
  const stage = new Stage({ room: { floors, things, water: [{ area: [-9, 5, 9, 9], height: -0.2, color: '#204060' }] } });
  stage.enter('room');
  stage.camera.at = [0, 0, -2];
  const renderer = new Renderer(160, 90);
  const waits = () => {
    renderer.draw(stage, new Map());
    return [...renderer.casting.views.values()].every(({ view }) => view.waiting);
  };
  assert.ok(waits(), 'the lamp, the crate and the water are behind the screen');
  stage.camera.at = [0, 0, 3];
  assert.ok(!waits());
});
