import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED, SCREEN } from '../engine/config.js';
import { Surface } from '../engine/surface.js';
import { StartScreen, buttonsFor } from '../interface/start-screen.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario } from '../tools/scenario-files.js';

const scenes = { hall: { next: 'door' }, door: { result: 'success' } };
const missions = (count) => Array.from({ length: count }, (_, i) => ({ name: `${i}`, scenario: { title: `Mission ${i + 1}`, about: 'In short', start: 'hall', scenes }, art: new Map() }));
const drawn = (screen) => screen.draw(new Surface(SCREEN.width, SCREEN.height)).pixels;
const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });

test('every mission has two buttons on the big screen, one for its checkpoints under or beside the other', () => {
  for (let count = 1; count <= 8; count++) {
    const buttons = buttonsFor(missions(count));
    assert.equal(buttons.length, count * 2);
    buttons.forEach(({ x, y, width, height, lists }, i) => {
      assert.ok(y > FEED.y && height >= 11 && y + height < FEED.y + FEED.height, `${count} missions: a button at ${y}, ${height} high`);
      assert.ok(x >= FEED.x && x + width <= FEED.x + FEED.width);
      assert.equal(Boolean(lists), i % 2 === 1);
      for (const other of buttons.slice(i + 1)) assert.ok(other.y > y + height || other.x > x + width, `${count} missions: two buttons overlap`);
    });
  }
});

test('a mission with a mistake in it has no checkpoints, and a button all the same', () => {
  const broken = { scenario: { title: 'Broken', about: 'This one has a mistake in it' }, art: new Map() };
  assert.deepEqual(buttonsFor([broken, ...missions(1)]).map(({ mission, lists = false }) => [mission, lists]), [[0, false], [1, false], [1, true]]);
});

test('a click starts the mission it is on, and nothing between two', () => {
  const two = missions(2);
  const screen = new StartScreen(two);
  const [first, , second] = screen.buttons;
  assert.equal(screen.click({ x: second.x, y: second.y - 1 }), undefined);
  assert.equal(screen.point(null), false);
  assert.equal(screen.point(middle(first)), true);
  assert.deepEqual(screen.click(middle(second)), { mission: two[1], checkpoint: undefined, hearts: undefined });
});

test('a mission starts from the checkpoint that was picked from its list', () => {
  const two = missions(2);
  const screen = new StartScreen(two);
  assert.equal(screen.click(middle(screen.buttons[3])), undefined);
  const door = screen.menu.buttons.find(({ label }) => label === 'Door');
  assert.deepEqual(screen.click(middle(door)), { mission: two[1], checkpoint: 'scene door', hearts: 0 });
});

test('the start screen works from the keyboard', () => {
  const two = missions(2);
  assert.equal(new StartScreen(two).key('2').mission, two[1]);
  assert.equal(new StartScreen(two).key('Enter').mission, two[0]);
  const screen = new StartScreen(two);
  screen.key('ArrowDown');
  screen.key('Enter');
  assert.ok(screen.menu);
  screen.key('Escape');
  assert.equal(screen.menu, null);
  for (let i = 0; i < 5; i++) screen.key('ArrowDown');
  screen.key('Enter');
  assert.equal(screen.mission, two[1]);
  screen.key('ArrowDown');
  assert.deepEqual(screen.key('Enter'), { mission: two[1], checkpoint: 'scene hall', hearts: 0 });
});

test('the start screen shows which button is chosen, the checkpoints, and that it loads', () => {
  const screen = new StartScreen(missions(2));
  const pictures = [drawn(screen)];
  screen.key('ArrowDown');
  pictures.push(drawn(screen));
  screen.key('Enter');
  pictures.push(drawn(screen));
  screen.key('ArrowDown');
  screen.key('Enter');
  pictures.push(drawn(screen));
  assert.equal(new Set(pictures.map((pixels) => pixels.join())).size, 4);
});

test('the checker catches words that do not fit on the button', async () => {
  const { scenario, rooms } = readScenario('_template');
  const { errors } = await checkScenario('_template', { scenario: { ...scenario, about: 'Far too much to say about a castle and its gate '.repeat(2) }, rooms });
  assert.match(errors.join('\n'), /"about" is too long for its button/);
});
