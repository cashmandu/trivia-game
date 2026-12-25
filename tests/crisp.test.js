import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { Renderer } from '../engine/renderer.js';
import { crisped } from '../engine/shrink.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';
import { Surface, CLEAR, color } from '../engine/surface.js';

/** Someone 150 pixels tall with stripes three pixels wide, and nothing beside them. */
const striped = () => {
  const whole = new Surface(60, 150);
  whole.fill(CLEAR);
  for (let y = 0; y < whole.height; y += 6) {
    whole.rect(10, y, 40, 3, '#c08060');
    whole.rect(10, y + 3, 40, 3, '#603020');
  }
  return whole;
};
const channels = (paint) => [0, 8, 16].map((shift) => (paint >> shift) & 255);

test('a crisp copy has the height it is seen at, larger as well, and none but the colours in the picture', () => {
  const whole = striped();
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
  const whole = striped();
  return new Kind(FEED.width, FEED.height).draw(stage, new Map([['man.png', { frame: () => whole }]]), { standIns: false }).pixels.slice();
};

test('someone crisp is clearer than the rest of the feed, in the same outline', () => {
  for (const away of [1.61, 2.37, 4.13]) {
    const [soft, crisp] = [false, true].map((is) => draw(SmoothRenderer, is, away));
    const sky = color('#204060');
    assert.ok(soft.every((paint, i) => (paint === sky) === (crisp[i] === sky)), `their outline changes at ${away} m`);
    // Down the middle of them, how much each pixel differs from the one below it.
    const contrast = (pixels) => {
      let sum = 0;
      for (let y = 85; y < 105; y++) sum += Math.abs((pixels[y * FEED.width + 160] & 255) - (pixels[(y + 1) * FEED.width + 160] & 255));
      return sum;
    };
    assert.ok(contrast(crisp) > contrast(soft) * 1.03, `${contrast(crisp)} instead of ${contrast(soft)} at ${away} m`);
  }
});

test('without the smoothing there is nothing to make crisper', () => {
  assert.deepEqual(draw(Renderer, true, 2.37), draw(Renderer, false, 2.37));
});
