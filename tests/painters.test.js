import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Game } from '../engine/game.js';
import { Painters } from '../engine/painters.js';
import { Renderer } from '../engine/renderer.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';
import { autoplay, routes } from '../engine/autoplay.js';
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

test('each pixel of the feed is the average of four looks', () => {
  const game = new Game(readScenario('_template'));
  game.stage.enter(Object.keys(game.stage.rooms)[0]);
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
