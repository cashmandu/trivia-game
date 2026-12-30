import test from 'node:test';
import assert from 'node:assert/strict';
import { LampTable } from '../engine/lamp-table.js';
import { CLOTH, lampsIn, lampsReaching, lightAt, reaching } from '../engine/lighting.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';
import { readScenario } from '../tools/scenario-files.js';

const stageWith = (things, more = {}) => {
  const room = {
    ambient: '#000000',
    cinematic: true,
    floors: [{ area: [-5, -5, 5, 5], color: '#a08060' }],
    ceilings: [{ area: [-5, -5, 5, 5], height: 4, color: '#ffffff' }],
    walls: [{ from: [-5, 5], to: [5, 5], height: 4, color: '#e0d8c8' }],
    things,
    ...more,
  };
  const stage = new Stage({ room });
  stage.enter('room');
  return stage;
};
const box = (at, light, more = {}) => ({ shape: 'box', size: [0.1, 0.1, 0.1], at, color: '#ffffff', glow: true, light: { reach: 8, ...light }, ...more });
/** How bright a point is that faces a way. */
const bright = (stage, point, normal, lamps = lampsIn(stage)) => Math.max(...lightAt(point, '#000000', lamps, normal));
const [NORTH_WALL, UP] = [[0, 0, -1], [0, 1, 0]];

test('a picture lamp lights the painting under it, most at the top, and nothing above itself', () => {
  const stage = stageWith({ lamp: box([0, 2.6, 4.7], { aim: [0, 1.5, 5], spread: 100, bounce: 0 }) });
  const [above, top, middle, bottom] = [3, 2.2, 1.7, 1.1].map((y) => bright(stage, [0, y, 5], NORTH_WALL));
  assert.equal(above, 0);
  assert.ok(top > middle && middle > bottom && bottom > 0, `${top} at the top, ${middle} in the middle, ${bottom} at the bottom`);
});

test('a lamp that lights a painting evenly is as bright at its edges as in the middle, and soon dark beyond', () => {
  const painting = { shape: 'box', size: [1.6, 1.2, 0.04], at: [0, 1, 4.95], color: '#ffffff' };
  for (const at of [[0, 2.35, 4.8], [0.5, 3.8, 2]]) { // close to the wall above it, and on the ceiling
    const stage = stageWith({ painting, lamp: box(at, { aim: 'painting', evenly: 'painting', spread: 100, bounce: 0, strength: 0.8 }) });
    for (const [x, y] of [[0, 1.6], [-0.79, 1.01], [0.79, 1.01], [-0.79, 2.19], [0.79, 2.19]]) {
      const light = bright(stage, [x, y, 4.93], NORTH_WALL);
      assert.ok(Math.abs(light - 0.8) < 0.01, `${light} at ${x}, ${y}`);
    }
    assert.equal(bright(stage, [2, 1.6, 5], NORTH_WALL), 0);
    assert.equal(bright(stage, [0, 3.2, 5], NORTH_WALL), 0);
    assert.ok(bright(stage, [0, 0.8, 5], NORTH_WALL) < 0.5, 'the wall under it gets less');
  }
});

test('that light has the shape of the frame, or goes round several', () => {
  const diamond = { places: [0, 0, -0.5, 0.5, 0.5, -0.5, 0, 1, -0.5, -0.5, 0.5, -0.5, 0, 0, 0.5, 0.5, 0.5, 0.5, 0, 1, 0.5, -0.5, 0.5, 0.5], corners: [], glows: [] };
  const frame = (x) => ({ shape: 'model', model: 'diamond.json', size: [1.2, 1.2, 0.04], at: [x, 1, 4.95], color: '#ffffff' });
  const lit = (evenly, point) => {
    const stage = stageWith({ one: frame(-0.7), two: frame(0.7), lamp: box([0, 3.8, 2], { aim: [0, 1.6, 4.95], evenly, spread: 40, bounce: 0 }) });
    return bright(stage, point, NORTH_WALL, lampsIn(stage, new Map([['diamond.json', { solid: diamond }]])));
  };
  assert.ok(lit('one', [-0.7, 2.15, 4.93]) > 0.99, 'its tip');
  assert.ok(lit('one', [-0.15, 2.15, 4.93]) < 0.5, 'beside its tip');
  assert.ok(lit('one', [0.7, 1.6, 4.93]) < 0.1, 'the one beside it');
  for (const x of [-0.7, 0, 0.7]) assert.ok(lit(['one', 'two'], [x, 1.6, 4.93]) > 0.99);
});

test('when the painting moves away from its lamp, the light goes with it', () => {
  const painting = { shape: 'box', size: [1.6, 1.2, 0.04], at: [0, 1, 4.95], color: '#808080' };
  const stage = stageWith({ painting, lamp: box([0, 3.8, 2], { aim: [0, 1.6, 4.95], evenly: 'painting', spread: 60, bounce: 0 }) });
  const remembers = new SmoothRenderer(80, 45);
  remembers.draw(stage, new Map());
  stage.thing('painting').at = [0.5, 0.8, 4.95];
  const [again, anew] = [remembers, new SmoothRenderer(80, 45)].map((renderer) => renderer.draw(stage, new Map()).pixels.slice());
  assert.deepEqual(again, anew);
});

test('a lamp that is remembered from the picture before is worked out again once it or a door moves', () => {
  const room = { walls: [{ from: [1, -5], to: [1, 5], height: 3, color: '#808080' }], floors: [{ area: [-5, -5, 5, 5], color: '#d02020' }] };
  const things = () => ({ lamp: box([0, 2.5, 0], { aim: [3, 0, 0], spread: 60 }), door: { shape: 'panel', size: [1, 2], at: [-1, 0, 0], color: '#808080' } });
  const stage = stageWith(things(), room);
  const plain = (lamps) => lamps.map(({ on, ...lamp }) => lamp);
  const before = plain(lampsIn(stage));
  assert.deepEqual(plain(lampsIn(stage)), before);
  for (const [name, change] of [['lamp', { at: [2, 2.5, 0] }], ['door', { open: 60 }], ['lamp', { at: [0, 2.5, 1] }]]) {
    Object.assign(stage.thing(name), change);
    const now = plain(lampsIn(stage));
    const fresh = stageWith(things(), structuredClone(room));
    for (const own of ['lamp', 'door']) Object.assign(fresh.thing(own), { at: stage.thing(own).at, open: stage.thing(own).open });
    assert.deepEqual(now, plain(lampsIn(fresh)), `after moving the ${name}`);
    assert.notDeepEqual(now, before);
  }
});

test('the light of a lamp comes off the place where its beam lands, in the colour of that', () => {
  const stage = stageWith({ lamp: box([0, 3.5, 0], { aim: 'down', spread: 60, bounce: 0.5 }) }, { floors: [{ area: [-5, -5, 5, 5], color: '#d02020' }] });
  const lamps = lampsIn(stage);
  assert.equal(lamps.length, 2);
  const [direct, back] = lamps;
  assert.ok(back.soft && back.y < 0.7, `it comes from ${back.y} m up`);
  assert.ok(back.tint[0] > back.tint[1] * 1.1, 'it is redder than the lamp');
  assert.equal(reaching(direct, 0, 4, 0, 0, -1, 0, false), 0, 'the lamp itself leaves the ceiling dark');
  assert.ok(reaching(back, 0, 4, 0, 0, -1, 0, false) > 0, 'the floor lights it');
});

test('light gets weaker with the square of the distance', () => {
  const stage = stageWith({ lamp: box([0, 3.9, 0], { aim: 'down', spread: 90, bounce: 0, reach: 200, strength: 0.2 }) }, { ceilings: [], floors: [{ area: [-5, -5, 5, 5], height: -40, color: '#ffffff' }] });
  const [near, far] = [-16.1, -36.1].map((y) => bright(stage, [0, y, 0], UP));
  assert.ok(near / far > 1.8 && near / far < 4, `${near / far} times as bright at half the distance`);
});

test('a long lamp lights along its whole length', () => {
  const lit = (size) => bright(stageWith({ lamp: box([0, 2.6, 4.7], { aim: [0, 1.5, 5], spread: 100, bounce: 0 }, { size }) }), [0.8, 2, 5], NORTH_WALL);
  assert.ok(lit([1.6, 0.1, 0.1]) > lit([0.1, 0.1, 0.1]) * 1.3);
});

test('"front" is the way a lamp faces', () => {
  const sides = (facing) => {
    const stage = stageWith({ lamp: box([0, 1.5, 0], { aim: 'front', spread: 90, bounce: 0 }, { facing }) });
    return [bright(stage, [0, 1.5, 2], [0, 0, -1]), bright(stage, [0, 1.5, -2], [0, 0, 1])].map((value) => value > 0);
  };
  assert.deepEqual(sides('north'), [true, false]);
  assert.deepEqual(sides('south'), [false, true]);
});

test('light off a floor has a soft shadow beside a doorway, and a lamp a crisp one', () => {
  const wall = { from: [-5, 0], to: [5, 0], height: 4, color: '#ffffff', doorways: [{ along: 5, width: 1.2, height: 2.2 }] };
  const stage = stageWith({ lamp: box([0, 3.5, -2.5], { aim: 'down', spread: 170, bounce: 1, strength: 1.5 }) }, { walls: [wall] });
  const back = lampsIn(stage).find((lamp) => lamp.soft);
  const row = Array.from({ length: 120 }, (_, i) => reaching(back, i / 30, 1, 2.5, 0, 0, -1, false));
  const steps = row.slice(1).map((value, i) => Math.abs(value - row[i]));
  assert.ok(row[0] > 0 && row.at(-1) === 0, 'it shines through the doorway and not through the wall');
  assert.ok(Math.max(...steps) < row[0] * 0.15, `a step of ${Math.max(...steps)} of ${row[0]}`);
});

test('a wall in pieces keeps out as much as a whole one', () => {
  const lit = (walls) => bright(stageWith({ lamp: box([0, 3.5, -2.5], { aim: 'down', spread: 170, bounce: 1 }) }, { walls }), [0, 0.06, 1], [0, 0, -1]);
  const wall = { from: [-5, 0], to: [5, 0], height: 4, color: '#ffffff' };
  assert.equal(lit([wall]), 0);
  assert.equal(lit([{ ...wall, height: 0.12 }, { ...wall, base: 0.12, height: 3.68 }, { ...wall, base: 3.8, height: 0.2 }]), 0);
  assert.equal(lit([{ ...wall, to: [1, 0] }, { ...wall, from: [5, 0], to: [1, 0] }]), 0);
});

test('spots that land beside each other share the light that comes back', () => {
  const spot = (x, z) => box([x, 3.5, z], { aim: 'down', spread: 60, bounce: 0.5 });
  const soft = (things) => lampsIn(stageWith(things)).filter((lamp) => lamp.soft);
  const [one, both] = [soft({ a: spot(-0.5, 0) }), soft({ a: spot(-0.5, 0), b: spot(0.5, 0) })];
  assert.deepEqual([one.length, both.length], [1, 1]);
  assert.ok(Math.abs(both[0].x) < 0.01 && Math.abs(both[0].tint[0] - one[0].tint[0] * 2) < 0.01);
  assert.equal(soft({ a: spot(-4, -4), b: spot(4, 4) }).length, 2);
  // Not that of a lamp on something that moves: the light would jump on the way past.
  const cart = { shape: 'box', size: [1, 0.5, 1], at: [0.5, 3, 0], color: '#808080' };
  assert.equal(soft({ cart, a: spot(-0.5, 0), b: { ...spot(0, 0), at: [0, 0.6, 0], on: 'cart' } }).length, 2);
});

const van = { shape: 'box', size: [2, 1.5, 4], at: [2, 0, -2], facing: 'south', color: '#808080', inside: { outline: [[0.2, 0.9, -1, 1.5], [1, 0.9, -1, 1.5], [1.4, 0.6, -0.4, 1]], letsIn: 0.4 } };

test('the headlights of a car do not light the inside of it, not even off the road', () => {
  const stage = stageWith({ van, headlight: { ...box([0, 0.6, -2.1], { aim: [2, 0, 2], spread: 50, strength: 4 }), on: 'van' }, 'street lamp': box([-2, 3.5, -2], { aim: 'down', spread: 100 }) });
  const [own, street] = [true, false].map((rides) => lampsIn(stage).filter((lamp) => lamp.outside.length && (lamp.outside[0].letsIn === 0) === rides));
  assert.deepEqual([own, street].map((lamps) => lamps.filter((lamp) => lamp.soft).length > 0), [true, true]);
  assert.ok(street.every((lamp) => lamp.outside[0].letsIn <= 0.4));
});

test('the numbers laid out for speed give the same light', () => {
  const wall = { from: [-5, 0], to: [5, 0], height: 4, color: '#ffffff', doorways: [{ along: 5, width: 1.2, height: 2.2 }] };
  const things = { flat: box([1, 3.9, -2], { aim: 'down', spread: 190 }, { size: [1, 0.05, 1] }), tube: box([-2, 2.6, 4.7], { aim: [-2, 1.5, 5], spread: 100 }, { size: [0.9, 0.05, 0.05] }), bulb: box([-3, 2, -3], {}), painting: { shape: 'box', size: [1.6, 1.2, 0.04], at: [2, 1, 4.95], color: '#ffffff' }, over: box([2, 2.4, 4.8], { aim: 'painting', evenly: 'painting', spread: 100 }), van };
  const stage = stageWith(things, { walls: [wall, { from: [-5, 5], to: [5, 5], height: 4, color: '#e0d8c8' }] });
  const lamps = lampsIn(stage);
  const table = new LampTable();
  table.lay(lamps);
  let seed = 5;
  const random = (low, high) => low + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (high - low);
  for (let i = 0; i < 1500; i++) {
    const spot = [random(-4.5, 4.5), random(0.1, 3.8), random(0.1, 4.5) * (i % 2 ? 1 : -1)];
    const way = [random(-1, 1), random(-1, 1), random(-1, 1)];
    const normal = way.map((value) => value / Math.hypot(...way));
    const [low, high] = [-0.03, 0.03].map((off) => spot.map((value) => value + off));
    table.choose(lampsReaching(lamps, low, high), low, high);
    [...spot, ...normal, 0].forEach((value, k) => (table.spot[k] = value));
    table.light(false, false, 0, [0, 1.6, 0], new Float64Array(64), 0);
    const all = lamps.reduce((sum, lamp) => sum + lamp.tint[0] * reaching(lamp, ...spot, ...normal, false), 0);
    assert.ok(Math.abs(table.sum[0] - all) < 1e-9, `${table.sum[0]} instead of ${all} at ${spot}`);
  }
});

test('Lot 13: where the man in the purple suit stops to talk, his face is as well lit as the rest of him', () => {
  const { scenario, rooms } = readScenario('lot-13');
  const stage = new Stage(rooms);
  stage.enter('museum');
  const steps = JSON.stringify(scenario.scenes['the admirer'].beats).match(/"thing":"admirer","to":\[[^\]]+\]/g).map((step) => JSON.parse(`{${step}}`));
  const [x, z] = steps.at(-1).to;
  const lamps = lampsIn(stage);
  const [hands, chest, face] = [0.9, 1.35, 1.75].map((y) => Math.max(...lightAt([x, y, z], rooms.museum.ambient, lamps, [0, 0, -1])));
  assert.ok(face > 0.4 && face > chest * 0.85 && face > hands * 0.85, `${face} on his face, ${chest} on his chest and ${hands} on his hands`);
});

test('in a room without it, lamps are as they were', () => {
  const things = { lamp: box([0, 2.6, 4.7], { aim: [0, 1.5, 5], spread: 100 }) };
  const lamps = lampsIn(stageWith(things, { cinematic: false }));
  assert.equal(lamps.length, 1);
  assert.deepEqual([lamps[0].full, lamps[0].strip, lamps[0].bounce > 0], [0, null, true]);
});

test('light off a floor behind a curtain hardly gets through it', () => {
  const lamps = lampsIn(stageWith({ lamp: box([0, 3.5, 0], { aim: 'down', spread: 60, bounce: 0.5 }) }));
  const back = lamps.find(({ soft }) => soft);
  const [behind, front] = [[0, 0, -1], [0, 0, 1]].map((normal) => [1, CLOTH].map((round) => reaching(back, 0, 1.5, -2, ...normal, false, [], round)));
  assert.ok(behind[1] > 0 && behind[1] < behind[0] * 0.4, `${behind[1]} instead of ${behind[0]} from behind`);
  assert.ok(front[1] > front[0] * 0.75, `${front[1]} instead of ${front[0]} from the front`);
});

test('light off a whole floor comes down again on what is higher than that floor', () => {
  const stage = stageWith({ lamp: box([-3, 3.9, 0], { aim: 'down', spread: 190, bounce: 0.5, reach: 12 }) }, { floors: [{ area: [-5, -5, 5, 5], color: '#a08060' }, { area: [2, -5, 5, 5], height: 1, color: '#a08060' }], walls: [{ from: [2, -5], to: [2, 5], height: 1, color: '#806040' }] });
  const lamps = lampsIn(stage);
  const back = lamps.filter(({ soft }) => soft);
  const [low, high] = [bright(stage, [1.5, 0, 0], UP, back), bright(stage, [2.5, 1, 0], UP, back)];
  assert.ok(high > low * 0.3, `${high} on the stage, ${low} on the floor in front of it`);
  for (const [x, y] of [[1.95, 0.5], [2.5, 1], [1.5, 0]]) {
    const near = lampsReaching(lamps, [x - 0.1, y - 0.1, -0.1], [x + 0.1, y + 0.1, 0.1]).map(({ lamp }) => lamp);
    for (const lamp of lamps) if (reaching(lamp, x, y, 0, -1, 0, 0, false) + reaching(lamp, x, y, 0, 0, 1, 0, false) > 0) assert.ok(near.includes(lamp), `a lamp at ${lamp.y} m up is left out at ${x}, ${y}`);
  }
});

test('light off the floor reaches up into the arch of a doorway', () => {
  // A thick wall with a round doorway, lit only off the floor in front of it. Eyes are 1.6 m up and look up into the arch.
  const walls = [{ from: [-5, 3], to: [5, 3], height: 4, color: '#e0d8c8', thick: 0.6, doorways: [{ along: 5, width: 2, height: 3, round: true }] }];
  const spots = { here: { at: [0, 0], look: [0, 2.9, 3.3] } };
  const stage = stageWith({ lamp: box([0, 3.8, 0], { aim: [0, 0, 0], spread: 60, bounce: 1.5, strength: 2 }) }, { walls, spots, ceilings: [] });
  stage.standAt('here');
  const renderer = new SmoothRenderer(320, 180);
  renderer.draw(stage, new Map(), {});
  const { fine } = renderer;
  const under = []; // how bright the picture is wherever it shows something that faces down inside the wall
  for (let i = 0; i < fine.owner.length; i++) if (fine.normals[fine.facing[i]]?.normal[1] < -0.9) under.push((fine.surface.pixels[i] >> 8) & 255);
  assert.ok(under.length > 50, `${under.length} pixels of it show`);
  const usual = under.reduce((sum, value) => sum + value, 0) / under.length;
  assert.ok(usual > 40, `${usual}`);
});

test('light off a floor goes round a low panel, and not round a door', () => {
  const lit = (height) => {
    const lid = { shape: 'panel', size: [1.8, height, 0.1], at: [0, 0, 1], color: '#806040' };
    const stage = stageWith({ lid, lamp: box([0, 3.9, -3], { aim: 'down', spread: 190, bounce: 0.5 }) }, { ceilings: [] });
    return Math.max(...lampsIn(stage).filter(({ soft, towardY }) => soft && towardY > 0.5).map((lamp) => reaching(lamp, 0, 0.8, 1.6, 0, 0, -1, false)));
  };
  assert.ok(lit(1.3) > 0 && lit(2.2) < lit(1.3) * 0.2, `${lit(1.3)} behind a low one, ${lit(2.2)} behind a door`);
});
