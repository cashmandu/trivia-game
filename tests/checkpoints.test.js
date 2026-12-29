import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAMES_PER_SECOND, SCREEN } from '../engine/config.js';
import { Checkpoints, checkpointsOf, lastCheckpoints, mistakesOf } from '../engine/checkpoints.js';
import { Game } from '../engine/game.js';
import { autoplay, playItself } from '../engine/autoplay.js';
import { textWidth, wrapText } from '../engine/font.js';
import { Surface } from '../engine/surface.js';
import { CheckpointMenu, checkpointButtons, menuFor, questionsWith } from '../interface/checkpoint-menu.js';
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

/** The same story with hearts: whoever has one to spare gets up again, but in the yard all of them are at stake. */
const withHearts = () => {
  const loaded = made({
    pit: { beats: [{ heart: 'lose' }, { pause: 0.5 }, { spared: 'up again' }, { pause: 1 }], result: 'failure', explainFrom: 'gate' },
    'up again': { beats: [say('Ow.')], next: 'yard' },
    yard: { beats: [{ heart: 'all' }, say('Well?')], question: { ...ask('yard'), timer: { seconds: 5, next: 'too late' } } },
    'yard B': { beats: [{ heart: 'lose' }], result: 'failure', explainFrom: 'yard' },
    'too late': { beats: [{ pause: 0.5 }, { heart: 'lose' }], result: 'failure', explainFrom: 'yard' },
  });
  Object.assign(loaded.scenario, { hearts: 3 });
  loaded.scenario.scenes.street.chapter = 'the street';
  return loaded;
};
const over = ({ player }) => player.phase === 'ending';

test('every wrong answer is listed with what comes of it, and no right one', () => {
  const list = (loaded) => mistakesOf(loaded.scenario).map(({ id, part, label, next, fates }) => [id, part, label, next, fates.map(({ dies }) => dies)]);
  assert.deepEqual(list(made()), [
    ['mistake gate B', 1, 'B', 'gate B', [true]],
    ['mistake yard B', 2, 'B', 'yard B', [true]],
  ]);
  assert.deepEqual(list(withHearts()), [
    ['mistake gate B', 1, 'B', 'gate B', [true, false, false]],
    ['mistake yard B', 2, 'B', 'yard B', [true, true, true]],
    ['mistake yard too late', 2, null, 'too late', [true, true, true]],
  ]);
  assert.deepEqual(mistakesOf(made({ gate: { question: { prompt: 'No options' } } }).scenario), []);
  assert.deepEqual(mistakesOf({ title: 'Nothing else' }), []);
});

test('a disaster begins at once, with as many hearts as were picked', () => {
  const checkpoints = everything(withHearts());
  const game = new Game(withHearts());
  const seen = (id, hearts, until) => {
    const scenesSeen = new Set();
    game.startFrom(checkpoints.at(id), hearts);
    assert.equal(game.player.hearts.left, hearts);
    autoplay(game, [], until, ({ player }) => scenesSeen.add(player.sceneId));
    return [...scenesSeen];
  };
  assert.deepEqual(seen('mistake gate B', 1, over), ['gate B', 'pit']);
  assert.deepEqual(seen('mistake gate B', 3, ({ player }) => player.phase === 'question'), ['gate B', 'pit', 'up again', 'yard']);
  assert.equal(game.player.hearts.left, 2);
  assert.deepEqual(seen('mistake yard too late', 3, over), ['too late']);
  game.key('1');
  assert.equal(game.player.sceneId, 'street');
  assert.equal(game.player.hearts.left, 3);
});

test('without hearts, trying again after a disaster from the menu goes back to its question', () => {
  const game = new Game(made());
  game.startFrom(everything(made()).at('mistake yard B'), 0);
  autoplay(game, [], over);
  game.key('1');
  assert.equal(game.player.show.subtitle.line, 'Well?');
});

test('a checkpoint is not known before the game has got there, nor what comes of its question', () => {
  const checkpoints = new Checkpoints(made());
  assert.equal(checkpoints.at('scene yard A'), undefined);
  assert.equal(checkpoints.at('mistake yard B'), undefined);
  checkpoints.work(Infinity);
  assert.equal(checkpoints.at('mistake yard B').sceneId, 'yard B');
  assert.equal(checkpoints.at('scene yard A').sceneId, 'yard A');
  const broken = everything(made({ yard: { beats: [{ move: 'fall', thing: 'nobody', onto: 'camera' }, say('Well?')], question: ask('yard') } }));
  assert.equal(broken.at('mistake gate B').sceneId, 'gate B');
  assert.throws(() => broken.at('mistake yard B'), /nobody/);
});

for (const name of [...scenarioNames(), '_template']) {
  test(`${name}: every wrong answer plays from the menu, and ends as the menu says`, () => {
    const loaded = { ...readScenario(name), pick: () => 0 };
    const checkpoints = everything(loaded);
    const game = new Game(loaded);
    assert.ok(checkpoints.mistakes.length > 0);
    for (const { id, next, fates } of checkpoints.mistakes) {
      const there = checkpoints.at(id);
      assert.equal(there.sceneId, next);
      const [{ dies, fewest }] = fates; // with the last heart
      game.startFrom(there, 1);
      let least = game.player.hearts.left;
      autoplay(game, [], ({ player }) => player.phase === 'question' || over({ player }), ({ player }) => (least = Math.min(least, player.hearts.left)));
      assert.equal(over(game) && game.player.ending.result === 'failure', dies, id);
      assert.equal(least, fewest, id);
    }
  });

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
    for (const mistakes of [false, true]) {
      const { buttons } = new CheckpointMenu({ ...menuFor(scenario), title: 'T', leave: 'Carry on', leaving: 'Go on', settings: { mistakes } });
      buttons.forEach((one, i) => {
        const { label = `${one.count} hearts`, checkpoint } = one;
        assert.ok(one.x >= 5 && one.x + one.width <= SCREEN.width - 5 && one.y + one.height <= 240, `${label} is off the menu`);
        if (one.label) assert.ok(textWidth(label) < one.width, `${label} is too long`);
        assert.ok(wrapText(one.about, SCREEN.width - 24).length <= 2, `there is no room for "${one.about}"`);
        for (const other of buttons.slice(i + 1)) assert.ok(other.y >= one.y + one.height || other.x >= one.x + one.width, `${label} and ${other.label}`);
        if (checkpoint?.kind === 'answer') assert.equal(label, 'Right answer');
      });
      assert.equal(buttons.filter(({ checkpoint }) => checkpoint?.kind === 'mistake').length, mistakes ? mistakesOf(scenario).length : 0);
    }
  });
}

const menuOf = (more) => new CheckpointMenu({ title: 'T', checkpoints: checkpointsOf(made().scenario), leave: 'Back', leaving: 'Back', ...more });

test('the menu gives the checkpoint that was clicked, or leaves', () => {
  const menu = menuOf();
  for (const button of menu.buttons) {
    const middle = { x: button.x + button.width / 2, y: button.y + button.height / 2 };
    assert.equal(menu.point(middle), true);
    assert.equal(menu.chosen, button);
    assert.deepEqual(menu.click(middle), button.checkpoint ? { checkpoint: button.checkpoint, hearts: 0 } : { leave: true });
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

const heartMenu = (settings = {}) => new CheckpointMenu({ ...menuFor(withHearts().scenario), title: 'T', leave: 'Back', leaving: 'Back', settings });
const press = (menu, wanted) => menu.click(menu.buttons.find(({ label, count }) => label === wanted || count === wanted));

test('the menu has a page of deaths, which start with one heart, and one of scenes, which start with all', () => {
  const menu = heartMenu();
  assert.equal(press(menu, 'Yard A'), undefined); // no such button: a right answer has no name
  assert.equal(press(menu, 'From the beginning').hearts, 3);
  assert.equal(press(menu, 'Deaths'), undefined);
  assert.equal(menu.chosen.label, 'Deaths');
  const labels = menu.buttons.filter(({ checkpoint }) => checkpoint).map(({ label }) => label);
  assert.deepEqual(labels, ['gate?', 'Gate B', 'yard?', 'Yard B', 'Too late']);
  const { checkpoint, hearts } = press(menu, 'Gate B');
  assert.deepEqual([checkpoint.id, hearts], ['mistake gate B', 1]);
  press(menu, 'Scenes');
  assert.equal(press(menu, 'From the beginning').hearts, 3);
});

test('as many hearts as the player picks count on both pages, and in the next menu too', () => {
  const settings = {};
  const menu = heartMenu(settings);
  press(menu, 1);
  assert.equal(press(menu, 'From the beginning').hearts, 1);
  press(menu, 3);
  press(menu, 'Deaths');
  const next = heartMenu(settings);
  assert.equal(press(next, 'Gate B').hearts, 3);
});

test('the menu tells who dies with that many hearts, and who gets away', () => {
  const menu = heartMenu({ mistakes: true });
  const about = (label) => menu.buttons.find((one) => one.label === label);
  assert.match(about('Gate B').about, /^Pip dies\. The answer “B” to question 1/);
  assert.match(about('Too late').about, /^Pip dies\. No answer in time to question 2/);
  assert.equal(about('Gate B').deadly, true);
  press(menu, 3);
  assert.match(about('Gate B').about, /^Pip gets away and loses a heart\./);
  assert.equal(about('Gate B').deadly, false);
  assert.equal(about('Yard B').deadly, true); // all of them are at stake there
  const early = withHearts().scenario;
  early.scenes.pit = { beats: [{ heart: 'lose' }], next: 'yard' };
  const [mistake] = mistakesOf(early);
  assert.deepEqual(mistake.fates[0], { dies: false, fewest: 0 });
});

test('the pages and the hearts work from the keyboard, and a mission without them has none', () => {
  const menu = heartMenu();
  for (let i = 0; i < 3; i++) menu.key('ArrowLeft');
  assert.equal(menu.key('Enter'), undefined);
  assert.equal(menu.onMistakes, true);
  menu.key('ArrowDown');
  assert.equal(menu.key('Enter').checkpoint.id, 'question gate');
  assert.equal(menuOf().buttons.filter(({ checkpoint }) => !checkpoint).length, 1);
  assert.deepEqual(questionsWith([], checkpointsOf(made().scenario)).map(({ id }) => id), ['question gate', 'question yard']);
});
