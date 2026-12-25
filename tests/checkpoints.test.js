import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAMES_PER_SECOND, SCREEN } from '../engine/config.js';
import { Checkpoints, checkpointsOf, lastCheckpoints } from '../engine/checkpoints.js';
import { Game } from '../engine/game.js';
import { autoplay, playItself } from '../engine/autoplay.js';
import { textWidth } from '../engine/font.js';
import { Surface } from '../engine/surface.js';
import { CheckpointMenu, checkpointButtons } from '../interface/checkpoint-menu.js';
import { inside } from '../interface/question-types/multiple-choice.js';
import { themeFor } from '../interface/theme.js';
import { readScenario, scenarioNames } from '../tools/scenario-files.js';

const say = (line) => ({ speaker: 'pip', line });
const ask = (prefix) => ({
  prompt: `${prefix}?`,
  correct: 'A',
  options: ['A', 'B'].map((id) => ({ id, label: id, reply: id, next: `${prefix} ${id}` })),
});
const failure = (explainFrom) => ({ beats: [{ pause: 1 }], result: 'failure', explainFrom });
const scenes = {
  street: { room: 'room', spot: 'here', beats: [say('First.')], next: 'gate' },
  gate: { beats: [say('Hello.'), { pause: 1 }, say('Who goes there?')], question: ask('gate') },
  'gate A': { beats: [say('Come in.')], next: 'yard' },
  'gate B': { beats: [say('Oh dear.')], next: 'pit' },
  pit: failure('gate'),
  yard: { beats: [say('Well?')], question: ask('yard') },
  'yard A': { beats: [say('Yes.')], result: 'success' },
  'yard B': failure('yard'),
};
const people = { pip: { name: 'Pip', color: '#ffffff' } };
const rooms = { room: { spots: { here: { at: [0, 0] } }, things: {} } };
const made = (changes = {}) => ({ scenario: { title: 'T', player: 'pip', onFeed: 'pip', people, start: 'street', scenes: { ...scenes, ...changes } }, rooms });
const ids = (scenario) => checkpointsOf(scenario).map(({ id }) => id);
const everything = (loaded) => {
  const checkpoints = new Checkpoints(loaded);
  checkpoints.work(Infinity);
  return checkpoints;
};

test('there is a checkpoint at each scene of the right way through, and at the last words before each question', () => {
  // The scene "yard" begins with its last words, so it is the same place as its question.
  assert.deepEqual(ids(made().scenario), ['scene street', 'scene gate', 'question gate', 'scene gate A', 'question yard', 'scene yard A']);
});

test('checkpoints follow when scenes move, and end where the story does', () => {
  const detour = { street: { ...scenes.street, next: 'alley' }, alley: { beats: [say('Dark here.')], next: 'gate' } };
  assert.deepEqual(ids(made(detour).scenario).slice(0, 3), ['scene street', 'scene alley', 'scene gate']);
  assert.deepEqual(ids(made({ 'gate A': { beats: [], result: 'unfinished' } }).scenario).at(-1), 'scene gate A');
  assert.deepEqual(ids(made({ 'gate A': { beats: [], next: 'street' } }).scenario).at(-1), 'scene gate A');
});

test('a mission with a mistake in it still has the checkpoints before that', () => {
  assert.deepEqual(checkpointsOf({ title: 'Nothing else' }), []);
  assert.deepEqual(ids(made({ gate: { question: { prompt: 'No options' } } }).scenario), ['scene street', 'scene gate', 'question gate']);
  const { failed, reached } = everything(made({ yard: { beats: [{ move: 'fall', thing: 'nobody', onto: 'camera' }, say('Well?')], question: ask('yard') } }));
  assert.match(failed.message, /nobody/);
  assert.deepEqual([...reached.keys()], ['scene street', 'scene gate', 'question gate', 'scene gate A', 'scene yard']);
});

test('what comes of a wrong answer belongs to its question', () => {
  const { scenario } = made();
  const last = lastCheckpoints(scenario, checkpointsOf(scenario));
  assert.equal(last.get('gate'), 'scene gate');
  assert.equal(last.get('pit'), 'question gate');
  assert.equal(last.get('yard'), 'question yard');
  const game = new Game(made());
  const checkpoints = new Checkpoints(made());
  assert.equal(checkpoints.before(game.player), 'scene street');
  autoplay(game, [], ({ player }) => player.phase === 'question');
  assert.equal(checkpoints.before(game.player), 'question gate');
});

test('a wrong answer after starting from a checkpoint goes back to the last words before that question', () => {
  const { reached } = everything(made());
  const game = new Game(made());
  game.startFrom(reached.get('scene gate A'));
  autoplay(game, ['B'], ({ player }) => player.phase === 'ending');
  game.key('1');
  assert.equal(game.player.show.subtitle.line, 'Well?');
});

for (const name of [...scenarioNames(), '_template']) {
  test(`${name}: from every checkpoint the story goes on just as if one had played up to it`, () => {
    const loaded = { ...readScenario(name), pick: () => 0 };
    const { list, reached, failed } = everything(loaded);
    assert.equal(failed, null);
    let [next, there] = [null, null];
    const arrive = (id, snapshot) => id === next && (there ??= snapshot());
    const game = new Game({ ...loaded, onScene: (player) => arrive(`scene ${player.sceneId}`, () => player.snapshot(0)) });
    list.slice(0, -1).forEach(({ id, scene, kind }, i) => {
      game.startFrom(reached.get(id));
      [next, there] = [list[i + 1].id, null];
      const play = playItself(game, kind === 'question' ? [loaded.scenario.scenes[scene].question.correct] : []);
      for (let frame = 0; !there && frame < 120 * FRAMES_PER_SECOND; frame++) {
        play();
        if (game.player.phase === 'question') arrive(`question ${game.player.sceneId}`, () => game.player.checkpoint);
      }
      assert.deepEqual(there, reached.get(next), `from ${id} to ${next}`);
    });
  });

  test(`${name}: every checkpoint has a button in the menu, and no right answer shows`, () => {
    const { scenario } = readScenario(name);
    const buttons = checkpointButtons(checkpointsOf(scenario));
    buttons.forEach((one, i) => {
      assert.ok(one.x >= 5 && one.x + one.width <= SCREEN.width - 5 && one.y + one.height <= 240, `${one.label} is off the menu`);
      assert.ok(textWidth(one.label) < one.width, `${one.label} is too long`);
      for (const other of buttons.slice(i + 1)) assert.ok(other.y >= one.y + one.height || other.x >= one.x + one.width, `${one.label} and ${other.label}`);
      if (one.checkpoint.kind === 'answer') assert.equal(one.label, 'Right answer');
    });
  });
}

const menuOf = (more) => new CheckpointMenu({ title: 'T', checkpoints: checkpointsOf(made().scenario), leave: 'Back', leaving: 'Back', ...more });

test('the menu gives the checkpoint that was clicked, or leaves', () => {
  const menu = menuOf();
  for (const button of menu.buttons) {
    const middle = { x: button.x + button.width / 2, y: button.y + button.height / 2 };
    assert.equal(menu.point(middle), true);
    assert.equal(menu.chosen, button);
    assert.deepEqual(menu.click(middle), button.checkpoint ? { checkpoint: button.checkpoint } : { leave: true });
  }
  assert.equal(menu.click({ x: 1, y: 1 }), undefined);
  assert.equal(menu.point(null), false);
});

test('the menu works from the keyboard, and goes to where the player is first', () => {
  const menu = menuOf({ here: 'question gate' });
  assert.deepEqual(menu.key('Enter'), { leave: true });
  assert.deepEqual(menu.key('Escape'), { leave: true });
  menu.key('ArrowDown');
  assert.equal(menu.key('Enter').checkpoint.id, 'question gate');
  menu.key('ArrowRight');
  assert.equal(menu.key('Enter').checkpoint.id, 'scene gate A');
  menu.key('ArrowUp');
  assert.equal(menu.key(' ').checkpoint.id, 'scene gate');
  for (let i = 0; i < 9; i++) menu.key('ArrowUp');
  assert.deepEqual(menu.key('Enter'), { leave: true });
});

test('the menu has room for a long mission, and shows what is chosen', () => {
  const long = { start: 'q0', scenes: { end: {} } };
  for (let i = 0; i < 15; i++) {
    const [a, b, c] = ['somewhere', 'somewhere else', 'further on'].map((words) => `${words} ${i}`);
    long.scenes[`q${i}`] = { beats: [say('And?')], question: { ...ask('x'), options: [{ id: 'A', label: 'A', reply: 'A', next: a }] } };
    Object.assign(long.scenes, { [a]: { next: b }, [b]: { next: c }, [c]: { next: `q${i + 1}` } });
  }
  const buttons = checkpointButtons(checkpointsOf(long));
  assert.equal(buttons.length, 61);
  assert.ok(Math.max(...buttons.map(({ y, height }) => y + height)) <= 240);
  const menu = menuOf();
  const draw = () => menu.draw(new Surface(SCREEN.width, SCREEN.height), { colors: themeFor({}) }).pixels;
  const before = draw();
  menu.key('ArrowDown');
  assert.notDeepEqual(draw(), before);
  assert.ok(inside({ x: menu.chosen.x, y: menu.chosen.y }, menu.chosen));
});
