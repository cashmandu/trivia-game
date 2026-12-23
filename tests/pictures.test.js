import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
import { drawLens, clearLens } from '../engine/lens.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { Surface, color } from '../engine/surface.js';
import { moves, withDefaults } from '../moves/index.js';

const [red, green, blue, white] = ['#ff0000', '#00ff00', '#0000ff', '#ffffff'].map(color);
const plain = (paint, width = 20, height = 20) => {
  const surface = new Surface(width, height);
  surface.fill(paint);
  return surface;
};
const artOf = (pictures) =>
  new Map(Object.entries(pictures).map(([name, all]) => [name, { frame: () => all[0], piece: (n) => all[n % all.length] }]));

const stageWith = (things = {}) => {
  const stage = new Stage({ room: { ambient: '#ffffff', sky: '#000000', things } });
  stage.enter('room');
  return stage;
};
const run = (stage, beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));
const draw = (stage, pictures) => new Renderer(FEED.width, FEED.height).draw(stage, artOf(pictures), { standIns: false });

test('each side of a box has its own picture, then its art, then its colour', () => {
  const crate = { shape: 'box', size: [1, 1, 1], at: [0, 1.1, 4], color: '#808080', art: 'usual', sides: { front: 'front', left: 'left', back: 'lost' } };
  const middle = (facing, pictures) => draw(stageWith({ crate: { ...crate, facing } }), pictures).get(160, 90);
  const pictures = { front: [plain(red)], left: [plain(white)], usual: [plain(blue)] };
  assert.equal(middle('south', pictures), red);
  assert.equal(middle('north', pictures), blue); // the picture of its back is missing
  assert.equal(middle('north', { front: [plain(red)] }), color('#808080'));
  // Turned to face west, the side on its left as you face it points north, so south shows its right.
  assert.equal(middle('east', pictures), color('#cccccc')); // white, a shade darker for being a side
  assert.equal(middle('west', pictures), color('#0000cc'));
});

test('a cover shows its picture, more of it as it grows, and clears again', () => {
  const pictures = { splat: [plain(green, FEED.width, FEED.height)] };
  for (const style of ['water', 'blood', 'cracks', 'fire']) {
    const stage = stageWith();
    const count = () => draw(stage, pictures).pixels.filter((paint) => paint === green).length;
    const step = run(stage, { move: 'cover', with: style, art: 'splat' });
    step(0.3);
    const some = count();
    step(1);
    assert.ok(some > 0 && some < count(), style);
    assert.equal(count(), FEED.width * FEED.height, style);
    run(stage, { move: 'cover', with: style, amount: 0 })(1);
    assert.equal(count(), 0, style);
  }
});

test('things near the lens loom up through a picture of water, and far ones are lost in it', () => {
  const middle = (away) => {
    const stage = stageWith({ pad: { size: [2, 2], at: [0, 0.6, away], color: '#ff0000' } });
    run(stage, { move: 'cover', with: 'water', art: 'pond' })(1);
    return draw(stage, { pond: [plain(green, FEED.width, FEED.height)] }).get(160, 90) & 255; // how red
  };
  assert.equal(middle(3), 0);
  assert.ok(middle(1.2) > 0);
  assert.ok(middle(0.4) > middle(1.2));
});

test('a cover without its picture is still drawn', () => {
  const surface = plain(white, FEED.width, FEED.height);
  drawLens(surface, { ...clearLens(), blood: 1 });
  assert.ok(surface.pixels.some((paint) => paint !== white));
});

test('flying pieces are picked from the strip, and go back to dots without it', () => {
  const colours = (pictures) => {
    const stage = stageWith();
    run(stage, { move: 'burst', at: [0, 1.6, 3], art: 'bits', frames: 3, color: '#123456', size: 0.3, count: 30 })(1);
    stage.update(0.1);
    return new Set(draw(stage, pictures).pixels);
  };
  const seen = colours({ bits: [plain(red), plain(green), plain(blue)] });
  for (const paint of [red, green, blue]) assert.ok(seen.has(paint));
  assert.ok(colours({}).has(color('#123456')));
});

test('flying pieces with a picture are lit by the room', () => {
  const brightest = (ambient) => {
    const stage = stageWith();
    stage.room.ambient = ambient;
    run(stage, { move: 'burst', at: [0, 1.6, 3], art: 'bits', color: '#123456', size: 0.3, count: 30 })(1);
    stage.update(0.1);
    return Math.max(...draw(stage, { bits: [plain(red)] }).pixels.map((paint) => paint & 255));
  };
  assert.equal(brightest('#ffffff'), 255);
  assert.ok(brightest('#404040') < 100);
});
