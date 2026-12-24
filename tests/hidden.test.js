import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { solidFrom } from '../engine/solids.js';
import { Stage } from '../engine/stage.js';

const size = [3, 3, 1];
const parts = Array.from({ length: 400 }, (_, i) => ({ block: [0.1, 0.1, 0.1], at: [(i % 20) * 0.15 - 1.45, Math.floor(i / 20) * 0.15, (i % 3) * 0.3 - 0.3], color: i % 2 ? '#c04020' : '#2060c0' }));
const art = new Map([['blocks.json', { solid: solidFrom({ parts, size }) }]]);

/** Many small blocks 6 m away, and a wall 4 m away from one side up to `to`. Gives the picture and how many triangles were drawn. */
const draw = (to, change = () => {}) => {
  const room = {
    ambient: '#ffffff',
    walls: [{ from: [-20, 8], to: [20, 8], height: 12, base: -4, color: '#ffffff' }, { from: [-20, 4], to: [to, 4], height: 12, base: -4, color: '#808080' }],
    things: { blocks: { shape: 'model', model: 'blocks.json', size, at: [0, 0, 6] } },
  };
  const stage = new Stage({ room });
  stage.enter('room');
  const renderer = new Renderer(FEED.width, FEED.height);
  change(renderer);
  let drawn = 0;
  const { hidden } = renderer;
  const covers = hidden.covers.bind(hidden);
  hidden.covers = (...triangle) => {
    const covered = covers(...triangle);
    if (!covered) drawn++;
    return covered;
  };
  return { pixels: Uint32Array.from(renderer.draw(stage, art).pixels), drawn };
};
const lookAtAll = ({ hidden }) => {
  hidden.look = () => true;
  hidden.covers = () => false;
};

test('leaving out what is hidden changes nothing in the picture', () => {
  for (const to of [-3, -0.8, -0.1, 0.33, 1, 3]) assert.deepEqual(draw(to).pixels, draw(to, lookAtAll).pixels, `wall up to ${to}`);
});

test('triangles behind something nearer are not drawn', () => {
  const [open, half, shut] = [-3, 0, 3].map((to) => draw(to, () => {}).drawn);
  assert.ok(half < open * 0.75, `${half} of ${open}`);
  assert.ok(shut < 20, `${shut} of them`);
});
