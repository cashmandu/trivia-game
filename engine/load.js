// Browser only: fetch a scenario folder and get a Game ready to play.

import { Game } from './game.js';
import { Sound } from './sound.js';
import { artFrom, fetchArt, fetchSounds, resolvePath } from './assets.js';
import { Painters } from './painters.js';
import { opening } from './autoplay.js';
import { takePaths, withTakes } from './takes.js';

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
  const takes = new Map(await Promise.all(takePaths(stage.rooms).map(async (path) => [path, await json(resolvePath(name, path))])));
  const rooms = withTakes(stage.rooms, (path) => takes.get(path));
  const [files, audio] = await Promise.all([fetchArt(name, scenario, rooms, ROOT), fetchSounds(name, scenario, ROOT)]);
  const [art, painters] = await Promise.all([artFrom(files), Painters.hire({ rooms, files, opening: opening(new Game({ scenario, rooms })) })]);
  return { scenario, rooms, art, audio, painters };
}

export function createGame(loaded, options = {}) {
  const sound = new Sound(loaded.audio);
  return { game: new Game({ ...loaded, sound, ...options }), sound };
}
