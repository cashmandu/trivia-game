import test from 'node:test';
import assert from 'node:assert/strict';
import { coverOf, coveredBy, hanging } from '../engine/curtains.js';
import { solidFrom } from '../engine/solids.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const curtain = (gathers) => ({ shape: 'panel', model: 'models/curtain.json', size: [2, 3, 0.2], at: [0, 0], gathers });
const cloth = solidFrom({ parts: [{ block: [2, 3, 0.2] }] });
const stageWith = (things) => {
  const stage = new Stage({ room: { spots: {}, things } });
  stage.enter('room');
  return stage;
};
/** Where the free edge is from the middle of the curtain, in parts of its width, at the hem and at the rail. */
const freeEdge = (thing, side = 1) => {
  const { places } = hanging(cloth, thing);
  const at = (low) => Math.max(...Array.from({ length: places.length / 3 }, (_, i) => i * 3).filter((i) => (places[i + 1] < 0.5) === low).map((i) => side * places[i]));
  return [at(true), at(false)];
};

test('a curtain is drawn aside, its hem comes after, swings past and settles', () => {
  const stage = stageWith({ curtain: curtain('left') });
  const thing = stage.thing('curtain');
  assert.equal(hanging(cloth, thing), cloth);
  const seconds = 1;
  const step = moves.open.start(stage, withDefaults(moves.open, { move: 'open', thing: 'curtain', seconds }));
  const lags = [];
  for (let frame = 1; frame <= 12 * 12; frame++) {
    if (frame <= seconds * 12) step(frame / (seconds * 12));
    stage.update(1 / 12);
    const [hem, rail] = freeEdge(thing);
    lags.push(hem - rail);
  }
  assert.ok(Math.max(...lags) > 0.1, 'the hem is behind while it is drawn');
  assert.ok(Math.min(...lags) < -0.005, 'and swings past');
  assert.equal(lags.at(-1), 0);
  assert.equal(hanging(cloth, thing), hanging(cloth, thing), 'a curtain at rest is the same shape every picture');
});

test('it covers less and less of its doorway, from the side it is not drawn to', () => {
  const stage = stageWith({ left: curtain('left'), right: curtain('right') });
  for (const name of ['left', 'right']) stage.thing(name).open = 1;
  stage.update(1 / 12);
  assert.ok(Math.abs(coverOf(stage.thing('left')) - 0.4) < 1e-9);
  assert.deepEqual(coveredBy(stage.thing('left')).map((value) => value.toFixed(2)), ['0.00', '0.40']);
  assert.deepEqual(coveredBy(stage.thing('right')).map((value) => value.toFixed(2)), ['1.60', '2.00']);
  assert.ok(Math.abs(freeEdge(stage.thing('left'))[1] - -0.3) < 1e-6);
  assert.ok(Math.abs(freeEdge(stage.thing('right'), -1)[1] - -0.3) < 1e-6);
});

test('what hangs on a wire drifts to and fro, slowly', () => {
  const stage = stageWith({ mobile: { shape: 'box', size: [1, 1, 1], at: [0, 3, 0], drifts: [20, 24] } });
  const seen = Array.from({ length: 12 * 60 }, () => {
    stage.update(1 / 12);
    return stage.thing('mobile').yaw;
  });
  assert.ok(Math.max(...seen) > 12 && Math.max(...seen) <= 20 && Math.min(...seen) < -12 && Math.min(...seen) >= -20);
  assert.ok(seen.every((yaw, i) => !i || Math.abs(yaw - seen[i - 1]) < 1));
});
