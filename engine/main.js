// The page the player opens.

import { FRAMES_PER_SECOND, SCREEN } from './config.js';
import { Screen } from './screen.js';
import { Surface } from './surface.js';
import { createGame, glimpse, listScenarios, loadScenario } from './load.js';
import { Checkpoints } from './checkpoints.js';
import { CheckpointMenu, drawMenuOpener, menuFor, opensMenu } from '../interface/checkpoint-menu.js';
import { StartScreen } from '../interface/start-screen.js';

const LONGEST_CATCH_UP = 0.25; // seconds; stops a jump after the tab slept
const FRAME = 1 / FRAMES_PER_SECOND;
// Milliseconds in a row to work on the checkpoints: little enough for the menu to follow the pointer, and more while the player waits.
const [SLICE, HURRY] = [25, 100];

const words = document.querySelector('#words');
const screen = new Screen(document.querySelector('canvas'));

async function open() {
  const wanted = new URLSearchParams(location.search).get('scenario');
  const names = wanted ? [wanted] : await listScenarios();
  const missions = await Promise.all(names.map(glimpse));
  words.textContent = '';
  // With only one there is nothing to wait for, so it loads while its button is there.
  if (missions.length === 1) load(missions[0]);
  const { mission, ...start } = await choose(missions);
  document.title = mission.scenario.title;
  await play(await load(mission), start);
}

let early = null; // the mission that is loading, or has loaded, before the player starts it

/** Load a mission, once, with its checkpoints. Whatever was loaded for another one is let go. */
function load({ name }) {
  if (early?.name === name) return early.loading;
  early?.loading.then(({ painters }) => painters?.dismiss(), () => {});
  early = { name, loading: loadScenario(name).then((loaded) => ({ ...loaded, checkpoints: new Checkpoints(loaded) })) };
  early.loading.catch(report);
  return early.loading;
}

/** The start screen, until the player starts a mission. Browsers only allow sound that begins with a click or a key. */
function choose(missions) {
  return new Promise((done) => {
    const { canvas } = screen;
    const start = new StartScreen(missions);
    const surface = new Surface(SCREEN.width, SCREEN.height);
    const listening = new AbortController();
    const on = (target, event, act) => target.addEventListener(event, act, { signal: listening.signal });
    const show = () => screen.show(start.draw(surface));
    // While the player looks for a checkpoint, the mission loads and gets ahead, so that there is less to wait for.
    let checkpoints = null;
    const prepare = () => {
      if (start.menu) checkpoints?.work(SLICE);
      if (!listening.signal.aborted) requestAnimationFrame(prepare);
    };
    const answer = (picked) => {
      show();
      if (start.menu) load(start.mission).then((loaded) => (checkpoints = loaded.checkpoints), report);
      if (!picked) return;
      listening.abort();
      canvas.style.cursor = 'default';
      done({ ...picked, settings: start.settings, audio: new AudioContext() });
    };
    on(canvas, 'pointermove', (event) => {
      canvas.style.cursor = start.point(screen.point(event)) ? 'pointer' : 'default';
      show();
    });
    on(canvas, 'click', (event) => answer(start.click(screen.point(event))));
    on(window, 'keydown', (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey) return;
      answer(start.key(event.key));
    });
    show();
    prepare();
  });
}

/** Play from the beginning, or from the checkpoint with this id and with so many hearts. settings are those of the menu. */
async function play(loaded, { audio, checkpoint, hearts, settings }) {
  const { game, sound } = createGame(loaded);
  await sound.unlock(audio);
  const { checkpoints } = loaded;
  let menu = null; // while it is open the game stands still
  let going = checkpoint; // the id of the checkpoint to go to, once it is known how everything stands there
  let left = hearts; // and with how many hearts

  const openMenu = (note) => {
    sound.pause();
    menu ??= new CheckpointMenu({
      ...menuFor(loaded.scenario),
      title: `Paused. ${loaded.scenario.title}`,
      settings,
      leave: 'Carry on',
      leaving: 'Go on where you were',
      here: checkpoints.before(game.player),
    });
    showMenu(note);
  };
  const showMenu = (note) => screen.show(menu.draw(game.surface, { colors: game.colors, note })); // over the last picture of the game
  const carryOn = () => {
    menu = null;
    going = null;
    sound.resume();
  };
  const answer = (picked) => {
    if (picked?.leave) return carryOn();
    going = picked?.checkpoint.id;
    left = picked?.hearts;
    showMenu();
  };
  const go = () => {
    try {
      const there = checkpoints.at(going);
      if (there) {
        game.startFrom(there, left);
        carryOn();
      } else if (menu) showMenu('One moment');
    } catch (error) {
      going = null;
      openMenu(`The game cannot get there: ${error.message}`);
    }
  };

  const { canvas } = screen;
  const point = (event) => (game.pointer = screen.point(event));
  canvas.addEventListener('pointermove', (event) => {
    point(event);
    const pointing = menu ? menu.point(game.pointer) : game.pointing || opensMenu(game.pointer);
    canvas.style.cursor = pointing ? 'pointer' : 'default';
    if (menu && !going) showMenu();
  });
  canvas.addEventListener('pointerleave', () => (game.pointer = null));
  canvas.addEventListener('pointerdown', (event) => {
    point(event);
    if (going) return;
    if (menu) answer(menu.click(game.pointer));
    else if (opensMenu(game.pointer)) openMenu();
    else game.click(game.pointer);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || going) return;
    if (event.key === ' ') event.preventDefault();
    if (menu) answer(menu.key(event.key));
    else if (event.key === 'Escape') openMenu();
    else game.key(event.key);
  });
  document.addEventListener('visibilitychange', () => document.hidden && !going && openMenu());

  let last = performance.now();
  let owed = FRAME;
  const tick = (now) => {
    owed += Math.min(LONGEST_CATCH_UP, (now - last) / 1000);
    last = now;
    if (menu || going) {
      checkpoints.work(going ? HURRY : SLICE);
      if (going) go();
      owed = 0;
    }
    if (owed >= FRAME) {
      while (owed >= FRAME) {
        game.update(FRAME);
        owed -= FRAME;
      }
      const surface = game.draw();
      drawMenuOpener(surface, game);
      screen.show(surface);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function report(error) {
  screen.canvas.hidden = true;
  words.textContent = `${error.message}. ${error.unreachable ? 'Reload the page to try again.' : 'Run "npm run check" to see what is wrong.'}`;
}

window.addEventListener('resize', () => screen.fit());
open().catch(report);
