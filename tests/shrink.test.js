import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { shrunk } from '../engine/shrink.js';
import { Stage } from '../engine/stage.js';
import { Surface, CLEAR, color } from '../engine/surface.js';

const striped = () => {
  const whole = new Surface(60, 120);
  whole.fill('#ffffff');
  for (let y = 0; y < whole.height; y += 2) whole.rect(0, y, whole.width, 1, '#000000');
  return whole;
};

test('a smaller copy blends what it covers and keeps clear parts clear', () => {
  const whole = striped();
  whole.pixels.fill(CLEAR, 0, 60 * 40);
  const small = shrunk(whole, 60);
  assert.deepEqual([small.width, small.height], [30, 60]);
  assert.equal(small.get(5, 19), CLEAR);
  assert.equal(small.get(5, 20), color('#7f7f7f'));
  assert.equal(shrunk(whole, 60), small, 'made once, then kept');
  assert.equal(shrunk(whole, 400), whole, 'never made larger');
});

test('fine detail does not flicker as someone far away comes closer', () => {
  const stage = new Stage({ room: { ambient: '#ffffff', spots: {}, things: { man: { size: [1, 2], at: [0, 8], art: 'man.png' } } } });
  stage.enter('room');
  const whole = striped();
  const art = new Map([['man.png', { frame: () => whole }]]);
  const renderer = new Renderer(FEED.width, FEED.height);
  for (let away = 8; away > 6; away -= 0.13) {
    stage.thing('man').at = [0, 0, away];
    const surface = renderer.draw(stage, art);
    const down = Array.from({ length: 30 }, (_, i) => surface.get(160, 85 + i) & 255);
    assert.ok(Math.max(...down) - Math.min(...down) < 130, `${Math.min(...down)} to ${Math.max(...down)} from ${away.toFixed(2)} m`);
  }
});
