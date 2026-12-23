import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { missingLetters, textWidth, wrapText } from '../engine/font.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { color } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';

const room = {
  ambient: '#ffffff',
  sky: '#000000',
  spots: { here: { at: [0, 0] } },
  things: { crate: { size: [1, 1], at: [0, 1.1, 5], color: '#ff0000' }, behind: { size: [9, 9], at: [0, -4, 9], color: '#0000ff' } },
};
const stageWith = () => {
  const stage = new Stage({ room });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const run = (stage, beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));

test('near things hide far ones, at the size the lens gives them', () => {
  const surface = new Renderer(FEED.width, FEED.height).draw(stageWith(), new Map(), { standIns: false });
  const row = Array.from({ length: FEED.width }, (_, x) => surface.get(x, 90));
  const red = row.filter((paint) => paint === color('#ff0000')).length;
  // One metre wide, five away, 76 degree lens: 41 pixels less the darker edge.
  assert.ok(red >= 34 && red <= 41, `${red} red pixels`);
  assert.ok(row.includes(color('#0000ff')));
});

test('a card high overhead still shows its face to someone looking up at it', () => {
  const stage = stageWith();
  stage.thing('behind').visible = false;
  Object.assign(stage.thing('crate'), { at: [0, 6, 1] });
  Object.assign(stage.camera, stage.camera.anglesTo(stage.place('crate')));
  const surface = new Renderer(FEED.width, FEED.height).draw(stage, new Map(), { standIns: false });
  const column = Array.from({ length: FEED.height }, (_, y) => surface.get(FEED.width / 2, y));
  // One metre tall and five away: 41 pixels if it faced them exactly, 9 if it stayed upright.
  assert.ok(column.filter((paint) => paint === color('#ff0000')).length > 24);
});

test('every pixel is solid', () => {
  const surface = new Renderer(FEED.width, FEED.height).draw(stageWith(), new Map());
  assert.ok(surface.pixels.every((paint) => paint >>> 24 === 255));
});

test('a fall aimed at the camera ends on the lens', () => {
  const stage = stageWith();
  run(stage, { move: 'fall', thing: 'crate', onto: 'camera' })(1);
  const [x, y, z] = stage.place('crate');
  assert.ok(Math.hypot(x, y - 1.6, z) < 0.4);
});

test('looking turns the short way and lands on the target', () => {
  const stage = stageWith();
  stage.camera.yaw = 350;
  const step = run(stage, { move: 'look', at: 'crate' });
  step(0.5);
  assert.ok(stage.camera.yaw > 349);
  step(1);
  assert.ok(Math.abs(stage.camera.yaw - 360) < 0.01);
});

test('Spanish and accented names can be drawn', () => {
  assert.deepEqual(missingLetters('¡No subas al coche! ¿Señora? DALÍ é ü ç “…”'), []);
  assert.equal(textWidth('DALÍ'), textWidth('DALI'));
});

test('wrapped lines fit', () => {
  for (const line of wrapText('A marble cubist head topples off its pedestal', 90)) assert.ok(textWidth(line) <= 90);
});
