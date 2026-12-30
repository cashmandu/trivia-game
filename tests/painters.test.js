import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Game } from '../engine/game.js';
import { loosen } from '../engine/loosen.js';
import { Painters } from '../engine/painters.js';
import { Renderer } from '../engine/renderer.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';
import { autoplay, opening, routes } from '../engine/autoplay.js';
import { readScenario } from '../tools/scenario-files.js';

/** A painter that finishes a picture when told to. */
class Pretend {
  jobs = [];
  postMessage(job) {
    this.jobs.push(job);
  }
  finish() {
    const { turn } = this.jobs.shift();
    this.onmessage({ data: { turn, pixels: new Uint32Array(FEED.width * FEED.height).fill(turn) } });
  }
}

const stage = { state: {}, roomName: 'hall' };
const shows = (painters) => painters.draw(stage).pixels[0];

test('each picture is shown the same time after its moment, whenever it is finished', () => {
  const [a, b, c] = [new Pretend(), new Pretend(), new Pretend()];
  const painters = new Painters([a, b, c], 2);
  const black = shows(painters); // 1, by a
  assert.equal(shows(painters), black); // 2, by b
  b.finish();
  a.finish();
  assert.equal(shows(painters), 1);
  assert.equal(shows(painters), 2);
});

test('a picture that comes too late is passed over, and one nobody is free for is left out', () => {
  const [a, b] = [new Pretend(), new Pretend()];
  const painters = new Painters([a, b], 2);
  for (let i = 0; i < 4; i++) shows(painters); // 1 by a, 2 by b, then nobody is free
  assert.deepEqual([a.jobs.length, b.jobs.length], [1, 1]);
  b.finish();
  a.finish();
  assert.equal(shows(painters), 2);
  assert.equal(painters.finished.has(1), false);
});

test('an older picture is never shown after a newer one, so the view does not hop back', () => {
  const [a, b, c] = [new Pretend(), new Pretend(), new Pretend()];
  const painters = new Painters([a, b, c], 2);
  for (let i = 0; i < 3; i++) shows(painters); // 1 by a, 2 by b, 3 by c
  b.finish();
  assert.equal(shows(painters), 2);
  a.finish(); // far too late
  assert.equal(shows(painters), 2);
  c.finish();
  painters.behind = 3; // as when pictures keep coming late
  assert.deepEqual([shows(painters), shows(painters)], [3, 3]);
  assert.equal(painters.finished.size, 0);
});

test('when pictures keep coming late, each gets a little longer', () => {
  const crew = [new Pretend(), new Pretend(), new Pretend()];
  const painters = new Painters(crew, 2);
  const shown = [];
  for (let turn = 1; turn <= 12; turn++) {
    shown.push(shows(painters));
    if (turn > 2) crew[(turn - 3) % 3].finish(); // just too late to be shown two pictures on
  }
  assert.deepEqual(shown.slice(-6), [4, 5, 6, 7, 8, 9]);
  assert.equal(painters.behind, 3);
});

test('after a clear nothing from before it is shown', () => {
  const a = new Pretend();
  const painters = new Painters([a], 1);
  const black = shows(painters);
  painters.clear();
  a.finish();
  assert.equal(shows(painters), black);
  a.finish();
  assert.equal(shows(painters), 2);
});

test('the game draws the feed itself if a painter fails', () => {
  const a = new Pretend();
  const game = new Game({ ...readScenario('_template'), painters: new Painters([a]) });
  game.stage.enter(Object.keys(game.stage.rooms)[0]);
  const { warn } = console;
  console.warn = () => {};
  a.onmessage({ data: { failed: 'no luck' } });
  console.warn = warn;
  assert.equal(game.feed(), game.renderer.surface);
});

test('a painter draws the same picture from a copy of the stage as the game itself', () => {
  const files = readScenario('_moves');
  const game = new Game(files);
  const [here, there] = [new SmoothRenderer(80, 45), new SmoothRenderer(80, 45)];
  const copy = new Stage(files.rooms);
  let frame = 0;
  const [last, answers] = [...routes(files.scenario)].at(-1);
  autoplay(game, answers, ({ player }) => player.sceneId === last, () => {
    if (frame++ % 20) return;
    copy.receive(structuredClone({ state: game.stage.state, roomName: game.stage.roomName }));
    assert.deepEqual(there.draw(copy, game.art).pixels, here.draw(game.stage, game.art).pixels);
  });
  assert.ok(frame > 20);
});

test('practising on the opening of the story changes nothing in its pictures', () => {
  const files = readScenario('_template');
  const pictures = opening(new Game(files), 3);
  assert.equal(pictures.length, 3);
  const [fresh, practised] = [new SmoothRenderer(80, 45), new SmoothRenderer(80, 45)];
  const stage = new Stage(files.rooms);
  const draw = (renderer, picture) => {
    stage.receive(structuredClone(picture));
    return renderer.draw(stage, new Map()).pixels.slice();
  };
  for (const picture of pictures) draw(practised, picture);
  stage.reset();
  assert.deepEqual(draw(practised, pictures[0]), draw(fresh, pictures[0]));
});

test('getting the browser used to fractions leaves the stage as it is', () => {
  const [picture] = opening(new Game(readScenario('_template')), 1);
  const before = structuredClone(picture);
  loosen(picture.state);
  assert.deepEqual(picture, before);
});

test('things get no new keys while the game runs, because each kind of thing costs the browser its drawing code', () => {
  const { scenario, rooms } = readScenario('lot-13');
  const game = new Game({ scenario, rooms });
  const known = (thing) => Object.keys(thing).join();
  let kinds = null;
  autoplay(game, [], ({ player }) => player.question, ({ stage }) => {
    const { things } = stage;
    if (!things.size) return;
    kinds ??= new Set([...things.values()].map(known));
    for (const thing of things.values()) assert.ok(kinds.has(known(thing)), `"${thing.name}" has a key that makeThing in stage.js does not know`);
  });
  assert.equal(kinds.size, 2, 'arms and everything else');
});

test('a painter drops its practice as soon as a real picture is asked for', async () => {
  const files = readScenario('_template');
  const [picture] = opening(new Game(files), 1);
  const sent = [];
  let drawn = 0;
  let listen;
  const { draw } = SmoothRenderer.prototype;
  SmoothRenderer.prototype.draw = function (...all) {
    drawn++;
    return draw.apply(this, all);
  };
  globalThis.self = { addEventListener: (type, each) => (listen = each), postMessage: (message) => sent.push(message) };
  try {
    await import('../engine/painter.js');
    const practice = listen({ data: { hire: { rooms: files.rooms, files: [], opening: [picture, picture] } } });
    while (!drawn) await new Promise((resolve) => setTimeout(resolve));
    await listen({ data: { turn: 1, ...structuredClone(picture) } });
    const before = drawn;
    assert.ok(before <= 4, `${before} pictures`);
    await practice;
    assert.equal(drawn, before);
  } finally {
    SmoothRenderer.prototype.draw = draw;
    delete globalThis.self;
  }
  assert.deepEqual(sent.map(({ ready, turn, failed }) => ready ?? turn ?? failed), [true, 1]);
  const stage = new Stage(files.rooms);
  stage.receive(picture);
  assert.deepEqual(sent[1].pixels, new SmoothRenderer(FEED.width, FEED.height).draw(stage, new Map()).pixels);
});

test('a story that asks something before it shows a room has no opening to practise on', () => {
  const question = { prompt: 'Ready?', correct: 'A', options: [{ id: 'A', label: 'Yes', next: 'end' }, { id: 'B', label: 'No', next: 'end' }] };
  const scenario = { title: 'Quiz', start: 'first', scenes: { first: { beats: [], question }, end: { beats: [] } } };
  assert.deepEqual(opening(new Game({ scenario, rooms: {} })), []);
});

test('each pixel of the feed is the average of four looks', () => {
  const { scenario, rooms } = readScenario('_template');
  const [first] = Object.keys(rooms);
  rooms[first].cinematic = false; // the light of a film, which new rooms have by themselves, goes on top of the average
  const game = new Game({ scenario, rooms });
  game.stage.enter(first);
  const options = { standIns: false };
  const { pixels } = new SmoothRenderer(80, 45).draw(game.stage, game.art, options);
  const fine = new Renderer(160, 90).draw(game.stage, game.art, options);
  const [x, y] = [33, 20];
  const looks = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => fine.get(x * 2 + i, y * 2 + j));
  for (const shift of [0, 8, 16]) {
    const average = looks.reduce((sum, look) => sum + ((look >> shift) & 255), 0) / 4;
    assert.equal((pixels[y * 80 + x] >> shift) & 255, Math.round(average));
  }
});
