import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { crisped } from '../engine/shrink.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';
import { Surface, CLEAR, color } from '../engine/surface.js';

/** Someone 150 pixels tall with thin dark lines, like eyes and mouths, and nothing beside them. */
const lined = () => {
  const whole = new Surface(60, 150);
  whole.fill(CLEAR);
  whole.rect(10, 0, 40, 150, '#c08060');
  for (let y = 4; y < whole.height; y += 9) whole.rect(10, y, 40, 1, '#603020');
  return whole;
};
const channels = (paint) => [0, 8, 16].map((shift) => (paint >> shift) & 255);

test('a crisp copy has the height it is seen at, larger as well, and none but the colours in the picture', () => {
  const whole = lined();
  for (const height of [90, 150, 207]) {
    const copy = crisped(whole, height);
    assert.deepEqual([copy.width, copy.height], [Math.round(height * 0.4), height]);
    assert.equal(copy.get(0, 5), CLEAR);
    for (const paint of new Set(copy.pixels)) {
      if (paint === CLEAR) continue;
      const [r, g, b] = channels(paint);
      assert.ok(r >= 0x60 && r <= 0xc0 && g >= 0x30 && g <= 0x80 && b >= 0x20 && b <= 0x60, `${r}, ${g}, ${b} at ${height}`);
    }
  }
  assert.equal(crisped(whole, 207), crisped(whole, 207), 'made once, then kept');
  assert.equal(crisped(whole, 5000).height, 300, 'not without end');
});

const draw = (Kind, crisp, away) => {
  const man = { size: [0.72, 1.8], at: [0.013, away], art: 'man.png', crisp };
  const stage = new Stage({ room: { ambient: '#ffffff', sky: '#204060', spots: { here: { at: [0, 0] } }, things: { man } } });
  stage.enter('room');
  stage.standAt('here');
  const whole = lined();
  return new Kind(FEED.width, FEED.height).draw(stage, new Map([['man.png', { frame: () => whole }]]), { standIns: false }).pixels.slice();
};

test('someone crisp is clearer than the rest of the feed, in the same outline', () => {
  const sky = color('#204060');
  // Down the middle of them, how sudden the steps from a pixel to the one below it are.
  const contrast = (pixels) => {
    let sum = 0;
    for (let y = 80; y < 130; y++) sum += ((pixels[y * FEED.width + 160] & 255) - (pixels[(y + 1) * FEED.width + 160] & 255)) ** 2;
    return sum;
  };
  // How much there is to gain depends on how the pixels happen to lie, so this is about many distances together.
  const sums = [0, 0];
  for (let away = 1.3; away < 3.3; away += 0.17) {
    const [soft, crisp] = [false, true].map((is) => draw(SmoothRenderer, is, away));
    assert.ok(soft.every((paint, i) => (paint === sky) === (crisp[i] === sky)), `their outline changes at ${away.toFixed(2)} m`);
    [soft, crisp].forEach((pixels, i) => (sums[i] += contrast(pixels)));
  }
  assert.ok(sums[1] > sums[0] * 1.05, `${sums[1]} instead of ${sums[0]}`);
});

test('without the smoothing there is nothing to make crisper', () => {
  assert.deepEqual(draw(Renderer, true, 2.37), draw(Renderer, false, 2.37));
});
