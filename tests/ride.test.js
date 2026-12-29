import test from 'node:test';
import assert from 'node:assert/strict';
import { place } from '../engine/renderer.js';
import { swayed, unswayed } from '../engine/ride.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const FRAME = 1 / 12;
const CAR = { shape: 'model', model: 'car', size: [2, 1.8, 4.8], at: [0, 0], facing: 'north' };
const stageWith = (things, more) => {
  const stage = new Stage({ room: { spots: { here: { at: [0, -8], look: [0, 1, 5] } }, things, ...more } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
/** Play a beat to its end and then some, a frame at a time. */
function play(stage, beat, after = 0, each = () => {}) {
  const settings = withDefaults(moves[beat.move], beat);
  const seconds = settings.seconds ?? moves[beat.move].pace(stage, settings);
  const step = moves[beat.move].start(stage, { ...settings, seconds });
  const frames = Math.ceil(seconds * 12 - 1e-6);
  for (let i = 0; i <= frames + after * 12; i++) {
    if (i <= frames) step(seconds > 0 ? Math.min(1, i / 12 / seconds) : 1);
    const passed = i / 12;
    stage.settle();
    each(passed, stage);
    stage.update(FRAME);
  }
}
const near = (a, b, by, text) => assert.ok(Math.abs(a - b) < by, `${text}: ${a} is not ${b}`);

test('a car with springs leans back as it sets off, dips as it brakes, and then stands level', () => {
  const stage = stageWith({ car: { ...CAR, springs: true } });
  const { ride } = stage.thing('car');
  const leans = [];
  play(stage, { move: 'drive', thing: 'car', to: [0, 40] }, 6, () => leans.push(ride.pitch));
  assert.ok(Math.max(...leans.slice(0, 40)) > 0.5, 'its nose comes up');
  assert.ok(Math.min(...leans.slice(40)) < -0.5, 'and goes down');
  assert.ok(Math.max(...leans.map(Math.abs)) < 3.7, 'but only so far');
  assert.equal(leans.at(-1), 0, 'and it is quite still in the end');
});

test('a car leans out of a bend while its wheels stay on the road', () => {
  const wheel = { shape: 'model', model: 'wheel', size: [0.7, 0.7, 0.2], on: 'car', part: 'wheel', at: [0.9, 0, 1.4], facing: 'east' };
  const stage = stageWith({ car: { ...CAR, springs: true }, wheel, mirror: { ...wheel, part: undefined, at: [0.9, 1, -0.6] } });
  let most = 0;
  play(stage, { move: 'drive', thing: 'car', via: [[0, 10]], to: [12, 18], hurry: true }, 0, () => {
    const { ride } = stage.thing('car');
    most = Math.max(most, ride.roll);
    near(place(stage.thing('wheel'), [0, 0.35, 0], stage.camera)[1], 0.35, 1e-9, 'the middle of the wheel');
  });
  assert.ok(most > 1, 'a bend to the right presses it over to the left, which is the right as seen from its front');
});

test('a car that something bangs against rocks, and one without springs does not', () => {
  const stage = stageWith({ car: { ...CAR, springs: true }, old: { ...CAR, at: [6, 0] } });
  let [dips, rears] = [0, 0];
  play(stage, { move: 'drive', thing: 'car', to: [0, 12], crashes: true }, 1, (passed) => {
    if (passed < 3) return;
    dips = Math.min(dips, stage.thing('car').ride.pitch);
    rears = Math.max(rears, stage.thing('car').ride.pitch);
  });
  assert.ok(dips < -1.5 && rears > 0.5, `it rocks from ${dips} to ${rears} degrees`);
  assert.equal(stage.thing('old').ride, null);
});

test('a slammed door rocks its car, and one that is let shut softly barely does', () => {
  const door = { shape: 'box', size: [1.2, 1.4, 0.05], on: 'car', at: [0.8, 0.3, 0], facing: 90, color: '#808080' };
  const leans = (beat) => {
    const stage = stageWith({ car: { ...CAR, springs: true }, door });
    stage.thing('door').open = 1;
    let most = 0;
    play(stage, { move: 'shut', thing: 'door', ...beat }, 24, () => (most = Math.max(most, Math.abs(stage.thing('car').ride.roll))));
    assert.equal(stage.thing('door').open, 0);
    return most;
  };
  const slammed = leans({});
  assert.ok(slammed > 0.5, `${slammed} degrees`);
  assert.ok(leans({ rocks: 0.1 }) < slammed / 5);
  assert.equal(leans({ rocks: 0 }), 0);
});

test('what dangles lags behind its hook, swings past and hangs still again', () => {
  const stage = stageWith({ lamp: { shape: 'model', model: 'lamp', size: [0.3, 0.6, 0.3], at: [0, 2, 0], dangles: true } });
  const { ride } = stage.thing('lamp');
  const swings = [];
  play(stage, { move: 'slide', thing: 'lamp', to: [2, 2, 0], seconds: 1.5 }, 30, () => swings.push(ride.roll));
  assert.ok(Math.max(...swings) > 3 && Math.min(...swings) < -3, 'both ways');
  assert.equal(swings.at(-1), 0);
  stage.startle([1, 0, 0], 1);
  stage.update(FRAME);
  assert.ok(Math.abs(ride.roll) > 0.5, 'a bang close by sets it going');
  const still = stageWith({ lamp: { shape: 'model', model: 'lamp', size: [0.3, 0.6, 0.3], at: [0, 2, 0], dangles: true } });
  for (let i = 0; i < 12; i++) still.update(FRAME);
  assert.equal(still.thing('lamp').ride.roll, 0, 'on its own it does nothing');
});

test('a flat picture that dangles swings to the sides, and never to where it is seen from its edge', () => {
  const stage = stageWith({ keys: { size: [0.1, 0.1], at: [0, 1.5, 0], hangs: true, dangles: true } });
  const { ride } = stage.thing('keys');
  const [rolls, pitches] = [[], []];
  play(stage, { move: 'slide', thing: 'keys', to: [1, 1.5, 2], seconds: 0.8 }, 3, () => { rolls.push(Math.abs(ride.roll)); pitches.push(Math.abs(ride.pitch)); });
  assert.ok(Math.max(...rolls) > 3, 'to the sides it does');
  assert.equal(Math.max(...pitches), 0);
});

test('a case on a seat slides forward as the car stops dead, and stays where it ends up', () => {
  const box = { shape: 'box', size: [0.4, 0.3, 0.15], on: 'car', at: [0.4, 0.5, 0], slips: [0.1, 0.2] };
  const stage = stageWith({ car: { ...CAR, springs: true }, box });
  const thing = stage.thing('box');
  play(stage, { move: 'drive', thing: 'car', to: [0, 12], crashes: true }, 2);
  assert.ok(thing.mount.at[2] < -0.05 && thing.mount.at[2] >= -0.2 - 1e-9, `it is ${thing.mount.at[2]} from its place, to the front`);
  const [before] = [thing.mount.at[2]];
  for (let i = 0; i < 12; i++) stage.update(FRAME);
  assert.equal(thing.mount.at[2], before);
});

test('swaying a point and back leaves it where it was', () => {
  for (const kind of ['springs', 'dangles']) {
    const ride = { kind, pitch: 12, roll: -7, up: 0.03 };
    const point = [0.4, 1.2, -0.9];
    unswayed(ride, swayed(ride, point, 1.8), 1.8).forEach((value, i) => near(value, point[i], 1e-9, kind));
  }
});

test('what is put somewhere at once does not swing or rock for it', () => {
  const stage = stageWith({ lamp: { shape: 'model', model: 'lamp', size: [0.3, 0.6, 0.3], at: [0, 2, 0], dangles: true } });
  stage.update(FRAME);
  stage.thing('lamp').at = [30, 2, 0];
  for (let i = 0; i < 4; i++) stage.update(FRAME);
  assert.equal(stage.thing('lamp').ride.roll, 0);
});

test('leaves lie still until something pulls, and then fly there and are gone', () => {
  const stage = stageWith({}, { litter: [{ area: [-2, -2, 2, 2], count: 30, colors: ['#8a7a30'] }] });
  assert.equal(stage.bits.length, 30);
  const before = JSON.stringify(stage.bits);
  for (let i = 0; i < 6; i++) stage.update(FRAME);
  assert.equal(JSON.stringify(stage.bits), before);
  play(stage, { move: 'pull', at: [0, 1.5, 0], strength: 24, seconds: 0.5 }, 4);
  assert.ok(stage.bits.length < 6, `${stage.bits.length} are left`);
  play(stage, { move: 'pull', at: [0, 1.5, 0], strength: 0, seconds: 0.2 });
  assert.equal(stage.pull, null);
});

test('drops are gone where they land, sparks go out, and gravel bounces', () => {
  const stage = stageWith({});
  const at = [0, 0.5, 0];
  play(stage, { move: 'burst', at, wet: true, count: 20, seconds: 0 }, 2);
  assert.equal(stage.bits.length, 0);
  play(stage, { move: 'burst', at, lasts: 0.3, count: 20, seconds: 0 }, 1);
  assert.equal(stage.bits.length, 0);
  play(stage, { move: 'burst', at, bounces: 0.6, count: 20, seconds: 0 });
  let rising = 0;
  for (let i = 0; i < 12; i++) {
    stage.update(FRAME);
    rising = Math.max(rising, stage.bits.filter(({ velocity }) => velocity[1] > 0.3).length);
  }
  assert.ok(rising > 0);
  for (let i = 0; i < 60; i++) stage.update(FRAME);
  assert.ok(stage.bits.length === 20 && stage.bits.every(({ landed }) => landed), 'and lies still in the end');
});

test('a hubcap rolls to its place and ends up flat, touching the ground all the way', () => {
  for (const left of [false, true]) {
    const stage = stageWith({ cap: { shape: 'model', model: 'cap', size: [0.5, 0.5, 0.04], at: [1, 0, 4] } });
    const cap = stage.thing('cap');
    let highest = 0;
    play(stage, { move: 'roll', thing: 'cap', to: [0, 0, 1], left, seconds: 3 }, 0, () => (highest = Math.max(highest, cap.at[1])));
    near(Math.abs(cap.tip), 90, 0.01, 'its lean');
    assert.ok(highest <= 0.021, 'its rim never leaves the ground');
    const middle = place(cap, [0, 0.25, 0], stage.camera);
    near(Math.hypot(middle[0], middle[2] - 1), 0, 0.02, 'how far it is from its place');
  }
});

test('a heavy lid falls open by itself and a sprung one flies open, and both stay open', () => {
  for (const how of ['falls', 'springs', 'hits']) {
    const stage = stageWith({ lid: { shape: 'model', model: 'lid', size: [0.4, 0.05, 0.3], at: [0, 1, 0], hinge: 'back', swing: 104 } });
    const lid = stage.thing('lid');
    const seen = [];
    play(stage, { move: 'open', thing: 'lid', [how]: true, seconds: 1.4 }, 0, () => seen.push(lid.open));
    assert.equal(seen[0], 0);
    assert.ok(Math.max(...seen) <= 1.0001, how);
    near(lid.open, 1, 1e-6, how);
  }
});

test('what is swallowed gets smaller, ends up at the place and is gone', () => {
  const stage = stageWith({ case: { shape: 'model', model: 'case', size: [0.4, 0.3, 0.1], at: [1, 0, 0] } });
  const thing = stage.thing('case');
  play(stage, { move: 'swallow', thing: 'case', into: [0, 1.5, -2] });
  assert.equal(thing.visible, false);
  assert.ok(thing.size[0] < 0.01);
  near(thing.at[1], 1.5, 0.06, 'how high it is');
});

test('what hangs from a shelf that tips over goes on hanging straight down', () => {
  const stage = stageWith({
    shelf: { shape: 'box', size: [1, 0.1, 0.4], at: [0, 2, 0] },
    hanger: { shape: 'model', model: 'hanger', size: [0.4, 0.5, 0.05], on: 'shelf', at: [0, -0.5, 0], dangles: true },
  });
  play(stage, { move: 'topple', thing: 'shelf', degrees: 40, seconds: 1.5 }, 12);
  const [top, bottom] = [[0, 0.5, 0], [0, 0, 0]].map((point) => place(stage.thing('hanger'), point, stage.camera));
  near(top[1] - bottom[1], 0.5, 0.01, 'how far its end is below its hook');
});

test('a dropped thing hits the ground when a real one would, bounces lower and lower, and never goes through the floor', () => {
  for (const lean of [0, 90, -90, 450]) {
    const stage = stageWith({ box: { shape: 'box', size: [0.42, 0.36, 0.14], at: [0, 1.2, 0] } });
    const box = stage.thing('box');
    const heights = [];
    play(stage, { move: 'drop', thing: 'box', to: [0.8, 0, 0.5], lean }, 0, () => {
      let lowest = Infinity;
      for (const x of [-0.21, 0.21]) for (const y of [0, 0.36]) for (const z of [-0.07, 0.07]) lowest = Math.min(lowest, place(box, [x, y, z], stage.camera)[1]);
      heights.push(lowest);
    });
    assert.ok(Math.min(...heights) > -1e-9, `it is ${Math.min(...heights)} under the floor`);
    const down = heights.findIndex((high) => high < 0.12);
    near(down / 12, Math.sqrt((2 * 1.2) / 9.8), 0.1, 'when it lands');
    assert.ok(Math.max(...heights.slice(down + 1)) < 0.2, 'it bounces, but not high');
    near(heights.at(-1), 0, 1e-9, 'its lowest point in the end');
    const middle = place(box, [0, 0.18, 0], stage.camera);
    near(middle[0], 0.8, 1e-9, 'its middle');
    near(middle[2], 0.5, 1e-9, 'its middle');
    near(box.tip, lean, 1e-9, 'its lean');
  }
});

test('what is dropped out of a hand comes off it where it is, the way it hangs', () => {
  const stage = stageWith({
    tray: { shape: 'box', size: [0.5, 0.05, 0.3], at: [0, 1.4, 0], facing: 'west' },
    key: { shape: 'model', model: 'key', size: [0.05, 0.1, 0.01], on: 'tray', at: [0, -0.1, 0], dangles: true },
  });
  const key = stage.thing('key');
  play(stage, { move: 'slide', thing: 'tray', to: [1.5, 1.4, 0], seconds: 0.8 });
  const before = place(key, [0, 0.05, 0], stage.camera);
  assert.ok(Math.abs(key.ride.pitch) + Math.abs(key.ride.roll) > 3, 'it swings');
  const step = moves.drop.start(stage, { ...withDefaults(moves.drop, { move: 'drop', thing: 'key' }) });
  step(0);
  place(key, [0, 0.05, 0], stage.camera).forEach((value, i) => near(value, before[i], 1e-6, 'its middle as it is let go'));
  step(1);
  stage.settle();
  assert.equal(key.mount, null);
  near(key.at[1], 0, 1e-9, 'its height');
});

test('a wardrobe that is pushed goes over slowly at first and then all at once', () => {
  const stage = stageWith({ wardrobe: { shape: 'box', size: [1, 2, 0.6], at: [0, 0, 0] } });
  const tips = [];
  play(stage, { move: 'topple', thing: 'wardrobe', degrees: 90, falls: true }, 0, () => tips.push(stage.thing('wardrobe').tip));
  const down = tips.findIndex((tip) => tip > 85) / 12;
  assert.ok(down > 1 && down < 1.6, `it is down after ${down} seconds`);
  assert.ok(tips[Math.round(down * 6)] < 25, 'halfway it has hardly begun');
  assert.ok(Math.min(...tips.slice(Math.ceil(down * 12) + 1)) < 90, 'and it bounces');
  assert.equal(tips.at(-1), 90);
});

test('a car on a crane trails behind, swings past and hangs level, and is back on its springs once let go', () => {
  const stage = stageWith({ car: { ...CAR, springs: true } });
  const { ride } = stage.thing('car');
  play(stage, { move: 'hang', thing: 'car', chain: 3 });
  const leans = [];
  play(stage, { move: 'slide', thing: 'car', to: [0, 6, 14], seconds: 3 }, 25, () => leans.push(ride.pitch));
  assert.ok(Math.min(...leans.slice(0, 18)) < -3, 'its wheels stay behind');
  assert.ok(Math.max(...leans.slice(18, 60)) > 3, 'and go on when it stops');
  assert.ok(Math.max(...leans.map(Math.abs)) < 10, 'but only so far');
  const turns = leans.slice(48).filter((lean, i, all) => i && Math.sign(lean) !== Math.sign(all[i - 1])).length;
  assert.ok(turns >= 3, 'it goes to and fro a few times');
  near(leans.at(-1), 0, 0.3, 'in the end');
  play(stage, { move: 'hang', thing: 'car', chain: 0 });
  play(stage, { move: 'fall', thing: 'car', onto: [0, 0, 14] }, 6);
  assert.deepEqual([ride.hangs, ride.pitch, ride.up], [0, 0, 0]);
});
