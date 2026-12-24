import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../engine/game.js';
import { TIMEOUT, autoplay, routes } from '../engine/autoplay.js';
import { readScenario } from '../tools/scenario-files.js';

const template = () => new Game(readScenario('_template'));
const atQuestion = ({ player }) => player.phase === 'question';
const atEnding = ({ player }) => player.phase === 'ending';
const run = (game, seconds) => {
  for (let i = 0; i < seconds * 12; i++) game.update(1 / 12);
};

test('the right answer reaches the good ending with nothing to explain', () => {
  const game = template();
  autoplay(game, ['B'], atEnding);
  assert.equal(game.player.ending.result, 'success');
  assert.equal(game.player.ending.explanation, undefined);
});

test('a wrong answer plays its disaster, then explains', () => {
  const game = template();
  const seen = new Set();
  autoplay(game, ['A'], atEnding, () => seen.add(game.player.sceneId));
  assert.ok(seen.has('portcullis'));
  assert.equal(game.player.ending.correct, 'Eight');
  assert.match(game.player.ending.explanation, /counts them/);
});

test('running out of time has its own ending', () => {
  const game = template();
  autoplay(game, [TIMEOUT], atEnding);
  assert.equal(game.player.sceneId, 'shield');
});

test('the timer starts full after the last word and counts seconds', () => {
  const game = template();
  autoplay(game, [], atQuestion);
  assert.equal(game.player.timeLeft, 8);
  run(game, 3);
  assert.ok(Math.abs(game.player.timeLeft - 5) < 0.01);
});

test('only the first answer counts', () => {
  const game = template();
  autoplay(game, [], atQuestion);
  game.player.answer('B');
  game.player.answer('A');
  autoplay(game, [], atEnding);
  assert.equal(game.player.ending.result, 'success');
});

test('an untimed question freezes the room', () => {
  const game = new Game(readScenario('gala'));
  autoplay(game, [], atQuestion);
  const before = game.stage.time;
  run(game, 5);
  assert.equal(game.stage.time, before);
  assert.equal(game.player.phase, 'question');
});

test('an early phone pickup is remembered and the walk still finishes', () => {
  const game = new Game(readScenario('gala'));
  autoplay(game, ['B', 'D'], ({ desk }) => desk.item('phone').state === 'ringing');
  game.desk.use(game.desk.item('phone'));
  assert.equal(game.player.show.subtitle, null);
  autoplay(game, [], ({ player }) => player.show.subtitle?.speaker === 'informant');
  const [x, , z] = game.stage.camera.at;
  const [toX, , toZ] = game.stage.place('loop');
  assert.ok(Math.hypot(x - toX, z - toZ) < 0.001);
});

test('going again starts from the briefing with a clean room and desk', () => {
  const game = template();
  autoplay(game, ['A'], atEnding);
  game.key('2'); // restart from the beginning
  assert.equal(game.player.sceneId, 'briefing');
  assert.equal(game.stage.lens.blood, 0);
  assert.equal(game.desk.happened.size, 0);
});

test('routes finds every scene', () => {
  const { scenario } = readScenario('gala');
  assert.deepEqual([...routes(scenario).keys()].sort(), Object.keys(scenario.scenes).sort());
});

test('what a scene sets up at once is there in its very first picture', () => {
  const files = readScenario('_template');
  files.scenario.scenes.gate.beats.unshift({ move: 'cover', with: 'dark', seconds: 0 });
  const game = new Game(files);
  autoplay(game, [], ({ player }) => player.sceneId === 'gate');
  assert.equal(game.player.stage.lens.dark, 1);
});
