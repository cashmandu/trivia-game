import test from 'node:test';
import assert from 'node:assert/strict';
import { BREATH_IN, HUSH, flinchOf, turnHead } from '../engine/body.js';
import { lifeOf } from '../engine/idle.js';
import { withEyes, withHead } from '../engine/heads.js';
import { artFor } from '../engine/looks.js';
import { Stage } from '../engine/stage.js';
import { CLEAR, Surface } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';

const FRAME = 1 / 12;
const person = (at, more) => ({ size: [0.6, 1.8], at, idle: true, art: 'still', looks: { talk: 'talk' }, ...more });
const stageWith = (things) => {
  const stage = new Stage({ room: { spots: { here: { at: [0, 0], look: [0, 1, 5] } }, things } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const run = (stage, seconds, each = () => {}) => {
  for (let i = 0; i < Math.round(seconds * 12); i++) {
    each(i);
    stage.update(FRAME);
  }
};
const strip = (name) => ({ name, frame: () => name, piece: (n) => `${name} ${n}` });
const artOf = (...names) => new Map(names.map((name) => [name, strip(name)]));

test('people who talk, pose or walk keep their outline: nothing leans, nods or breathes', () => {
  for (const busy of [{ talking: true }, { pose: 'raise' }, { walks: true }]) {
    const stage = stageWith({ man: person([0, 5]), other: person([1, 5]) });
    const man = stage.thing('man');
    run(stage, 2);
    if (busy.talking) stage.talk('man', true, { line: 'The paddle is YOURS, madam. Bid on the last lot only.', seconds: 5 });
    else Object.assign(man, busy);
    run(stage, 4, (i) => {
      if (busy.walks) man.at = [man.at[0] + 2.4 * FRAME, ...man.at.slice(1)];
      const { rise, lean, dip } = lifeOf(man, stage.time);
      if (i > 6) assert.deepEqual([rise, Math.abs(lean), Math.abs(dip)], [0, 0, 0]);
    });
  }
});

test('whoever speaks starts and ends with their mouth shut, and keeps their hands up in case they go on', () => {
  const stage = stageWith({ man: person([0, 5]) });
  const man = stage.thing('man');
  const art = artOf('still', 'talk');
  const shown = () => artFor(man, art, stage.camera.eye, stage.time).picture.name;
  run(stage, 1);
  stage.talk('man', true, { line: 'Good evening, madam.', seconds: 2 });
  assert.equal(man.clock, 0);
  run(stage, BREATH_IN);
  assert.ok(man.clock < FRAME * 1.01);
  run(stage, 1);
  stage.talk('man', false);
  stage.update(FRAME);
  assert.deepEqual([man.clock, shown()], [0, 'talk']);
  run(stage, HUSH - 2 * FRAME);
  assert.equal(shown(), 'talk');
  run(stage, 2 * FRAME);
  assert.equal(shown(), 'still');
});

test('those with a part in the conversation look at whoever speaks, each a moment apart, and others do not', () => {
  const stage = stageWith({ host: person([0, 5]), near: person([1, 5]), beside: person([-1, 5]), far: person([9, 5]), guest: person([1, 6], { looks: {} }) });
  run(stage, 1);
  stage.talk('host', true, { line: 'Welcome to the gala.', seconds: 3 });
  const [near, beside, far] = ['near', 'beside', 'far'].map((name) => stage.thing(name).looking);
  assert.equal(near.at, 'host');
  assert.equal(beside.at, 'host');
  assert.notEqual(near.from, beside.from);
  assert.equal(far, null);
  assert.equal(stage.thing('guest').looking, null);
  assert.equal(stage.thing('host').looking, null);
});

test('something heavy landing makes people near it flinch away, but not a dropped glove', () => {
  const flinch = (size) => {
    const stage = stageWith({ piano: { shape: 'box', size, at: [0, 6, 5] }, left: person([-2, 5]), right: person([2, 5]), far: person([30, 5]) });
    const step = moves.fall.start(stage, { thing: 'piano', at: [0, 5], turns: 0, lean: 0, seconds: 1 });
    step(0.5);
    assert.equal(stage.thing('left').scare, null);
    step(1);
    return stage;
  };
  const stage = flinch([1.5, 1.5, 1]);
  const [left, right, far] = ['left', 'right', 'far'].map((name) => stage.thing(name));
  run(stage, 0.5);
  assert.ok(flinchOf(left, stage.time).lean < flinchOf(right, stage.time).lean);
  assert.ok(flinchOf(left, stage.time).dip > 0.01);
  assert.equal(far.scare, null);
  assert.ok(flinch([0.2, 0.1, 0.1]).thing('left').scare.power < left.scare.power / 2);
  const glove = stageWith({ glove: { size: [0.2, 0.1], at: [0, 1, 5] }, left: person([-2, 5]) });
  moves.throw.start(glove, { thing: 'glove', at: [1, 0, 5], arc: 0, turns: 0 })(1);
  assert.equal(glove.thing('left').scare, null);
});

test('whoever acts in a take does not flinch at what they do themselves', () => {
  const stage = stageWith({ piano: { shape: 'box', size: [1.5, 1.5, 1], at: [0, 6, 5] }, left: person([-2, 5]), right: person([2, 5]) });
  stage.thing('left').piece = 3;
  moves.fall.start(stage, { thing: 'piano', at: [0, 5], turns: 0, lean: 0, seconds: 1 })(1);
  assert.deepEqual(['left', 'right'].map((name) => Boolean(stage.thing(name).scare)), [false, true]);
});

test('people recoil when someone rushes past close by, not when they walk', () => {
  const past = (speed) => {
    const stage = stageWith({ runner: person([-4, 5]), near: person([0, 6]), away: person([0, 11]) });
    const runner = stage.thing('runner');
    run(stage, 8 / speed, () => (runner.at = [runner.at[0] + speed * FRAME, ...runner.at.slice(1)]));
    return ['runner', 'near', 'away'].map((name) => Boolean(stage.thing(name).scare));
  };
  assert.deepEqual(past(4.8), [false, true, false]);
  assert.deepEqual(past(2.4), [false, false, false]);
});

test('arms go through the pictures in between, both ways, from the very first picture', () => {
  const changes = [{ from: 'still', to: 'up', art: 'between' }];
  const stage = stageWith({ man: person([0, 5], { looks: { raise: 'up' }, changes }) });
  const art = artOf('still', 'up', 'between');
  const man = stage.thing('man');
  const seen = (seconds) => {
    const all = [];
    for (let i = 0; i < Math.round(seconds * 12); i++) {
      const { picture } = artFor(man, art, stage.camera.eye, stage.time);
      all.push(picture.frame());
      stage.update(FRAME);
    }
    return all;
  };
  run(stage, 0.5);
  moves.pose.start(stage, { thing: 'man', pose: 'raise', seconds: 4 / 12 });
  assert.deepEqual(seen(0.5), ['between 0', 'between 1', 'between 2', 'between 3', 'up', 'up']);
  moves.pose.start(stage, { thing: 'man', pose: 'stand', seconds: 4 / 12 });
  assert.deepEqual(seen(0.5), ['between 3', 'between 2', 'between 1', 'between 0', 'still', 'still']);
  moves.pose.start(stage, { thing: 'man', pose: 'raise', seconds: 0 });
  assert.equal(artFor(man, art, stage.camera.eye, stage.time).picture.name, 'up');
});

test('with a stride, steps cover the ground they show', () => {
  const stage = stageWith({ man: person([0, 5], { stride: 0.6 }) });
  const man = stage.thing('man');
  run(stage, 1, () => (man.at = [man.at[0] + 1.2 * FRAME, ...man.at.slice(1)]));
  assert.ok(Math.abs(man.steps * 0.6 - 1.2) < 0.01, `${man.steps} steps`);
});

test('someone with a pace of their own walks and hurries at it, and everybody else goes as fast as ever', () => {
  const stage = stageWith({ man: person([0, 5], { pace: [1.2, 3.4] }), calm: person([0, 6], { pace: 1.2 }), other: person([0, 7]) });
  const top = (name, more) => {
    const settings = withDefaults(moves.slide, { move: 'slide', thing: name, to: [12, 5], ...more });
    const seconds = moves.slide.pace(stage, settings);
    const step = moves.slide.start(stage, { ...settings, seconds });
    const thing = stage.thing(name);
    step(0.5);
    const before = [...thing.at];
    step(0.5 + 0.1 / seconds);
    const speed = Math.hypot(thing.at[0] - before[0], thing.at[2] - before[2]) / 0.1;
    step(0);
    return Math.round(speed * 10) / 10;
  };
  assert.deepEqual([top('man'), top('man', { hurry: true })], [1.2, 3.4]);
  assert.deepEqual([top('calm'), top('calm', { hurry: true })], [1.2, 1.8]);
  assert.deepEqual([top('other'), top('other', { hurry: true })], [2.4, 4.8]);
});

test('the eyes turn before the head, and the head before the rest', () => {
  const views = { quarter: 'quarter', side: 'side', quarterBack: 'three', back: 'back' };
  const stage = stageWith({ man: person([0, 5], { views, facing: 'south' }) });
  const man = stage.thing('man');
  const art = artOf('still', 'quarter', 'side', 'three', 'back');
  run(stage, 0.5);
  man.yaw += 45;
  const order = [];
  for (let i = 0; i < 12; i++) {
    stage.update(FRAME);
    const { picture, head, eyes } = artFor(man, art, stage.camera.eye, stage.time);
    const now = picture.name === 'quarter' ? 'all' : head ? 'head' : eyes ? 'eyes' : 'none';
    if (order.at(-1) !== now) order.push(now);
  }
  assert.deepEqual(order, ['eyes', 'head', 'all']);
});

test('a turned head and turned eyes bring no new colours', () => {
  const figure = (base) => {
    const picture = new Surface(20, 100);
    picture.pixels.forEach((_, i) => {
      const [x, y] = [i % 20, Math.floor(i / 20)];
      const half = y < 13 ? 4 : y < 16 ? 2 : 8;
      picture.pixels[i] = Math.abs(x - 9.5) < half ? 0xff000000 + base + i : CLEAR;
    });
    return picture;
  };
  const [body, head] = [figure(0), figure(5000)];
  const known = new Set([...body.pixels, ...head.pixels]);
  const both = withHead(body, head, false);
  assert.ok([...both.pixels].every((pixel) => known.has(pixel)));
  assert.equal(both.get(9, 5), head.get(9, 5));
  assert.equal(both.get(9, 50), body.get(9, 50));
  assert.equal(withHead(body, head, false), both); // made once
  const aside = withEyes(body, [[8, 6, 2]], 1);
  assert.deepEqual([7, 8, 9, 10].map((x) => aside.get(x, 6)), [body.get(7, 6), body.get(7, 6), body.get(8, 6), body.get(9, 6)]);
});

test('someone on a chair only turns their head to look round, and stays as they sit', () => {
  const views = { quarter: 'quarter', side: 'side', quarterBack: 'three', back: 'back' };
  const stage = stageWith({ man: person([0, 5], { views, facing: 'north', idle: 'seated' }) });
  const man = stage.thing('man');
  stage.update(1 / 12);
  assert.equal(man.shown.name, 'back');
  stage.startle([3, 0, 5], 1); // to one side of him
  let turned = false;
  for (let i = 0; i < 36; i++) {
    stage.update(1 / 12);
    assert.equal(man.shown.name, 'back');
    turned ||= Boolean(man.head);
  }
  assert.ok(turned, 'he never looked');
  // Walk round him, and the side that shows follows at once.
  stage.camera.at = [3, 0, 2];
  Object.assign(stage.camera, stage.camera.anglesTo([0, 1, 5]));
  stage.update(1 / 12);
  assert.notEqual(man.shown.name, 'back');
});

test('a head turned on still shoulders stays that way for a moment', () => {
  const [back, mirrored, aside] = [180, -180, 135].map((round) => ({ name: 'any', round }));
  const man = {};
  let time = 0;
  const heads = (wanted, seconds) => {
    const seen = [];
    for (const end = time + seconds; time < end - 0.001; time += 1 / 12) {
      turnHead(man, back, wanted, true, time);
      seen.push(man.head?.round ?? null);
    }
    return seen;
  };
  assert.deepEqual([...new Set(heads(mirrored, 1))], [null]); // the back is the same from either side
  assert.deepEqual([...new Set(heads(aside, 0.4))], [null, 135]); // the eyes went first
  const after = heads(back, 1);
  assert.equal(after[0], 135);
  assert.equal(after.at(-1), null);
  assert.ok(after.filter(Boolean).length >= 4);
});
