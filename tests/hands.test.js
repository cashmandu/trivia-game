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
