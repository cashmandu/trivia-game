import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, playEveryScene } from '../workshop/tools/game.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('the tools see every scene from its beginning to its end, each once', async () => {
  const world = await open('_template');
  const seen = new Map();
  const played = playEveryScene(world, {
    eachFrame(_, scene, seconds) {
      if (!seen.has(scene)) assert.ok(seconds < 0.1, `${scene} is seen from ${seconds} s on`);
      seen.set(scene, seconds);
    },
  });
  assert.deepEqual([...seen.keys()].sort(), Object.keys(world.scenario.scenes).sort());
  assert.deepEqual([...played].sort(), [...seen.keys()].sort());
  for (const [scene, seconds] of seen) if (scene !== 'briefing') assert.ok(seconds > 1, `only ${seconds} s of ${scene}`);
});

test('tuning.mjs says what a scene still lacks, a line each', () => {
  // A game of its own in another folder, because other tests look at every mission there is.
  const folder = mkdtempSync(join(tmpdir(), 'tuning-test-'));
  try {
    for (const part of ['engine', 'moves', 'interface', 'tools', 'shared/sounds', 'package.json', 'scenarios/_template']) cpSync(join(root, part), join(folder, part), { recursive: true });
    const file = join(folder, 'scenarios/_template/scenario.json');
    const scenario = JSON.parse(readFileSync(file, 'utf8'));
    scenario.scenes.gate.question.options[0].reply = 'No. Six.';
    writeFileSync(file, JSON.stringify(scenario));
    const said = execFileSync(process.execPath, [join(root, 'workshop/tools/tuning.mjs'), '_template', '--short', '--game', folder], { encoding: 'utf8' }).trim().split('\n');
    assert.ok(said.some((line) => /^gate: \d+\.\d s, Carter walks to "before the gate" without a sound/.test(line)), said.join('\n'));
    assert.ok(said.some((line) => /^gate: only one reply begins with a yes or a no/.test(line)), said.join('\n'));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
