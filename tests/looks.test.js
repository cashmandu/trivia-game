import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { artPaths } from '../engine/assets.js';
import { artFor } from '../engine/looks.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { Surface, color } from '../engine/surface.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario } from '../tools/scenario-files.js';

const names = ['usual', 'walk', 'cross', 'leave', 'talk', 'raise'];
const art = new Map(names.map((name) => [`${name}.png`, { name }]));
const looks = Object.fromEntries(names.slice(1).map((name) => [name, `${name}.png`]));
const still = { speed: 0, across: 0, away: 0 };
const shown = (doing, only = looks) => {
  const { picture, mirrored } = artFor({ art: 'usual.png', looks: only, walk: still, pose: 'stand', talking: false, ...doing }, art);
  return picture.name + (mirrored ? ' mirrored' : '');
};
const going = (across, away) => ({ walk: { speed: 1, across, away } });

test('each thing someone does has its own picture', () => {
  assert.equal(shown({}), 'usual');
  assert.equal(shown({ talking: true }), 'talk');
  assert.equal(shown({ pose: 'raise', talking: true }), 'raise');
  assert.equal(shown({ ...going(0, -1), pose: 'raise' }), 'walk');
  assert.equal(shown(going(0, 1)), 'leave');
  assert.equal(shown(going(1, 0)), 'cross');
  assert.equal(shown(going(-1, 0)), 'cross mirrored');
});

test('missing pictures fall back', () => {
  assert.equal(shown(going(0, 1), { walk: 'walk.png' }), 'walk');
  assert.equal(shown(going(-1, 0), { talk: 'talk.png' }), 'usual');
  assert.equal(shown({ pose: 'palm', talking: true }), 'talk');
  assert.equal(shown({ pose: 'raise' }, { raise: 'not-loaded.png' }), 'usual');
});

test('someone crossing to the left is drawn flipped', () => {
  const half = new Surface(10, 20);
  half.rect(0, 0, 5, 20, '#ff0000');
  half.rect(5, 0, 5, 20, '#0000ff');
  const stage = new Stage({ room: { spots: {}, things: { man: { size: [1, 2], at: [0, 0.6, 4], looks: { cross: 'half.png' } } } } });
  stage.enter('room');
  const leftSide = (across) => {
    stage.thing('man').walk = { speed: 1, across, away: 0 };
    const feed = new Renderer(FEED.width, FEED.height).draw(stage, new Map([['half.png', { frame: () => half }]]));
    return feed.get(FEED.width / 2 - 10, 90);
  };
  assert.equal(leftSide(1), color('#ff0000'));
  assert.equal(leftSide(-1), color('#0000ff'));
});

test('looks are loaded with their frames', () => {
  const rooms = { room: { things: { man: { art: 'a.png', looks: { raise: 'b.png', talk: { art: 'c.png', frames: 2 } } } } } };
  assert.deepEqual(artPaths({ people: {} }, rooms).map(({ path, frames }) => [path, frames]), [['a.png', undefined], ['b.png', undefined], ['c.png', 2]]);
});

test('the checker catches a misspelled look and a missing picture', async () => {
  const files = readScenario('_template');
  files.rooms.gatehouse.things.knight.looks = { tlak: 'art/a.png' };
  assert.match((await checkScenario('_template', files)).errors.join(), /unknown look "tlak".*art\/a\.png does not exist/s);
});
