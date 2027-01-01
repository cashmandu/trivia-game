import test from 'node:test';
import assert from 'node:assert/strict';
import { HANDS, bonesOf, shortOf } from '../engine/arms.js';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { Surface } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';

const arm = (hand) => ({ shape: 'arm', hand, size: [0.25, 0.31], at: [0, 0], color: '#c08040', hidden: true });

const setUp = (things = {}) => {
  const stage = new Stage({ room: { spots: {}, things: { 'left arm': arm('left'), 'right arm': arm('right'), ...things } } });
  stage.enter('room');
  const renderer = new Renderer(FEED.width, FEED.height);
  return {
    stage,
    renderer,
    look: () => renderer.draw(stage, new Map()).pixels.join(),
    play: (beat, t = 1) => {
      moves[beat.move].start(stage, withDefaults(moves[beat.move], beat))(t);
      stage.settle();
    },
  };
};
const near = (a, b, metres, what) => assert.ok(Math.hypot(...a.map((value, i) => value - b[i])) < metres, `${what}: ${a} is not at ${b}`);
const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));

test('a hand goes to a place, with its arm behind it, and away again', () => {
  const { stage, look, play } = setUp();
  const empty = look();
  play({ move: 'reach', thing: 'right arm', to: [0.1, 1.4, 0.5], pose: 'grip' });
  near(stage.thing('right arm').at, [0.1, 1.4, 0.5], 0.001, 'the hand');
  assert.notEqual(look(), empty);
  play({ move: 'reach', thing: 'right arm', away: true });
  assert.equal(look(), empty);
});

test('a hand held up goes along with the bob of a walk, and one that holds on to something in the room does not', () => {
  const { stage, play } = setUp();
  play({ move: 'reach', thing: 'right arm', inFront: [0.1, -0.1, 0.4] });
  play({ move: 'reach', thing: 'left arm', to: [-0.1, 1.4, 0.5] });
  const heights = () => ['right arm', 'left arm'].map((name) => stage.thing(name).at[1]);
  const [up, still] = heights();
  stage.camera.bob = 0.02;
  stage.settle();
  const [now, same] = heights();
  assert.ok(Math.abs(now - up - 0.02) < 1e-9);
  assert.equal(same, still);
});

test('a hand held up drifts about a little, unless it is "steady"', () => {
  const moved = (steady) => {
    const { stage, play } = setUp({ 'right arm': { ...arm('right'), steady } });
    play({ move: 'reach', thing: 'right arm', inFront: [0.2, -0.1, 0.46], pose: 'point' });
    const before = [...stage.thing('right arm').at];
    stage.time += 0.6;
    stage.settle();
    return far(stage.thing('right arm').at, before);
  };
  assert.ok(moved(false) > 0.001);
  assert.equal(moved(true), 0);
});

test('a hand that goes up again before it was quite down stays in sight', () => {
  const { stage, play } = setUp();
  play({ move: 'reach', thing: 'right arm', inFront: [0.2, -0.1, 0.46], pose: 'spread' });
  const beat = { move: 'reach', thing: 'right arm', away: true };
  const down = moves.reach.start(stage, withDefaults(moves.reach, beat));
  down(0.8);
  play({ move: 'reach', thing: 'right arm', inFront: [0.1, -0.05, 0.47], pose: 'point' });
  down(1);
  assert.equal(stage.thing('right arm').visible, true);
  assert.equal(stage.thing('right arm').reach.amount, 1);
});

test('the bones of an arm keep their length, wherever the hand is', () => {
  const { stage, renderer, look, play } = setUp();
  for (const to of [[0.1, 1.4, 0.5], [0.3, 1.1, 0.3], [-0.2, 1.7, 0.4], [0.2, 0.9, 0.5]]) {
    for (const pose of HANDS) {
      play({ move: 'reach', thing: 'right arm', to, pose });
      look();
      const { shoulder, elbow, wrist } = bonesOf(stage.thing('right arm'), stage.camera, renderer.view, [0, 0.1], pose === 'point' ? 50 : 0);
      assert.ok(Math.abs(far(shoulder, elbow) - 0.29) < 0.001, `the upper arm of a hand at ${to}`);
      assert.ok(Math.abs(far(elbow, wrist) - 0.25) < 0.03, `the forearm of a hand at ${to}`);
    }
  }
});

test('a hand that cannot reach something stops short of it', () => {
  const { stage, renderer, look, play } = setUp();
  play({ move: 'reach', thing: 'right arm', to: [0, 1.2, 3], pose: 'grip' });
  look();
  const { wrist } = bonesOf(stage.thing('right arm'), stage.camera, renderer.view, [0, 0.1]);
  assert.ok(far(wrist, stage.camera.eye) < 0.9);
});

test('someone who "bows" bends forward for what is a little out of reach, and not for the rest', () => {
  const short = (bows, to) => {
    const { stage, play } = setUp({ 'right arm': { ...arm('right'), bows } });
    play({ move: 'reach', thing: 'right arm', to, pose: 'pinch' });
    return shortOf(stage.thing('right arm'), stage.camera);
  };
  const [close, further, away] = [[0.1, 1.4, 0.5], [0.1, 1.45, 0.7], [0.1, 1.45, 2]];
  assert.ok(short(false, close) < 0.001);
  assert.ok(short(false, further) > 0.05, 'the arm alone is too short for it');
  assert.ok(short(true, further) < 0.005);
  assert.ok(short(true, away) > 1, 'nobody bends that far');
});

test('a hand goes along with what it holds, and what is in it goes along with the hand', () => {
  const { stage, play } = setUp({
    lid: { shape: 'model', size: [1, 2, 0.1], at: [0, 0.6], swing: 60, color: '#808080' },
    ticket: { size: [0.1, 0.1], at: [0, 0, 0], on: 'right arm', color: '#ffffff' },
  });
  play({ move: 'reach', thing: 'right arm', to: [0.3, 1.2, -0.05], on: 'lid', pose: 'grip' });
  const before = [...stage.thing('right arm').at];
  near(before, [0.3, 1.2, 0.55], 0.001, 'the hand on the lid');
  play({ move: 'open', thing: 'lid' });
  assert.ok(far(stage.thing('right arm').at, before) > 0.3);
  near(stage.thing('ticket').at, stage.thing('right arm').at, 0.06, 'the ticket');
});

test('something picked up goes along with the hand in the same picture', () => {
  const { stage, play } = setUp({ fruit: { shape: 'model', size: [0.1, 0.1, 0.1], at: [0.1, 1.4, 0.5], color: '#ffff00' } });
  play({ move: 'reach', thing: 'right arm', to: [0.1, 1.4, 0.5], pose: 'take' });
  play({ move: 'carry', thing: 'fruit', by: 'right arm' });
  play({ move: 'reach', thing: 'right arm', inFront: [0, -0.1, 0.4] });
  near(stage.thing('fruit').at, stage.thing('right arm').at, 0.02, 'the fruit');
});

test('shoulders stay put while the head turns, and follow when it turns far', () => {
  const { stage } = setUp();
  stage.update(1 / 12);
  stage.camera.yaw = 30;
  stage.update(1 / 12);
  assert.equal(Math.round(stage.camera.body), 0);
  stage.camera.yaw = 120;
  stage.update(1 / 12);
  assert.equal(Math.round(stage.camera.body), 70);
});

test('an arm that hangs down swings while they walk', () => {
  const { stage, play } = setUp();
  play({ move: 'reach', thing: 'left arm', down: true, pose: 'grip' });
  assert.ok(stage.thing('left arm').visible);
  const ahead = [];
  for (let i = 0; i < 24; i++) {
    stage.camera.at = [0, 0, i * 0.2];
    stage.update(1 / 12);
    stage.settle();
    ahead.push(stage.thing('left arm').at[2] - stage.camera.at[2]);
  }
  assert.ok(Math.max(...ahead) - Math.min(...ahead) > 0.15);
});

test('everything about an arm survives the trip to a worker', () => {
  const { stage, play } = setUp({ handle: { shape: 'model', size: [0.1, 0.1, 0.1], at: [0.1, 1.2, 0.5], color: '#ffff00' } });
  play({ move: 'reach', thing: 'left arm', to: [0, 0, 0], on: 'handle', pose: 'grip' }, 0.5);
  assert.doesNotThrow(() => structuredClone(stage.thing('left arm')));
});

test('an arm is made of whole pixels of the feed, also when that is drawn at twice the size', () => {
  const { stage, play } = setUp();
  play({ move: 'reach', thing: 'right arm', to: [0.1, 1.4, 0.5], turn: 25 });
  const fine = new Renderer(FEED.width * 2, FEED.height * 2, { looks: 2 });
  fine.drawRoom(stage, new Map());
  let painted = 0;
  for (let y = 0; y < FEED.height * 2; y += 2) {
    for (let x = 0; x < FEED.width * 2; x += 2) {
      const four = [0, 1, FEED.width * 2, FEED.width * 2 + 1].map((off) => fine.owner[y * FEED.width * 2 + x + off]);
      assert.equal(new Set(four).size, 1, `the pixel at ${x / 2}, ${y / 2}`);
      painted += Number(four[0] > 0);
    }
  }
  assert.ok(painted > 300, `${painted} pixels`);
});

test('loose pixels beside a hand in its picture do not show', () => {
  const { stage, play } = setUp();
  play({ move: 'reach', thing: 'right arm', to: [0.1, 1.4, 0.5], turn: 25 });
  stage.thing('right arm').art = 'hand.png';
  const outlined = (stray) => {
    const picture = new Surface(116, 144);
    picture.rect(30, 0, 56, 144, '#101010');
    for (let y = 1; stray && y < 144; y += 6) picture.rect(26, y, 1, 1, '#f0f0f0');
    const renderer = new Renderer(FEED.width, FEED.height);
    renderer.drawRoom(stage, new Map([['hand.png', { piece: () => picture }]]));
    return renderer.owner.join();
  };
  assert.equal(outlined(true), outlined(false));
});

test('a hand comes over a handle, opens on the way and closes on it, and is quickest early on', () => {
  const { stage } = setUp();
  const step = moves.reach.start(stage, withDefaults(moves.reach, { thing: 'right arm', to: [0.1, 1.2, 0.5], pose: 'grip' }));
  const at = (t) => {
    step(t);
    stage.settle();
    const { at: hand, grasp } = stage.thing('right arm');
    return { up: hand[1], left: far(hand, [0.1, 1.2, 0.5]), closed: grasp.amount };
  };
  const way = [0, 0.35, 0.66, 1].map(at);
  assert.ok(way[2].up > 1.21, 'it comes from above');
  assert.ok(way[2].left < 0.1 * way[0].left, 'most of the way is done early');
  assert.ok(way[2].closed < way[0].closed && way[2].closed < 0.1, 'the hand opens on its way');
  assert.equal(way[3].closed, 1);
  assert.ok(way[3].left < 1e-6);
});

test('the hand of someone who walks up to a thing is quicker, and closes once it is there', () => {
  const { stage } = setUp();
  const beat = { thing: 'right arm', to: [0.1, 1.2, 1], pose: 'grip', onward: true };
  const usual = moves.reach.pace(stage, withDefaults(moves.reach, { ...beat, onward: false }));
  assert.ok(moves.reach.pace(stage, withDefaults(moves.reach, beat)) < 0.8 * usual);
  const step = moves.reach.start(stage, withDefaults(moves.reach, beat));
  const { grasp } = stage.thing('right arm');
  step(0.95);
  assert.ok(grasp.amount < 0.1, 'it is still open while the thing is out of reach');
  stage.camera.at = [0, 0, 0.5];
  step(0.95);
  assert.ok(grasp.amount > 0.8, 'and closes as the walk brings it there');
  step(1);
  assert.equal(grasp.amount, 1);
});

test('a door opens a little faster for someone who goes straight on', () => {
  const { stage } = setUp({ door: { shape: 'panel', size: [1, 2, 0.05], at: [-0.1, 0.5], swing: 88, color: '#808080' } });
  const [usual, onward, hurry] = [{}, { onward: true }, { hurry: true }].map((how) => moves.unlatch.pace(stage, { thing: 'door', ...how }));
  assert.ok(hurry < onward && onward < usual, `${hurry}, ${onward} and ${usual} seconds`);
});

test('a hand opens a door by its handle, goes along with it and lets go', () => {
  const { stage, play } = setUp({
    door: { shape: 'panel', size: [1, 2, 0.05], at: [-0.1, 0.5], swing: 88, color: '#808080' },
    handle: { shape: 'model', size: [0.2, 0.2, 0.2], on: 'door', at: [0.4, 1, 0], facing: 'south', color: '#ffff00' },
  });
  play({ move: 'reach', thing: 'right arm', to: [-0.08, 0.1, -0.1], on: 'handle', pose: 'grip' });
  const [arm, door, handle] = ['right arm', 'door', 'handle'].map((name) => stage.thing(name));
  const settings = withDefaults(moves.unlatch, { thing: 'door', by: 'right arm', handle: 'handle', degrees: 40, lean: 0.5 });
  const seconds = moves.unlatch.pace(stage, settings);
  const step = moves.unlatch.start(stage, settings);
  const seen = [];
  for (let time = 0; time < seconds + 1 / 12; time += 1 / 12) {
    step(Math.min(1, time / seconds));
    stage.settle();
    seen.push({ open: door.open, turned: handle.roll, holds: Boolean(arm.reach.to.on), closed: arm.grasp.to === 'open' ? 1 - arm.grasp.amount : 1, moved: far(stage.camera.at, [0, 0, 0]) });
  }
  assert.ok(seen.find(({ open }) => open > 0.02).turned > 30, 'the handle is down before the door opens');
  assert.ok(seen.some(({ open, holds }) => open > 0.05 && holds), 'the hand goes along');
  assert.ok(seen.some(({ open, holds }) => open < 0.9 && !holds), 'and lets go before the door stops');
  assert.ok(seen.find(({ holds }) => !holds).closed < 0.8, 'its fingers are opening by then');
  assert.ok(seen.at(-1).moved > 0.05, 'the body goes along too');
  assert.equal(door.open, 1);
  assert.ok(Math.abs(handle.roll) < 0.001);
  assert.equal(arm.visible, false);
});

test('a closed hand hides what goes through it, also where that comes a little nearer', () => {
  const { stage, renderer, play } = setUp({ bar: { shape: 'box', size: [0.02, 0.3, 0.02], at: [0.1, 1.25, 0.48], color: '#ffff00' } });
  const shows = (pose) => {
    play({ move: 'reach', thing: 'right arm', to: [0.1, 1.4, 0.5], pose });
    renderer.drawRoom(stage, new Map());
    return renderer.owner.filter((id) => id === 3).length; // the bar comes after the two arms
  };
  assert.ok(shows('grip') < 0.7 * shows('spread'));
});

test('a hand shows more of its length, the less its look tips "ahead"', () => {
  const [hand, sleeve] = [['#ff0000', 50], ['#00ff00', 144]].map(([paint, tall]) => { // only its finger is red
    const picture = new Surface(116, 144);
    picture.rect(40, 0, 36, tall, paint);
    return picture;
  });
  const rows = (point) => {
    const { stage, renderer, play } = setUp({ 'right arm': { ...arm('right'), art: 'hand.png', limb: 'sleeve.png', looks: { point } } });
    play({ move: 'reach', thing: 'right arm', inFront: [0, 0.1, 0.5], pose: 'point' });
    renderer.drawRoom(stage, new Map([['hand.png', { piece: () => hand }], ['sleeve.png', { frame: () => sleeve }]]));
    const { width, pixels } = renderer.surface;
    return new Set([...pixels.keys()].filter((i) => renderer.owner[i] && (pixels[i] & 255) > ((pixels[i] >> 8) & 255)).map((i) => Math.floor(i / width))).size;
  };
  const [slightly, usual, far] = [{ ahead: 18 }, {}, { ahead: 50 }].map((point) => rows({ art: 'hand.png', holds: [0, 0.19], ...point }));
  assert.ok(slightly > 1.15 * far, `${slightly} and ${far} rows`);
  assert.equal(usual, far);
});

test('the sleeve does not come through a hand that points ahead', () => {
  const { stage, play } = setUp();
  play({ move: 'reach', thing: 'right arm', inFront: [0.11, -0.05, 0.47], pose: 'point' });
  const pictures = ['#ff0000', '#00ff00'].map((paint) => {
    const picture = new Surface(116, 144);
    picture.rect(20, 0, 76, 144, paint);
    return picture;
  });
  Object.assign(stage.thing('right arm'), { art: 'hand.png', limb: 'sleeve.png' });
  const renderer = new Renderer(FEED.width, FEED.height);
  renderer.drawRoom(stage, new Map([['hand.png', { piece: () => pictures[0], frame: () => pictures[0] }], ['sleeve.png', { frame: () => pictures[1] }]]));
  const { width, pixels } = renderer.surface;
  const shows = (x, y) => (renderer.owner[y * width + x] ? ((pixels[y * width + x] & 255) > ((pixels[y * width + x] >> 8) & 255) ? 'hand' : 'sleeve') : '');
  let hand = 0;
  for (let x = 0; x < width; x++) {
    const down = Array.from({ length: FEED.height }, (_, y) => shows(x, y)).filter(Boolean);
    hand += down.filter((what) => what === 'hand').length;
    const sleeve = down.indexOf('sleeve');
    assert.ok(sleeve < 0 || down.lastIndexOf('hand') < sleeve, `at ${x} the hand goes on below the sleeve`);
  }
  assert.ok(hand > 500, `${hand} pixels`);
});

test('a door needs a hand on it to be opened by hand', () => {
  const { play } = setUp({ door: { shape: 'panel', size: [1, 2, 0.05], at: [0, 0.6], color: '#808080' } });
  assert.throws(() => play({ move: 'unlatch', thing: 'door', by: 'right arm' }), /let it "reach"/);
});

test('only an arm can reach', () => {
  const { play } = setUp({ handle: { size: [0.1, 0.1], at: [0, 1], color: '#ffff00' } });
  assert.throws(() => play({ move: 'reach', thing: 'handle', away: true }), /cannot reach/);
});

test('the wrist of a hand on a wheel goes part of the way round with it', () => {
  const wheel = { shape: 'box', size: [0.4, 0.4, 0.05], at: [0, 1, 0.5], color: '#222222' };
  const { stage, play } = setUp({ wheel, 'other side': { ...wheel, facing: 'north' } });
  for (const [on, sign] of [['wheel', -1], ['other side', 1]]) {
    const hand = stage.thing('right arm');
    play({ move: 'reach', thing: 'right arm', to: [0.19, 0.2, 0], on, pose: 'steer' });
    assert.ok(Math.abs(hand.follows) < 1e-9);
    stage.thing(on).roll = 30; // clockwise as seen from behind the wheel
    stage.settle();
    assert.ok(hand.follows * sign > 10 && hand.follows * sign < 25, `it turns ${hand.follows} degrees`);
    play({ move: 'reach', thing: 'right arm', away: true });
    assert.ok(Math.abs(hand.follows) < 1e-9);
  }
});

test('hands and what lands in them give way together, and come back up', () => {
  const { stage, play } = setUp({ clock: { shape: 'box', size: [0.3, 0.4, 0.2], at: [0, 1.2, 0.5] } });
  stage.camera.pitch = -35;
  play({ move: 'reach', thing: 'right arm', inFront: [0.18, -0.1, 0.5], pose: 'cup' });
  play({ move: 'carry', thing: 'clock', by: 'camera' });
  const both = ['right arm', 'clock'].map((name) => ({ thing: stage.thing(name), before: [...stage.thing(name).at], step: moves.give.start(stage, withDefaults(moves.give, { thing: name })) }));
  const at = (t) => {
    both.forEach(({ step }) => step(t));
    stage.settle();
    return both.map(({ thing, before }) => thing.at.map((value, i) => value - before[i]));
  };
  for (const [across, down, ahead] of at(0.15)) {
    assert.ok(Math.abs(down + 0.06) < 0.001, `it went ${down} metres`);
    assert.ok(Math.hypot(across, ahead) < 1e-9, 'straight down, although they look down at it');
  }
  const [hand, clock] = at(0.5);
  assert.ok(hand[1] > -0.03 && Math.abs(hand[1] - clock[1]) < 1e-9, 'on the way back up together');
  for (const way of at(1)) assert.ok(Math.hypot(...way) < 1e-9, 'back where they were');
});

test('only a hand that is held up can give way', () => {
  const { play } = setUp();
  assert.throws(() => play({ move: 'give', thing: 'right arm' }), /not held up/);
});
