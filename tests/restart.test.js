import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../engine/game.js';
import { TIMEOUT, autoplay } from '../engine/autoplay.js';
import { silence } from '../engine/sound.js';
import { readScenario } from '../tools/scenario-files.js';

const atQuestion = ({ player }) => player.phase === 'question';
const atEnding = ({ player }) => player.phase === 'ending';
const template = () => new Game(readScenario('_template'));
const picture = (game) => game.feed().pixels.join();

/** A game made of these scenes, in a room with one thing in it. */
function gameWith(scenes, { sound, items } = {}) {
  const people = { pip: { name: 'Pip', color: '#ffffff' } };
  const scenario = { title: 'T', player: 'pip', onFeed: 'pip', people, desk: { items }, start: 'one', scenes };
  const rooms = { room: { spots: { here: { at: [0, 0] } }, things: { cart: { size: [1, 1], at: [0, 5] } } } };
  return new Game({ scenario, rooms, sound });
}
const say = (line) => ({ speaker: 'pip', line });
const ask = (prefix) => ({
  prompt: 'Well?',
  correct: 'A',
  options: ['A', 'B'].map((id) => ({ id, label: id, reply: id, next: `${prefix} ${id}` })),
});
const failure = (explainFrom) => ({ beats: [{ move: 'cover', with: 'dark' }], result: 'failure', explainFrom });

test('the checkpoint is the last line before the question, with the room and desk as they were', () => {
  const game = template();
  autoplay(game, [], ({ player }) => player.show.subtitle?.line === 'Password. Be quick.');
  game.update(1 / 12); // the player breathes, so the same moment has to be compared
  const [before, happened] = [picture(game), [...game.desk.happened]];
  autoplay(game, ['A'], atEnding);
  game.key('1');
  assert.equal(game.player.sceneId, 'gate');
  game.update(1 / 12);
  assert.equal(game.player.show.subtitle.line, 'Password. Be quick.');
  assert.equal(picture(game), before);
  assert.deepEqual([...game.desk.happened], happened);
});

test('the timer is full again, and the right answer then wins', () => {
  const game = template();
  autoplay(game, [TIMEOUT], atEnding);
  game.key('1');
  autoplay(game, [], atQuestion);
  assert.equal(game.player.timeLeft, 8);
  autoplay(game, ['B'], atEnding);
  assert.equal(game.player.ending.result, 'success');
});

test('the checkpoint works any number of times', () => {
  const game = template();
  const views = [];
  for (const wrong of ['A', TIMEOUT, 'A']) {
    autoplay(game, [wrong], atEnding);
    game.key('1');
    game.update(1 / 12);
    views.push(picture(game));
  }
  assert.equal(new Set(views).size, 1);
});

test('after a wrong answer only the two buttons or their keys restart', () => {
  const game = template();
  autoplay(game, ['A'], atEnding);
  game.click({ x: 10, y: 10 });
  game.key('Enter');
  assert.equal(game.player.phase, 'ending');
  game.pointer = { x: 10, y: 10 };
  assert.equal(game.pointing, false);
  game.pointer = { x: 160, y: 252 };
  assert.equal(game.pointing, true);
  game.click(game.pointer);
  assert.equal(game.player.sceneId, 'gate');
  autoplay(game, ['A'], atEnding);
  game.click({ x: 320, y: 252 });
  assert.equal(game.player.sceneId, 'briefing');
});

test('a later question has its own checkpoint, even when the line is in an earlier scene', () => {
  const game = gameWith({
    one: { room: 'room', spot: 'here', beats: [say('First.')], question: ask('one') },
    'one A': { beats: [say('Not this.'), { together: [say('Second.'), { pause: 1 }] }, { pause: 1 }], next: 'two' },
    'one B': failure('one'),
    two: { beats: [{ pause: 1 }], question: ask('two') },
    'two A': { result: 'success' },
    'two B': failure('two'),
  });
  autoplay(game, ['A', 'B'], atEnding);
  game.key('1');
  game.update(1 / 12);
  assert.equal(game.player.sceneId, 'one A');
  assert.equal(game.player.show.subtitle.line, 'Second.');
  autoplay(game, ['A'], atEnding);
  assert.equal(game.player.ending.result, 'success');
});

test('with nothing said since the last question, the checkpoint is the question', () => {
  const game = gameWith({
    one: { room: 'room', spot: 'here', beats: [say('First.')], question: ask('one') },
    'one A': { question: ask('two') },
    'one B': failure('one'),
    'two A': { result: 'success' },
    'two B': failure('one A'),
  });
  autoplay(game, ['A', 'B'], atEnding);
  game.key('1');
  game.update(1 / 12);
  assert.equal(game.player.sceneId, 'one A');
  assert.equal(game.player.phase, 'question');
});

test('a ride and a ringing phone carry on from the checkpoint', () => {
  const played = [];
  const sound = { ...silence, play: (name) => played.push(name) };
  const items = { phone: { kind: 'phone', side: 'left' } };
  const beats = [{ move: 'carry', by: 'cart' }, { desk: 'ring', item: 'phone' }, say('Off we go.')];
  const game = gameWith(
    { one: { room: 'room', spot: 'here', beats, question: ask('one') }, 'one A': { result: 'success' }, 'one B': failure('one') },
    { sound, items },
  );
  autoplay(game, ['B'], atEnding);
  game.key('1');
  const ring = 'shared/sounds/phone-ring.mp3';
  assert.deepEqual(played.filter((name) => name === ring), [ring, ring]);
  const cart = game.stage.thing('cart');
  assert.equal(game.stage.camera.carried.by, cart);
  cart.at = [2, 0, 5];
  game.stage.settle();
  assert.equal(game.stage.camera.at[0], 2);
});
