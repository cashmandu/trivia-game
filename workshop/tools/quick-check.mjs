// The same as `npm run check -- <scenario>`, several times as fast. It plays
// every route to every ending as well, but in four processes, and it draws a
// scene that many routes share only once: up to there they are the same,
// picture by picture.
//
//   node workshop/tools/quick-check.mjs [scenario ...] [--game <folder>]
//
// Without a name it checks all scenarios, one after the other, as `npm run check` does.

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { options } from './game.mjs';

const { words, game = fileURLToPath(new URL('../..', import.meta.url)) } = options(process.argv.slice(2));
const root = resolve(game);
const PARTS = Math.min(4, cpus().length);

if (process.env.PART === undefined) {
  // The checker with two lines changed, outside the game's folder.
  const swaps = [
    ['for (const [id, answers] of tours(scenario)) {', `const drawn = new Set();\n  let nth = 0;\n  for (const [id, answers] of tours(scenario)) {\n    if (nth++ % ${PARTS} !== Number(process.env.PART)) continue;\n    const seen = new Set();`],
    ['if (frame++ % 6 === 0) game.draw();', 'const { sceneId, hearts } = game.player;\n        const scene = `${sceneId} ${hearts.toSpare}`; // with a heart to spare it may end sooner\n        seen.add(scene);\n        if (frame++ % 6 === 0 && !drawn.has(scene)) game.draw();'],
    ['game.draw();\n    } catch', 'game.draw();\n      for (const scene of seen) drawn.add(scene);\n    } catch'],
  ];
  let source = readFileSync(join(root, 'tools/check-scenario.js'), 'utf8');
  for (const [from, to] of swaps) {
    if (!source.includes(from)) throw new Error('tools/check-scenario.js has changed, so this shortcut does not fit any more. Use npm run check');
    source = source.replace(from, to);
  }
  source = source.replace(/from '(\.[^']+)'/g, (_, path) => `from '${new URL(path, pathToFileURL(join(root, 'tools/')))}'`);
  source = source.replaceAll('import.meta.url', JSON.stringify(pathToFileURL(join(root, 'tools/check-scenario.js')).href));
  const folder = mkdtempSync(join(tmpdir(), 'quick-check-'));
  const file = join(folder, 'check.mjs');
  writeFileSync(file, source);
  const { scenarioNames } = await import(pathToFileURL(join(root, 'tools/scenario-files.js')));
  for (const name of words.length ? words : scenarioNames({ hidden: true })) await check(name, file);
  rmSync(folder, { recursive: true });
} else {
  await play(...words);
}

async function check(name, file) {
  const said = await Promise.all(Array.from({ length: PARTS }, (_, n) => new Promise((done) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), name, file, '--game', root], { env: { ...process.env, PART: String(n) }, stdio: ['ignore', 'pipe', 'inherit'] });
    let text = '';
    child.stdout.on('data', (data) => (text += data));
    child.on('close', () => done(text));
  })));
  const results = said.map((text) => JSON.parse(text));
  const errors = [...new Set(results.flatMap((one) => one.errors))];
  console.log(`${errors.length ? '✗' : '✓'} ${name}: ${errors.length ? `${errors.length} to fix` : 'every route plays'}`);
  for (const text of errors) console.log(`    fix   ${text}`);
  for (const text of results[0].todo) console.log(`    to do ${text}`);
  if (errors.length) process.exitCode = 1;
}

async function play(name, checker) {
  const { checkScenario } = await import(pathToFileURL(checker));
  const { readScenario } = await import(pathToFileURL(join(root, 'tools/scenario-files.js')));
  let result;
  try {
    result = await checkScenario(name, readScenario(name));
  } catch (error) {
    result = { errors: [error.message], todo: [] };
  }
  process.stdout.write(JSON.stringify(result));
}
