// Reading scenario folders from disk, for the tools that run in Node.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { finished } from '../engine/finish.js';
import { withTakes } from '../engine/takes.js';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Folder names, without the ones starting with "_" unless asked. */
export function scenarioNames({ hidden = false } = {}) {
  return readdirSync(join(ROOT, 'scenarios'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && (hidden || !entry.name.startsWith('_')))
    .map((entry) => entry.name)
    .sort();
}

export function readScenario(name) {
  const read = (file) => {
    const path = join(ROOT, 'scenarios', name, file);
    if (!existsSync(path)) throw new Error(`scenarios/${name}/${file} does not exist`);
    try {
      return JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
      throw new Error(`scenarios/${name}/${file} is not valid JSON: ${error.message}`);
    }
  };
  const scenario = read('scenario.json');
  return { scenario, rooms: withTakes(finished(read('stage.json'), scenario), read) };
}
