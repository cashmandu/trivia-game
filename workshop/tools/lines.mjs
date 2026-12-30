// Compares what the game says with its script, for a mission that has a script page.
//
//   node workshop/tools/lines.mjs <scenario> [--short] [--game <folder>]
//
// Every edit of a script goes through that page (workshop/script-page/README.md),
// so a line that only the game has was changed past it. Lists lines that only the
// script has too: they were edited there and wait to be built. Leaves out what is
// still a draft. --short lists only what was changed past the page, as ready.mjs
// needs it.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { options } from './game.mjs';

const { words: [name], game = fileURLToPath(new URL('../..', import.meta.url)), short } = options(process.argv.slice(2), ['short']);
if (!name) throw new Error('Usage: node workshop/tools/lines.mjs <scenario>');
const root = resolve(game);
const file = join(root, `workshop/script-page/${name}.txt`);

if (existsSync(file)) {
  const { scenes, pools = {} } = JSON.parse(readFileSync(join(root, 'scenarios', name, 'scenario.json'), 'utf8'));
  const script = [...inScript(readFileSync(file, 'utf8'))];
  const said = [...inGame(Object.values(scenes).map(({ beats }) => beats))].map((line) => ({ line, sound: sounds(line, pools) }));
  const past = said.filter(({ sound }) => !script.some((one) => sound.test(one)));
  for (const { line } of past) console.log(`the game says "${line}", but its script doesn't: edit it on the script page first (workshop/script-page/README.md)`);
  if (!short) {
    for (const one of script) if (!said.some(({ sound }) => sound.test(one))) console.log(`not built yet: "${one}"`);
    console.log(`${said.length - past.length} lines are the same in both`);
  }
} else if (!short) console.log(`${name} has no script page`);

/** The spoken lines of a script. How the file is written is in script_page.py. */
function inScript(text) {
  const lines = new Set();
  let draft = false;
  for (const row of text.split('\n')) {
    if (row.startsWith('% ')) draft = row.trim() === '% draft';
    else if (row && !draft && !/^[=~?&+@-] /.test(row)) lines.add(row.slice(row.indexOf(': ') + 2));
  }
  return lines;
}

/** Everything that somebody says in the scenes. */
function inGame(part, lines = new Set()) {
  if (Array.isArray(part)) for (const each of part) inGame(each, lines);
  else if (part && typeof part === 'object') {
    if (typeof part.line === 'string') lines.add(part.line);
    else inGame(Object.values(part), lines);
  }
  return lines;
}

/** What a line can sound like. One with a blank such as {capital.city} stands in the script with one example, so any word of that pool will do. */
function sounds(line, pools) {
  const plain = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = line.split(/\{(\w+)\.\w+\}/).map((part, i) => (i % 2 ? `(?:${pools[part].flatMap(Object.values).map((word) => plain(String(word))).join('|')})` : plain(part)));
  return new RegExp(`^${parts.join('')}$`);
}
