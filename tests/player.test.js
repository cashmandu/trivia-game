import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../engine/game.js';
import { silence } from '../engine/sound.js';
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

test('an early phone pickup is remembered and the chat behind it goes on', () => {
  const game = new Game(readScenario('gala'));
  autoplay(game, ['B', 'D', 'A'], ({ desk }) => desk.item('phone').state === 'ringing');
  game.desk.use(game.desk.item('phone'));
  assert.equal(game.player.show.subtitle, null);
  autoplay(game, [], ({ player }) => player.show.subtitle?.speaker === 'informant');
  assert.ok(game.player.show.behind);
});

test('people chat on in the background until something else is over', () => {
  const files = readScenario('_moves');
  const heard = [];
  const sound = { ...silence, play: (name, volume) => heard.push([name, volume]), stop: (name) => heard.push([name, 'stop']) };
  const say = (speaker, line, more) => ({ speaker, line, ...more });
  const long = 'on and on and on and on and on and on and on and on and on and on';
  files.scenario.scenes.act.beats = [
    { background: [say('runner', 'Hello.'), say('runner', long, { voice: 'chat.mp3' })], until: [{ pause: 1 }, say('guide', 'Go.'), say('guide', 'Now.')] },
    { pause: 1 },
  ];
  const game = new Game({ ...files, sound });
  game.player.goTo('act');
  run(game, 0.5);
  assert.deepEqual([game.player.show.behind.line, game.player.show.subtitle], ['Hello.', null]);
  run(game, 1.5);
  assert.deepEqual([game.player.show.behind.line, game.player.show.subtitle.line], [long, 'Go.']);
  assert.ok(game.stage.thing('runner').talking);
  run(game, 2);
  assert.equal(game.player.show.behind, null);
  assert.ok(!game.stage.thing('runner').talking);
  assert.ok(heard[0][1] < 1, 'quieter than a line of its own');
  assert.deepEqual(heard[1], ['chat.mp3', 'stop']);
});

test('people who chat again and again never fall silent', () => {
  for (const again of [true, false]) {
    const files = readScenario('_moves');
    files.scenario.scenes.act.beats = [{ background: [{ speaker: 'runner', line: 'Hello.' }], until: [{ pause: 6 }], again }, { pause: 1 }];
    const game = new Game(files);
    game.player.goTo('act');
    run(game, 5.5);
    assert.equal(game.player.show.behind?.line, again ? 'Hello.' : undefined);
  }
});

test('what goes on while a timer runs goes on during the reply, and then it is over', () => {
  const files = readScenario('_template');
  const { gate, inside } = files.scenario.scenes;
  gate.question.timer.waiting = [{ move: 'open', thing: 'portcullis', amount: 0.5, evenly: true, seconds: 20 }];
  gate.question.options[1].reply = 'Eight. I counted them twice, and then once more.';
  inside.beats.unshift({ pause: 2 });
  const game = new Game(files);
  autoplay(game, [], atQuestion);
  const door = game.stage.thing('portcullis');
  run(game, 2);
  assert.ok(Math.abs(door.open - 0.05) < 1e-6);
  game.player.answer('B');
  run(game, 1);
  assert.ok(Math.abs(door.open - 0.075) < 1e-6, 'no jump, no stop');
  autoplay(game, [], ({ player }) => player.phase !== 'reply');
  const { open } = game.stage.thing('portcullis');
  run(game, 1);
  assert.equal(game.stage.thing('portcullis').open, open);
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
