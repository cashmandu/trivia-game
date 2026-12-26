import test from 'node:test';
import assert from 'node:assert/strict';
import { project } from '../engine/camera.js';
import { FEED } from '../engine/config.js';
import { modelArt } from '../engine/assets.js';
import { eased, lampsIn, lightAt } from '../engine/lighting.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { Surface } from '../engine/surface.js';
import { readScenario } from '../tools/scenario-files.js';

const stageWith = (room) => {
  const stage = new Stage({ room: { ambient: '#000000', sky: '#000000', ...room } });
  stage.enter('room');
  return stage;
};
/** How bright a floor point is. */
const at = (stage, point) => lightAt(point, '#000000', lampsIn(stage), [0, 1, 0])[0];
const lamp = { at: [0, 2.5, 0], size: [0.2, 0.2], color: '#ffffff', glow: true, light: { reach: 8 } };

test('light fades across a wall with no visible steps and no speckles', () => {
  const stage = stageWith({
    lights: [{ at: [-1, 1.6, 3], color: '#a08060', reach: 6 }, { at: [2, 2, 3], color: '#806040', reach: 5 }],
    walls: [{ from: [-20, 4], to: [20, 4], height: 9, base: -4, color: '#808080' }],
  });
  const surface = new Renderer(FEED.width, FEED.height).draw(stage, new Map());
  const row = Array.from({ length: FEED.width }, (_, x) => surface.get(x, 90) & 255);
  assert.ok(Math.max(...row) - Math.min(...row) > 40, 'the light does change along the wall');
  const steps = row.slice(1).map((value, i) => value - row[i]);
  assert.ok(steps.every((step) => Math.abs(step) <= 4), `steps of ${Math.max(...steps.map(Math.abs))}`);
  const turns = steps.filter(Boolean).filter((step, i, all) => i && step > 0 !== all[i - 1] > 0);
  assert.ok(turns.length <= 4, `${turns.length} changes of direction`);
});

test('with no lamps and no ambient light, a room is black', () => {
  const stage = stageWith({ floors: [{ area: [-5, -5, 5, 5], color: '#ffffff' }] });
  assert.ok(new Renderer(FEED.width, FEED.height).draw(stage, new Map()).pixels.every((paint) => (paint & 0xffffff) === 0));
});

test('a lamp lights the room, goes dark when hidden, and takes its light along', () => {
  const stage = stageWith({ things: { lamp } });
  assert.ok(at(stage, [1, 0, 0]) > 0.3);
  stage.thing('lamp').at = [20, 2.5, 0];
  assert.equal(at(stage, [1, 0, 0]), 0);
  assert.ok(at(stage, [20, 0, 0]) > 0.3);
  stage.thing('lamp').visible = false;
  assert.equal(at(stage, [20, 0, 0]), 0);
});

test('walls stop light, doorways and open doors let it through', () => {
  const wall = { from: [2, -9], to: [2, 9], height: 4, color: '#808080' };
  const door = { shape: 'panel', size: [1, 2.2], at: [2, 0], facing: 'east' };
  const beyond = (room) => {
    const stage = stageWith({ things: { lamp, ...room.things }, walls: [room.wall] });
    if (stage.things.has('door')) stage.thing('door').open = room.open;
    return at(stage, [3.5, 0, 0]);
  };
  const withGap = { ...wall, doorways: [{ along: 9, width: 1, height: 2.2 }] };
  assert.equal(beyond({ wall }), 0);
  assert.ok(beyond({ wall: withGap }) > 0);
  assert.equal(beyond({ wall: withGap, things: { door }, open: 0 }), 0);
  assert.ok(beyond({ wall: withGap, things: { door }, open: 1 }) > 0);
  assert.ok(beyond({ wall: withGap, things: { door: { ...door, soft: true } }, open: 0 }) > 0, 'a picture of somebody’s arms is no door');
});

test('every wall of a room stops light, however many there are', () => {
  const short = Array.from({ length: 12 }, (_, i) => ({ from: [2, i - 6], to: [2, i - 5], height: 4, color: '#808080' }));
  for (const cinematic of [false, true]) {
    const stage = stageWith({ things: { lamp }, walls: short, cinematic });
    for (let z = -5.5; z < 6; z++) assert.equal(at(stage, [3, 0, z]), 0, `behind the wall at ${z}`);
  }
});

test('light stays within its area, and is the same as ever inside it', () => {
  const within = { ...lamp, light: { ...lamp.light, within: [-2, -9, 2, 9] } };
  const [free, kept] = [stageWith({ things: { lamp } }), stageWith({ things: { lamp: within } })];
  assert.equal(at(kept, [1.5, 0, 0]), at(free, [1.5, 0, 0]));
  assert.ok(at(free, [2.5, 0, 0]) > 0);
  assert.equal(at(kept, [2.5, 0, 0]), 0);
  assert.equal(at(kept, [-2.5, 0, 0]), 0);
});

test('a spot is brightest where it is aimed, with a soft edge', () => {
  const stage = stageWith({ things: { lamp: { ...lamp, light: { reach: 8, aim: [0, 0, 0], spread: 40 } } } });
  const along = Array.from({ length: 30 }, (_, i) => at(stage, [i * 0.05, 0, 0]));
  assert.ok(along[0] > 2 * along.at(-1));
  along.forEach((value, i) => i && assert.ok(value <= along[i - 1] + 1e-9 && along[i - 1] - value < 0.2));
});

test('strong light levels off instead of bleaching', () => {
  assert.equal(eased(0.7, 0.2, 0.1), 1);
  assert.ok(5 * eased(5, 2, 1) < 1.36);
});

test('the shortcuts for speed give the same light as asking them all', () => {
  const { museum } = structuredClone(readScenario('gala').rooms);
  // All one grey, with nothing in the way that has a shadow.
  for (const part of [...museum.floors, ...museum.ceilings, ...museum.walls]) {
    Object.assign(part, { color: '#808080', glow: false });
    delete part.tiles;
    delete part.trim;
    delete part.stones;
  }
  museum.signs = [];
  for (const [name, thing] of Object.entries(museum.things)) if (thing.on || (!thing.glow && thing.shape !== 'panel')) delete museum.things[name];
  const stage = new Stage({ museum });
  stage.enter('museum');
  const renderer = new Renderer(FEED.width, FEED.height);
  for (const spot of ['curb', 'loop', 'inside picasso', 'in the salon']) {
    stage.standAt(spot);
    const { pixels } = renderer.draw(stage, new Map(), { standIns: false });
    const lamps = lampsIn(stage);
    const off = [];
    for (let index = 7; index < pixels.length; index += 101) {
      // The top of a doorway is lit beforehand, by the floor under it.
      if (!renderer.depth[index] || renderer.owner[index] || renderer.glow[index]) continue;
      const { normal } = renderer.normals[renderer.facing[index]];
      const light = lightAt([...renderer.lighting.places.slice(index * 3, index * 3 + 3)], museum.ambient, lamps, normal);
      light.forEach((value, i) => {
        off.push(Math.abs(((pixels[index] >> (i * 8)) & 255) - 128 * value));
      });
    }
    // Right beside a lamp on a wall, a pixel or two can differ a little more.
    const close = off.filter((amount) => amount <= 3).length / off.length;
    assert.ok(off.length > 300 && close > 0.99 && Math.max(...off) < 20, `${spot}: ${close}, up to ${Math.max(...off)}`);
  }
});

const spot = { at: [0, 5, 0], size: [0.1, 0.1], color: '#ffffff', glow: true, light: { reach: 12, aim: [0, 0, 0], spread: 70, bounce: 0, shadows: true } };
const table = { shape: 'box', size: [1, 0.1, 1], at: [0, 2, 0], color: '#808080' };
/** Draw the room from the side and say how lit a floor point is after that. */
const drawnAt = (stage, renderer, point) => {
  stage.camera.at = [0, 0, -4];
  renderer.draw(stage, new Map());
  const lamps = lampsIn(stage);
  renderer.casting.light(lamps, renderer.casters);
  return lightAt(point, '#000000', lamps, [0, 1, 0])[0];
};

test('a spot with shadows leaves the floor dark under what is in its light, and no further', () => {
  const stage = stageWith({ floors: [{ area: [-5, -5, 5, 5], color: '#ffffff' }], things: { spot, table } });
  const renderer = new Renderer(160, 90);
  // The table is 2.9 m below the lamp and 2 m up, so its shadow is 1.7 times as wide.
  assert.equal(drawnAt(stage, renderer, [0.7, 0, 0]), 0);
  assert.ok(drawnAt(stage, renderer, [1.05, 0, 0]) > 0.4);
  stage.thing('table').at = [3, 2, 0];
  assert.ok(drawnAt(stage, renderer, [0.7, 0, 0]) > 0.4, 'the shadow goes when the table does');
});

test('a spot with no bounce lights only what is in its beam', () => {
  const stage = stageWith({ things: { spot } });
  assert.ok(at(stage, [0, 0, 0]) > 0.4);
  assert.equal(at(stage, [4.5, 0, 0]), 0);
});

test('a polished floor glints under a lamp and a dull one does not', () => {
  const brightest = (shine) => {
    const stage = stageWith({ floors: [{ area: [-9, -9, 9, 9], color: '#202020', shine }], things: { lamp } });
    stage.camera.at = [0, 0, -4];
    stage.camera.pitch = -20;
    const surface = new Renderer(160, 90).draw(stage, new Map());
    return Math.max(...Array.from({ length: 160 * 40 }, (_, i) => surface.pixels[160 * 50 + i] & 255));
  };
  assert.ok(brightest(1) > brightest(0) + 30, `${brightest(1)} and ${brightest(0)}`);
});

test('a soft model has the tone of a picture of someone beside it', () => {
  const picture = new Surface(20, 40);
  picture.rect(0, 0, 20, 40, '#808080');
  const art = new Map([['sleeve', { frame: () => picture }], ['arm.json', modelArt({ parts: [{ block: [0.5, 1, 0.5], color: '#808080' }] })]]);
  const arm = { shape: 'model', size: [0.5, 1, 0.5], model: 'arm.json' };
  const things = { sleeve: { size: [0.5, 1], at: [-1, 1.1, 4], art: 'sleeve' }, soft: { ...arm, at: [0, 1.1, 4.25], soft: true }, hard: { ...arm, at: [1, 1.1, 4.25] } };
  const stage = stageWith({ lights: [{ at: [0, 4, 4], color: '#ffffff', reach: 9 }], things, spots: { here: { at: [0, 0], look: [0, 1.6, 4] } } });
  stage.standAt('here');
  const surface = new Renderer(FEED.width, FEED.height).draw(stage, art, { standIns: false });
  const view = stage.camera.view(FEED.width, FEED.height);
  const [sleeve, soft, hard] = [-1, 0, 1].map((x) => project(view, [x, 1.6, 4])).map(({ x, y }) => surface.get(Math.round(x), Math.round(y)) & 255);
  assert.ok(Math.abs(soft - sleeve) < 12, `${soft} beside ${sleeve}`);
  assert.ok(hard < sleeve - 25, `${hard} beside ${sleeve}`);
});
