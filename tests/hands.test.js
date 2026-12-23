import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { drawnArt } from '../engine/assets.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';
import { POSES } from '../moves/pose.js';
import { hands } from '../shared/art/hands.js';

const art = new Map([['hands', drawnArt(hands())]]);
const setUp = () => {
  const stage = new Stage({ room: { spots: {}, things: { hands: { art: 'hands', size: [0.78, 0.37], at: [0, 0], hidden: true } } } });
  stage.enter('room');
  const renderer = new Renderer(FEED.width, FEED.height);
  return {
    stage,
    look: () => renderer.draw(stage, art).pixels.join(),
    play: (beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat)),
  };
};

test('hands come up, stay put when the view turns, and go away again', () => {
  const { stage, look, play } = setUp();
  const empty = look();
  play({ move: 'hold', thing: 'hands' })(1);
  const up = look();
  assert.notEqual(up, empty);
  Object.assign(stage.camera, { yaw: 70, pitch: -20, at: [3, 0, 3] });
  assert.equal(look(), up);
  play({ move: 'hold', thing: 'hands', amount: 0 })(1);
  assert.equal(look(), empty);
});

test('every pose of the hands looks different', () => {
  const { look, play } = setUp();
  const looks = POSES.map((pose) => {
    play({ move: 'hold', thing: 'hands', pose })(1);
    return look();
  });
  assert.equal(new Set(looks).size, POSES.length);
});

test('hands are lit by the room', () => {
  const { stage, look, play } = setUp();
  play({ move: 'hold', thing: 'hands' })(1);
  const bright = look();
  stage.room.ambient = '#404040';
  assert.notEqual(look(), bright);
});

test('something held without art shows as a labelled box', () => {
  const { stage, look, play } = setUp();
  stage.thing('hands').art = undefined;
  const empty = look();
  play({ move: 'hold', thing: 'hands' })(1);
  assert.notEqual(look(), empty);
});
