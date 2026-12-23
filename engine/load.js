// Browser only: fetch a scenario folder and get a Game ready to play.

import { Game } from './game.js';
import { Sound } from './sound.js';
import { loadAssets } from './assets.js';

const ROOT = new URL('../', import.meta.url).href;

async function json(path) {
  const response = await fetch(new URL(path, ROOT));
  if (!response.ok) throw new Error(`Could not find ${path}`);
  return response.json();
}

export const listScenarios = () => json('scenarios/index.json');

export async function loadScenario(name) {
  const [scenario, stage] = await Promise.all([
    json(`scenarios/${name}/scenario.json`),
    json(`scenarios/${name}/stage.json`),
  ]);
  const { art, audio } = await loadAssets(name, scenario, stage.rooms, ROOT);
  return { scenario, rooms: stage.rooms, art, audio };
}

export function createGame(loaded, options = {}) {
  const sound = new Sound(loaded.audio);
  return { game: new Game({ ...loaded, sound, ...options }), sound };
}
