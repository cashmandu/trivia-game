// The page the player opens.

import { FRAMES_PER_SECOND } from './config.js';
import { Screen } from './screen.js';
import { createGame, listScenarios, loadScenario } from './load.js';

const LONGEST_CATCH_UP = 0.25; // seconds; stops a jump after the tab slept
const FRAME = 1 / FRAMES_PER_SECOND;

const start = document.querySelector('#start');
const screen = new Screen(document.querySelector('canvas'));

async function open() {
  const wanted = new URLSearchParams(location.search).get('scenario');
  const names = wanted ? [wanted] : await listScenarios();
  if (names.length > 1) return choose(names);
  const loaded = await loadScenario(names[0]);
  document.title = loaded.scenario.title;
  start.replaceChildren(button(loaded.scenario.title, () => play(loaded)));
}

function choose(names) {
  start.replaceChildren(...names.map((name) => button(name, () => (location.search = `?scenario=${name}`))));
}

function button(label, action) {
  const element = document.createElement('button');
  element.textContent = label;
  element.addEventListener('click', action);
  return element;
}

async function play(loaded) {
  start.remove();
  const { game, sound } = createGame(loaded);
  await sound.unlock();
  let paused = false;
  const setPaused = (value) => {
    paused = value;
    if (paused) {
      sound.pause();
      drawPaused(game);
    } else sound.resume();
  };

  const { canvas } = screen;
  canvas.addEventListener('pointermove', (event) => {
    game.pointer = screen.point(event);
    canvas.style.cursor = game.pointing ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => (game.pointer = null));
  canvas.addEventListener('pointerdown', (event) => (paused ? setPaused(false) : game.click(screen.point(event))));
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey) return;
    if (event.key === 'Escape') return setPaused(!paused);
    if (event.key === ' ') event.preventDefault();
    if (!paused) game.key(event.key);
  });
  document.addEventListener('visibilitychange', () => document.hidden && setPaused(true));

  let last = performance.now();
  let owed = FRAME;
  const tick = (now) => {
    owed += Math.min(LONGEST_CATCH_UP, (now - last) / 1000);
    last = now;
    if (paused) owed = 0;
    if (owed >= FRAME) {
      while (owed >= FRAME) {
        game.update(FRAME);
        owed -= FRAME;
      }
      screen.show(game.draw());
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function drawPaused(game) {
  const surface = game.draw();
  surface.rect(200, 124, 80, 17, '#071128');
  surface.textCentered('PAUSED', 240, 129, '#fff1cc');
  screen.show(surface);
}

open().catch((error) => {
  start.textContent = `${error.message}. ${error.unreachable ? 'Reload the page to try again.' : 'Run "npm run check" to see what is wrong.'}`;
});
