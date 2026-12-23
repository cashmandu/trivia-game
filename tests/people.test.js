import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Game } from '../engine/game.js';
import { Stage } from '../engine/stage.js';
import { CLEAR, Surface } from '../engine/surface.js';
import { POSES } from '../moves/pose.js';
import { person } from '../shared/art/person.js';
import { readScenario } from '../tools/scenario-files.js';

const still = { walk: { speed: 0, across: 0, away: 0 }, pose: 'stand', poseFrom: 'stand', poseAmount: 1 };
const picture = (art, time, thing) => {
  const surface = new Surface(...art.size);
  art.draw(surface, { time, thing: { ...still, ...thing } });
  return surface.pixels.join();
};
const someone = person();

test('talking, walking, leaving and every pose each look different', () => {
  const looks = [
    {},
    { talking: true },
    { walk: { speed: 1.4, across: 1, away: 0 } },
    { walk: { speed: 1.4, across: 0, away: 1 } },
    ...POSES.slice(1).map((pose) => ({ pose })),
  ].map((thing) => picture(someone, 1.2, thing));
  assert.equal(new Set(looks).size, looks.length);
});

test('the picture is the same every time for the same moment', () => {
  assert.equal(picture(someone, 2.5, {}), picture(someone, 2.5, {}));
});

test('everyone in the gala draws, with their feet on the ground', async () => {
  const folder = new URL('../scenarios/gala/art/', import.meta.url);
  const { rooms } = readScenario('gala');
  const placed = Object.values(rooms).flatMap((room) => Object.values(room.things));
  for (const file of readdirSync(folder)) {
    const art = await import(new URL(file, folder));
    if (['invitation.js', 'sunflower.js', 'carter-hands.js'].includes(file)) continue;
    const surface = new Surface(...art.size);
    art.draw(surface, { time: 1, thing: still });
    assert.ok(surface.pixels.slice(-2 * surface.width).some((paint) => paint !== CLEAR), `${file} floats`);
    for (const { size } of placed.filter((thing) => thing.art === `art/${file}`)) {
      assert.ok(Math.abs(art.size[0] / art.size[1] - size[0] / size[1]) < 0.02, `${file} is stretched in stage.json`);
    }
  }
});

test('the stage knows who is walking, and which way the camera sees them go', () => {
  const stage = new Stage({ room: { spots: {}, things: { man: { size: [1, 2], at: [0, 5] } } } });
  stage.enter('room');
  const man = stage.thing('man');
  man.at = [0.1, 0, 5];
  stage.update(0.1);
  assert.ok(Math.abs(man.walk.speed - 1) < 1e-6 && Math.abs(man.walk.across - 1) < 1e-6);
  stage.camera.yaw = 90;
  man.at = [0.2, 0, 5];
  stage.update(0.1);
  assert.ok(Math.abs(man.walk.away - 1) < 1e-6);
  stage.update(0.1);
  assert.equal(man.walk.speed, 0);
});

test('a mouth moves only while its owner speaks', () => {
  const game = new Game(readScenario('_moves'));
  game.player.goTo('act');
  const seen = [];
  for (let i = 0; i < 12 * 8; i++) {
    game.update(1 / 12);
    seen.push([game.player.show.subtitle !== null, game.stage.thing('runner').talking]);
  }
  assert.ok(seen.some(([speaking]) => speaking));
  assert.ok(seen.every(([speaking, talking]) => speaking === talking));
});
