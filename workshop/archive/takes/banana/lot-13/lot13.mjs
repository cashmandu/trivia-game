// node lot13.mjs <repo> [git ref]: Lot 13 with the banana hallway in its opening. Works on scenario.json and stage.json as they are at that
// ref, and leaves every line alone that says the same as before.
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { pretty } from '../pretty.mjs';
import { hallway } from './hallway.mjs';
import { scenes } from './scenes.mjs';
import { cut } from './cut.mjs';
const [repo, ref = 'origin/main'] = process.argv.slice(2);
const L = `${repo}/scenarios/lot-13/`;
const was = (f) => execFileSync('git', ['-C', repo, 'show', `${ref}:scenarios/lot-13/${f}`], { maxBuffer: 1 << 28 }).toString();
const old = { stage: was('stage.json'), scenario: was('scenario.json') };
const stage = JSON.parse(old.stage), scenario = JSON.parse(old.scenario);
hallway(stage, L);
scenes(scenario, stage, L);
if (!process.env.WHOLE) cut(scenario, stage, L);
const tmp = fs.mkdtempSync('/tmp/join-');
for (const [name, value] of Object.entries({ stage, scenario })) {
  const f = (n, text) => { fs.writeFileSync(`${tmp}/${n}`, text); return `${tmp}/${n}`; };
  const a = f('ours', pretty(value) + '\n'), b = f('base', pretty(JSON.parse(old[name])) + '\n'), c = f('theirs', old[name]);
  const { status } = spawnSync('git', ['merge-file', '-q', a, b, c]);
  let text = fs.readFileSync(a, 'utf8');
  let ok = status === 0;
  try { if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(value)) ok = false; } catch { ok = false; }
  if (!ok) { // take the clashes one by one: ours
    spawnSync('cp', [f('ours2', pretty(value) + '\n'), a]);
    spawnSync('git', ['merge-file', '-q', '--ours', a, b, c]);
    text = fs.readFileSync(a, 'utf8');
    if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(value)) { console.log(name, 'does not join; written plainly'); text = pretty(value) + '\n'; }
  }
  fs.writeFileSync(`${L}${name}.json`, text);
}
console.log('written');
