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
    const pointing = (hand, ...then) => [{ move: 'reach', thing: `${hand} arm`, inFront: [hand === 'left' ? -0.2 : 0.2, -0.1, 0.5], pose: 'point' }, ...then, { pause: 4 }, { move: 'reach', thing: `${hand} arm`, away: true }];
    scenario.scenes.gate.beats.unshift({ speaker: 'pip', line: 'Over there.' }, ...pointing('left', { move: 'reach', thing: 'left arm', inFront: [-0.2, -0.13, 0.5] }), ...pointing('right'));
    writeFileSync(file, JSON.stringify(scenario));
    const rooms = join(folder, 'scenarios/_template/stage.json');
    const stage = JSON.parse(readFileSync(rooms, 'utf8'));
    stage.rooms.gatehouse.things.pillar = { shape: 'box', size: [0.5, 2.5, 0.5], at: [-0.8, 3.6], color: '#808080' };
    stage.rooms.gatehouse.things.bench = { shape: 'box', size: [0.5, 0.5, 0.5], at: [-0.6, 3.2], color: '#808080' };
    for (const hand of ['left', 'right']) stage.rooms.gatehouse.things[`${hand} arm`] = { shape: 'arm', hand, size: [0.25, 0.31], at: [0, 0], hidden: true };
    stage.rooms.gatehouse.things.ball = { shape: 'box', size: [0.1, 0.1, 0.1], at: [0.2, 1.45, -2.45], color: '#808080' };
    writeFileSync(rooms, JSON.stringify(stage));
    const said = execFileSync(process.execPath, [join(root, 'workshop/tools/tuning.mjs'), '_template', '--short', '--game', folder], { encoding: 'utf8' }).trim().split('\n');
    assert.ok(said.some((line) => /^gate: \d+\.\d s, knight speaks from behind "pillar"/.test(line)), said.join('\n'));
    assert.ok(!said.some((line) => line.includes('bench')), 'what is below the face hides nothing');
    assert.ok(said.some((line) => /^gate: \d+\.\d s, the left arm bobs while it is held up/.test(line)), said.join('\n'));
    assert.ok(said.some((line) => /^gate: \d+\.\d s, the left arm is up for 4 s/.test(line)), said.join('\n'));
    assert.ok(said.some((line) => /^gate: \d+\.\d s, the left arm is only up when the words are over/.test(line)), said.join('\n'));
    assert.ok(!said.some((line) => line.includes('the right arm')), 'the ball is in that hand');
    assert.ok(said.some((line) => /^gate: \d+\.\d s, Carter walks to "before the gate" without a sound/.test(line)), said.join('\n'));
    assert.ok(said.some((line) => /^gate: only one reply begins with a yes or a no/.test(line)), said.join('\n'));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('clashes.mjs finds what stands still in front of a steering wheel', () => {
  const folder = mkdtempSync(join(tmpdir(), 'clashes-test-'));
  try {
    for (const part of ['engine', 'moves', 'interface', 'tools', 'shared/sounds', 'package.json', 'scenarios/_template']) cpSync(join(root, part), join(folder, part), { recursive: true });
    const [story, rooms, model] = ['scenario.json', 'stage.json', 'car.json'].map((file) => join(folder, 'scenarios/_template', file));
    const scenario = JSON.parse(readFileSync(story, 'utf8'));
    scenario.scenes.gate.beats.unshift({ move: 'drive', thing: 'car', to: [4, 2], seconds: 1 });
    writeFileSync(story, JSON.stringify(scenario));
    const stage = JSON.parse(readFileSync(rooms, 'utf8'));
    Object.assign((stage.rooms ?? stage).gatehouse.things, {
      car: { shape: 'model', size: [2, 1.5, 4], at: [4, 8], model: 'car.json' },
      'steering wheel': { shape: 'box', size: [0.4, 0.4, 0.1], on: 'car', part: 'steering wheel', at: [0.4, 0.7, -0.7], facing: 'north' },
    });
    writeFileSync(rooms, JSON.stringify(stage));
    const linesWithLeverAt = (z) => {
      writeFileSync(model, JSON.stringify({ size: [2, 1.5, 4], parts: [{ block: [0.2, 0.02, 0.02], at: [0.4, 0.9, z] }] }));
      const said = execFileSync(process.execPath, [join(root, 'workshop/tools/clashes.mjs'), '_template', '--scenes', 'gate', '--short', '--game', folder], { encoding: 'utf8' });
      return said.split('\n').filter((line) => line.includes('something of car stands still in front of steering wheel'));
    };
    assert.equal(linesWithLeverAt(-0.65).length, 1, 'a lever 5 cm in front of it');
    assert.equal(linesWithLeverAt(-0.75).length, 0, 'and one behind it');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('quiet.mjs finds a stretch without a word, and how long it is from line to line', () => {
  const folder = mkdtempSync(join(tmpdir(), 'quiet-test-'));
  try {
    for (const part of ['engine', 'moves', 'interface', 'tools', 'shared/sounds', 'package.json', 'scenarios/_template']) cpSync(join(root, part), join(folder, part), { recursive: true });
    const file = join(folder, 'scenarios/_template/scenario.json');
    const scenario = JSON.parse(readFileSync(file, 'utf8'));
    scenario.scenes.shield.beats.splice(1, 0, { pause: 4 }, { speaker: 'knight', line: 'Or not.' });
    writeFileSync(file, JSON.stringify(scenario));
    const times = join(folder, 'times.json');
    const said = execFileSync(process.execPath, [join(root, 'workshop/tools/quiet.mjs'), '_template', '--least', '3', '--save', times, '--game', folder], { encoding: 'utf8' });
    assert.match(said, /shield, \d+\.\d s\n +\d\.\d s +4\.\d s without a word: nothing at all/);
    assert.ok(Math.abs(JSON.parse(readFileSync(times, 'utf8'))['Catch. > Or not.'] - 5.35) < 0.2, 'the line, the quiet after it and the pause');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
