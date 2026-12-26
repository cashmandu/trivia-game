import test from 'node:test';
import assert from 'node:assert/strict';
import { toRadians } from '../engine/camera.js';
import { CAMERA, FEED } from '../engine/config.js';
import { missingLetters, textWidth, wrapText } from '../engine/font.js';
import { lettering, lettersMissing } from '../engine/lettering.js';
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
  // One metre wide and five away, less the darker edge.
  const metre = FEED.width / 2 / Math.tan(toRadians(CAMERA.horizontalFieldOfView) / 2) / 5;
  assert.ok(red >= metre * 0.83 && red <= metre + 1, `${red} red pixels`);
  assert.ok(row.includes(color('#0000ff')));
});

test('a card high overhead still shows its face to someone looking up at it', () => {
  const stage = stageWith();
  stage.thing('behind').visible = false;
  Object.assign(stage.thing('crate'), { at: [0, 6, 1] });
  Object.assign(stage.camera, stage.camera.anglesTo(stage.place('crate')));
  const surface = new Renderer(FEED.width, FEED.height).draw(stage, new Map(), { standIns: false });
  const column = Array.from({ length: FEED.height }, (_, y) => surface.get(FEED.width / 2, y));
  // One metre tall and five away: 36 pixels if it faced them exactly, 8 if it stayed upright.
  assert.ok(column.filter((paint) => paint === color('#ff0000')).length > 24);
});

test('lying on one side turns the picture a quarter round, lit as before', () => {
  const lamp = { shape: 'box', size: [0.1, 0.1, 0.1], at: [1, 3, 3], glow: true, light: { reach: 9 } };
  const things = { crate: { shape: 'box', size: [1, 0.4, 1], at: [0.5, 1.7, 5], color: '#c08040' }, lamp };
  const stage = new Stage({ room: { sky: '#000000', spots: room.spots, things } });
  stage.enter('room');
  stage.standAt('here');
  const shot = () => new Renderer(100, 100).draw(stage, new Map(), { standIns: false }).pixels.slice();
  const upright = shot();
  stage.camera.lean = 90;
  const lying = shot();
  const same = upright.filter((paint, i) => paint === lying[(99 - (i % 100)) * 100 + Math.floor(i / 100)]).length;
  assert.ok(same > 9900, `${same} of 10,000 pixels are where they should be`);
  assert.ok(new Set(upright).size > 5);
});

test('ornate signs fill their plate and get smaller with it', () => {
  const lettersAt = (far) => {
    const sign = { text: 'DALÍ', font: 'ornate', at: [0, 1.6, far], facing: 'south', size: [3, 1], color: '#ff0000', plate: null, glow: true };
    const stage = new Stage({ room: { sky: '#000000', spots: room.spots, signs: [sign] } });
    stage.enter('room');
    stage.standAt('here');
    return new Renderer(FEED.width, FEED.height).draw(stage, new Map()).pixels.filter((paint) => paint === color('#ff0000')).length;
  };
  assert.ok(lettersAt(5) > 3 * lettersAt(10) && lettersAt(10) > 50, `${lettersAt(5)} and ${lettersAt(10)} pixels`);
  assert.deepEqual(lettersMissing('Dalí & Picasso, 1937!'), []);
  assert.deepEqual(lettersMissing('A©'), ['©']);
  assert.equal(lettering('DALÍ', { color: '#ff0000' }).width, lettering('DALI', { color: '#ff0000' }).width);
});

test('a sign with either lettering is ornate from close by and plain from afar', () => {
  const same = (far) => {
    const [either, ornate] = ['either', 'ornate'].map((font) => {
      const sign = { text: 'XLIV', font, at: [0, 1.6, far], facing: 'south', size: [1, 0.7], color: '#ff0000', glow: true };
      const stage = new Stage({ room: { sky: '#000000', spots: room.spots, signs: [sign] } });
      stage.enter('room');
      stage.standAt('here');
      return new Renderer(FEED.width, FEED.height).draw(stage, new Map()).pixels;
    });
    return either.every((paint, i) => paint === ornate[i]);
  };
  assert.ok(same(2));
  assert.ok(!same(7));
});

test('a sign on a thing goes, turns and hides with it', () => {
  const sign = { text: 'I', font: 'ornate', on: 'trolley', at: [0, 1, -0.5], facing: 'south', size: [1.5, 1], color: '#ff0000', plate: '#ff0000', glow: true };
  const trolley = { shape: 'box', size: [2, 2, 1], at: [0, 6], facing: 'south', color: '#101010' };
  const stage = new Stage({ room: { sky: '#000000', spots: room.spots, things: { trolley }, signs: [sign] } });
  stage.enter('room');
  stage.standAt('here');
  const middle = () => {
    const across = [...new Renderer(FEED.width, FEED.height).draw(stage, new Map()).pixels.entries()].filter(([, paint]) => paint === color('#ff0000')).map(([i]) => i % FEED.width);
    return across.length > 50 ? across.reduce((sum, x) => sum + x, 0) / across.length - FEED.width / 2 : null;
  };
  assert.ok(Math.abs(middle()) < 2);
  stage.thing('trolley').at = [2, 0, 6];
  assert.ok(middle() > 30, 'it goes along');
  stage.thing('trolley').yaw = 180;
  assert.equal(middle(), null, 'it is on the far side now');
  stage.thing('trolley').yaw = 0;
  stage.thing('trolley').visible = false;
  assert.equal(middle(), null, 'and it hides');
});

test('a sign on a car can show its speed', () => {
  const things = { car: { shape: 'box', size: [2, 2, 1], at: [0, 6], color: '#101010' }, board: { shape: 'box', size: [1, 1, 0.1], on: 'car', at: [0, 0.5, -0.6], color: '#101010' } };
  const drawnWith = (sign, speed) => {
    const stage = new Stage({ room: { sky: '#000000', spots: room.spots, things, signs: [{ on: 'board', at: [0, 0.5, -0.1], facing: 'south', size: [1, 0.5], color: '#ff0000', plate: null, glow: true, ...sign }] } });
    stage.enter('room');
    stage.standAt('here');
    stage.thing('car').speed = speed;
    return [...new Renderer(FEED.width, FEED.height).draw(stage, new Map(), { standIns: false }).pixels];
  };
  assert.ok(drawnWith({ text: '36' }, 0).includes(color('#ff0000')));
  assert.deepEqual(drawnWith({ shows: 'speed' }, 10), drawnWith({ text: '36' }, 0), '10 metres a second is 36 kilometres an hour');
  assert.deepEqual(drawnWith({ shows: 'speed' }, 0), drawnWith({ text: '0' }, 0));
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
