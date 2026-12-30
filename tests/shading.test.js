import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { lampsIn } from '../engine/lighting.js';
import { groundedAt, shadowAt, shadowOf, solesOf } from '../engine/shading.js';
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
const shadow = (stage) => shadowOf(stage.thing('man'), body, lampsIn(stage));
const across = (cast, y = 0) => {
  let count = 0;
  for (let x = -2; x < 2; x += 0.01) count += shadowAt(cast, x, y, cast.z) > 0;
  return count / 100;
};

test('a shadow fades out just past what is in the picture, and falls away from the lamp', () => {
  const cast = shadow(setUp().stage);
  assert.ok(Math.abs(across(cast) - 0.6) < 0.03, `${across(cast)} m`);
  assert.ok(cast.x < 0 && cast.x > -0.31, `slid ${cast.x} m`);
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

test('panels, glowing things and things that cover nothing have no shadow', () => {
  for (const extra of [{ shape: 'panel' }, { glow: true }, { covers: false }]) {
    const { stage } = setUp(({ things }) => Object.assign(things.man, extra));
    assert.equal(shadow(stage), null);
  }
});

test('in a cinematic room a rope in the air drops hardly any shadow, and one that lies on the floor does', () => {
  const { stage } = setUp(({ things }) => (things.rope = { shape: 'box', size: [1, 0.4, 0.07], at: [0, 0.44, 4], color: '#a01020' }));
  const darkest = (height, cinematic) => {
    const rope = stage.thing('rope');
    rope.at = [0, height, 4];
    const cast = shadowOf(rope, null, lampsIn(stage), undefined, 0, cinematic);
    return shadowAt(cast, cast.x, 0, cast.z);
  };
  assert.ok(darkest(0.44, false) > 0.3);
  assert.ok(darkest(0.44, true) < 0.1);
  assert.equal(darkest(1.1, true), 0);
  assert.equal(darkest(0, true), darkest(0, false));
});

test('the floor is darkest under someone and fades back smoothly', () => {
  const { stage } = setUp();
  const cast = shadow(stage);
  const along = Array.from({ length: 60 }, (_, i) => shadowAt(cast, cast.x + i * 0.01, 0, cast.z));
  assert.ok(along[0] > 0.4 && along.at(-1) === 0);
  along.forEach((value, i) => i && assert.ok(value <= along[i - 1] && along[i - 1] - value < 0.06));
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

test('someone near stands on a dark patch under each foot, where their picture shows it', () => {
  // Two feet of 6 pixels on a picture of 40, the left one a pixel higher.
  const standing = new Surface(40, 100);
  standing.rect(10, 0, 20, 90, '#334455');
  standing.rect(6, 90, 6, 9, '#111111');
  standing.rect(26, 90, 6, 10, '#111111');
  const man = { shape: 'card', at: [0, 0, 0], size: [0.8, 2], tip: 0, mount: null, covers: null };
  const camera = (away) => ({ at: [0, 1.6, away], yaw: 0 });
  const soles = (away, mirrored = false) => solesOf(man, standing, mirrored, camera(away), groundedAt(man, camera(away)));
  const [left, right] = soles(-3).toSorted((a, b) => a.x - b.x);
  assert.ok(Math.abs(left.x - -0.22) < 1e-6 && Math.abs(right.x - 0.18) < 1e-6);
  assert.ok(left.z > right.z, 'the higher foot is further off');
  assert.ok(shadowAt(right, right.x, 0, right.z) > 0.3);
  assert.equal(shadowAt(right, 0, 0, right.z), 0, 'no dark between the feet');
  assert.ok(soles(-3, true).some(({ x }) => Math.abs(x - 0.22) < 1e-6), 'a mirrored picture has mirrored feet');
  assert.equal(soles(-12).length, 0, 'too small to see');
});
