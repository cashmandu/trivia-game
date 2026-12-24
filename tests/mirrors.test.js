import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';

const mirror = { shape: 'mirror', size: [1, 1], at: [0, 1.1, 1.5] };
const things = {
  mirror,
  red: { shape: 'box', size: [1, 1, 1], at: [-1, 1.1, -3], color: '#ff0000', glow: true }, // behind them, to their left
  green: { shape: 'box', size: [1, 1, 1], at: [1, 1.1, -3], color: '#00ff00', glow: true },
  'right arm': { shape: 'arm', hand: 'right', size: [0.25, 0.31], at: [0, 0], color: '#0000ff', hidden: true },
};
const stageWith = (changes = {}) => {
  const stage = new Stage({ room: { ambient: '#ffffff', sky: '#000000', spots: { here: { at: [0, 0] } }, things: { ...things, mirror: { ...mirror, ...changes } } } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
/** Where a picture has a colour: how much of it, and its middle, across and down. */
function seen(surface, matches) {
  let [count, across, down] = [0, 0, 0];
  surface.pixels.forEach((paint, i) => {
    if (!matches(paint & 255, (paint >> 8) & 255, (paint >> 16) & 255)) return;
    count++;
    across += i % surface.width;
    down += Math.floor(i / surface.width);
  });
  return { count, across: across / count, down: down / count };
}
const red = (r, g, b) => r > 150 && g < 50 && b < 50;
const green = (r, g, b) => g > 150 && r < 50 && b < 50;
const look = (stage) => new Renderer(FEED.width, FEED.height).draw(stage, new Map(), { standIns: false });

test('a mirror shows what is behind the person looking into it, their left on the left', () => {
  const surface = look(stageWith());
  const [left, right] = [seen(surface, red), seen(surface, green)];
  assert.ok(left.count > 100 && right.count > 100, `${left.count} red and ${right.count} green pixels`);
  assert.ok(left.across < FEED.width / 2 - 10 && right.across > FEED.width / 2 + 10);
  // As far behind the glass as it is in front: 1.5 metres to it and 4 from there to the near side.
  const metre = left.count ** 0.5;
  assert.ok(Math.abs(metre - 178 / 5.5) < 4, `${metre} pixels for a metre`);
});

test('a mirror tipped back shows less of the ground, and one turned aside something else', () => {
  const level = seen(look(stageWith()), red);
  assert.ok(seen(look(stageWith({ tip: -4 })), red).down > level.down + 5, 'it moves down in the mirror');
  const turned = seen(look(stageWith({ facing: 12 })), red);
  assert.ok(!turned.count || Math.abs(turned.across - level.across) > 20);
});

test('one that bulges shows more, and smaller', () => {
  const [flat, wide] = [stageWith(), stageWith({ wide: 2 })].map((stage) => seen(look(stage), red));
  assert.ok(wide.count > 20 && wide.count < flat.count * 0.6, `${wide.count} pixels instead of ${flat.count}`);
});

test('nobody sees their own arms in it, nor anything in the back of it', () => {
  const [stage, renderer] = [stageWith(), new Renderer(FEED.width, FEED.height)];
  const inMirror = () => {
    const { pixels } = renderer.draw(stage, new Map(), { standIns: false });
    return [...pixels].map((paint, i) => (renderer.owner[i] === 1 ? paint : null));
  };
  const before = inMirror();
  const arm = stage.thing('right arm');
  arm.visible = true;
  arm.reach.to = { at: [0.2, 1.4, 0.4] };
  stage.settle();
  const after = inMirror();
  const covered = after.filter((paint, i) => paint === null && before[i] !== null).length;
  assert.ok(covered > 50, `the arm is in front of ${covered} pixels of it`);
  assert.ok(after.every((paint, i) => paint === null || paint === before[i]));
  assert.equal(seen(look(stageWith({ facing: 'north' })), red).count, 0);
});

test('it is there in the smoothed picture too, as large', () => {
  const smooth = new SmoothRenderer(FEED.width, FEED.height).draw(stageWith(), new Map(), { standIns: false });
  const [sharp, soft] = [seen(look(stageWith()), red), seen(smooth, red)];
  assert.ok(Math.abs(sharp.count - soft.count) < sharp.count * 0.15, `${soft.count} pixels instead of ${sharp.count}`);
});
