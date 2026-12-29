import test from 'node:test';
import assert from 'node:assert/strict';
import { autoplay } from '../engine/autoplay.js';
import { problemsWithEndless } from '../engine/endless.js';
import { Game } from '../engine/game.js';
import { lampsIn } from '../engine/lighting.js';
import { Renderer } from '../engine/renderer.js';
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

test('what stands beyond the end keeps its distance, until somebody drives on for good', () => {
  const stage = driving({}, { tower: { shape: 'box', size: [4, 30, 4], at: [-30, 200], beyond: true } });
  const far = () => north(stage, 'tower') - north(stage, 'van');
  let was = far();
  for (let i = 0; i < 12 * 20; i++) {
    stage.update(1 / 12);
    const now = far();
    // It comes nearer once, down to where they are put back for the first time.
    assert.ok(now >= 60 + 80 - 1e-6 && now <= was + 1e-6, `it was ${was} and is ${now} metres away`);
    was = now;
  }
  assert.ok(Math.abs(was - 140) < 1e-6);

  const drive = withDefaults(moves.drive, { thing: 'van', to: [2, 115], rollingIn: true, speed: 72 });
  const seconds = moves.drive.pace(stage, drive);
  const step = moves.drive.start(stage, { ...drive, seconds });
  for (let t = 0; t < seconds; t += 1 / 12) {
    step(Math.min(1, t / seconds));
    stage.update(1 / 12);
    assert.ok(far() <= was + 1e-6, 'and it never moves away');
    was = far();
  }
  assert.ok(Math.abs(north(stage, 'tower') - 200) < 1e-6, 'in the end it stands where it belongs');
  assert.equal(stage.vista, null);
});

test('no house shows past the end for the eye, so none is suddenly there when somebody is put back', () => {
  const stage = driving();
  stage.standAt('inside');
  stage.camera.carried = { by: stage.thing('van'), at: [...stage.thing('van').at], yaw: stage.thing('van').yaw };
  stage.thing('van').visible = false;
  const renderer = new Renderer(320, 180);
  const names = [...stage.things.keys()];
  const showing = () => {
    renderer.draw(stage, new Map());
    return new Set([...new Set(renderer.owner)].filter(Boolean).map((id) => names[id - 1]));
  };
  let was = null;
  let further = 0;
  while (north(stage, 'van') < 41) stage.update(1 / 12); // so far there is more than enough of the street ahead
  for (let i = 0; i < 12 * 6; i++) {
    const from = north(stage, 'van');
    stage.update(1 / 12);
    stage.settle();
    const seen = showing();
    const putBack = north(stage, 'van') < from;
    for (const name of names.filter((one) => one.startsWith('house'))) {
      const starts = north(stage, name) - 4 - north(stage, 'van');
      if (starts > 60 + 20 / 12) {
        assert.ok(!seen.has(name), `${name} shows, ${starts} metres away`);
        further += 1;
      }
      if (was && putBack && seen.has(name)) assert.ok(was.has(name), `${name} is suddenly there`);
    }
    was = seen;
  }
  assert.ok(further > 5, 'there were some past the end');
});

test('lamps past the end wait until the street gets there, and those beyond it go on lighting the same thing', () => {
  const light = { reach: 20, strength: 1 };
  const lamp = (at, more) => ({ shape: 'box', size: [0.1, 0.1, 0.1], color: '#ffffff', at, light, ...more });
  const stage = driving({}, {
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`lamp ${i}`, lamp([5, 4, 10 + i * EVERY])])),
    floodlight: lamp([-20, 4, 190], { beyond: true, light: { ...light, aim: [-30, 15, 200] } }),
  });
  const [first] = lampsIn(stage, new Map()).filter(({ on }) => on.name === 'floodlight');
  const levels = new Set();
  let was = null;
  while (north(stage, 'van') < 41) stage.update(1 / 12);
  for (let i = 0; i < 12 * 10; i++) {
    stage.update(1 / 12);
    const lamps = new Map(lampsIn(stage, new Map()).map((one) => [one.on.name, one]));
    lamps.get('floodlight').toward.forEach((value, k) => assert.ok(Math.abs(value - first.toward[k]) < 1e-9));
    // By how far away they are, as the blocks look the same: how bright the street is there.
    const bright = [0, 1, 2, 3, 4, 5].map((n) => [10 + n * EVERY - north(stage, 'van'), lamps.get(`lamp ${n}`)?.tint[0] ?? 0]);
    for (const [away, level] of bright) {
      if (away > 62) assert.equal(level, 0);
      if (away < 60 - 16) assert.ok(level > 0.99, `${away} metres away it gives ${level}`);
      levels.add(level.toFixed(2));
      const before = was?.find(([there]) => Math.abs(there - 20 / 12 - away) < 1e-6);
      if (before) assert.ok(Math.abs(before[1] - level) < 0.25, 'none lights up at once');
    }
    was = bright;
  }
  assert.ok(levels.size > 5);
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

test('a thing of a mix that comes round is something else the next time, and a checkpoint brings back what was there', () => {
  const kinds = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((name, i) => ({ model: `${name}.json`, size: [4, 6 + i, 8] }));
  const dealtRoom = { ...room, mixes: { houses: { kinds } }, things: { ...room.things, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`house ${i}`, { shape: 'model', mix: 'houses', at: [8, 10 + i * EVERY], passes: true }])) } };
  const stage = new Stage({ room: structuredClone(dealtRoom) }, (_, entries) => entries.length - 1);
  stage.enter('room');
  stage.standAt('here');
  moves.cruise.start(stage, withDefaults(moves.cruise, { thing: 'van', speed: 72, ahead: 60 }));
  const row = () => [0, 1, 2, 3, 4, 5].map((i) => stage.thing(`house ${i}`).model);
  const drive = (seconds) => {
    const seen = [];
    for (let i = 0; i < seconds * 12; i++) {
      const was = row();
      const at = houses(stage);
      stage.update(1 / 12);
      row().forEach((model, n) => {
        const back = houses(stage)[n] > at[n] + EVERY / 2;
        if (!back) assert.equal(model, was[n], 'nothing changes while it is in sight');
        else seen.push(model);
      });
    }
    return seen;
  };
  drive(3);
  const saved = structuredClone(stage.snapshot());
  const first = drive(20);
  assert.ok(new Set(first).size >= 8, `only ${new Set(first).size} different ones came`);
  first.slice(1).forEach((model, i) => assert.notEqual(model, first[i]));
  stage.restore(saved);
  assert.deepEqual(drive(20), first);
});

test('the checker knows what an endless part needs', () => {
  const problems = (endless, things = {}) => problemsWithEndless({ endless, things }).join('\n');
  assert.equal(problems(room.endless, room.things), '');
  assert.match(problems(undefined, room.things), /"house 0" passes, but the room has no "endless"/);
  assert.match(problems({ ...room.endless, every: 50 }), /at least two whole blocks/);
  assert.match(problems({ from: [0, 0], every: 5 }), /needs "from" and "to"/);
  assert.match(problems({ ...room.endless, often: 3 }), /unknown setting "often"/);
  assert.match(problems(room.endless, { shed: { at: [0, -5], passes: true } }), /"shed" passes, but stands outside/);
  assert.match(problems(undefined, { tower: { at: [0, 200], beyond: true } }), /"tower" is "beyond", but the room has no "endless"/);
  assert.match(problems(room.endless, { shed: { at: [0, 5], passes: true, beyond: true } }), /"shed" is "beyond", but passes too/);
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
