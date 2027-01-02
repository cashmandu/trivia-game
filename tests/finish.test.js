import test from 'node:test';
import assert from 'node:assert/strict';
import { finished } from '../engine/finish.js';

const scenario = {
  player: 'boss',
  onFeed: 'hero',
  scenes: { one: { beats: [{ speaker: 'clerk', line: 'Yes?' }, { together: [{ speaker: 'hero', line: 'Hello.' }, { speaker: 'crier', line: 'Oyez!' }] }] } },
};
const clerk = { size: [1, 1.8], at: [0, 3], art: 'clerk.png', stride: 0.6, views: { side: 'clerk-side.png' }, looks: { talk: { art: 'talk.png', frames: 3 }, cross: { art: 'cross.png', frames: 8 } } };
const things = (all, more) => finished({ rooms: { office: { things: all } }, ...more }, scenario).office.things;

test('whoever is a person starts with everything that turned out right before', () => {
  const it = things({ clerk }).clerk;
  assert.equal(it.idle, true);
  assert.equal(it.settles, 2);
  assert.equal(it.crisp, true);
  assert.deepEqual(it.pace, [1.2, 1.8]); // two steps of 60 cm a second, or three
  assert.equal(it.looks.talk.framesPerSecond, 6);
  assert.equal(it.looks.talk.order[0], 0, 'the mouth is shut at first');
  assert.equal(it.looks.talk.order.at(-1), 0, 'and at the end');
  assert.equal(it.looks.cross.steps, 2);
});

test('what stage.json says wins', () => {
  const own = { ...clerk, idle: false, crisp: false, pace: 2, looks: { talk: { art: 'talk.png', frames: 3, order: [0, 2] }, cross: { art: 'cross.png', frames: 8, framesPerSecond: 12 } } };
  const it = things({ clerk: own }).clerk;
  assert.deepEqual([it.idle, it.crisp, it.pace], [false, false, 2]);
  assert.deepEqual(it.looks.talk.order, [0, 2]);
  assert.equal(it.looks.cross.steps, undefined);
  assert.equal(finished({ rooms: { office: { soles: false } } }, scenario).office.soles, false);
});

test('whoever sits or stands stiff does not wait to glance aside', () => {
  for (const idle of ['seated', false]) assert.equal(things({ clerk: { ...clerk, idle } }).clerk.settles, undefined);
});

test('only whoever speaks gets a clearer face, and nobody sees the player or the one on the feed', () => {
  const all = things({ clerk, guest: clerk, hero: clerk, crier: { size: [1, 1.8], at: [0, 9], strip: { art: 'crier.png', frames: 4 } } });
  assert.deepEqual(['clerk', 'guest', 'hero', 'crier'].map((name) => all[name].crisp), [true, undefined, undefined, true]);
});

test('things that are not people stay as they are', () => {
  const lamp = { shape: 'model', size: [1, 1, 1], at: [0, 0], model: 'lamp.json' };
  const box = { size: [1, 1], at: [0, 0], color: '#ffffff' };
  assert.deepEqual(things({ lamp, box }), { lamp, box });
});

test('something is like another thing, with all that is on it', () => {
  const door = { shape: 'model', size: [1, 2, 0.1], at: [1, 2], swing: 95, model: 'door.json', hidden: true };
  const rooms = {
    hall: { things: { 'west door': door, 'west door handle': { size: [0.1, 0.1, 0.1], at: [0.4, 1], on: 'west door' }, knocker: { size: [0.1, 0.1, 0.1], at: [0, 1.5], on: 'west door' } } },
    office: { things: { 'east door': { like: 'hall/west door', at: [5, 5], swing: -95 }, 'back door': { like: 'east door', at: [9, 9] } } },
  };
  const { office } = finished({ rooms }, scenario);
  assert.deepEqual(Object.keys(office.things).sort(), ['back door', 'back door handle', 'east door', 'east door handle', 'knocker']);
  assert.deepEqual([office.things['east door'].at, office.things['east door'].swing, office.things['east door'].model], [[5, 5], -95, 'door.json']);
  assert.equal(office.things['east door'].hidden, undefined, 'it is there although the other one is hidden');
  assert.equal(office.things['east door handle'].on, 'east door');
  assert.equal(office.things['back door'].swing, -95, 'likes can follow each other');
  assert.equal(rooms.office.things['east door'].model, undefined, 'the file itself is not changed');
});

test('what floats lies flat on the water, except in a mission that says "plain"', () => {
  const raft = { shape: 'box', size: [2, 0.2, 1], at: [0, 0], floats: true };
  assert.equal(things({ raft }).raft.floats, 'flat');
  assert.equal(things({ raft }, { plain: true }).raft.floats, true);
  assert.equal(things({ raft: { ...raft, floats: undefined } }).raft.floats, undefined);
});

test('the person on the feed bends forward for what is out of reach, except in a mission that says "plain"', () => {
  const arm = { shape: 'arm', hand: 'right', size: [0.25, 0.31], at: [0, 0] };
  assert.equal(things({ arm }).arm.bows, true);
  assert.equal(things({ arm: { ...arm, bows: false } }).arm.bows, false);
  assert.equal(things({ arm }, { plain: true }).arm.bows, undefined);
});

test('a hand that is held up keeps still, except in a mission that says "plain"', () => {
  const arm = { shape: 'arm', hand: 'right', size: [0.25, 0.31], at: [0, 0] };
  assert.equal(things({ arm }).arm.steady, true);
  assert.equal(things({ arm: { ...arm, steady: false } }).arm.steady, false);
  assert.equal(things({ arm }, { plain: true }).arm.steady, undefined);
});

test('a pointing hand shows the whole length of its finger', () => {
  const arm = { shape: 'arm', hand: 'right', size: [0.25, 0.31], at: [0, 0], looks: { point: { art: 'point.png', frames: 6 }, grip: 'grip.png' } };
  assert.deepEqual(things({ arm }).arm.looks, { point: { ahead: 18, art: 'point.png', frames: 6 }, grip: 'grip.png' });
  assert.equal(things({ arm: { ...arm, looks: { point: { art: 'point.png', ahead: 40 } } } }).arm.looks.point.ahead, 40);
  assert.deepEqual(things({ arm }, { plain: true }).arm.looks, arm.looks);
});

test('something that is like nothing stays, for the checker to find, and so does a circle', () => {
  assert.equal(things({ a: { like: 'nobody', at: [0, 0] } }).a.like, 'nobody');
  assert.equal(things({ a: { like: 'b', at: [0, 0] }, b: { like: 'a', at: [0, 0] } }).a.like, 'b');
});

test('a mission that says "plain" gets nothing but what it is like', () => {
  const all = things({ clerk, twin: { like: 'clerk', at: [2, 2] } }, { plain: true });
  assert.deepEqual(all.clerk, clerk);
  assert.deepEqual(all.twin, { ...clerk, at: [2, 2] });
  assert.equal(finished({ rooms: { office: {} }, plain: true }, scenario).office.soles, undefined);
});
