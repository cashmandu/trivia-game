import test from 'node:test';
import assert from 'node:assert/strict';
import { lampsIn, lightAt } from '../engine/lighting.js';
import { Stage } from '../engine/stage.js';

const UP = [0, 1, 0];
const cabin = { outline: [[0.2, 0.9, -1, 1.5], [1, 0.9, -1, 1.5], [1.4, 0.6, -0.4, 1]], letsIn: 0.4 };
const lamp = (at, light, more) => ({ shape: 'box', size: [0.1, 0.1, 0.1], at, color: '#ffffff', glow: true, light: { bounce: 0.4, reach: 20, ...light }, ...more });
const van = { shape: 'box', size: [2, 1.5, 4], at: [0, 0, 0], facing: 'south', color: '#808080', inside: cabin };

/** A street with a van in it, and how to ask how bright a place is. */
function street(things) {
  const stage = new Stage({ room: { ambient: '#000000', sky: '#000000', things } });
  stage.enter('room');
  return { stage, light: (at, facing = UP) => lightAt(at, '#000000', lampsIn(stage), facing)[0] };
}

test('only the share it lets in of the light outside gets inside a car', () => {
  const things = { 'street lamp': lamp([3, 4, 0], { strength: 0.8 }) };
  const [open, shut] = [street(things), street({ ...things, van })];
  const seat = [0, 0.6, 0.2];
  assert.ok(open.light(seat) > 0.2);
  assert.ok(Math.abs(shut.light(seat) / open.light(seat) - 0.4) < 1e-6);
  for (const outside of [[0, 0, 3], [1.5, 0.5, 0], [0, 1.6, 0]]) assert.equal(shut.light(outside), open.light(outside), `${outside} is outside`);
});

test('the two sides of a door differ, and nothing jumps between light and dark', () => {
  const things = { 'one lamp': lamp([6, 3, 0], { strength: 0.8 }), 'another lamp': lamp([-6, 3, 0], { strength: 0.8 }) };
  const [open, shut] = [street(things), street({ ...things, van })];
  const share = (x, facing) => shut.light([x, 0.7, 0], facing) / open.light([x, 0.7, 0], facing);
  assert.equal(share(0.92, [1, 0, 0]), 1, 'the paint');
  assert.ok(Math.abs(share(0.88, [-1, 0, 0]) - 0.4) < 1e-6, 'the leather');
  const across = Array.from({ length: 81 }, (_, i) => share(0.7 + i * 0.005, UP));
  assert.ok(across.every((value, i) => !i || (value >= across[i - 1] - 1e-9 && value - across[i - 1] < 0.1)), 'it gets lighter bit by bit');
});

test('it is as dark in there wherever the car is and whichever way it stands', () => {
  const things = { 'street lamp': lamp([3, 4, 0], { strength: 0.8 }), van: { ...van, at: [10, -4], facing: 'west' } };
  const { stage, light } = street(things);
  const open = street({ 'street lamp': things['street lamp'] });
  const share = (at) => light(at) / open.light(at);
  assert.ok(Math.abs(share([10, 0.6, -4]) - 0.4) < 1e-6);
  // Its nose is to the west now, and the back seat to the east.
  assert.ok(Math.abs(share([11.2, 0.6, -4]) - 0.4) < 1e-6);
  assert.equal(share([8.8, 0.6, -4]), 1);
  stage.thing('van').at = [0, 0, 0];
  assert.equal(share([10, 0.6, -4]), 1, 'the light is back where the car was');
});

test('a lamp in the car lights it, its own headlights do not, and those of another car only a little', () => {
  const seat = [0, 0.6, 0.2];
  const alone = (thing) => [street({ thing: { ...thing, on: undefined } }).light(seat), street({ van, thing }).light(seat)];
  const [dials, dialsInside] = alone(lamp([0, 0.8, -0.6], { strength: 0.5, reach: 2 }, { on: 'van' }));
  assert.ok(dials > 0 && Math.abs(dials - dialsInside) < 1e-6, 'the dials');
  const [, own] = alone(lamp([0, 0.6, -2.1], { strength: 4 }, { on: 'van' }));
  assert.equal(own, 0, 'its headlights');
  const once = street({ van, thing: lamp([0, 0.9, -5], { strength: 1 }) }).light(seat);
  const [, other] = alone(lamp([0, 0.9, -5], { strength: 5 }));
  assert.ok(other > 0 && Math.abs(other - once) < 1e-6, 'those of another car');
});

test('light comes onto the inside of a door bit by bit as it opens', () => {
  const things = { 'one lamp': lamp([6, 3, 0], { strength: 0.8 }), 'another lamp': lamp([-6, 3, 0], { strength: 0.8 }) };
  const [open, shut] = [street(things), street({ ...things, van })];
  // The edge of a door a metre long, hinged at the front of the van's side, and the way its leather faces.
  const shares = Array.from({ length: 71 }, (_, degrees) => {
    const [out, along] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
    const spot = [[0.88 + out, 0.7, -0.5 + along], [-along, 0, out]];
    return shut.light(...spot) / open.light(...spot);
  });
  assert.ok(Math.abs(shares[0] - 0.4) < 1e-6, 'shut');
  assert.equal(shares.at(-1), 1, 'wide open');
  assert.ok(shares.every((value, i) => !i || (value >= shares[i - 1] - 1e-9 && value - shares[i - 1] < 0.1)), `it never jumps: ${shares.map((value) => value.toFixed(2))}`);
});
