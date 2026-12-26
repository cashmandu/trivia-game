import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelArt } from '../engine/assets.js';
import { Renderer } from '../engine/renderer.js';
import { turned } from '../engine/shards.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const fish = JSON.parse(readFileSync(new URL('../shared/models/piranha.json', import.meta.url)));
const art = new Map([['fish', modelArt(fish)]]);
const pond = {
  sky: '#101020',
  ambient: '#ffffff',
  floors: [{ area: [-6, -4, 6, 0], color: '#406030' }, { area: [-6, 0, 6, 10], height: -1.5, color: '#ffffff' }],
  water: [{ area: [-6, 0, 6, 10], height: -0.1, color: '#20a0a0', clear: 3 }],
  shoals: { fish: { model: 'fish', count: 14, size: [0.13, 0.29, 0.39], area: [-4, 1, 4, 8], depths: [-0.9, -0.4] } },
  spots: { bank: { at: [0, -0.5], look: [0, -0.5, 3] } },
  things: { plank: { shape: 'box', size: [1, 0.05, 0.2], at: [0, 1, 4], floats: true }, stone: { shape: 'box', size: [0.4, 0.4, 0.4], at: [2, 1, 4] } },
};
const stageWith = (changes = {}) => {
  const stage = new Stage({ pond: { ...pond, ...changes } });
  stage.enter('pond');
  stage.standAt('bank');
  return stage;
};
const start = (stage, beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));
const pass = (stage, seconds, each = () => {}) => {
  for (let i = 0; i < Math.round(seconds * 12); i++) {
    stage.update(1 / 12);
    each();
  }
};
const shoalOf = (stage) => [...stage.things.values()].filter(({ swims }) => swims);
/** Red, green and blue in the middle of the picture. */
const middleOf = (stage, renderer = new Renderer(320, 180)) => {
  const { pixels, width, height } = renderer.draw(stage, art);
  const paint = pixels[(height / 2) * width + width / 2];
  return [paint & 255, (paint >> 8) & 255, (paint >> 16) & 255];
};

test('water takes on its own colour with depth, and none of it is where there is no water', () => {
  const empty = { shoals: {}, things: {} };
  const [dry, wet] = [middleOf(stageWith({ ...empty, water: [] })), middleOf(stageWith(empty))];
  assert.ok(dry[0] > 200, 'the bottom is white');
  assert.ok(wet[0] < dry[0] - 60, `red should fade in water: ${wet}`);
  assert.ok(wet[1] > wet[0], `and the water's own colour show: ${wet}`);
  const deeper = middleOf(stageWith({ ...empty, floors: [{ area: [-6, 0, 6, 10], height: -6, color: '#ffffff' }] }));
  assert.ok(deeper[0] < wet[0], 'more so where it is deeper');
});

test('something spilled spreads, and colours the water', () => {
  const stage = stageWith({ shoals: {}, things: {} });
  const before = middleOf(stage);
  start(stage, { move: 'spill', at: [0, -0.1, 2.5], color: '#a00010', metres: 3 })(1);
  const after = middleOf(stage);
  assert.ok(after[0] > after[1] * 2, `${before} should have turned red, not ${after}`);
});

test('fish keep to their water, never jump, and swim nose first', () => {
  const stage = stageWith();
  let last = shoalOf(stage).map(({ at }) => [...at]);
  pass(stage, 12, () => {
    for (const [i, { name, at, swims }] of shoalOf(stage).entries()) {
      assert.ok(at[0] > -5 && at[0] < 5 && at[2] > 0.3 && at[2] < 8.7, `${name} left the pond at ${at}`);
      assert.ok(at[1] >= -1.2 && at[1] <= -0.3, `${name} is at the wrong depth: ${at[1]}`);
      const [east, north] = [at[0] - last[i][0], at[2] - last[i][2]];
      assert.ok(Math.hypot(east, north) < 0.12, `${name} jumped`);
      assert.ok(east * Math.sin(swims.heading) + north * Math.cos(swims.heading) >= -0.01, `${name} went backwards`);
    }
    last = shoalOf(stage).map(({ at }) => [...at]);
  });
});

test('a swarm closes in, and once told to bite they take turns and leave the lens clear', () => {
  const stage = stageWith();
  const prey = [0, -0.3, 4];
  start(stage, { move: 'swarm', shoal: 'fish', around: prey });
  pass(stage, 5);
  const far = () => shoalOf(stage).map(({ at }) => Math.hypot(at[0] - prey[0], at[2] - prey[2]));
  assert.ok(Math.max(...far()) < 2.6, 'they should all have come');
  assert.ok(shoalOf(stage).every(({ swims }) => swims.doing === 'circle'), 'and only circle');
  start(stage, { move: 'swarm', shoal: 'fish', around: prey, bite: true });
  const bit = new Set();
  pass(stage, 6, () => {
    assert.ok(Math.min(...far()) > 0.2, 'one swam right through');
    for (const { name, swims } of shoalOf(stage)) if (swims.doing === 'shake') bit.add(name);
  });
  assert.ok(bit.size >= 8, `only ${bit.size} of them had a bite`);
});

test('saving and going back puts the fish back too', () => {
  const stage = stageWith();
  pass(stage, 1);
  const saved = stage.snapshot();
  const where = shoalOf(stage).map(({ at }) => [...at]);
  start(stage, { move: 'swarm', shoal: 'fish', around: 'bank', bite: true });
  pass(stage, 2);
  stage.restore(saved);
  assert.deepEqual(shoalOf(stage).map(({ at }) => at), where);
  assert.deepEqual(stage.swarms, {});
});

test('wood floats, stone sinks to the bottom, and splashes vanish into the water', () => {
  const stage = stageWith({ shoals: {} });
  start(stage, { move: 'shatter', thing: 'plank', count: 1, speed: 0 });
  start(stage, { move: 'shatter', thing: 'stone', count: 1, speed: 0 });
  start(stage, { move: 'burst', at: [0, 0, 3], count: 20, speed: 1 });
  pass(stage, 6);
  const [plank, stone] = ['plank piece 1', 'stone piece 1'].map((name) => stage.thing(name).at[1]);
  assert.ok(Math.abs(plank + 0.1) < 0.15, `the plank is at ${plank}`);
  assert.ok(stone < -1.2 && stone > -1.5, `the stone is at ${stone}`);
  assert.equal(stage.bits.length, 0);
});

/** How far from lying flat something is, in degrees: 0 for a plank on a table. */
const upFromFlat = (stage, name) => {
  const { axis, angle } = stage.thing(name).shard;
  return (Math.acos(Math.min(1, Math.abs(turned([0, 1, 0], axis, angle)[1]))) * 180) / Math.PI;
};

test('a plank and a railing that break off end up flat on the water, not on end', () => {
  const things = { beam: { shape: 'box', size: [3, 0.2, 0.2], at: [0, 1.5, 4], floats: 'flat' }, rail: { shape: 'box', size: [2, 1, 0.06], at: [1, 1.5, 5], yaw: 30, floats: 'flat' } };
  const stage = stageWith({ shoals: {}, things });
  for (const thing of ['beam', 'rail']) start(stage, { move: 'shatter', thing, count: 1, speed: 1 });
  pass(stage, 8);
  assert.ok(upFromFlat(stage, 'beam piece 1') < 5, 'the beam lies the way it lay before');
  assert.ok(upFromFlat(stage, 'rail piece 1') > 85, 'the railing, which stood, lies on its side');
  assert.notEqual(Math.round(stage.thing('beam piece 1').yaw), 0, 'and they drift round');
  for (const name of ['beam', 'rail']) assert.ok(Math.abs(stage.thing(`${name} piece 1`).at[1] + 0.1) < 0.5, `the ${name} is on the water`);
});

test('the pieces of something that breaks into many float as they fell', () => {
  const stage = stageWith({ shoals: {}, things: { plank: { ...pond.things.plank, floats: 'flat' } } });
  start(stage, { move: 'shatter', thing: 'plank', count: 6, speed: 0 });
  assert.equal(stage.thing('plank piece 1').shard.level, undefined);
});
