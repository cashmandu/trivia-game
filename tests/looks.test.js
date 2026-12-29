import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { artPaths, imageArt } from '../engine/assets.js';
import { artFor, otherPictures, sideShown, wayOf } from '../engine/looks.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { Surface, color } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';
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
const going = (across, away) => ({ walk: { speed: 1, across, away, way: across ? 'across' : away > 0 ? 'away' : 'toward' } });

test('each thing someone does has its own picture', () => {
  assert.equal(shown({}), 'usual');
  assert.equal(shown({ talking: true }), 'talk');
  assert.equal(shown({ pose: 'raise', talking: true }), 'raise');
  assert.equal(shown({ ...going(0, -1), pose: 'raise' }), 'walk');
  assert.equal(shown(going(0, 1)), 'leave');
  assert.equal(shown(going(1, 0)), 'cross');
  assert.equal(shown(going(-1, 0)), 'cross mirrored');
});

test('someone who walks slantwise shows the side in between, if there is a picture of it', () => {
  const slant = (way, across, more) => shown({ walk: { speed: 1, across, away: 0, way } }, { ...looks, ...more });
  const pictures = { approach: 'talk.png', depart: { art: 'raise.png', left: 'usual.png' } };
  assert.equal(slant('approach', 1, pictures), 'talk');
  assert.equal(slant('approach', -1, pictures), 'talk mirrored');
  assert.equal(slant('depart', 1, pictures), 'raise');
  assert.equal(slant('depart', -1, pictures), 'usual');
});

test('someone with only a slantwise walk uses it to come straight up too, instead of gliding', () => {
  const way = (looks, degrees, more) => wayOf({ looks, ...more }, degrees);
  assert.equal(way({ approach: 'talk.png' }, 0), 'approach');
  assert.equal(way({ approach: 'talk.png', walk: 'walk.png' }, 0), 'toward');
  assert.equal(way({ depart: 'talk.png' }, 180), 'depart');
  assert.equal(way({}, 0), 'toward');
  assert.equal(way({ approach: 'talk.png' }, 10, { pushing: true }), 'toward');
});

test('someone who turns a corner goes from side to side without a jump, striding on', () => {
  const pictures = ['walk', 'approach', 'cross', 'depart', 'leave', 'front', 'quarter', 'side', 'quarterBack', 'back'];
  const art = new Map(pictures.map((name) => [name, name]));
  const stage = new Stage({ room: { spots: {}, things: { man: {
    size: [0.6, 1.8], at: [-4, 0, 9], art: 'front', facing: 'camera',
    looks: { walk: 'walk', approach: 'approach', cross: 'cross', depart: 'depart', leave: 'leave' },
    views: { quarter: 'quarter', side: 'side', quarterBack: 'quarterBack', back: 'back' },
  } } } });
  stage.enter('room');
  const man = stage.thing('man');
  const seen = [];
  for (let i = 0; i < 60; i++) {
    const angle = ((i / 59) * 170 + 20) * (Math.PI / 180); // round a bend: towards the eye, across, and away again
    man.at = [man.at[0] + 0.2 * Math.sin(angle), 0, man.at[2] - 0.2 * Math.cos(angle)];
    stage.update(1 / 12);
    const { picture } = artFor(man, art, stage.camera.eye, stage.time);
    if (picture !== seen.at(-1)) seen.push(picture);
  }
  assert.deepEqual(seen, ['walk', 'approach', 'cross', 'depart', 'leave']);
});

test('someone with a flower on one side has pictures of their own for going left', () => {
  const flower = { cross: { art: 'cross.png', left: 'walk.png', frames: 8, steps: 2 } };
  assert.equal(shown(going(1, 0), flower), 'cross');
  assert.equal(shown(going(-1, 0), flower), 'walk');
  assert.equal(shown(going(-1, 0), { cross: { ...flower.cross, left: 'not-loaded.png' } }), 'cross mirrored');
  const loaded = artPaths({ people: {} }, { room: { things: { man: { art: 'usual.png', looks: flower } } } });
  assert.deepEqual(loaded.at(-1), { ...loaded.at(-2), path: 'walk.png' });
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
    stage.thing('man').walk = { speed: 1, across, away: 0, way: 'across' };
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

test('someone who faces one way shows the side nearest the eye', () => {
  const art = new Map(['front', 'side', 'back', 'quarterBack', 'talk', 'raise'].map((name) => [name, name]));
  const seen = (eye, views, more = {}) => {
    const person = { art: 'front', looks: {}, views, walk: still, pose: 'stand', talking: false, at: [0, 0, 0], yaw: 0, ...more };
    const { picture, mirrored } = artFor(person, art, eye);
    return mirrored ? `${picture}, flipped` : picture;
  };
  const both = { side: 'side', back: 'back' };
  assert.equal(seen([0, 1, -5], both), 'front'); // facing south, seen from the south
  assert.equal(seen([-5, 1, 0], both), 'side'); // from the west, so south is on the right
  assert.equal(seen([5, 1, 0], both), 'side, flipped');
  assert.equal(seen([0, 1, 5], both).split(',')[0], 'back');
  assert.equal(seen([0, 1, 5], both, { yaw: 180 }), 'front');
  assert.equal(seen([-5, 1, -4], { quarterBack: 'quarterBack' }), 'front'); // the nearest there is
  assert.equal(seen([-5, 1, 4], { quarterBack: 'quarterBack' }), 'quarterBack');
  const talking = { talking: true, looks: { talk: 'talk' } };
  assert.equal(seen([0, 1, -5], both, talking), 'talk');
  assert.equal(seen([-5, 1, 0], both, talking), 'side');
  const chatty = { side: { art: 'side', blink: 'back', looks: { talk: 'talk', raise: 'raise' } } };
  assert.equal(seen([-5, 1, 0], chatty), 'side');
  assert.equal(seen([-5, 1, 0], chatty, { blinking: true }), 'back');
  assert.equal(seen([-5, 1, 0], chatty, { talking: true }), 'talk');
  assert.equal(seen([5, 1, 0], chatty, { pose: 'raise' }), 'raise, flipped');
  const badge = { side: { art: 'side', left: 'raise' } };
  assert.equal(seen([-5, 1, 0], badge), 'side');
  assert.equal(seen([5, 1, 0], badge), 'raise'); // a badge stays where it is
  assert.deepEqual(otherPictures({ views: badge }).map(({ art }) => art).sort(), ['raise', 'side']);
});

test('someone in sight never flips from one side to one that is not next to it', () => {
  const person = { views: { quarterBack: 'a.png' }, at: [0, 0, 0], yaw: 0, shown: null };
  const from = (eye, inSight) => (person.shown = sideShown(person, eye, inSight)).name;
  assert.equal(from([0, 1, -5], true), 'front');
  assert.equal(from([-5, 1, 4], true), 'front', 'there is no picture of the side in between');
  assert.equal(from([-5, 1, 4], false), 'quarterBack', 'out of sight nobody sees it');
  person.views = { quarter: 'a.png', side: 'b.png', quarterBack: 'c.png' };
  person.shown = null;
  const seen = [0, 45, 90, 135].map((degrees) => from([-5 * Math.sin((degrees * Math.PI) / 180), 1, -5 * Math.cos((degrees * Math.PI) / 180)], true));
  assert.deepEqual(seen, ['front', 'quarter', 'side', 'quarterBack']);
});

test('someone who talks in a pose moves their mouth, if there are pictures of it', () => {
  const inPose = { raise: { art: 'raise.png', talk: { art: 'talk.png', frames: 2 } } };
  assert.equal(shown({ pose: 'raise' }, inPose), 'raise');
  assert.equal(shown({ pose: 'raise', talking: true }, inPose), 'talk');
  assert.equal(shown({ pose: 'raise', talking: true }, { raise: { art: 'raise.png', talk: 'not-loaded.png' } }), 'raise');
  assert.equal(shown({ ...going(0, -1), talking: true }, { walk: { art: 'walk.png' }, ...inPose }), 'walk');
});

test('a strip can show its pictures in any order, more than once', () => {
  const strip = new Surface(3, 1);
  for (let i = 0; i < 3; i++) strip.rect(i, 0, 1, 1, `#0000${i}0`);
  const picture = imageArt(strip, { frames: 3, order: [0, 1, 2, 1], framesPerSecond: 2 });
  const showing = (time) => [0, 1, 2].find((i) => picture.frame(time).get(0, 0) === color(`#0000${i}0`));
  assert.deepEqual([0, 0.5, 1, 1.5, 2].map(showing), [0, 1, 2, 1, 0]);
  const talk = { art: 'c.png', frames: 3, order: [0, 1, 2, 1] };
  const rooms = { room: { things: { man: { art: 'a.png', looks: { raise: { art: 'b.png', talk } } } } } };
  assert.deepEqual(artPaths({ people: {} }, rooms).at(-1).order, talk.order);
});

test('steps keep time with how fast someone walks', () => {
  const strip = new Surface(8, 1);
  for (let i = 0; i < 4; i++) strip.rect(i * 2, 0, 2, 1, `#0000${i}0`);
  const picture = imageArt(strip, { frames: 4, steps: 2 });
  const showing = (thing) => [0, 1, 2, 3].find((i) => picture.frame(9, thing).get(0, 0) === color(`#0000${i}0`));
  assert.deepEqual([0, 0.5, 1, 1.5, 2].map((steps) => showing({ steps })), [0, 1, 2, 3, 0]);
  const taken = (speed) => {
    const stage = new Stage({ room: { spots: {}, things: { man: { size: [1, 2], at: [0, 0, 4] } } } });
    stage.enter('room');
    for (let i = 0; i < 24; i++) {
      stage.thing('man').at[0] += speed / 12;
      stage.update(1 / 12);
    }
    return stage.thing('man').steps;
  };
  assert.equal(taken(0), 0);
  assert.ok(taken(4.8) > taken(2.4) && taken(4.8) < 2 * taken(2.4), 'faster means longer steps as well as more of them');
  assert.ok(taken(400) < 9, 'being put somewhere else is not walking');
});

test('the pictures of mouths and shut eyes are loaded, and the checker looks at them', async () => {
  const man = { art: 'a.png', blink: 'b.png', looks: { palm: { art: 'c.png', talk: { art: 'd.png', frames: 2 } } } };
  assert.deepEqual(artPaths({ people: {} }, { room: { things: { man } } }).map(({ path }) => path), ['a.png', 'c.png', 'd.png', 'b.png']);
  const files = readScenario('_template');
  files.rooms.gatehouse.things.knight.looks = { walk: { art: 'art/a.png', talk: 'art/b.png', left: 'art/b.png' }, cross: { art: 'art/a.png', steps: 2 } };
  assert.match((await checkScenario('_template', files)).errors.join(), /"talk" in the look "walk".*"left" in the look "walk".*needs "steps" above 0/s);
});

test('someone who faces us turns through every side to go, and never shows a picture for one moment in between', () => {
  const names = ['front', 'quarter', 'quarterLeft', 'side', 'quarterBack', 'walk', 'cross', 'leave', 'raise'];
  const art = new Map(names.map((name) => [name, { name, piece() {} }]));
  const looks = { walk: 'walk', cross: 'cross', leave: 'leave', raise: 'raise' };
  const views = { quarter: { art: 'quarter', left: 'quarterLeft' }, side: 'side', quarterBack: 'quarterBack' };
  const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1, 5] } }, things: { man: { size: [0.6, 1.8], at: [0, 5], facing: 'camera', art: 'front', looks, views } } } });
  stage.enter('room');
  stage.standAt('here');
  const man = stage.thing('man');
  const shownWhile = (frames, east, north) =>
    Array.from({ length: frames }, () => {
      man.at = [man.at[0] + east, 0, man.at[2] + north];
      stage.update(1 / 12);
      const { picture, mirrored, head } = artFor(man, art, stage.camera.eye, stage.time);
      return `${picture.name}${mirrored ? ' flipped' : ''}${head ? ', head turned' : ''}`;
    }).filter((one, i, all) => one !== all[i - 1]);
  assert.deepEqual(shownWhile(4, 0, 0), ['front']);
  assert.deepEqual(shownWhile(6, 0.2, 0), ['front', 'quarter', 'cross']);
  assert.deepEqual(shownWhile(6, 0, 0.2), ['cross', 'quarterBack', 'leave']); // already on the move, they stride on
  assert.deepEqual(shownWhile(8, 0, 0), ['quarterBack', 'side', 'quarter', 'front']); // there is no picture of his back standing still, so he turns at once
  assert.deepEqual(shownWhile(6, -0.2, 0), ['front', 'quarterLeft', 'cross flipped']); // a badge stays on its side
  assert.deepEqual(shownWhile(6, 0, 0), ['side flipped', 'quarterLeft', 'front']);
  man.shown = { name: 'quarter', mirrored: false, round: 45 };
  man.pose = 'raise';
  assert.deepEqual(shownWhile(6, 0, 0), ['quarter', 'raise']);
});

test('someone who faces their own way turns through every side too when they set off and when they arrive', () => {
  const names = ['front', 'quarter', 'side', 'walk', 'cross', 'leave'];
  const art = new Map(names.map((name) => [name, { name, piece() {} }]));
  const man = { size: [0.6, 1.8], at: [0, 5], facing: 'south', art: 'front', looks: { walk: 'walk', cross: 'cross', leave: 'leave' }, views: { quarter: 'quarter', side: 'side' } };
  const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1, 5] } }, things: { man } } });
  stage.enter('room');
  stage.standAt('here');
  const it = stage.thing('man');
  const shownWhile = (frames, north) =>
    Array.from({ length: frames }, () => {
      it.at = [it.at[0], 0, it.at[2] + north];
      stage.update(1 / 12);
      return artFor(it, art, stage.camera.eye, stage.time).picture.name;
    }).filter((one, i, all) => one !== all[i - 1]);
  assert.deepEqual(shownWhile(3, 0), ['front']);
  assert.deepEqual(shownWhile(8, 0.1), ['front', 'quarter', 'side', 'leave']);
  assert.deepEqual(shownWhile(8, 0), ['side', 'quarter', 'front']);
  assert.equal(it.strides, false);
});

test('someone who walks off turns with the first step, instead of moving along while still facing us', () => {
  const gone = (...views) => {
    const pictures = ['front', 'quarter', 'side', 'quarterBack', 'back', 'leave'];
    const art = new Map(pictures.map((name) => [name, { name, piece() {} }]));
    const man = { size: [0.6, 1.8], at: [0, 5], facing: 'camera', art: 'front', looks: { leave: 'leave' }, views: Object.fromEntries(views.map((name) => [name, name])) };
    const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1, 5] } }, things: { man } } });
    stage.enter('room');
    stage.standAt('here');
    const it = stage.thing('man');
    const settings = withDefaults(moves.slide, { thing: 'man', to: [0, 9] });
    const seconds = moves.slide.pace(stage, settings);
    const step = moves.slide.start(stage, { ...settings, seconds });
    const seen = {}; // how far he had gone when each picture was first shown
    for (let i = -3; i <= Math.ceil(seconds * 12); i++) {
      if (i >= 0) step(Math.min(1, i / (seconds * 12)));
      stage.update(1 / 12);
      seen[artFor(it, art, stage.camera.eye, stage.time).picture.name] ??= it.at[2] - 5;
    }
    assert.equal(it.headed, null);
    return seen;
  };
  const seen = gone('quarter', 'side', 'quarterBack', 'back');
  assert.deepEqual(Object.keys(seen).slice(0, 5), ['front', 'quarter', 'side', 'quarterBack', 'leave']);
  assert.ok(seen.leave < 0.2, `he had already gone ${seen.leave.toFixed(2)} m`);
  assert.ok(gone('quarter').leave > 0, 'without a picture of his back standing still, he waits until he really goes');
});

test('someone who walks off turns back to us, unless they are to stay turned the way they went', () => {
  const pictures = ['front', 'quarter', 'side', 'quarterBack', 'back', 'leave'];
  const art = new Map(pictures.map((name) => [name, { name, piece() {} }]));
  const after = (more) => {
    const views = Object.fromEntries(['quarter', 'side', 'quarterBack', 'back'].map((name) => [name, name]));
    const man = { size: [0.6, 1.8], at: [0, 5], facing: 'camera', art: 'front', looks: { leave: 'leave' }, views };
    const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1, 5] } }, things: { man } } });
    stage.enter('room');
    stage.standAt('here');
    const it = stage.thing('man');
    const settings = withDefaults(moves.slide, { thing: 'man', to: [2, 9], ...more });
    const seconds = moves.slide.pace(stage, settings);
    const step = moves.slide.start(stage, { ...settings, seconds });
    const seen = [];
    for (let i = 0; i <= Math.ceil(seconds * 12) + 24; i++) {
      step(Math.min(1, i / (seconds * 12)));
      stage.update(1 / 12);
      seen.push(artFor(it, art, stage.camera.eye, stage.time).picture.name);
    }
    return seen.slice(seen.lastIndexOf('leave') + 1).filter((one, i, all) => one !== all[i - 1]);
  };
  assert.deepEqual(after({}), ['back', 'quarterBack', 'side', 'quarter', 'front']);
  assert.deepEqual(after({ stayTurned: true }), ['back']);
});
