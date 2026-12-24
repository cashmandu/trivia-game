import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED, SCREEN } from '../engine/config.js';
import { Surface } from '../engine/surface.js';
import { buttonAt, buttonsFor, drawStartScreen } from '../interface/start-screen.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario } from '../tools/scenario-files.js';

const missions = (count) => Array.from({ length: count }, (_, i) => ({ scenario: { title: `Mission ${i + 1}`, about: 'In short' }, art: new Map() }));
const drawn = (state) => drawStartScreen(new Surface(SCREEN.width, SCREEN.height), state).pixels;

test('every mission has a button of its own on the big screen', () => {
  for (let count = 1; count <= 8; count++) {
    const buttons = buttonsFor(missions(count));
    let end = FEED.y;
    for (const { x, y, width, height } of buttons) {
      assert.ok(y > end && height >= 11, `${count} missions: a button at ${y}, ${height} high, after ${end}`);
      assert.ok(x >= FEED.x && x + width <= FEED.x + FEED.width);
      end = y + height;
    }
    assert.ok(end < FEED.y + FEED.height, `${count} missions end at ${end}`);
  }
});

test('a point finds the button it is on, and nothing between two', () => {
  const two = missions(2);
  const [first, second] = buttonsFor(two);
  assert.equal(buttonAt(two, { x: first.x, y: first.y }), 0);
  assert.equal(buttonAt(two, { x: second.x + 5, y: second.y + 5 }), 1);
  assert.equal(buttonAt(two, { x: first.x, y: second.y - 1 }), -1);
  assert.equal(buttonAt(two, null), -1);
});

test('the start screen shows which mission is chosen, and that it loads', () => {
  const two = missions(2);
  const first = drawn({ missions: two, chosen: 0 });
  assert.notDeepEqual(drawn({ missions: two, chosen: 1 }), first);
  assert.notDeepEqual(drawn({ missions: two, chosen: 0, loading: true }), first);
});

test('the checker catches words that do not fit on the button', async () => {
  const { scenario, rooms } = readScenario('_template');
  const { errors } = await checkScenario('_template', { scenario: { ...scenario, about: 'Far too much to say about a castle and its gate '.repeat(2) }, rooms });
  assert.match(errors.join('\n'), /"about" is too long for its button/);
});
