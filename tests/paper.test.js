import test from 'node:test';
import assert from 'node:assert/strict';
import { Camera } from '../engine/camera.js';
import { drawStrip } from '../engine/paper.js';
import { Stage } from '../engine/stage.js';
import { Surface, color } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';

const FRAME = 1 / 12;
const table = { shape: 'model', model: 'models/table.json', size: [2, 1, 2], at: [0, 3], catches: true };
const stageWith = (things = {}) => {
  const stage = new Stage({ room: { floors: [{ area: [-9, -9, 9, 9], color: '#808080' }], spots: {}, things } });
  stage.enter('room');
  return stage;
};
const paper = { color: '#ffffff', form: 'strip', size: 0.15, flutters: 1 };
const wait = (stage, seconds) => {
  for (let i = 0; i < Math.round(seconds * 12); i++) stage.update(FRAME);
};

test('the air stops paper soon after it bursts out, and then it sinks slowly', () => {
  const stage = stageWith();
  stage.burst({ at: [0, 4, 0], count: 60, speed: 10, ...paper });
  wait(stage, 1);
  assert.ok(stage.bits.every(({ at }) => Math.hypot(at[0], at[2]) < 2.2), 'none flies across the room');
  const speeds = stage.bits.map(({ velocity }) => -velocity[1]);
  assert.ok(Math.min(...speeds) > 0.4 && Math.max(...speeds) < 1.6, `${Math.min(...speeds)} to ${Math.max(...speeds)} metres a second`);
});

test('what lands on something that catches it lies there, and the rest on the floor', () => {
  const stage = stageWith({ table });
  stage.burst({ at: [0, 2, 3], count: 200, speed: 14, ...paper });
  wait(stage, 5);
  assert.ok(stage.bits.every(({ landed }) => landed));
  const over = ({ at }) => Math.abs(at[0]) < 1 && Math.abs(at[2] - 3) < 1;
  const [on, beside] = [stage.bits.filter(over), stage.bits.filter((bit) => !over(bit))];
  assert.ok(on.length > 20 && beside.length > 20, `${on.length} on it, ${beside.length} beside it`);
  assert.ok(on.filter(({ at }) => Math.abs(at[1] - 1.02) < 1e-9).length > on.length * 0.8, 'most of those over the table lie on it');
  assert.ok(beside.every(({ at }) => Math.abs(at[1] - 0.02) < 1e-9));
});

test('a number says how high up its flat part is, and nothing catches while it is hidden or not told to', () => {
  const highest = (thing) => {
    const stage = stageWith({ table: { ...table, ...thing } });
    stage.burst({ at: [0, 2, 3], count: 30, speed: 1, ...paper });
    wait(stage, 5);
    return Math.max(...stage.bits.map(({ at }) => at[1]));
  };
  assert.ok(Math.abs(highest({ catches: 0.4 }) - 0.42) < 1e-9);
  assert.ok(Math.abs(highest({ hidden: true }) - 0.02) < 1e-9);
  assert.ok(Math.abs(highest({ catches: undefined }) - 0.02) < 1e-9);
});

test('what bursts out from under the top of a table falls to the floor, not up onto it', () => {
  const stage = stageWith({ table });
  stage.burst({ at: [0, 0.5, 3], count: 20, speed: 0.5, color: '#ffffff', size: 0.05 });
  wait(stage, 2);
  assert.ok(stage.bits.every(({ at }) => Math.abs(at[1] - 0.02) < 1e-9));
});

test('a strip lies flat once it has landed, and is long and thin', () => {
  const seen = (pitch) => {
    const camera = new Camera();
    Object.assign(camera, { at: [0, pitch < -80 ? 0.4 : 0, 0], yaw: 0, pitch });
    const surface = new Surface(320, 180);
    surface.fill('#000000');
    const renderer = { view: camera.view(320, 180), surface, depth: new Float32Array(320 * 180) };
    const at = pitch < -80 ? [0, 0.02, 0.01] : [0, 0.02, 2];
    drawStrip(renderer, { at, size: 0.6, seed: 0, landed: true }, () => [1, 1, 1], () => color('#ffffff'));
    return surface.pixels.filter((paint) => paint === color('#ffffff')).length;
  };
  const above = seen(-89);
  assert.ok(above > 300, `${above} pixels from above`);
  assert.ok(seen(-20) < above * 0.6, `${seen(-20)} pixels from the side`);
});

test('a sheet that flutters down swings to both sides, never sinks below where it ends up, and lies there', () => {
  const stage = stageWith({ sheet: { shape: 'box', size: [0.8, 0.006, 0.6], at: [0, 3, 2] } });
  const settings = withDefaults(moves.flutter, { thing: 'sheet', to: [0.2, 1, 2.2], lean: 10 });
  const seconds = moves.flutter.pace(stage, settings);
  assert.ok(seconds > 1.5 && seconds < 3, `${seconds} seconds for 2 metres`);
  const step = moves.flutter.start(stage, { ...settings, seconds });
  const sheet = stage.thing('sheet');
  const aside = [];
  for (let i = 0; i <= 48; i++) {
    step(i / 48);
    assert.ok(sheet.at[1] >= 1 - 1e-9);
    aside.push(sheet.at[0] - (0.2 * i) / 48);
  }
  assert.ok(Math.min(...aside) < -0.15 && Math.max(...aside) > 0.15);
  [0.2, 1, 2.2].forEach((value, i) => assert.ok(Math.abs(sheet.at[i] - value) < 1e-9));
  assert.ok(Math.abs(sheet.roll) < 1e-9 && Math.abs(sheet.tip - 10) < 1e-9);
});
