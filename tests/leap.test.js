import test from 'node:test';
import assert from 'node:assert/strict';
import { artFor } from '../engine/looks.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const stageWith = () => {
  const stage = new Stage({
    room: {
      spots: { here: { at: [0, 0] } },
      things: {
        runner: { size: [0.6, 1.8], at: [0, 1, 0], stride: 0.9 },
        board: { shape: 'box', size: [0.4, 2, 0.05], at: [3, 3] },
        lid: { shape: 'box', size: [0.4, 0.1, 0.4], at: [4, 3] },
      },
    },
  });
  stage.enter('room');
  return stage;
};
/** Every value of something, 60 times a second, while a move plays at its usual pace. */
const values = (stage, beat, value) => {
  const settings = withDefaults(moves[beat.move], beat);
  const seconds = moves[beat.move].pace(stage, settings);
  const step = moves[beat.move].start(stage, { ...settings, seconds });
  return Array.from({ length: Math.ceil(seconds * 60) + 1 }, (_, i) => {
    step(Math.min(1, i / (seconds * 60)));
    return value(stage);
  });
};

test('a runner leaps off a stage without stopping, and falls as fast as things do', () => {
  const leap = [[3, 1, 0], [4.6, 0, 0]];
  const run = values(stageWith(), { move: 'slide', thing: 'runner', to: [9, 0], hurry: true, leap }, (stage) => ({ at: [...stage.thing('runner').at], up: stage.thing('runner').leaping }));
  const air = run.filter(({ up }) => up);
  for (const { at: [x, y] } of run) {
    if (x < 2.9) assert.equal(y, 1);
    if (x > 4.7) assert.equal(y, 0);
  }
  assert.ok(air.length > 10);
  const [a, b, c] = [air[3], air[4], air[5]].map(({ at }) => at[1]);
  assert.ok(Math.abs((2 * b - a - c) * 60 * 60 - 9.8) < 0.5);
  assert.ok(air.every(({ at }, i) => i === 0 || at[0] > air[i - 1].at[0]));
  assert.equal(run.at(-1).up, false);
});

test('without a leap a run stays as it was', () => {
  const run = values(stageWith(), { move: 'slide', thing: 'runner', to: [9, 0], hurry: true }, (stage) => stage.thing('runner').leaping);
  assert.ok(run.every((up) => !up));
});

test('something small goes over as slowly as the tall thing it belongs to', () => {
  const fall = (thing, more) => values(stageWith(), { move: 'topple', thing, degrees: 90, falls: true, ...more }, (stage) => stage.thing(thing).tip);
  assert.deepEqual(fall('lid', { tall: 2 }), fall('board'));
  assert.ok(fall('lid').length < fall('board').length / 2);
});

test('whoever has a picture of it shows it in the air, and only there', () => {
  const looks = { leave: 'art/leave.png', leap: 'art/leap.png' };
  const stage = new Stage({ room: { spots: {}, things: { runner: { size: [0.6, 1.8], at: [0, 0, 3], art: 'art/man.png', stride: 0.9, looks } } } });
  stage.enter('room');
  const beat = withDefaults(moves.slide, { move: 'slide', thing: 'runner', to: [0, 1, 11], hurry: true, leap: [[0, 0, 6], [0, 1, 7.6]] });
  const seconds = moves.slide.pace(stage, beat);
  const step = moves.slide.start(stage, { ...beat, seconds });
  const art = new Map(['art/man.png', ...Object.values(looks)].map((path) => [path, path]));
  const seen = [];
  for (let i = 1; i <= Math.ceil(seconds * 12); i++) {
    step(Math.min(1, i / (seconds * 12)));
    stage.update(1 / 12);
    seen.push([stage.thing('runner').leaping, artFor(stage.thing('runner'), art, stage.camera.eye, stage.time).picture]);
  }
  assert.ok(seen.some(([up]) => up));
  for (const [up, path] of seen.slice(3, -2)) assert.equal(path, up ? 'art/leap.png' : 'art/leave.png');
});

test('someone who turns away in the middle of a run keeps running', () => {
  const looks = { cross: 'art/cross.png', run: 'art/run.png', leave: 'art/leave.png' };
  const stage = new Stage({ room: { spots: {}, things: { runner: { size: [0.6, 1.8], at: [-4, 0, 6], art: 'art/man.png', stride: 0.9, looks, views: { side: 'art/side.png' } } } } });
  stage.enter('room');
  const beat = withDefaults(moves.slide, { move: 'slide', thing: 'runner', via: [[0, 0, 6]], to: [0, 0, 14], hurry: true });
  const seconds = moves.slide.pace(stage, beat);
  const step = moves.slide.start(stage, { ...beat, seconds });
  const art = new Map(['art/man.png', 'art/side.png', ...Object.values(looks)].map((path) => [path, path]));
  const seen = Array.from({ length: Math.ceil(seconds * 12) }, (_, i) => {
    step(Math.min(1, (i + 1) / (seconds * 12)));
    stage.update(1 / 12);
    return artFor(stage.thing('runner'), art, stage.camera.eye, stage.time).picture;
  });
  const [first, last] = [seen.indexOf('art/run.png'), seen.indexOf('art/leave.png')];
  assert.ok(first >= 0 && last > first);
  assert.ok(seen.slice(first, last).every((picture) => picture === 'art/run.png'), seen.join(' '));
});
