import test from 'node:test';
import assert from 'node:assert/strict';
import { artPaths } from '../engine/assets.js';
import { Stage } from '../engine/stage.js';
import { faceOf } from '../interface/portrait.js';
import { moves, withDefaults } from '../moves/index.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario } from '../tools/scenario-files.js';

const faces = { blink: 'blink.png', talk: { art: 'talk.png', frames: 2 }, shocked: 'shocked.png' };
const person = { portrait: 'usual.png', faces };

test('a portrait talks, shows a mood, and otherwise blinks now and then', () => {
  assert.equal(faceOf(person, { talking: true, face: 'shocked' }), faces.talk);
  assert.equal(faceOf(person, { face: 'shocked' }), 'shocked.png');
  assert.equal(faceOf(person, { face: 'worried' }), 'usual.png');
  const minute = Array.from({ length: 60 * 12 }, (_, i) => faceOf(person, { time: i / 12 }));
  const blinks = minute.filter((path, i) => path === 'blink.png' && minute[i - 1] !== 'blink.png').length;
  assert.ok(blinks >= 13 && blinks <= 15, `${blinks} blinks in a minute`);
  assert.ok(minute.filter((path) => path === 'blink.png').length <= 45);
});

test('without faces it is always the one portrait', () => {
  const plain = { portrait: 'usual.png' };
  for (let time = 0; time < 9; time += 1 / 12) assert.equal(faceOf(plain, { talking: time > 5, face: 'shocked', time }), 'usual.png');
});

test("Lot 13: Agent Carter's portrait is one still picture, so it has no other faces", () => {
  const { scenario } = readScenario('lot-13');
  const carter = scenario.people[scenario.onFeed];
  assert.equal(carter.portrait, 'art/carter-portrait.png');
  assert.equal(carter.faces, undefined);
});

test('a mood lasts until another room, and a checkpoint remembers it', () => {
  const stage = new Stage({ here: {}, there: {} });
  stage.enter('here');
  moves.face.start(stage, withDefaults(moves.face, { face: 'worried' }))(1);
  const before = stage.snapshot();
  assert.equal(stage.face, 'worried');
  stage.enter('there');
  assert.equal(stage.face, 'calm');
  stage.restore(before);
  assert.equal(stage.face, 'worried');
});

test('faces are loaded with the other pictures, and the checker knows their names', async () => {
  const scenario = { people: { agent: person } };
  assert.deepEqual(artPaths(scenario, {}).map(({ path }) => path), ['blink.png', 'talk.png', 'shocked.png', 'usual.png']);
  const files = await readScenario('_template');
  files.scenario.people[files.scenario.player].faces = { smug: 'art/smug.png' };
  const { errors } = await checkScenario('_template', files);
  assert.ok(errors.some((text) => text.includes('unknown face "smug"')), errors.join('\n'));
});
