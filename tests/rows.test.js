import test from 'node:test';
import assert from 'node:assert/strict';
import { Rows } from '../engine/rows.js';

const LEFT = 0;
const RIGHT = 99;

/** Is the middle of a pixel in a triangle? Worked out as the renderer does it. */
const isIn = ([ax, ay, bx, by, cx, cy], area, x, y) => {
  const wb = ((x + 0.5 - ax) * (cy - ay) - (cx - ax) * (y + 0.5 - ay)) / area;
  const wc = ((bx - ax) * (y + 0.5 - ay) - (x + 0.5 - ax) * (by - ay)) / area;
  return 1 - wb - wc >= 0 && wb >= 0 && wc >= 0;
};
const areaOf = ([ax, ay, bx, by, cx, cy]) => (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);

test('no pixel of a triangle is left out, whichever way round it is and however thin', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = new Rows();
  let tried = 0;
  let within = 0;
  for (let i = 0; i < 3000; i++) {
    const corners = Array.from({ length: 6 }, () => random() * 140 - 20);
    if (i % 3 === 0) corners[4] = corners[2] + random(); // a sliver
    if (i % 3 === 0) corners[5] = corners[3] + random();
    if (i % 5 === 0) corners[3] = corners[1]; // a level side
    if (i % 7 === 0) corners[2] = corners[0]; // an upright side
    const area = areaOf(corners);
    if (area === 0) continue;
    rows.with(...corners, area, LEFT, RIGHT);
    for (let y = 0; y < 100; y++) {
      rows.on(y);
      assert.ok(rows.first >= LEFT && rows.last <= RIGHT);
      tried += Math.max(0, rows.last - rows.first + 1);
      for (let x = LEFT; x <= RIGHT; x++) {
        if (!isIn(corners, area, x, y)) continue;
        within++;
        assert.ok(x >= rows.first && x <= rows.last, `pixel ${x}, ${y} of ${corners}`);
      }
    }
  }
  assert.ok(tried < within * 1.5, `${tried} pixels tried for the ${within} within`);
});
