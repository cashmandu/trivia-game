import test from 'node:test';
import assert from 'node:assert/strict';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario, scenarioNames } from '../tools/scenario-files.js';

/** Break a copy of the template and return what the checker says. */
async function errorsAfter(change) {
  const files = structuredClone(readScenario('_template'));
  change(files.scenario, files.rooms);
  return (await checkScenario('_template', files)).errors.join('\n');
}

for (const name of scenarioNames({ hidden: true })) {
  test(`${name} has no errors`, async () => {
    assert.deepEqual((await checkScenario(name, readScenario(name))).errors, []);
  });
}

const mistakes = {
  'an answer that leads nowhere': [
    ({ scenes }) => (scenes.gate.question.options[0].next = 'dragon'),
    /leads to "dragon", which does not exist/,
  ],
  'a scene nothing leads to': [({ scenes }) => (scenes.lost = { beats: [], result: 'success' }), /"lost": nothing leads here/],
  'a correct answer that is not an option': [({ scenes }) => (scenes.gate.question.correct = 'Z'), /"correct" is "Z"/],
  'two options sharing one disaster': [
    ({ scenes }) => (scenes.gate.question.options[1].next = 'portcullis'),
    /sends two options to the same scene/,
  ],
  'an unknown move': [({ scenes }) => (scenes.shield.beats[1].move = 'fling'), /no move "fling"/],
  'a misspelled setting': [({ scenes }) => (scenes.shield.beats[1].turnz = 2), /has no setting "turnz"/],
  'a move on a missing thing': [({ scenes }) => (scenes.shield.beats[1].thing = 'spoon'), /no thing "spoon"/],
  'a speaker nobody introduced': [({ scenes }) => (scenes.shield.beats[0].speaker = 'bob'), /"bob" speaks/],
  'an action written as prose': [({ scenes }) => scenes.shield.beats.push({ action: 'A piano drops.' }), /does not understand/],
  'waiting for a letter that never arrives': [
    ({ scenes }) => scenes.gate.beats.splice(1, 1),
    /got stuck in "gate"/,
  ],
  'a missing punchline': [({ scenes }) => delete scenes.gate.explanation, /needs an "explanation"/],
  'a letter the font cannot draw': [({ scenes }) => (scenes.shield.beats[0].line = 'Catch ☃'), /no "☃"/],
  'missing art': [(_, rooms) => (rooms.gatehouse.things.knight.art = 'art/knight.png'), /knight.png does not exist/],
};

for (const [name, [change, expected]] of Object.entries(mistakes)) {
  test(`the checker catches ${name}`, async () => assert.match(await errorsAfter(change), expected));
}
