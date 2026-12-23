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

test('light falls in clean bands, without speckles', () => {
  const lit = {
    ambient: '#404040',
    lights: [{ at: [-1, 1.6, 3], color: '#a08060', reach: 6 }, { at: [2, 2, 3], color: '#806040', reach: 5 }],
    walls: [{ from: [-20, 4], to: [20, 4], height: 9, base: -4, color: '#808080' }],
    spots: { here: { at: [0, 0] } },
  };
  const stage = new Stage({ lit });
  stage.enter('lit');
  stage.standAt('here');
  const surface = new Renderer(FEED.width, FEED.height).draw(stage, new Map());
  const jumps = [];
  for (let x = 1; x < FEED.width; x++) {
    if (Math.abs((surface.get(x, 90) & 255) - (surface.get(x - 1, 90) & 255)) > 4) jumps.push(x);
  }
  assert.ok(jumps.length >= 3, 'the light does change along the wall');
  assert.ok(jumps.every((x, i) => i === 0 || x - jumps[i - 1] > 3), `bands too thin, at ${jumps}`);
});
