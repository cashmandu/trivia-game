// The page the player opens.

import { FRAMES_PER_SECOND, SCREEN } from './config.js';
import { Screen } from './screen.js';
import { Surface } from './surface.js';
import { createGame, glimpse, listScenarios, loadScenario } from './load.js';
import { buttonAt, drawStartScreen } from '../interface/start-screen.js';

const LONGEST_CATCH_UP = 0.25; // seconds; stops a jump after the tab slept
const FRAME = 1 / FRAMES_PER_SECOND;

const words = document.querySelector('#words');
const screen = new Screen(document.querySelector('canvas'));

async function open() {
  const wanted = new URLSearchParams(location.search).get('scenario');
  const names = wanted ? [wanted] : await listScenarios();
  const missions = await Promise.all(names.map(glimpse));
  words.textContent = '';
  // With only one there is nothing to wait for, so it loads while its button is there.
  const early = names.length === 1 ? loadScenario(names[0]) : null;
  early?.catch(report);
  const { mission, audio } = await choose(missions);
  document.title = mission.scenario.title;
  await play(await (early ?? loadScenario(mission.name)), audio);
}

/** The start screen, until the player starts a mission. Browsers only allow sound that begins with a click or a key. */
function choose(missions) {
  return new Promise((done) => {
    const { canvas } = screen;
    const surface = new Surface(SCREEN.width, SCREEN.height);
    const listening = new AbortController();
    const on = (target, event, act) => target.addEventListener(event, act, { signal: listening.signal });
    let chosen = 0;
    const show = (loading = false) => screen.show(drawStartScreen(surface, { missions, chosen, loading }));
    const start = (number) => {
      chosen = number;
      listening.abort();
      canvas.style.cursor = 'default';
      show(true);
      done({ mission: missions[chosen], audio: new AudioContext() });
    };
    on(canvas, 'pointermove', (event) => {
      const number = buttonAt(missions, screen.point(event));
      canvas.style.cursor = number < 0 ? 'default' : 'pointer';
      if (number < 0 || number === chosen) return;
      chosen = number;
      show();
    });
    on(canvas, 'click', (event) => {
      const number = buttonAt(missions, screen.point(event));
      if (number >= 0) start(number);
    });
    on(window, 'keydown', (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey) return;
      if (missions[event.key - 1]) return start(event.key - 1);
      if (event.key === ' ' || event.key === 'Enter') return start(chosen);
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key] ?? 0;
      chosen = Math.min(missions.length - 1, Math.max(0, chosen + step));
      show();
    });
    show();
  });
}

async function play(loaded, audio) {
  const { game, sound } = createGame(loaded);
  await sound.unlock(audio);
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

function report(error) {
  screen.canvas.hidden = true;
  words.textContent = `${error.message}. ${error.unreachable ? 'Reload the page to try again.' : 'Run "npm run check" to see what is wrong.'}`;
}

window.addEventListener('resize', () => screen.fit());
open().catch(report);
