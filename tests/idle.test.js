import test from 'node:test';
import assert from 'node:assert/strict';
import { alive, lifeOf } from '../engine/idle.js';
import { artFor } from '../engine/looks.js';
import { Stage } from '../engine/stage.js';
import { CLEAR, Surface } from '../engine/surface.js';

const guest = (east, more) => ({ size: [0.6, 1.8], at: [east, 5], idle: true, ...more });
const stageWith = (things) => {
  const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1, 5] } }, things } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const run = (stage, seconds, each) => {
  for (let i = 0; i < seconds * 12; i++) {
    stage.update(1 / 12);
    each(stage);
  }
};

test('a crowd breathes, never all together', () => {
  const stage = stageWith(Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`guest ${i + 1}`, guest(i - 6)])));
  const rises = [];
  run(stage, 6, () => rises.push([...stage.things.values()].map((thing) => lifeOf(thing, stage.time))));
  for (const [i] of rises[0].entries()) assert.ok(Math.max(...rises.map((all) => all[i].rise)) > 0.01, 'someone is not breathing');
  assert.ok(rises.every((all) => !all.every(({ rise }) => rise > 0.006)));
});

test('people on chairs keep much calmer than people on their feet', () => {
  const changes = (idle) => {
    const stage = stageWith(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`guest ${i + 1}`, guest(i - 10, { idle })])));
    const before = new Map();
    let count = 0;
    run(stage, 60, () => {
      for (const thing of stage.things.values()) {
        const up = lifeOf(thing, stage.time).rise > 0.006;
        if (up && !before.get(thing)) count++;
        before.set(thing, up);
      }
    });
    return count;
  };
  const [seated, standing] = [changes('seated'), changes(true)];
  assert.ok(seated > 0 && seated < standing / 8, `${seated} and ${standing} breaths`);
});

test('people stop breathing out loud while they pose, talk or walk, without a jump', () => {
  for (const busy of [{ pose: 'raise' }, { talking: true }]) {
    const stage = stageWith({ guest: guest(0) });
    const it = stage.thing('guest');
    run(stage, 3, () => {});
    Object.assign(it, busy);
    const before = it.ease;
    stage.update(1 / 12);
    assert.ok(it.ease > 0 && it.ease < before);
    run(stage, 1, () => {});
    assert.equal(it.ease, 0);
    assert.equal(lifeOf(it, stage.time).rise, 0);
  }
  const it = stageWith({ guest: guest(0) }).thing('guest');
  assert.ok(lifeOf(it, 1));
  assert.equal(lifeOf({ ...it, idle: false }, 1), null);
  assert.equal(lifeOf({ ...it, held: 1 }, 1), null);
});

test('moving about keeps every colour whole and both feet planted', () => {
  const picture = new Surface(20, 100);
  picture.pixels.forEach((_, i) => (picture.pixels[i] = i % 20 > 3 && i % 20 < 16 ? 0xff000000 + i : CLEAR));
  const { paint } = alive(picture, false, { rise: 0.036, lean: 0.119, still: 0.08, chest: 0.55 }, 1.8);
  const colors = new Set(picture.pixels);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 20; x++) assert.ok(colors.has(paint((x + 0.5) / 20, (y + 0.5) / 100)));
  for (let y = 93; y < 100; y++) for (let x = 0; x < 20; x++) assert.equal(paint((x + 0.5) / 20, (y + 0.5) / 100), picture.get(x, y));
  assert.equal(paint(10.5 / 20, 40.5 / 100), picture.get(7, 42)); // up two pixels and across three
  assert.equal(paint(10.5 / 20, 8.5 / 100), picture.get(4, 8)); // a head only goes across
  assert.equal(alive(picture, false, { rise: 0.004, lean: 0.004, still: 0.08, chest: 0.55 }, 1.8), null); // too small to show
});

test('a chair stays put while the person on it moves', () => {
  const picture = new Surface(20, 100);
  picture.pixels.forEach((_, i) => (picture.pixels[i] = 0xff000000 + i));
  const { still, chest } = lifeOf(stageWith({ guest: guest(0, { idle: 'seated' }) }).thing('guest'), 1);
  const { paint } = alive(picture, false, { rise: 0.036, lean: 0.09, still, chest }, 1.8);
  for (let y = 32; y < 100; y++) for (let x = 0; x < 20; x++) assert.equal(paint((x + 0.5) / 20, (y + 0.5) / 100), picture.get(x, y));
  assert.notEqual(paint(10.5 / 20, 5.5 / 100), picture.get(10, 5));
});

test('a breath moves the chest and shoulders only, and nothing moves in most pictures', () => {
  const picture = new Surface(20, 100);
  picture.pixels.forEach((_, i) => (picture.pixels[i] = 0xff000000 + i));
  const stage = stageWith({ guest: guest(0, { views: undefined, gestures: [] }) });
  const it = stage.thing('guest');
  const shown = () => {
    const paint = alive(picture, false, lifeOf(it, stage.time), 1.8)?.paint;
    return Array.from({ length: 200 }, (_, i) => (paint ? paint(0.5, (i + 0.5) / 200) : picture.get(10, i >> 1)));
  };
  let before = shown();
  let moved = 0;
  run(stage, 60, () => {
    const now = shown();
    const rows = now.flatMap((pixel, i) => (pixel === before[i] ? [] : [1 - (i + 0.5) / 200]));
    if (rows.length) moved++;
    for (const above of rows) assert.ok(above > 0.62 && above < 0.87, `${above}`);
    before = now;
  });
  assert.ok(moved > 20 && moved < 60, `${moved} of 720`);
});

test('gestures are rare, play from the right side, and then stop', () => {
  const gestures = [{ view: 'front', steps: [['lift.png', 0.3], ['sip.png', 1]] }, { view: 'back', steps: [['wave.png', 1]] }];
  const views = { back: 'back.png' };
  const things = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`guest ${i + 1}`, guest(i / 2 - 2, { art: 'front.png', facing: i % 2 ? 'north' : 'south', views, gestures })]));
  const stage = stageWith(things);
  const art = new Map(['front.png', 'back.png', 'lift.png', 'sip.png', 'wave.png'].map((name) => [name, name]));
  let most = 0;
  const shown = new Map();
  const started = new Set();
  run(stage, 240, () => {
    const busy = [...stage.things.values()].filter((thing) => thing.gesture);
    most = Math.max(most, busy.length);
    for (const thing of busy) {
      started.add(`${thing.name} ${thing.gesture.since}`);
      const { picture } = artFor(thing, art, stage.camera.eye, stage.time);
      shown.set(picture, thing.yaw);
    }
  });
  assert.equal(most, 1);
  assert.ok(started.size >= 8 && started.size <= 24, `${started.size} in four minutes`);
  assert.equal(shown.get('sip.png'), 0);
  assert.equal(shown.get('wave.png'), 180);
});

test('nobody fidgets the moment they come to a stop', () => {
  const stage = stageWith({ guest: guest(0, { art: 'front.png', gestures: [{ view: 'front', steps: [['sip.png', 1]] }] }) });
  const person = stage.things.get('guest');
  let stopped = 0;
  run(stage, 60, () => {
    person.talking = stage.time % 10 < 3;
    if (person.talking) stopped = stage.time;
    if (person.gesture?.since === stage.time) assert.ok(stage.time - stopped > 1.9);
  });
  assert.ok(person.restUntil > 40, 'they did make one');
});

test('people blink in their own time, briefly, and only the side with a face shows it', () => {
  const art = new Map(['front', 'shut', 'talk', 'back'].map((name) => [name, name]));
  const stage = stageWith(Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`guest ${i + 1}`, guest(i - 4, { art: 'front', blink: 'shut', looks: { talk: 'talk' } })])));
  let shut = 0;
  let together = 0;
  run(stage, 60, () => {
    const blinking = [...stage.things.values()].filter((thing) => artFor(thing, art, stage.camera.eye, stage.time).picture === 'shut');
    shut += blinking.length;
    if (blinking.length === 8) together++;
  });
  assert.ok(shut > 8 * 12 && shut < 8 * 45, `${shut} pictures of shut eyes in a minute`);
  assert.equal(together, 0);
  const one = { ...stage.thing('guest 1'), blinking: true };
  assert.equal(artFor({ ...one, talking: true }, art).picture, 'talk');
  assert.equal(artFor({ ...one, views: { back: 'back' }, yaw: 180 }, art, stage.camera.eye, 0).picture, 'back');
});
