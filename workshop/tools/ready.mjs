// Is it ready for a pull request? Runs every check of the workshop on a
// mission, and on main without your change, and lists only what it made worse.
//
//   npm run ready -- <scenario> [scenario ...]
//   node workshop/tools/ready.mjs <scenario> [--everything] [--speed] [--main <folder>]
//
// Without a name it looks at what you changed: one mission, or both if you
// changed engine/, moves/, interface/ or shared/. It never changes your files.
//
// --everything   lists what was there before you as well, for a new mission or a review
// --speed        also compares how fast pictures are drawn; let nothing else run meanwhile
// --main         a folder with the version to compare with, if not main
//
// Takes about 7 minutes for one mission and 12 for both, on four processors.

import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { options } from './game.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const SHARED = ['engine', 'moves', 'interface', 'shared']; // folders that reach every mission
const AT_ONCE = Math.min(4, cpus().length);
const SLOWER = 0.05; // part of the time to draw a picture that nobody can measure reliably
const BROKEN = 'could not run'; // how a tool that stopped with an error is listed
const running = new Set();
const TOOLS = {
  tuning: 'fine-tuning that is missing',
  angles: 'people who walk one way and show another',
  steps: 'legs that go too fast, or feet that slide',
  flash: 'people who twitch or flip',
  clashes: 'things that go through each other, or fall wrongly',
  lines: 'lines that were changed past the script page',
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

/** The main that this branch started from or last brought in, in a folder of its own, or null without git. */
function checkOut() {
  attempt(() => git('fetch', '--quiet', 'origin', 'main'));
  const newer = Number(attempt(() => git('rev-list', '--count', 'HEAD..origin/main')));
  if (newer) console.log(`Main has ${newer} newer ${newer === 1 ? 'change' : 'changes'}. Bring them in first (git merge origin/main) and run this again after that, because only then it counts.\n`);
  const folder = join(mkdtempSync(join(tmpdir(), 'ready-')), 'main');
  return attempt(() => (git('worktree', 'add', '--detach', '--quiet', folder, git('merge-base', 'HEAD', 'origin/main')), folder));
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
    for (const tool of Object.keys(TOOLS)) jobs.push({ name, tool, now: run(`${tool}.mjs`, name, '--short'), old: old && known(tool, name, old) });
  }
  for (const { name, tool, now, old } of jobs) report(name, TOOLS[tool], await now, await old);
  await play(names);
  if (speed) for (const name of names) await time(name);
  console.log(bad ? `\nNot ready yet: ${bad} ${bad === 1 ? 'thing' : 'things'} to look at. Film the second it names, and mend it or say in the pull request why it is meant.` : '\n✓ Ready, as far as a computer can tell.');
  console.log(`\nWhat no tool sees: film every scene you changed, and look at it picture by picture.
   node workshop/tools/film.mjs ${names[0]} "<scene>" sheet.png
Then go through "Before you call it finished" at the end of docs/guides/animation.md.`);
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
  const earlier = counted(old ? findings(old) : []);
  const fresh = findings(now).filter(({ key }) => {
    const left = earlier.get(key) ?? 0;
    if (left) earlier.set(key, left - 1);
    return !left || key.startsWith(BROKEN);
  });
  bad += fresh.length;
  console.log(`${fresh.length ? '✗' : '✓'} ${name}: ${about}${fresh.length ? '' : ': nothing new'}`);
  for (const { text } of fresh) console.log(`    ${text}`);
}

/** What a tool found, a line each. Seconds and sizes don't count as a difference: they shift with every change. */
function findings(said) {
  return said.split('\n').filter(Boolean).map((text) => ({ text, key: text.replace(/\d+(\.\d+)?/g, '#') }));
}

function counted(list) {
  const times = new Map();
  for (const { key } of list) times.set(key, (times.get(key) ?? 0) + 1);
  return times;
}

/** What a tool says about main. It is kept until main or the tools change, because it is the same every time. */
async function known(tool, name, folder) {
  const commit = attempt(() => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: folder, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  const tools = createHash('sha1').update(readFileSync(join(HERE, `${tool}.mjs`))).update(readFileSync(join(HERE, 'game.mjs'))).digest('hex');
  const kept = !main && commit && join(tmpdir(), 'ready-kept', `${commit}-${tools}-${name}-${tool}.txt`);
  if (kept && existsSync(kept)) return readFileSync(kept, 'utf8');
  const said = await run(`${tool}.mjs`, name, '--short', '--game', folder);
  if (kept) {
    mkdirSync(dirname(kept), { recursive: true });
    writeFileSync(kept, said);
  }
  return said;
}

/** Runs one of the tools of this folder, a few at a time, and gives what it says. */
async function run(tool, ...rest) {
  while (running.size >= AT_ONCE) await Promise.race(running);
  const job = start([process.execPath, join(HERE, tool), ...rest]);
  running.add(job);
  try {
    return await job;
  } finally {
    running.delete(job);
  }
}

function start([program, ...rest]) {
  return new Promise((done) => {
    const child = spawn(program, rest, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    let [said, wrong] = ['', ''];
    child.stdout.on('data', (data) => (said += data));
    child.stderr.on('data', (data) => (wrong += data));
    child.on('close', (code) => {
      if (code && wrong) said += `\n${BROKEN}: ${/^\w*Error: .*/m.exec(wrong)?.[0] ?? wrong.trim().split('\n')[0]}\n`;
      done(said);
    });
  });
}

/** How long a picture takes to draw, on main and now, twice each in turn. */
async function time(name) {
  const middle = async (...rest) => Number(/(\d+) ms in the middle/.exec(await run('speed.mjs', name, ...rest))?.[1]);
  if (!before || !existsSync(join(before, 'scenarios', name))) return console.log(`${name}: ${await middle()} ms for a picture`);
  const times = { old: [], now: [] };
  for (let i = 0; i < 2; i++) {
    times.old.push(await middle('--game', before));
    times.now.push(await middle());
  }
  const [old, now] = [Math.min(...times.old), Math.min(...times.now)];
  const slower = now / old - 1 > SLOWER;
  bad += slower;
  console.log(`${slower ? '✗' : '✓'} ${name}: a picture takes ${now} ms to draw, and ${old} on main`);
}
