import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Game } from '../engine/game.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';
import { POSES } from '../moves/pose.js';
import { readScenario } from '../tools/scenario-files.js';

const stageWithMan = () => {
  const stage = new Stage({ room: { spots: {}, things: { man: { size: [1, 2], at: [0, 5] } } } });
  stage.enter('room');
  return stage;
};

test('the stage knows who is walking, and which way the camera sees them go', () => {
  const stage = stageWithMan();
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

test('someone who goes round a corner changes the side they show once, and whoever is put somewhere does not walk', () => {
  const stage = stageWithMan();
  const man = stage.thing('man');
  const wayTo = (degrees) => {
    const angle = (degrees * Math.PI) / 180;
    man.at = [man.at[0] + 0.1 * Math.sin(angle), 0, man.at[2] - 0.1 * Math.cos(angle)];
    stage.update(0.1);
    return man.walk.way;
  };
  assert.deepEqual([0, 30, 43, 46, 43, 40].map(wayTo), ['toward', 'toward', 'toward', 'across', 'across', 'across']);
  assert.deepEqual([30, 40, 43].map(wayTo), ['toward', 'toward', 'toward']);
  man.at = [0, 0, 5];
  stage.update(0.1);
  man.at = [6, 0, 5];
  stage.update(0.1);
  assert.equal(man.walk.speed, 0);
  man.mount = { by: man, at: [0, 0, 0], yaw: 0 }; // someone in a car that drives
  man.at = [6.2, 0, 5];
  assert.equal(stage.walkOf(man, 0.1).speed, 0);
});

test('someone counts as talking only while they speak', () => {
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

test('a stand-in box says which pose it is in', () => {
  const stage = stageWithMan();
  const renderer = new Renderer(FEED.width, FEED.height);
  const looks = POSES.map((pose) => {
    moves.pose.start(stage, withDefaults(moves.pose, { thing: 'man', pose }))(1);
    return renderer.draw(stage, new Map()).pixels.join();
  });
  assert.equal(new Set(looks).size, POSES.length);
});
