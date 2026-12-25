import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';

const wall = { shape: 'box', size: [6, 2.6, 0.2], at: [0, 3], color: '#ff2010' };
const drawn = (things = {}, more = { reflects: 0.6 }) => {
  const floors = [{ area: [-20, -20, 20, 20], color: '#605040', ...more }];
  const stage = new Stage({ room: { sky: '#102040', ambient: '#ffffff', floors, spots: { here: { at: [0, -3], look: [0, 1.2, 3] } }, things } });
  stage.enter('room');
  stage.standAt('here');
  return new Renderer(320, 180).draw(stage, new Map(), { standIns: false }).pixels;
};
const at = (x, y) => y * 320 + x;
const red = (paint) => paint & 255;
const green = (paint) => (paint >> 8) & 255;

test('a floor that reflects shows what stands on it, and one that does not stays as it is', () => {
  const [plain, polished] = [drawn({ wall }, {}), drawn({ wall })];
  const near = at(160, 150);
  assert.ok(red(polished[near]) > red(plain[near]) + 25, 'red from the wall');
  assert.equal(polished[at(160, 90)], plain[at(160, 90)], 'the wall itself is the same');
});

test('beside what it shows, and with nothing there, the floor keeps its own colour', () => {
  assert.deepEqual(drawn({}), drawn({}, {}));
  const [plain, polished] = [drawn({ wall }, {}), drawn({ wall })];
  assert.equal(polished[at(5, 175)], plain[at(5, 175)]);
});

test('the reflection is upside down', () => {
  const two = { low: { ...wall, size: [6, 1.2, 0.2] }, high: { ...wall, size: [6, 1.2, 0.2], at: [0, 1.2, 3], color: '#20ff10' } };
  const picture = drawn(two);
  const [close, far] = [picture[at(160, 158)], picture[at(160, 130)]];
  assert.ok(green(close) - red(close) > green(far) - red(far) + 20, 'the upper one shows nearer to the eye');
});
