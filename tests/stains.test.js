import test from 'node:test';
import assert from 'node:assert/strict';
import { Camera } from '../engine/camera.js';
import { drawStain } from '../engine/stains.js';
import { Stage } from '../engine/stage.js';
import { Surface, color } from '../engine/surface.js';

const RED = color('#aa1122');
const stainSeen = (at, { from = [0, 1.6, 0], pitch = -30, depth = 0, size = 0.1 } = {}) => {
  const camera = new Camera();
  Object.assign(camera, { at: from, yaw: 0, pitch });
  const surface = new Surface(320, 180);
  surface.fill('#000000');
  drawStain({ view: camera.view(320, 180), surface, depth: new Float32Array(320 * 180).fill(depth) }, { at, velocity: [0, -3, 0], size, seed: 1 }, RED);
  const seen = [...surface.pixels.keys()].filter((i) => surface.pixels[i] === RED);
  const xs = seen.map((i) => i % 320);
  const ys = seen.map((i) => Math.floor(i / 320));
  return { count: seen.length, wide: Math.max(...xs) - Math.min(...xs) + 1, tall: Math.max(...ys) - Math.min(...ys) + 1 };
};

test('a stain lies flat: wider than tall from a distance, round from above', () => {
  const far = stainSeen([0, 0.02, 4], { size: 0.4 });
  assert.ok(far.wide > far.tall * 1.5, JSON.stringify(far));
  const above = stainSeen([0, 0.02, 0.01], { pitch: -89 });
  assert.ok(Math.abs(above.wide - above.tall) <= above.wide * 0.25, JSON.stringify(above));
});

test('what stands in front hides it, and one right under the eye stays its size', () => {
  assert.equal(stainSeen([0, 0.02, 3], { depth: 1 }).count, 0);
  const near = stainSeen([0.1, 0.02, 0.25], { from: [0, 0.3, 0], pitch: 0 });
  assert.ok(near.count < 320 * 180 * 0.1, `${near.count} pixels`);
});

test('drops stay where they land, other wet pieces are gone', () => {
  const stage = new Stage({ room: { spots: {}, things: {} } });
  stage.enter('room');
  stage.burst({ at: [0, 1, 0], count: 5, color: '#aa1122', speed: 1, size: 0.03, form: 'drop' });
  for (let i = 0; i < 24; i++) stage.update(1 / 12);
  assert.equal(stage.bits.length, 5);
  assert.ok(stage.bits.every(({ landed, form }) => landed && form === 'drop'));
});

test('what bursts is spread out from its first picture, and never starts below where it burst', () => {
  const stage = new Stage({ room: { spots: {}, things: {} } });
  stage.enter('room');
  stage.burst({ at: [0, 1, 0], count: 40, color: '#ffffff', speed: 4, size: 0.05 });
  const across = stage.bits.map(({ at }) => at[0]);
  assert.ok(Math.max(...across) - Math.min(...across) > 0.2);
  assert.ok(stage.bits.every(({ at }) => at[1] >= 1));
});
