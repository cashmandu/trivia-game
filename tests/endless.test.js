import test from 'node:test';
import assert from 'node:assert/strict';
import { autoplay } from '../engine/autoplay.js';
import { problemsWithEndless } from '../engine/endless.js';
import { Game } from '../engine/game.js';
import { silence } from '../engine/sound.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

// A street of six blocks of 20 metres that goes north, with a house in each.
const EVERY = 20;
const room = {
  ambient: '#404040',
  endless: { from: [0, 0], to: [0, 120], every: EVERY },
  spots: { here: { at: [0, -50] }, inside: { at: [2, 10], look: [2, 1.6, 40] } },
  things: {
    van: { shape: 'box', size: [2, 2, 4], at: [2, 10], facing: 'north' },
    'steering wheel': { shape: 'box', size: [0.4, 0.4, 0.1], on: 'van', part: 'steering wheel', at: [0.4, 1, -0.6] },
    'front wheel': { shape: 'box', size: [0.8, 0.8, 0.2], on: 'van', part: 'front wheel', at: [0.9, 0, -1.4], facing: 'east' },
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`house ${i}`, { shape: 'box', size: [4, 8, 8], at: [8, 10 + i * EVERY], passes: true }])),
    tower: { shape: 'box', size: [4, 30, 4], at: [-30, 200] },
  },
};
const driving = (more, things) => {
  const stage = new Stage({ room: structuredClone({ ...room, things: { ...room.things, ...things } }) });
  stage.enter('room');
  stage.standAt('here');
  const move = moves.cruise;
  move.start(stage, withDefaults(move, { thing: 'van', speed: 72, ahead: 60, ...more })); // 20 metres a second
  return stage;
};
const north = (stage, name) => stage.thing(name).at[2];
const houses = (stage) => [0, 1, 2, 3, 4, 5].map((i) => north(stage, `house ${i}`));

test('whoever cruises goes on at the same speed, and never gets to the end of the endless part', () => {
  const stage = driving();
  let was = north(stage, 'van');
  for (let i = 0; i < 12 * 60; i++) {
    stage.update(1 / 12);
    const now = north(stage, 'van');
    const went = now - was;
    assert.ok(Math.abs(went - 20 / 12) < 1e-6 || Math.abs(went + EVERY - 20 / 12) < 1e-6, `went ${went}`);
    assert.ok(120 - now >= 60 - 20 / 12, 'there is always enough of the street ahead');
    was = now;
  }
});

test('what passes goes back along with them, so nothing that can be seen has changed', () => {
  const stage = driving();
  const ahead = () => houses(stage).map((at) => at - north(stage, 'van')).filter((far) => far > 0 && far < 50).sort((a, b) => a - b);
  let was = ahead();
  for (let i = 0; i < 12 * 20; i++) {
    stage.update(1 / 12);
    const now = ahead();
    // Each is a little nearer than before, apart from the ones that come into sight or are behind us now.
    const expected = was.map((far) => far - 20 / 12).filter((far) => far > 0);
    expected.forEach((far, n) => assert.ok(Math.abs(far - now[n]) < 1e-6));
    was = now;
  }
  assert.equal(new Set(houses(stage).map((at) => Math.round(at))).size, 6, 'no two houses ever stand in the same place');
  assert.equal(north(stage, 'tower'), 200, 'and what does not pass stays where it is');
});

test('the houses do not repeat with every block: another one comes each time', () => {
  const stage = driving();
  const next = () => [0, 1, 2, 3, 4, 5].reduce((best, i) => (north(stage, `house ${i}`) > north(stage, 'van') && (best === null || north(stage, `house ${i}`) < north(stage, `house ${best}`)) ? i : best), null);
  const seen = new Set();
  for (let i = 0; i < 12 * 6; i++) {
    stage.update(1 / 12);
    seen.add(next());
  }
  assert.equal(seen.size, 6);
});

test('a drive takes over from there, and without "ahead" somebody just drives off', () => {
  const stage = driving();
  for (let i = 0; i < 30; i++) stage.update(1 / 12);
  const from = north(stage, 'van');
  const drive = withDefaults(moves.drive, { thing: 'van', to: [2, 110], rollingIn: true, speed: 72 });
  const step = moves.drive.start(stage, { ...drive, seconds: moves.drive.pace(stage, drive) });
  step(0);
  assert.ok(Math.abs(north(stage, 'van') - from) < 0.01);
  stage.update(1 / 12);
  assert.ok(Math.abs(north(stage, 'van') - from) < 0.01, 'it no longer goes on by itself');
  step(1);
  assert.ok(Math.abs(north(stage, 'van') - 110) < 0.01);

  const off = driving({ ahead: undefined });
  for (let i = 0; i < 12 * 10; i++) off.update(1 / 12);
  assert.ok(Math.abs(north(off, 'van') - 210) < 0.01);
});

test('the wheels of whoever cruises roll, and the steering wheel is never quite still', () => {
  const stage = driving();
  const steering = [];
  const before = stage.thing('front wheel').roll;
  for (let i = 0; i < 12 * 10; i++) {
    stage.update(1 / 12);
    steering.push(stage.thing('steering wheel').roll);
  }
  assert.notEqual(stage.thing('front wheel').roll, before);
  assert.ok(new Set(steering).size > 60);
  assert.ok(Math.max(...steering.map(Math.abs)) < 2, 'but only a little');
});

test('the hands of whoever drives go along with the street, so that a gesture takes no longer when it starts over', () => {
  const hand = { shape: 'arm', hand: 'right', size: [0.25, 0.31], at: [0, 0], color: '#c08040', hidden: true };
  const stage = driving({}, { 'right arm': hand });
  const reach = (beat) => {
    const settings = withDefaults(moves.reach, { thing: 'right arm', ...beat });
    const seconds = moves.reach.pace(stage, settings);
    moves.reach.start(stage, { ...settings, seconds })(1);
    stage.settle();
    return seconds;
  };
  stage.standAt('inside');
  stage.camera.carried = { by: stage.thing('van'), at: [...stage.thing('van').at], yaw: stage.thing('van').yaw };
  const longest = Math.max(...Array.from({ length: 12 * 5 }, () => {
    reach({ to: [0.17, 0.2, 0], on: 'steering wheel' });
    stage.update(1 / 12);
    return reach({ inFront: [0.2, -0.1, 0.45] });
  }));
  assert.ok(longest < 3, `it took ${longest} seconds`);
});

test('the same drive comes out the same after a snapshot', () => {
  const stage = driving();
  for (let i = 0; i < 40; i++) stage.update(1 / 12);
  const saved = structuredClone(stage.snapshot());
  for (let i = 0; i < 40; i++) stage.update(1 / 12);
  const there = [north(stage, 'van'), ...houses(stage)];
  stage.restore(saved);
  for (let i = 0; i < 40; i++) stage.update(1 / 12);
  assert.deepEqual([north(stage, 'van'), ...houses(stage)], there);
});

test('the checker knows what an endless part needs', () => {
  const problems = (endless, things = {}) => problemsWithEndless({ endless, things }).join('\n');
  assert.equal(problems(room.endless, room.things), '');
  assert.match(problems(undefined, room.things), /"house 0" passes, but the room has no "endless"/);
  assert.match(problems({ ...room.endless, every: 50 }), /at least two whole blocks/);
  assert.match(problems({ from: [0, 0], every: 5 }), /needs "from" and "to"/);
  assert.match(problems({ ...room.endless, often: 3 }), /unknown setting "often"/);
  assert.match(problems(room.endless, { shed: { at: [0, -5], passes: true } }), /"shed" passes, but stands outside/);
});

const say = (line) => ({ speaker: 'pip', line });
const scenario = {
  title: 'T', player: 'pip', onFeed: 'pip', people: { pip: { name: 'Pip', color: '#ffffff' } }, start: 'street',
  scenes: {
    street: {
      room: 'room', spot: 'here',
      beats: [{ move: 'cruise', thing: 'van', speed: 72, ahead: 60, engine: 'engine.wav' }, say('Lovely night.')],
      question: { prompt: 'Well?', correct: 'A', timer: { seconds: 15, next: 'B' }, options: ['A', 'B'].map((id) => ({ id, label: id, reply: id, next: id })) },
      explanation: 'E',
    },
    A: { beats: [{ move: 'drive', thing: 'van', to: [2, 115], rollingIn: true, speed: 72, engine: 'engine.wav', brakes: 'brakes.mp3' }], result: 'success', report: ['Done.'] },
    B: { beats: [say('Oh no.')], result: 'failure', explainFrom: 'street' },
  },
};
const listening = () => {
  const heard = [];
  const note = (what) => (name) => heard.push(`${what} ${name}`);
  const sound = { ...silence, play: note('play'), loop: note('loop'), fade: note('fade'), stopAll: () => heard.push('silence') };
  return { heard, game: new Game({ scenario: structuredClone(scenario), rooms: { room: structuredClone(room) }, sound }) };
};

test('an engine is heard until the vehicle brakes, also while the player thinks, and starts only once', () => {
  const { heard, game } = listening();
  autoplay(game, ['A'], ({ player }) => player.phase === 'question');
  const before = north(game.stage, 'van');
  for (let i = 0; i < 12; i++) game.update(1 / 12);
  assert.notEqual(north(game.stage, 'van'), before, 'the street goes by while the player thinks');
  autoplay(game, ['A'], ({ player }) => player.phase === 'ending');
  const engine = heard.filter((what) => /engine|brakes/.test(what));
  assert.deepEqual(engine, ['loop engine.wav', 'fade engine.wav', 'play brakes.mp3']);
});

test('trying again brings back what was heard at the question', () => {
  const { heard, game } = listening();
  autoplay(game, ['B'], ({ player }) => player.phase === 'ending');
  heard.length = 0;
  game.key('1');
  assert.deepEqual(heard.filter((what) => /engine|silence/.test(what)), ['silence', 'loop engine.wav']);
});
