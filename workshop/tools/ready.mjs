// Is it ready for a pull request? Runs every check of the workshop on a
// mission, and on main as well, and lists only what your change made worse.
//
//   npm run ready -- <scenario> [scenario ...]
//   node workshop/tools/ready.mjs <scenario> [--everything] [--speed] [--main <folder>]
//
// Without a name it looks at what you changed: one mission, or both if you
// changed engine/, moves/, interface/ or shared/. It never changes your files.
//
// --everything   lists what was there before you as well, for a new mission or a review
// --speed        also compares how fast pictures are drawn; let nothing else run meanwhile
// --main         a folder with the version to compare with, if not the newest main
//
// Takes about 3 minutes a mission, and 5 more for the tests, on four processors.

import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { options } from './game.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const SHARED = ['engine', 'moves', 'interface', 'shared']; // folders that reach every mission
const AT_ONCE = Math.min(4, cpus().length);
const TOOLS = {
  tuning: 'fine-tuning that is missing',
  angles: 'people who walk one way and show another',
  steps: 'legs that go too fast, or feet that slide',
  flash: 'people who twitch or flip',
  clashes: 'things that go through each other, or fall wrongly',
};

const { words, everything, speed, main } = options(process.argv.slice(2), ['everything', 'speed']);
const git = (...rest) => execFileSync('git', rest, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const attempt = (what) => {
  try {
    return what();
  } catch {
    return null;
  }
};

const temporary = main ? null : checkOut();
const before = main ? resolve(main) : temporary;
let bad = 0;
try {
  const names = words.length ? words : changed();
  if (!names.length) console.log('Nothing in the game has changed. Name a mission to look at it anyway.');
  else await look(names);
} finally {
  if (temporary) attempt(() => git('worktree', 'remove', '--force', temporary));
  if (temporary) rmSync(temporary, { recursive: true, force: true });
}
process.exitCode = bad ? 1 : 0;

/** The newest main in a folder of its own, or null without git or the internet. */
function checkOut() {
  attempt(() => git('fetch', '--quiet', 'origin', 'main'));
  const folder = join(mkdtempSync(join(tmpdir(), 'ready-')), 'main');
  return attempt(() => (git('worktree', 'add', '--detach', '--quiet', folder, 'origin/main'), folder));
}

/** The missions that what you changed can be seen in. */
function changed() {
  const from = attempt(() => git('merge-base', 'HEAD', 'origin/main'));
  const files = from ? [...git('diff', '--name-only', from).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')] : [];
  const missions = readdirSync(join(ROOT, 'scenarios')).filter((name) => !name.startsWith('_') && existsSync(join(ROOT, 'scenarios', name, 'scenario.json')));
  if (files.some((file) => SHARED.includes(file.split('/')[0]))) return missions;
  return missions.filter((name) => files.some((file) => file.startsWith(`scenarios/${name}/`)));
}

async function look(names) {
  console.log(`Looking at ${names.join(' and ')}${before && !everything ? ', compared with main' : ''}\n`);
  if (!before && !everything) console.log('There is no main to compare with here, so this lists everything.\n');
  const jobs = [];
  for (const name of names) {
    const old = before && !everything && existsSync(join(before, 'scenarios', name, 'scenario.json')) ? before : null;
    for (const tool of Object.keys(TOOLS)) jobs.push({ name, tool, now: run(`${tool}.mjs`, name), old: old && run(`${tool}.mjs`, name, '--game', old) });
  }
  for (const { name, tool, now, old } of jobs) report(name, TOOLS[tool], await now, await old);
  await play(names);
  if (speed) for (const name of names) await time(name);
  console.log(bad ? `\nNot ready yet: ${bad} ${bad === 1 ? 'thing' : 'things'} to look at. Film the second it names, and mend it or say in the pull request why it is meant.` : '\n✓ Ready, as far as a computer can tell.');
  console.log(`\nWhat no tool sees: film every scene you changed, and look at it picture by picture.
   node workshop/tools/film.mjs ${names[0]} "<scene>" sheet.png
Then go through docs/standard.md, "Before you call it finished".`);
}

/** The routes and the tests, one after the other, because each uses the whole computer. */
async function play(names) {
  const checked = await run('quick-check.mjs', ...names);
  const wrong = checked.split('\n').filter((line) => /^\s+fix /.test(line));
  bad += wrong.length;
  console.log(wrong.length ? `✗ routes that don't play\n${wrong.join('\n')}` : '✓ every route plays');
  const files = readdirSync(join(ROOT, 'tests')).filter((file) => file.endsWith('.test.js')).map((file) => join('tests', file));
  const tested = await start([process.execPath, '--test', '--test-reporter', 'tap', '--test-skip-pattern', 'has no errors', ...files]);
  const failed = tested.split('\n').filter((line) => /^\s*not ok/.test(line) && !/\.test\.js$/.test(line));
  bad += failed.length;
  console.log(failed.length ? `✗ tests that fail\n${failed.map((line) => `    ${line.trim().replace(/^not ok \d+ - /, '')}`).join('\n')}` : '✓ every test passes');
}

/** Lists what one tool finds now and did not find before. */
function report(name, about, now, old) {
  const known = counted(old ? findings(old) : []);
  const fresh = findings(now).filter(({ key }) => {
    const left = known.get(key) ?? 0;
    if (left) known.set(key, left - 1);
    return !left;
  });
  bad += fresh.length;
  console.log(`${fresh.length ? '✗' : '✓'} ${name}: ${about}${fresh.length ? '' : ': nothing new'}`);
  for (const { text } of fresh) console.log(`    ${text}`);
}

/** What a tool found, a line each with the scene it is in. Seconds and sizes don't count as a difference: they shift with every change. */
function findings(said) {
  const list = [];
  let scene = '';
  for (const line of said.split('\n')) {
    if (!line.trim() || /^\d+ .* scenes( of .*)?(, .*)?$/.test(line)) continue;
    if (/^\S/.test(line)) scene = line.trim();
    else list.push(line.trim());
    if (/^\S/.test(line) && line.includes(': ') && !/^\S.*:\s*\S+$/.test(line)) continue;
    if (/^\s/.test(line)) list[list.length - 1] = `${scene}: ${line.trim()}`;
  }
  return list.map((text) => ({ text, key: text.replace(/\d+(\.\d+)?/g, '#').replace(/, worst at #/, '') }));
}

function counted(list) {
  const times = new Map();
  for (const { key } of list) times.set(key, (times.get(key) ?? 0) + 1);
  return times;
}
