// The scene previewer: jump straight to any scene, pause, and step a frame at
// a time. It reaches a scene by quietly playing up to it, so everything is
// where the real game would have it.

import { FRAMES_PER_SECOND } from '../engine/config.js';
import { autoplay, routes } from '../engine/autoplay.js';
import { Screen } from '../engine/screen.js';
import { createGame, listScenarios, loadScenario } from '../engine/load.js';

const find = (id) => document.getElementById(id);
const FRAME = 1 / FRAMES_PER_SECOND;
const screen = new Screen(document.querySelector('canvas'));

let loaded;
let running;
let scene;
let paused = false;

async function openScenario(name) {
  loaded?.painters?.dismiss();
  loaded = await loadScenario(name);
  history.replaceState(null, '', `?scenario=${name}`);
  const paths = routes(loaded.scenario);
  find('scenes').replaceChildren(
    ...Object.keys(loaded.scenario.scenes).map((id) => {
      const button = document.createElement('button');
      button.textContent = id;
      button.disabled = !paths.has(id);
      button.addEventListener('click', () => jump(id).catch(report));
      return button;
    }),
  );
  await jump(loaded.scenario.start);
}

async function jump(id) {
  scene = id;
  running?.sound.stopAll();
  const next = createGame(loaded);
  next.game.standIns = find('labels').checked;
  // Sound stays off while catching up, because it is only unlocked afterwards.
  autoplay(next.game, routes(loaded.scenario).get(id), ({ player }) => player.sceneId === id);
  running = next;
  for (const button of find('scenes').children) button.classList.toggle('on', button.textContent === id);
  if (navigator.userActivation?.hasBeenActive) await next.sound.unlock();
}

function setPaused(value) {
  paused = value;
  find('pause').textContent = paused ? 'Play' : 'Pause';
}

function report(error) {
  find('status').textContent = error.message;
}

find('pause').addEventListener('click', () => setPaused(!paused));
find('step').addEventListener('click', () => {
  setPaused(true);
  running?.game.update(FRAME);
});
find('again').addEventListener('click', () => jump(scene).catch(report));
find('labels').addEventListener('change', (event) => (running.game.standIns = event.target.checked));
find('scenario').addEventListener('change', (event) => openScenario(event.target.value).catch(report));
screen.canvas.addEventListener('pointermove', (event) => running && (running.game.pointer = screen.point(event)));
screen.canvas.addEventListener('pointerdown', (event) => running?.game.click(screen.point(event)));

setInterval(() => {
  if (!running) return;
  const { game } = running;
  if (!paused) game.update(FRAME);
  screen.show(game.draw());
  const { camera } = game.stage;
  const [x, , z] = camera.at.map((n) => n.toFixed(1));
  find('status').textContent =
    `${game.player.sceneId} (${game.player.phase})   standing at [${x}, ${z}], facing ${Math.round(camera.yaw)}°`;
}, FRAME * 1000);

const names = await listScenarios();
names.push('_template');
find('scenario').replaceChildren(...names.map((name) => new Option(name)));
const wanted = new URLSearchParams(location.search).get('scenario') ?? names[0];
find('scenario').value = wanted;
openScenario(wanted).catch(report);
