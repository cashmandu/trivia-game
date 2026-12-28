import test from 'node:test';
import assert from 'node:assert/strict';
import { artPaths, imageArt, modelArt } from '../engine/assets.js';
import { artFor } from '../engine/looks.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { CLEAR, Surface } from '../engine/surface.js';
import { problemsWithTake, withTakes } from '../engine/takes.js';
import { moves } from '../moves/index.js';

const take = {
  framesPerSecond: 12,
  count: 24,
  marks: { start: [0, 11], end: [12, 23] },
  things: {
    dog: { at: Array.from({ length: 24 }, (_, i) => [i, 0, 5]), picture: [0, 1, 2, 3], yaw: [0] },
    bag: { from: 12, at: [[0, 1, 5], [0, 2, 5]], shape: [[0], [0.5]], twist: [0, 40], shown: [1, 0] },
  },
};
const strip = { art: 'dog.png', frames: 4, rows: 2, size: [2, 1] };
const things = {
  dog: { size: [1, 1], at: [0, 5], strip },
  bag: { shape: 'model', size: [1, 1, 1], at: [0, 5], model: 'bag.json', shapes: ['long.json'] },
  leash: { shape: 'model', size: [1, 1, 1], at: [0, 1, 3], color: '#ff0000', rope: 0.1 },
};
const rooms = { hall: { sky: '#000000', ambient: '#ffffff', spots: {}, takes: { tug: take }, things } };

function playing(settings) {
  const stage = new Stage(rooms);
  stage.enter('hall');
  return [stage, moves.act.start(stage, { take: 'tug', ...settings })];
}

test('a take shows each picture for a twelfth of a second, at the pace it was rehearsed at', () => {
  const [stage, step] = playing({});
  assert.equal(moves.act.pace(stage, { take: 'tug' }), 2);
  for (let i = 0; i < 24; i++) {
    step(i / 24);
    assert.equal(stage.thing('dog').at[0], i);
  }
  step(1);
  assert.equal(stage.thing('dog').at[0], 23);
  assert.equal(stage.thing('dog').piece, 3); // the last one holds
  assert.deepEqual(stage.thing('dog').size, strip.size);
});

test('a part of a take plays only its own pictures', () => {
  const [stage, step] = playing({ part: 'end' });
  assert.equal(moves.act.pace(stage, { take: 'tug', part: 'end' }), 1);
  step(0);
  assert.equal(stage.thing('dog').at[0], 12);
  assert.deepEqual([stage.thing('bag').shaped, stage.thing('bag').visible], [[0], true]);
  step(1);
  assert.equal(stage.thing('dog').at[0], 23);
  assert.deepEqual([stage.thing('bag').shaped, stage.thing('bag').twist, stage.thing('bag').visible], [[0.5], 40, false]);
});

test('takes are read from the files a room names', () => {
  const read = withTakes({ hall: { takes: { tug: 'takes/tug.json' } }, yard: {} }, (path) => ({ path }));
  assert.deepEqual(read, { hall: { takes: { tug: { path: 'takes/tug.json' } } }, yard: {} });
});

test('mistakes in a take are found', () => {
  assert.deepEqual(problemsWithTake(take, things), []);
  assert.equal(problemsWithTake({}, things).length, 1);
  assert.match(problemsWithTake({ ...take, marks: { late: [20, 30] } }, things)[0], /"late"/);
  assert.match(problemsWithTake(take, { dog: things.dog })[0], /"bag"/);
  assert.match(problemsWithTake(take, { ...things, dog: { ...things.dog, strip: { ...strip, frames: 2 } } })[0], /"strip"/);
  assert.match(problemsWithTake(take, { ...things, bag: { ...things.bag, shapes: [] } })[0], /"shapes"/);
  assert.match(problemsWithTake({ ...take, things: { dog: { mood: [1] } } }, things)[0], /"mood"/);
});

const arm = {
  shape: 'arm', hand: 'right', size: [0.2, 0.3], at: [0, 0], hidden: true, art: 'open.png', limb: 'arm.png',
  looks: { pinch: { art: 'pinch.png', frames: 6, holds: [0, 0.1] } }, strip: { art: 'peeling.png', frames: 2, size: [0.2, 0.4], holds: [0.05, 0.1] },
};
const peeling = {
  framesPerSecond: 12,
  count: 4,
  things: { hand: { at: [[0, 1.4, 3], [0.1, 1.4, 3], [0.2, 1.4, 3], [0.3, 1.4, 3]], pose: [['open', 0], ['pinch', 0.5]], picture: [null, null, 0, 1], roll: [0, 10], shown: [1] } },
};

test('the hands of the person on the feed can play in a take', () => {
  const stage = new Stage({ hall: { ...rooms.hall, takes: { peeling }, things: { hand: arm } } });
  stage.enter('hall');
  const step = moves.act.start(stage, { take: 'peeling' });
  const hand = stage.thing('hand');
  step(1 / 4);
  assert.deepEqual([hand.reach.to.at, hand.grasp, hand.turn, hand.visible], [[0.1, 1.4, 3], { from: 'pinch', to: 'pinch', amount: 0.5 }, 10, true]);
  assert.equal(hand.piece, null);
  step(1);
  assert.equal(hand.piece, 1); // a picture of its own, with something long in the hand
  assert.deepEqual([hand.size, hand.reach.to.at], [arm.size, [0.3, 1.4, 3]]);
  const drawn = (art) => new Renderer(160, 90).draw(stage, new Map(art)).pixels.filter((pixel) => pixel === 0xff00ff00).length;
  const green = new Surface(8, 16);
  green.pixels.fill(0xff00ff00);
  assert.equal(drawn([]), 0);
  assert.ok(drawn([['peeling.png', imageArt(green, { frames: 1 })]]) > 0);
  // The next reach takes its hand back to the usual pictures.
  moves.reach.start(stage, { thing: 'hand', to: [0, 1.3, 3], pose: 'pinch' })(1);
  assert.equal(hand.piece, null);
});

test('a pose takes somebody back out of a take, to their usual pictures and their usual size', () => {
  const [stage, step] = playing({});
  const dog = stage.thing('dog');
  step(1);
  assert.deepEqual([dog.piece, dog.size], [3, strip.size]);
  moves.pose.start(stage, { thing: 'dog', pose: 'grip', seconds: 0.3 })(0);
  assert.deepEqual([dog.piece, dog.size], [null, things.dog.size]);
});

test('a picture of null in a take shows the usual picture in its usual size', () => {
  const pauses = { ...take, things: { dog: { picture: [0, null, 1] } } };
  const stage = new Stage({ hall: { ...rooms.hall, takes: { pauses } } });
  stage.enter('hall');
  const step = moves.act.start(stage, { take: 'pauses' });
  const seen = [0, 1, 2].map((i) => { step(i / 24); return [stage.thing('dog').piece, stage.thing('dog').size]; });
  assert.deepEqual(seen, [[0, strip.size], [null, things.dog.size], [1, strip.size]]);
});

test('mistakes in the poses of hands are found', () => {
  const wrong = (tracks, thing = arm) => problemsWithTake({ ...peeling, things: { hand: tracks } }, { hand: thing });
  assert.deepEqual(problemsWithTake(peeling, { hand: arm }), []);
  assert.match(wrong({ pose: [['wave', 1]] })[0], /"looks"/);
  assert.match(wrong({ pose: [['pinch', 2]] })[0], /"looks"/);
  assert.match(wrong({ pose: [['pinch', 1]] }, things.dog)[0], /only arms/);
});

test('the pictures of a strip can be in rows', () => {
  const whole = new Surface(4, 4);
  whole.pixels.forEach((_, i) => (whole.pixels[i] = 1 + (i % 4 >> 1) + 2 * (i >> 3)));
  const entry = artPaths({ people: {}, desk: {}, scenes: {} }, rooms).find(({ path }) => path === 'dog.png');
  assert.deepEqual([entry.frames, entry.rows], [4, 2]);
  const art = new Map([['dog.png', imageArt(whole, entry)]]);
  const seen = [0, 1, 2, 3].map((piece) => {
    const picture = artFor({ strip, piece }, art).picture.frame();
    return [picture.width, picture.height, ...new Set(picture.pixels)];
  });
  assert.deepEqual(seen, [[2, 2, 1], [2, 2, 2], [2, 2, 3], [2, 2, 4]]);
});

/** How far the coloured part of a picture reaches: [wide, high] in pixels. */
function reachOf({ width, pixels }) {
  const back = pixels[0];
  const [across, up] = [[], []];
  pixels.forEach((pixel, i) => pixel !== back && pixel !== CLEAR && (across.push(i % width), up.push(Math.floor(i / width))));
  return across.length ? [Math.max(...across) - Math.min(...across) + 1, Math.max(...up) - Math.min(...up) + 1] : [0, 0];
}


test('a model takes on another shape by as much as asked', () => {
  const stage = new Stage(rooms);
  stage.enter('hall');
  stage.thing('dog').visible = stage.thing('leash').visible = false;
  const fixed = (width) => modelArt({ size: [1, 1, 1], parts: [{ block: [width, 0.4, 0.2], at: [0, 0.3, 0] }] });
  const art = new Map([['bag.json', fixed(0.2)], ['long.json', fixed(1)]]);
  const wide = [0, 0.5, 1].map((share) => {
    stage.thing('bag').shaped = [share];
    return reachOf(new Renderer(160, 90).draw(stage, art))[0];
  });
  assert.ok(wide[0] < wide[1] && wide[1] < wide[2], wide.join());
  assert.ok(Math.abs(wide[1] * 2 - wide[0] - wide[2]) <= 3, wide.join());
});

test('a rope runs through its points', () => {
  const stage = new Stage(rooms);
  stage.enter('hall');
  stage.thing('dog').visible = stage.thing('bag').visible = false;
  const drawn = (line) => {
    stage.thing('leash').line = line;
    return reachOf(new Renderer(160, 90).draw(stage, new Map()));
  };
  const [flat, sagging] = [drawn([[-1, 0.6, 0], [0, 0.6, 0], [1, 0.6, 0]]), drawn([[-1, 0.6, 0], [0, 0, 0], [1, 0.6, 0]])];
  assert.ok(flat[0] > 40 && flat[1] < 10, flat.join());
  assert.ok(sagging[1] > flat[1] + 8, `${flat} ${sagging}`);
});
