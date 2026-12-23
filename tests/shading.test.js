import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { inShadow, shadowOf } from '../engine/shading.js';
import { Stage } from '../engine/stage.js';
import { Surface } from '../engine/surface.js';

const room = {
  ambient: '#808080',
  sky: '#000000',
  lights: [{ at: [4, 2, 3], color: '#806040', reach: 8 }],
  floors: [{ area: [-9, -9, 9, 9], color: '#808080' }],
  spots: { here: { at: [0, 0], look: [0, 0.8, 4] } },
  things: { man: { size: [0.8, 1.8], at: [0, 4], color: '#404040', art: 'man' } },
};
// Someone twice as narrow as their picture.
const body = new Surface(40, 90);
body.rect(10, 0, 20, 90, '#404040');
const art = new Map([['man', { frame: () => body }]]);

const setUp = (change = () => {}) => {
  const copy = structuredClone(room);
  change(copy);
  const stage = new Stage({ room: copy });
  stage.enter('room');
  stage.standAt('here');
  return { stage, draw: () => new Renderer(FEED.width, FEED.height).draw(stage, art, { standIns: false }) };
};
const shadow = (stage) => shadowOf(stage.thing('man'), body, room.lights);
const across = (cast, y = 0) => {
  let count = 0;
  for (let x = -2; x < 2; x += 0.01) count += inShadow(cast, x, y, cast.z);
  return count / 100;
};

test('a shadow is as wide as what is in the picture, and falls away from the lamp', () => {
  const cast = shadow(setUp().stage);
  assert.ok(Math.abs(across(cast) - 0.4) < 0.03, `${across(cast)} m`);
  assert.ok(cast.x < 0 && cast.x > -0.25, `slid ${cast.x} m`);
});

test('a shadow shrinks as a thing rises and grows as it lands', () => {
  const { stage } = setUp();
  const widthAt = (height) => {
    stage.thing('man').at = [0, height, 4];
    return across(shadow(stage));
  };
  assert.ok(widthAt(0) > widthAt(1) && widthAt(1) > widthAt(2));
  assert.equal(widthAt(3.5), 0);
});

test('a shadow falls on what is below, not on what is above', () => {
  const { stage } = setUp();
  stage.thing('man').at = [0, 1, 4];
  assert.ok(across(shadow(stage), 1) > 0);
  assert.equal(across(shadow(stage), 1.5), 0);
});

test('panels and glowing things have no shadow', () => {
  for (const extra of [{ shape: 'panel' }, { glow: true }]) {
    const { stage } = setUp(({ things }) => Object.assign(things.man, extra));
    assert.equal(shadow(stage), null);
  }
});

test('the floor under someone is one flat shade darker, with a hard edge', () => {
  const { stage, draw } = setUp(({ lights }) => (lights.length = 0));
  const withShadow = draw().pixels;
  stage.thing('man').glow = true; // no shadow, everything else the same on the floor
  const without = draw().pixels;
  const floor = without[(FEED.height - 1) * FEED.width]; // bottom left corner
  const shades = new Set(withShadow.filter((paint, i) => without[i] === floor && paint !== floor));
  assert.equal(shades.size, 1);
  assert.ok(([...shades][0] & 255) < (floor & 255));
});

test('a rim is one pixel wide, only on the side facing the lamp', () => {
  // Nothing behind them but black, so any bright pixel is the rim.
  const edges = (lampEast) => {
    const { draw } = setUp((copy) => {
      copy.floors = [];
      copy.lights[0].at = [lampEast, 2, 3];
    });
    const surface = draw();
    const line = Array.from({ length: FEED.width }, (_, x) => surface.get(x, 90) & 255);
    const first = line.findIndex((value) => value > 0);
    const last = line.findLastIndex((value) => value > 0);
    const jump = (from, to) => line[from] - line[to] > 20;
    return { left: jump(first, first + 1), right: jump(last, last - 1), wide: jump(first + 1, first + 2) || jump(last - 1, last - 2) };
  };
  assert.deepEqual(edges(4), { left: false, right: true, wide: false });
  assert.deepEqual(edges(-4), { left: true, right: false, wide: false });
});
