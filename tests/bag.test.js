import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { drawBag } from '../engine/bag.js';
import { clearLens, openRows } from '../engine/lens.js';
import { Stage } from '../engine/stage.js';
import { Surface, color } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';

const grey = color('#404048');
const skin = color('#d09a7c');
const feed = () => {
  const surface = new Surface(FEED.width, FEED.height);
  surface.fill(grey);
  return surface;
};
const drawn = (bag, time = 0, hand) => {
  const surface = feed();
  drawBag(surface, bag, time, hand);
  return surface;
};
const changed = (surface, from, to) => {
  const rows = surface.pixels.subarray(from * FEED.width, to * FEED.width);
  return rows.filter((paint) => paint !== grey).length / rows.length;
};

test('the move pulls the bag down, and it stays there until it is off or in another room', () => {
  const stage = new Stage({ one: { spots: {} }, two: { spots: {} } });
  stage.enter('one');
  assert.equal(stage.lens.bag, null);
  const step = moves.bag.start(stage, withDefaults(moves.bag, { move: 'bag', art: 'fist.png' }));
  step(0.5);
  assert.equal(stage.lens.bag.share, 0.5);
  assert.equal(stage.lens.bag.since, null);
  stage.time = 2;
  step(1);
  assert.deepEqual(stage.lens.bag, { share: 1, since: 2, art: 'fist.png' });
  moves.bag.start(stage, withDefaults(moves.bag, { move: 'bag', off: true }))(1);
  assert.equal(stage.lens.bag, null);
  moves.bag.start(stage, withDefaults(moves.bag, { move: 'bag' }))(1);
  stage.enter('two');
  assert.equal(stage.lens.bag, null);
});

test('without a bag nothing changes, and it covers the view from the top down', () => {
  assert.equal(changed(drawn(clearLens().bag), 0, FEED.height), 0);
  const half = drawn({ share: 0.5, since: null });
  assert.equal(changed(half, 0, 30), 1);
  assert.equal(changed(half, FEED.height - 20, FEED.height), 0);
  assert.equal(changed(drawn({ share: 1, since: 0 }), 0, FEED.height), 1);
});

test('the same bag is always the same picture, and moves with every breath', () => {
  const bag = { share: 1, since: 0 };
  assert.deepEqual(drawn(bag, 0.5).pixels, drawn(bag, 0.5).pixels);
  assert.notDeepEqual(drawn(bag, 0.5).pixels, drawn(bag, 0).pixels);
});

test('both fists hold its edge on the way down, and are gone once it is down', () => {
  const fist = new Surface(90, 60);
  fist.fill(skin);
  const hand = { piece: () => fist };
  const skins = (surface, from, to) => surface.pixels.filter((paint, i) => paint === skin && i % FEED.width >= from && i % FEED.width < to).length;
  const half = drawn({ share: 0.5, since: null }, 0, hand);
  assert.ok(skins(half, 0, 100) > 500);
  assert.ok(skins(half, FEED.width - 100, FEED.width) > 500);
  assert.equal(skins(half, 120, FEED.width - 120), 0);
  assert.equal(skins(drawn({ share: 1, since: 0 }, 0, hand), 0, FEED.width), 0);
});

test('what shut eyes hide is left out, and the rest is the same as without', () => {
  const room = () => {
    const surface = feed();
    for (let i = 0; i < surface.pixels.length; i++) surface.pixels[i] = color(`#${(((i * 7919) % 0xffffff) | 0x101010).toString(16).padStart(6, '0')}`);
    return surface;
  };
  assert.deepEqual(openRows({ dark: 0 }, FEED.height), [0, FEED.height]);
  for (const bag of [{ share: 0.5, since: null }, { share: 1, since: 0 }]) {
    for (const dark of [0.3, 0.8, 1]) {
      const [top, bottom] = openRows({ dark }, FEED.height);
      const [before, whole, part] = [room(), room(), room()];
      drawBag(whole, bag, 1);
      drawBag(part, bag, 1, undefined, [top, bottom]);
      const [from, to] = [top * FEED.width, bottom * FEED.width];
      assert.deepEqual(part.pixels.subarray(from, to), whole.pixels.subarray(from, to));
      assert.deepEqual(part.pixels.subarray(0, from), before.pixels.subarray(0, from));
      assert.deepEqual(part.pixels.subarray(to), before.pixels.subarray(to));
    }
  }
});
