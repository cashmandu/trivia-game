import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { Surface } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';
import { POSES } from '../moves/pose.js';

// Like an image file, this hands out the very same picture every time.
const picture = new Surface(60, 40);
picture.fill('#c08040');
const art = new Map([['hands', { frame: () => picture }]]);

const setUp = (path) => {
  const stage = new Stage({ room: { spots: {}, things: { hands: { art: path, size: [0.4, 0.3], at: [0, 0], hidden: true } } } });
  stage.enter('room');
  const renderer = new Renderer(FEED.width, FEED.height);
  return {
    stage,
    look: () => renderer.draw(stage, art).pixels.join(),
    play: (beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat)),
  };
};

for (const [kind, path] of [['an image', 'hands'], ['a stand-in box', undefined]]) {
  test(`${kind} comes up, stays put when the view turns, and goes away again`, () => {
    const { stage, look, play } = setUp(path);
    const empty = look();
    play({ move: 'hold', thing: 'hands' })(1);
    const up = look();
    assert.notEqual(up, empty);
    Object.assign(stage.camera, { yaw: 70, pitch: -20, at: [3, 0, 3] });
    assert.equal(look(), up);
    play({ move: 'hold', thing: 'hands', amount: 0 })(1);
    assert.equal(look(), empty);
  });
}

test('something held is lit by the room, the same on every frame', () => {
  const { stage, look, play } = setUp('hands');
  play({ move: 'hold', thing: 'hands' })(1);
  const bright = look();
  stage.room.ambient = '#404040';
  const dim = look();
  assert.notEqual(dim, bright);
  assert.equal(look(), dim);
});

test('a held stand-in box says which pose it is in', () => {
  const { look, play } = setUp();
  const looks = POSES.map((pose) => {
    play({ move: 'hold', thing: 'hands', pose })(1);
    return look();
  });
  assert.equal(new Set(looks).size, POSES.length);
});

test('a hand goes into an open purse between its front and its back', () => {
  const [WIDE, TALL] = [60, 40];
  const painted = (color, x) => {
    const paint = new Surface(WIDE, TALL);
    paint.rect(x, 0, WIDE - x, TALL, color);
    return { frame: () => paint, piece: () => paint };
  };
  // The front covers the right half of the back.
  const pictures = new Map([['front', painted('#c00000', WIDE / 2)], ['back', painted('#00c000', 0)], ['hand', painted('#0000c0', 0)]]);
  const arm = (strip) => ({ shape: 'arm', hand: 'left', size: [0.12, 0.08], at: [0, 0], color: '#000000', hidden: true, strip: { frames: 1, size: [0.12, 0.08], holds: [0, 0], ...strip } });
  const stage = new Stage({ room: { ambient: '#ffffff', spots: {}, things: { purse: arm({ art: 'front', inside: 'back' }), hand: arm({ art: 'hand' }) } } });
  stage.enter('room');
  const renderer = new Renderer(FEED.width, FEED.height);
  const held = (name, ahead) => {
    const thing = stage.thing(name);
    Object.assign(thing, { visible: true, piece: 0 });
    thing.reach = { from: {}, to: { inFront: [0, 0, ahead] }, amount: 1, over: 0 };
    stage.settle();
    const seen = { red: 0, green: 0, blue: 0 };
    for (const pixel of renderer.draw(stage, pictures).pixels) {
      const [red, green, blue] = [pixel & 255, (pixel >> 8) & 255, (pixel >> 16) & 255];
      if (red > 90 && green + blue < 60) seen.red++;
      if (green > 90 && red + blue < 60) seen.green++;
      if (blue > 90 && red + green < 60) seen.blue++;
    }
    return seen;
  };
  const alone = held('purse', 0.4);
  assert.ok(alone.red > 200 && alone.green > 200, 'both can be seen');
  const between = held('hand', 0.44);
  assert.equal(between.red, alone.red, 'the front stays in front of the hand');
  assert.ok(between.blue > 100 && between.green < alone.green / 2, 'the hand is in front of the back');
  assert.ok(held('hand', 0.36).red < alone.red / 2, 'before it goes in, it is in front of both');
});
