// How long everything takes, and where nobody talks. Every scene is played once,
// and each stretch of it without a word is listed, with what goes on meanwhile.
// Use it after taking out lines or actions: what they took has to be gone too.
//
//   node workshop/tools/quiet.mjs lot-13 [--least 1.2] [--scenes "a, b"] [--save times.json] [--game <folder>]
//
// --least: only stretches of at least so many seconds. --save: also writes down how
// long it is from each line to the next, for `workshop/script-page/script_page.py times`.

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { open, options } from './game.mjs';

const { words: [name = 'lot-13'], least = 1.2, scenes: some, save, game: folder } = options(process.argv.slice(2));
const world = await open(name, folder);
const { scenario, routes, autoplay, newGame, config } = world;
const PARTS = Math.min(4, cpus().length);
const isEnding = (id) => Boolean(scenario.scenes[id].result);
const ways = [...routes(scenario)].sort(([a], [b]) => isEnding(b) - isEnding(a));

if (process.env.PART !== undefined) {
  const seen = new Set();
  const runs = [];
  ways.filter((_, i) => i % PARTS === Number(process.env.PART)).forEach(([id, answers]) => {
    if (seen.has(id)) return;
    const run = [];
    let [picture, line, scene, asked, there] = [0, null, null, null, false];
    const note = (what) => run.push({ at: picture / config.FRAMES_PER_SECOND, ...what });
    const game = newGame({
      onMove: ({ beat, seconds }) => note({ move: beat.move, thing: beat.thing ?? beat.take ?? '', seconds: seconds ?? 0 }),
    });
    // On to the first words after it, so that the quiet in between is known as well.
    const over = ({ player }) => player.phase === 'ending' || (there && player.sceneId !== id && Boolean(player.show.subtitle || player.question));
    autoplay(game, answers, over, () => {
      const { player } = game;
      picture += 1;
      if (player.sceneId !== scene) {
        if (scene) seen.add(scene);
        note({ scene: (scene = player.sceneId) });
      }
      there ||= scene === id;
      if (Boolean(player.question) !== Boolean(asked)) {
        asked = player.question;
        note({ asks: Boolean(asked) });
      }
      const { subtitle } = player.show;
      if (subtitle !== line) {
        line = subtitle;
        note(line && !asked ? { who: line.speaker, line: line.line } : { still: true });
      }
    });
    if (game.player.phase === 'ending') seen.add(scene);
    note({ over: true });
    runs.push(run);
  });
  process.stdout.write(JSON.stringify(runs));
} else {
  const part = (PART) => new Promise((done, fail) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { env: { ...process.env, PART }, stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', (piece) => { out += piece; });
    child.on('close', (code) => (code ? fail(new Error(`part ${PART} stopped`)) : done(JSON.parse(out))));
  });
  const runs = (await Promise.all([...Array(PARTS).keys()].map(part))).flat();
  const only = some?.split(',').map((scene) => scene.trim());
  const told = new Map();
  const between = {};
  for (const run of runs) {
    // Scene by scene: from its first moment to that of the next one.
    const starts = run.flatMap(({ scene }, i) => (scene ? [i] : []));
    starts.forEach((from, k) => {
      const { scene, at: began } = run[from];
      const events = run.slice(from + 1, starts[k + 1]);
      const ended = run[starts[k + 1] ?? run.length - 1].at;
      const asks = events.find((event) => event.asks)?.at ?? ended;
      const stretches = [];
      let quiet = began;
      for (const event of [...events.filter((one) => one.line || one.still), { at: asks }]) {
        if (event.at > asks) break;
        if (quiet !== null && event.at - quiet >= Number(least)) {
          const doing = events.filter((one) => one.move && one.seconds >= 0.3 && one.at >= quiet - 0.1 && one.at < event.at).map((one) => `${one.move}${one.thing ? ` ${one.thing}` : ''}`);
          stretches.push(`   ${(quiet - began).toFixed(1).padStart(5)} s  ${(event.at - quiet).toFixed(1)} s without a word: ${[...new Set(doing)].join(', ') || 'nothing at all'}`);
        }
        quiet = event.line ? null : event.at;
      }
      const length = asks - began;
      if (starts[k + 1] === undefined && !isEnding(scene)) return; // the run stopped in it
      const known = told.get(scene);
      if (!known || known.length < length) told.set(scene, { length, stretches });
    });
    // From each line to the next, over the border of a scene too.
    let last = { key: '(start)', at: 0 };
    for (const event of run) {
      const key = event.line ?? (event.asks === true ? '(question)' : event.asks === false ? '(answer)' : event.over ? '(end)' : null);
      if (!key) continue;
      between[`${last.key} > ${key}`] ??= Math.round((event.at - last.at) * 100) / 100;
      last = { key, at: event.at };
    }
  }
  for (const id of Object.keys(scenario.scenes)) {
    const scene = told.get(id);
    if (!scene || (only && !only.includes(id))) continue;
    if (scene.stretches.length || only) console.log(`\n${id}, ${scene.length.toFixed(1)} s\n${scene.stretches.join('\n')}`);
  }
  if (save) writeFileSync(save, `${JSON.stringify(between, null, 1)}\n`);
}
