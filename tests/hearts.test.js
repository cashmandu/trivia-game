import test from 'node:test';
import assert from 'node:assert/strict';
import { autoplay, freeAnswers, neverWhole, routeThrough, routes, tours } from '../engine/autoplay.js';
import { recordingsOf } from '../engine/beats.js';
import { FEED, SCREEN } from '../engine/config.js';
import { Game } from '../engine/game.js';
import { HEART_BEATS, Hearts } from '../engine/hearts.js';
import { silence } from '../engine/sound.js';
import { Surface } from '../engine/surface.js';
import { drawHearts, isSwollen } from '../interface/hearts.js';
import { fitsChoice, restartLabel } from '../interface/restart.js';
import { checkScenario } from '../tools/check-scenario.js';

const atQuestion = ({ player }) => player.phase === 'question';
const atEnding = ({ player }) => player.phase === 'ending';
const say = (line) => ({ speaker: 'pip', line });
const question = (prefix) => ({ prompt: 'Well?', correct: 'A', options: ['A', 'B'].map((id) => ({ id, label: id, reply: id, next: `${prefix} ${id}` })) });
/** What a wrong answer does: it hurts, and whoever has a heart to spare gets up again. */
const disaster = (from, gotUp) => ({ beats: [say('Oh no.'), { heart: 'lose' }, { spared: gotUp }, say('That was it.')], result: 'failure', explainFrom: from });

/** Three questions in two chapters. The last one is worth all of them. */
const story = (hearts = 3) => ({
  title: 'T', player: 'pip', onFeed: 'pip', people: { pip: { name: 'Pip', color: '#ffffff' } }, hearts, start: 'gate',
  scenes: {
    gate: { room: 'room', spot: 'here', chapter: 'the gate', beats: [say('Well, now.')], question: question('gate'), explanation: 'E' },
    'gate A': { next: 'hall' },
    'gate B': disaster('gate', 'up at the gate'),
    'up at the gate': { beats: [say('Ow.')], next: 'hall' },
    hall: { chapter: 'the hall', beats: [say('And now?')], question: question('hall'), explanation: 'E' },
    'hall A': { beats: [{ heart: 'win' }], next: 'tower' },
    'hall B': disaster('hall', 'up in the hall'),
    'up in the hall': { next: 'tower' },
    tower: { beats: [{ heart: 'all' }, say('This one counts.')], question: question('tower'), explanation: 'E' },
    'tower A': { beats: [say('Done.')], result: 'success', report: ['Done.'] },
    'tower B': { beats: [{ heart: 'lose' }, say('All gone.')], result: 'failure', explainFrom: 'tower' },
  },
});
const rooms = { room: { spots: { here: { at: [0, 0] } }, things: { cart: { size: [1, 1], at: [0, 5] } } } };
const gameWith = (scenario, more) => new Game({ scenario, rooms, ...more });
const left = ({ player }) => player.hearts.left;

test('a wrong answer costs one heart, and the story goes on in the scene for whoever has one to spare', () => {
  const game = gameWith(story());
  const seen = [];
  autoplay(game, ['B'], (now) => atQuestion(now) && now.player.sceneId === 'hall', ({ player }) => seen.at(-1) === player.sceneId || seen.push(player.sceneId));
  assert.equal(left(game), 2);
  assert.deepEqual(seen, ['gate', 'gate B', 'up at the gate', 'hall']);
});

test('the last heart plays the same scene to its end, and explains', () => {
  const game = gameWith(story(1));
  const said = new Set();
  autoplay(game, ['B'], atEnding, ({ player }) => said.add(player.show.subtitle?.line));
  assert.equal(left(game), 0);
  assert.ok(said.has('That was it.'));
  assert.equal(game.player.ending.explanation, 'E');
});

test('the scene for the spared may also come before the blow, with the heart breaking in there', () => {
  const scenario = story(2);
  scenario.scenes['gate B'].beats = [say('Oh no.'), { spared: 'up at the gate' }, { heart: 'lose' }, say('That was it.')];
  scenario.scenes['up at the gate'].beats = [{ heart: 'lose' }, say('Ow.')];
  const game = gameWith(scenario);
  autoplay(game, ['B', 'B'], atEnding);
  assert.equal(game.player.sceneId, 'hall B');
  assert.equal(left(game), 0);
});

test('one question never costs more than one heart', () => {
  const hearts = new Hearts(3);
  hearts.ask();
  assert.equal(hearts.change('lose'), true);
  assert.equal(hearts.toSpare, true);
  assert.equal(hearts.change('lose'), false);
  assert.equal(hearts.left, 2);
  hearts.ask();
  hearts.change('lose');
  assert.equal(hearts.left, 1);
  assert.equal(hearts.toSpare, true); // it has cost what it costs
  hearts.ask();
  assert.equal(hearts.toSpare, false); // and now there is none
});

test('one comes back, but never more than there were', () => {
  const hearts = new Hearts(3);
  assert.equal(hearts.change('win'), false);
  hearts.change('lose');
  assert.equal(hearts.change('win'), true);
  assert.equal(hearts.left, 3);
});

test('all of them are at stake in one question only', () => {
  const hearts = new Hearts(3);
  hearts.change('all');
  hearts.ask();
  assert.equal(hearts.toSpare, false);
  const next = hearts.copy();
  next.ask();
  assert.equal(next.toSpare, true);
  hearts.change('lose');
  assert.equal(hearts.left, 0);
  assert.equal(hearts.changes.length, 3); // each of them breaks
});

test('whoever loses the last one goes back to the beginning of the chapter, with all of them', () => {
  const game = gameWith(story(2));
  autoplay(game, ['B', 'B'], atEnding);
  assert.equal(game.player.ending.chapter, 'the hall');
  game.key('1');
  assert.equal(game.player.sceneId, 'hall');
  assert.equal(left(game), 2);
  autoplay(game, ['B', 'B'], atEnding);
  assert.equal(game.player.sceneId, 'tower B');
  game.key('1');
  assert.equal(game.player.sceneId, 'hall');
  assert.equal(left(game), 2);
});

test('from the beginning there are all of them too, and no chapter but the first', () => {
  const game = gameWith(story(2));
  autoplay(game, ['B', 'B'], atEnding);
  game.key('2');
  game.update(1 / 12);
  assert.equal(left(game), 2);
  assert.equal(game.player.chapter.name, 'the gate');
});

test('without hearts nothing changes: a disaster ends the story, and trying again goes back to the question', () => {
  const scenario = story();
  delete scenario.hearts;
  scenario.scenes['hall B'].beats = [say('That was it.')];
  const game = gameWith(scenario);
  autoplay(game, ['A', 'B'], atEnding);
  assert.equal(game.player.ending.chapter, null);
  game.key('1');
  game.update(1 / 12);
  assert.equal(game.player.show.subtitle.line, 'And now?');
});

test('a heart that breaks or comes back is heard, and one that cannot is not', () => {
  const played = [];
  const game = gameWith(story(), { sound: { ...silence, play: (file) => played.push(file) } });
  autoplay(game, ['A', 'A', 'A'], atEnding);
  assert.deepEqual(played.filter((file) => /heart/.test(file)), []); // none was missing
  autoplay(gameWith(story(), { sound: { ...silence, play: (file) => played.push(file) } }), ['B', 'A', 'B'], atEnding);
  assert.deepEqual(played.filter((file) => /heart/.test(file)), [HEART_BEATS.lose, HEART_BEATS.win, HEART_BEATS.lose]);
  assert.deepEqual(recordingsOf({ heart: 'lose' }), [HEART_BEATS.lose]);
  assert.deepEqual(recordingsOf({ heart: 'all' }), []);
});

test('the routes lose enough hearts to see every disaster to its end, wherever that is possible', () => {
  const ways = routes(story(2));
  assert.deepEqual(ways.get('hall B'), ['B', 'B']);
  assert.deepEqual(ways.get('tower B'), ['A', 'A', 'B']);
  assert.deepEqual(neverWhole(story(2)), ['gate B']);
  assert.deepEqual(neverWhole(story(1)), []);
  assert.deepEqual(neverWhole(story(3)), ['gate B', 'hall B']);
});

test('where too few questions come before a disaster for that, somebody begins with fewer hearts', () => {
  const ways = routes(story(3));
  assert.deepEqual(ways.get('hall B'), [{ left: 2 }, 'B', 'B']);
  assert.deepEqual(ways.get('gate B'), [{ left: 1 }, 'B']);
  assert.deepEqual(ways.get('tower B'), ['A', 'A', 'B']); // all of them are at stake there anyway
  const game = gameWith(story(3));
  autoplay(game, ways.get('hall B'), atEnding);
  assert.equal(game.player.sceneId, 'hall B');
  assert.equal(left(game), 0);
});

test('the tours show every scene and end where nothing more is to come', () => {
  const scenario = story(2);
  const shown = new Set();
  for (const [id, answers] of tours(scenario)) {
    let there = false;
    const onScene = ({ sceneId }) => {
      there ||= sceneId === id;
      shown.add(sceneId);
    };
    autoplay(gameWith(scenario, { onScene }), answers, ({ player }) => there && ['question', 'ending'].includes(player.phase));
  }
  assert.deepEqual([...shown].sort(), Object.keys(scenario.scenes).sort());
  assert.ok(routeThrough(scenario, 'up in the hall').length >= 3);
});

test('the checker finds a wrong answer that costs nothing, a disaster nobody can see and a missing chapter', async () => {
  const problems = async (change) => {
    const scenario = story(2);
    scenario.scenes['gate B'] = { beats: [say('Oh no.'), { heart: 'lose' }], next: 'up at the gate' }; // nobody dies this early
    change(scenario);
    const { errors, todo } = await checkScenario('_template', { scenario, rooms });
    return [...errors, ...todo.filter((text) => /hearts/.test(text))].join('\n');
  };
  assert.equal(await problems(() => {}), '');
  assert.match(await problems(({ scenes }) => scenes['hall B'].beats.splice(1, 1)), /scene "hall": "B" is wrong but takes no heart/);
  assert.match(await problems((scenario) => (scenario.hearts = 3)), /too few questions come before "hall B" to lose the other hearts/);
  assert.match(await problems(({ scenes }) => delete scenes.gate.chapter), /needs a "chapter"/);
  assert.match(await problems((scenario) => delete scenario.hearts), /does not say how many "hearts"/);
  assert.match(await problems((scenario) => (scenario.hearts = 9)), /whole number from 1 to 5/);
  assert.match(await problems(({ scenes }) => (scenes.hall.beats[0] = { heart: 'steal' })), /a heart cannot "steal"/);
  assert.match(await problems(({ scenes }) => (scenes['hall B'].beats[2] = { together: [{ spared: 'up in the hall' }] })), /cannot be inside another beat/);
  assert.match(await problems(({ scenes }) => (scenes.hall.chapter = 'the very long hall upstairs')), /too long for its button/);
});

const colors = { ink: '#0b1020', paper: '#ffffff' };
const drawn = (hearts, time = 0) => {
  const surface = new Surface(SCREEN.width, SCREEN.height);
  drawHearts(surface, 100, 40, { hearts, time, colors });
  return surface.pixels;
};
const filled = (pixels) => pixels.reduce((count, pixel) => count + (pixel !== 0), 0);

test('hearts are drawn as many as there are, and a mission without them shows nothing', () => {
  assert.equal(filled(drawn(new Hearts())), 0);
  const three = drawn(new Hearts(3));
  const two = new Hearts(3);
  two.change('lose');
  two.update(2);
  assert.ok(filled(three) > 0);
  assert.notDeepEqual(drawn(two), three);
  assert.equal(two.changes.length, 0);
});

test('a heart that breaks falls off the feed, and only its outline stays', () => {
  const hearts = new Hearts(3);
  hearts.change('lose');
  hearts.update(1);
  const below = (pixels) => filled(pixels.subarray(SCREEN.width * 60));
  assert.ok(below(drawn(hearts)) > 0);
  hearts.update(0.55);
  assert.equal(below(drawn(hearts)), 0, `nothing is drawn under the feed, which ends at ${FEED.y + FEED.height}`);
});

test('the last one beats, faster while time is running out', () => {
  const beats = (hurried) => Array.from({ length: 120 }, (_, i) => isSwollen(i / 12, hurried)).filter((now, i, all) => now && !all[i - 1]).length;
  assert.ok(beats(true) > beats(false));
  const last = new Hearts(1);
  assert.notDeepEqual(drawn(last, 0), drawn(last, 0.2));
  assert.deepEqual(drawn(new Hearts(3), 0), drawn(new Hearts(3), 0.2));
});

test('the button says which chapter it goes back to', () => {
  assert.equal(restartLabel({ id: 'checkpoint', label: 'Checkpoint' }, 'the hall'), 'Back to the hall');
  assert.equal(restartLabel({ id: 'checkpoint', label: 'Checkpoint' }), 'Checkpoint');
  assert.equal(restartLabel({ id: 'beginning', label: 'Beginning' }, 'the hall'), 'Beginning');
  assert.equal(fitsChoice('Back to the hall'), true);
});
