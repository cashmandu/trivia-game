import test from 'node:test';
import assert from 'node:assert/strict';
import { clothAlong } from '../engine/cloth.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const things = {
  roller: { shape: 'model', model: 'models/roller.json', size: [0.4, 2.2, 0.4], at: [-1, 1.2] },
  canvas: { shape: 'model', size: [3.6, 1.9, 3.6], at: [0, 0.15, 0], cloth: { folds: 0 }, hidden: true },
};
const wound = (more = {}) => {
  const stage = new Stage({ room: { floors: [], spots: { here: { at: [0, 0] } }, things } });
  stage.enter('room');
  stage.standAt('here');
  const step = moves.bundle.start(stage, { ...withDefaults(moves.bundle, { thing: 'roller', cloth: 'canvas' }), ...more });
  return { step, roller: stage.thing('roller'), canvas: stage.thing('canvas') };
};
const far = ([x, , z]) => Math.hypot(x, z);

test('the cloth hangs from its loose end to the roller, and is as long as it takes', () => {
  const { step, roller, canvas } = wound();
  let before = 0;
  for (const t of [0.2, 0.35, 0.5]) {
    step(t);
    assert.ok(canvas.visible);
    const end = canvas.line.at(-1);
    const gap = Math.hypot(end[0] - roller.at[0], end[2] - roller.at[2]);
    assert.ok(Math.abs(gap - 0.16) < 1e-6, `ends ${gap} metres from the middle of the roller`);
    const long = canvas.line.slice(1).reduce((sum, point, i) => sum + Math.hypot(point[0] - canvas.line[i][0], point[2] - canvas.line[i][2]), 0);
    assert.ok(long > before);
    before = long;
  }
});

test('it closes in from all sides, each time round outside the one before, and never touches the lens', () => {
  const { step, canvas } = wound();
  let nearest = Infinity;
  for (let i = 1; i <= 36; i++) {
    step(i / 36);
    const now = Math.min(...canvas.line.map(far));
    assert.ok(now <= nearest + 1e-9 && now > 0.4, `${now} metres`);
    nearest = now;
  }
  const round = Math.ceil((Math.PI * 2) / 0.1);
  for (let i = 0; i + round < canvas.line.length - 8; i++) assert.ok(far(canvas.line[i + round]) > far(canvas.line[i]));
});

test('turned the other way, it does the same as in a mirror', () => {
  const start = Math.atan2(-1, 1.2);
  const angleAfter = (turns) => {
    const { step, roller } = wound({ turns });
    step(0.3);
    return Math.atan2(roller.at[0], roller.at[2]) - start;
  };
  const [one, other] = [angleAfter(0.5), angleAfter(-0.5)];
  assert.ok(one > 0.2 && Math.abs(one + other) < 1e-9, `${one} and ${other}`);
});

test('cloth is as high as its size, has two sides, and its grain goes along with it', () => {
  const line = [[-1, 0, 0], [0, 0, 0], [1, 0, 0]];
  const make = (points) => clothAlong(points, { size: [2, 1.5, 2], folds: 0.05, color: '#ffffff', speckle: ['#ffffff', '#eeeeee'], grain: 0.02 });
  const solid = make(line);
  const heights = solid.places.filter((_, i) => i % 3 === 1);
  assert.equal(Math.min(...heights), 0);
  assert.equal(Math.max(...heights), 1);
  assert.equal(solid.woven.length, solid.places.length);
  const deep = solid.normals.filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...deep) < -0.5 && Math.max(...deep) > 0.5);
  assert.deepEqual(make(line.map(([x, y]) => [0, y, x])).woven, solid.woven);
});

test('of cloth that is wound round the camera, only what shows from inside is drawn', () => {
  const { step, canvas } = wound({ shows: 0.6 });
  step(0.3);
  assert.equal(canvas.drawn, null, 'before it is that far round, all of it shows');
  step(1);
  assert.equal(canvas.drawn, Math.ceil((0.6 * Math.PI * 2) / 0.1));
  const cut = clothAlong(canvas.line, { size: canvas.size, folds: 0.05, color: '#ffffff', drawn: canvas.drawn });
  const whole = clothAlong(canvas.line, { size: canvas.size, folds: 0.05, color: '#ffffff' });
  assert.ok(cut.places.length < whole.places.length / 2);
  assert.deepEqual([...cut.places.slice(0, 30)], [...whole.places.slice(0, 30)], 'its folds stay where they were');
});
