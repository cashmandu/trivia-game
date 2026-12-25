import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const room = {
  ambient: '#808080',
  floors: [{ area: [-5, -5, 5, 5], color: '#202020' }],
  ceilings: [{ area: [-5, -5, 5, 5], height: 3, color: '#202020' }],
  walls: [{ from: [-5, 4], to: [5, 4], height: 3, color: '#202020' }],
  spots: { here: { at: [0, -3] } },
};
const stageWith = (changes = {}) => {
  const stage = new Stage({ room: { ...room, ...changes } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const JET = { move: 'steam', from: [0, 1.5, 0], toward: [1, 1.5, 0], speed: 6, count: 20, lasts: 3, seconds: 0.5 };
/** Play a jet for some seconds, and call back after every frame. */
const play = (stage, beat, seconds, each = () => {}) => {
  const settings = withDefaults(moves.steam, beat);
  const step = moves.steam.start(stage, settings);
  for (let frame = 1; frame <= seconds * 12; frame++) {
    step(Math.min(1, frame / (settings.seconds * 12)));
    stage.update(1 / 12);
    each(frame / 12);
  }
};

test('steam shoots out, is slowed down by the air, swells and is gone in the end', () => {
  const stage = stageWith();
  let [first, widest] = [null, 0];
  play(stage, JET, 5, (time) => {
    first ??= { puff: stage.puffs[0], speed: Math.hypot(...stage.puffs[0].velocity) };
    if (Math.abs(time - 1) < 0.01) {
      assert.ok(Math.hypot(...first.puff.velocity) < first.speed / 5);
      assert.ok(first.puff.at[0] > 0.5);
    }
    for (const { radius, start } of stage.puffs) widest = Math.max(widest, radius / start);
  });
  assert.ok(widest > 3);
  assert.equal(stage.puffs.length, 0);
});

test('steam stays above the floor and under the ceiling, and rolls outwards along them', () => {
  for (const toward of [[0, 0, 0], [0, 3, 0]]) {
    const stage = stageWith();
    let furthest = 0;
    play(stage, { ...JET, toward, speed: 9 }, 2, () => {
      for (const { at } of stage.puffs) {
        assert.ok(at[1] > 0 && at[1] < 3);
        furthest = Math.max(furthest, Math.hypot(at[0], at[2]));
      }
    });
    assert.ok(furthest > 0.4, `${furthest}`);
  }
});

test('under the open sky steam keeps rising', () => {
  const stage = stageWith({ ceilings: [] });
  let highest = 0;
  play(stage, { ...JET, toward: [0, 9, 0], from: [0, 2.8, 0] }, 2, () => {
    for (const { at } of stage.puffs) highest = Math.max(highest, at[1]);
  });
  assert.ok(highest > 3.2);
});

test('steam looks the same each time, and goes behind what is in front of it', () => {
  const shot = (things = {}) => {
    const stage = stageWith({ things });
    play(stage, JET, 0.75);
    const renderer = new Renderer(80, 45);
    renderer.draw(stage, new Map());
    const bare = new Renderer(80, 45);
    stage.puffs = [];
    bare.draw(stage, new Map());
    return { pixels: [...renderer.surface.pixels], clouded: renderer.surface.pixels.filter((pixel, i) => pixel !== bare.surface.pixels[i]).length };
  };
  const open = shot();
  assert.deepEqual(open.pixels, shot().pixels);
  assert.ok(open.clouded > 40, `${open.clouded}`);
  assert.equal(shot({ screen: { shape: 'box', size: [8, 3, 0.2], at: [0, -1.5], color: '#404040' } }).clouded, 0);
});
