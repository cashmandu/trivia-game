import test from 'node:test';
import assert from 'node:assert/strict';
import { modelArt } from '../engine/assets.js';
import { Renderer } from '../engine/renderer.js';
import { brokenUp, problemsWith, solidFrom } from '../engine/solids.js';
import { Stage } from '../engine/stage.js';
import { color } from '../engine/surface.js';
import { laidFlat } from '../engine/textures.js';

const TAN = '#a06042';
const THREAD = '#ffffff';
/** An upright sheet, 2 metres wide and 1 high, that faces south. */
const sheet = (more) => ({ skin: [[[-1, 0, 0], [1, 0, 0]], [[-1, 1, 0], [1, 1, 0]]], ...more });
const channels = (paint) => [0, 8, 16].map((shift) => (paint >> shift) & 255);
const brightness = (paint) => channels(paint).reduce((sum, value) => sum + value) / 3;

/** What someone sees who stands this many metres in front of the sheet, a little to the side, in even light. */
function seen(part, metres, aside = 0) {
  const stage = new Stage({ room: { sky: '#000000', things: { sheet: { shape: 'model', size: [2, 1, 0.1], model: 'sheet', at: [-aside, 1.1, metres], glow: true } } } });
  stage.enter('room');
  return new Renderer(160, 90).draw(stage, new Map([['sheet', modelArt({ size: [2, 1, 0.1], parts: [sheet(part)] })]]));
}

const middleOf = ({ width, height, pixels }, half = 12) => {
  const found = [];
  for (let y = height / 2 - half; y < height / 2 + half; y++) for (let x = width / 2 - half; x < width / 2 + half; x++) found.push(pixels[y * width + x]);
  return found;
};

test('a model file with mistakes in its leather or wood says so', () => {
  assert.deepEqual(problemsWith({ parts: [sheet({ leather: {} }), sheet({ leather: { grain: 0.01, seams: [0.1], thread: THREAD } }), sheet({ wood: ['#1f110a', '#93613d'] })] }), []);
  assert.match(problemsWith({ parts: [{ ball: [1, 1, 1], leather: {} }] })[0], /part 1 can only be "leather" or "wood" if it is a skin/);
  assert.match(problemsWith({ parts: [sheet({ wood: ['#1f110a'] })] })[0], /at least two colours/);
  assert.match(problemsWith({ parts: [sheet({ leather: { seams: 0.1 } })] })[0], /"seams"/);
  assert.match(problemsWith({ parts: [sheet({ leather: { grain: 0 } })] })[0], /"grain"/);
  assert.match(problemsWith({ parts: [sheet({ leather: {}, wood: ['#1f110a', '#93613d'] })] })[0], /both/);
});

test('a skin is measured along its surface, so a seam follows a first row that bends', () => {
  const bend = (x) => -0.3 * x * x;
  const xs = [-1, -0.5, 0, 0.5, 1];
  const flat = laidFlat([[0, 0], [0.3, 0.4], [0.3, 1.4]].map(([y, z]) => xs.map((x) => [x, y, z + bend(x)])));
  for (const [row, metres] of [[0, 0], [1, 0.5], [2, 1.5]]) for (const [, away] of flat[row]) assert.ok(Math.abs(away - metres) < 1e-9);
  assert.ok(flat[0].every(([along], i) => !i || along > flat[0][i - 1][0]));
});

test('leather and wood have a grain close by and melt into one colour far away', () => {
  for (const part of [{ color: TAN, leather: {} }, { wood: ['#1f110a', '#5a3520', '#93613d'] }]) {
    const spread = (metres, half) => {
      const tones = middleOf(seen(part, metres), half).map(brightness);
      return Math.max(...tones) - Math.min(...tones);
    };
    assert.ok(spread(0.5, 12) > 15, 'no grain close by');
    assert.ok(spread(40, 1) < spread(0.5, 12) / 3, 'still grainy far away');
  }
});

test('far away leather has the colour its part asks for', () => {
  const [plain] = solidFrom({ parts: [sheet({ color: TAN, leather: {} })] }).paints;
  assert.equal(plain, color(TAN));
  const tones = middleOf(seen({ color: TAN, leather: {} }, 1)).map(channels);
  const without = channels(middleOf(seen({ color: TAN }, 1))[0]);
  without.forEach((value, k) => {
    const average = tones.reduce((sum, tone) => sum + tone[k], 0) / tones.length;
    assert.ok(Math.abs(average - value) < value * 0.12, `${average} is not close to ${value}`);
  });
});

test('a seam is a row of stitches with gaps between them, at its distance from the first row', () => {
  const { width, height, pixels } = seen({ color: TAN, leather: { seams: [0.5], thread: THREAD } }, 0.35);
  const pale = (x, y) => channels(pixels[y * width + x])[2] > 150; // leather has hardly any blue
  const rows = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => pale(x, y)));
  const stitched = rows.flatMap((row, y) => (row.some(Boolean) ? [y] : []));
  assert.ok(stitched.length && stitched.every((y) => Math.abs(y - height / 2) <= 3), `stitches in rows ${stitched}`);
  const line = rows[stitched[stitched.length >> 1]];
  const starts = line.filter((on, x) => on && !line[x - 1]).length;
  assert.ok(starts > 5, `only ${starts} stitches`);
});

test('a tiny step to the side changes the leather and the wood only a little, so they do not flicker', () => {
  for (const part of [{ color: TAN, leather: { seams: [0.5] } }, { wood: ['#1f110a', '#5a3520', '#93613d'] }]) {
    const pictures = [0, 0.002, 0.004, 0.006].map((aside) => middleOf(seen(part, 1.6, aside), 16));
    const average = (picture) => picture.reduce((sum, paint) => sum + brightness(paint), 0) / picture.length;
    assert.ok(new Set(pictures[0]).size > 20, 'there is something to flicker');
    for (const picture of pictures) assert.ok(Math.abs(average(picture) - average(pictures[0])) < 1.5);
  }
});

test('the pieces of something made of leather are still leather', () => {
  const solid = solidFrom({ parts: [sheet({ color: TAN, leather: {} })] });
  const pieces = brokenUp(solid, { index: 0, count: 2 });
  const leather = pieces.textures.flatMap((texture, face) => (texture ? [face] : []));
  assert.ok(leather.length);
  for (const face of leather) for (let k = 0; k < 3; k++) assert.equal(pieces.laid[pieces.corners[face * 3 + k]].length, 2);
});
