import test from 'node:test';
import assert from 'node:assert/strict';
import { imageArt, modelArt } from '../engine/assets.js';
import { Renderer } from '../engine/renderer.js';
import { brokenUp, fromAfar, inItsColor, litUp, problemsWith, puffedUp, solidFrom } from '../engine/solids.js';
import { Stage } from '../engine/stage.js';
import { CLEAR, Surface, color } from '../engine/surface.js';

const parts = {
  ball: { ball: [1, 1, 1] },
  loft: { loft: [[0, 1, 1], [1, 0.5, 0.5]] },
  tube: { tube: [[0, 0, 0, 0.2], [1, 1, 0, 0.2], [2, 0, 1, 0.2]] },
  ring: { tube: [[1, 0, 0, 0.2], [0, 0, 1, 0.2], [-1, 0, 0, 0.2], [0, 0, -1, 0.2]], closed: true },
  block: { block: [1, 1, 1] },
};

/** A square that faces south, from its two bottom corners. */
const sail = { skin: [[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]]] };

/** The space inside a solid. It only comes out positive when every side faces out. */
function volume({ corners, places }) {
  const point = (i) => [0, 1, 2].map((k) => places[corners[i] * 3 + k]);
  let total = 0;
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = [point(i), point(i + 1), point(i + 2)];
    total += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  return total;
}

test('every kind of part is closed, faces outwards and fits its box', () => {
  for (const [name, part] of Object.entries(parts)) {
    for (const facets of [false, true]) {
      const solid = solidFrom({ parts: [{ ...part, facets }] });
      assert.ok(volume(solid) > 0.01, `${name} is inside out`);
      for (const [k, low, high] of [[0, -0.5, 0.5], [1, 0, 1], [2, -0.5, 0.5]]) {
        const along = solid.places.filter((_, i) => i % 3 === k);
        assert.ok(Math.abs(Math.min(...along) - low) < 1e-9 && Math.abs(Math.max(...along) - high) < 1e-9, `${name} does not fit`);
      }
    }
  }
});

test('a model file with mistakes says which part is wrong', () => {
  assert.deepEqual(problemsWith({ parts: [{ ball: [1, 1, 1], at: [0, 1, 0] }] }), []);
  assert.match(problemsWith({})[0], /"parts"/);
  assert.match(problemsWith({ parts: [{ cube: [1, 1, 1] }] })[0], /part 1 needs one of ball/);
  assert.match(problemsWith({ parts: [{ ball: [1, 1, 1], colour: 'red' }] })[0], /unknown setting "colour"/);
  assert.match(problemsWith({ parts: [{ loft: [1, 2, 3] }] })[0], /"loft" to be/);
  assert.deepEqual(problemsWith({ parts: [sail] }), []);
  assert.match(problemsWith({ parts: [{ skin: [sail.skin[0], [[0, 1, 0]]] }] })[0], /"skin" to be/);
});

test('a puffed up picture is deep in the middle and thin at its outline', () => {
  const picture = new Surface(40, 40);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (Math.hypot(x - 19.5, y - 19.5) < 16) picture.pixels[y * 40 + x] = 0xff8080ff;
  const { places } = puffedUp(picture);
  let widest = 0;
  for (let i = 0; i < places.length; i += 3) {
    widest = Math.max(widest, Math.abs(places[i + 2]));
    if (Math.hypot(places[i], places[i + 1] - 0.5) > 0.39 && (places[i] || places[i + 1])) assert.ok(Math.abs(places[i + 2]) < 0.2);
  }
  assert.ok(widest > 0.45);
  assert.notEqual(picture.pixels[20 * 40 + 20], CLEAR);
});

const feedOf = (thing, art, at = [0, 0]) => {
  const stage = new Stage({ room: { ambient: '#ffffff', spots: { here: { at, look: [0, 1, 4] } }, things: { it: { at: [0, 4], ...thing } } } });
  stage.enter('room');
  stage.standAt('here');
  const renderer = new Renderer(160, 90);
  renderer.draw(stage, art);
  return { renderer, wide: new Set([...renderer.owner].flatMap((who, i) => (who ? [i % 160] : []))).size };
};

test('a model shows its narrow side to someone who walks round it', () => {
  const art = new Map([['slab.json', modelArt({ parts: [{ block: [2, 2, 0.4] }] })]]);
  const slab = { shape: 'model', size: [2, 2, 0.4], model: 'slab.json' };
  const front = feedOf(slab, art).wide;
  const side = feedOf(slab, art, [4, 4]).wide;
  assert.ok(front > 45, `${front}`);
  assert.ok(side > 5 && side < front / 3, `${side}`);
});

test('a model close enough to pass the eye is cut off cleanly', () => {
  const art = new Map([['wall.json', modelArt({ parts: [{ block: [6, 4, 6] }] })]]);
  const { renderer } = feedOf({ shape: 'model', size: [6, 4, 6], model: 'wall.json', at: [3.5, 1] }, art);
  assert.ok(renderer.owner.includes(1));
});

test('a model whose file is missing is a labelled box', () => {
  const { wide } = feedOf({ shape: 'model', size: [1, 1, 1], model: 'gone.json' }, new Map());
  assert.ok(wide > 10);
});

test('a part can show the picture of its thing, and keeps its colour without one', () => {
  const art = new Map([['door.json', modelArt({ size: [2, 2, 0.4], parts: [{ block: [2, 2, 0.4], color: '#00ff00', art: true }, { block: [0.4, 0.4, 0.5], at: [0, 0.8, 0], color: '#0000ff' }] })]]);
  const door = { shape: 'model', size: [2, 2, 0.4], model: 'door.json', art: 'oak.png' };
  const seen = (pictures) => {
    const { surface } = feedOf(door, new Map([...art, ...pictures])).renderer;
    const has = (test) => [...surface.pixels].filter((paint) => test(paint & 255, (paint >> 8) & 255, (paint >> 16) & 255)).length;
    return { red: has((r, g, b) => r > 40 && g < 10 && b < 10), green: has((r, g, b) => g > 40 && r < 10 && b < 10), blue: has((r, g, b) => b > 40 && r < 10 && g < 10) };
  };
  const oak = new Surface(4, 4);
  oak.pixels.fill(color('#ff0000'));
  const pictured = seen([['oak.png', imageArt(oak, { path: 'oak.png' })]]);
  assert.ok(pictured.red > 500 && pictured.green === 0 && pictured.blue > 10, JSON.stringify(pictured));
  const plain = seen([]);
  assert.ok(plain.green > 500 && plain.red === 0 && plain.blue > 10, JSON.stringify(plain));
});

test('a vault arches over its bay and is seen from below', () => {
  const { solid } = modelArt({ parts: [{ vault: [4, 2, 6] }] });
  assert.deepEqual(solid.size.map((value) => Math.round(value * 100) / 100), [4, 2, 6]);
  const heightOver = (east, north) => {
    let best = [Infinity, 0];
    for (let i = 0; i < solid.places.length; i += 3) {
      const far = Math.hypot(solid.places[i] - east, solid.places[i + 2] - north);
      if (far < best[0]) best = [far, solid.places[i + 1]];
    }
    return best[1];
  };
  assert.ok(heightOver(0, 0) > 0.99);
  assert.ok(heightOver(0, 0.5) > 0.99, 'open to the next bay');
  assert.ok(heightOver(0.5, 0.5) < 0.01, 'down to its corners');
  assert.ok(solid.normals.every((value, i) => i % 3 !== 1 || value <= 0.001), 'facing down');
});

test('polished metal shows bright and dark bands of the room, and dull metal does not', () => {
  const bands = (mirror) => {
    const art = new Map([['ball.json', modelArt({ parts: [{ ball: [1, 1, 1], color: '#808080', mirror }] })]]);
    const stage = new Stage({
      room: {
        things: {
          ball: { shape: 'model', model: 'ball.json', size: [2, 2, 2], at: [0, 0, 3] },
          lamp: { shape: 'box', size: [0.1, 0.1, 0.1], at: [0, 3, -3], glow: true, light: { reach: 20, bounce: 1 } },
        },
      },
    });
    stage.enter('room');
    stage.camera.at = [0, 0, 0];
    const surface = new Renderer(160, 90).draw(stage, art);
    const down = Array.from({ length: 50 }, (_, i) => surface.pixels[(35 + i) * 160 + 80] & 255).filter(Boolean);
    return Math.max(...down.slice(1).map((value, i) => Math.abs(value - down[i])));
  };
  assert.ok(bands(1) > bands(0) + 20, `${bands(1)} and ${bands(0)}`);
});

test('a broken solid comes apart into closed pieces that cover all of its outside', () => {
  const whole = solidFrom({ parts: [parts.ball] });
  const pieces = Array.from({ length: 12 }, (_, index) => brokenUp(whole, { index, count: 12 }));
  const spotsOf = ({ corners, places }, i) => [0, 1, 2].map((k) => [0, 1, 2].map((axis) => Math.round(places[corners[i + k] * 3 + axis] * 1e5)).join());
  const seen = new Set();
  for (const piece of pieces) {
    const edges = new Set();
    for (let i = 0; i < piece.corners.length; i += 3) {
      const spots = spotsOf(piece, i);
      spots.forEach((spot, k) => edges.add(`${spot}|${spots[(k + 1) % 3]}`));
      seen.add([...spots].sort().join(' '));
    }
    for (const edge of edges) assert.ok(edges.has(edge.split('|').reverse().join('|')), 'a piece has a gap');
  }
  for (let i = 0; i < whole.corners.length; i += 3) {
    const spots = spotsOf(whole, i);
    if (new Set(spots).size === 3) assert.ok(seen.has(spots.sort().join(' '))); // some at the ends are flat as a line
  }
});

test('a skin faces the way its rows say, and its mirror image faces the same way', () => {
  const { normals, paints, size } = solidFrom({ parts: [{ ...sail, mirrored: true }] });
  assert.equal(paints.length, 4);
  assert.equal(size[0], 2);
  for (let i = 0; i < normals.length; i += 3) assert.ok(normals[i + 2] < -0.99, 'every corner should face south');
});

test('a panel can have a model, which swings with it', () => {
  const art = new Map([['door.json', modelArt({ parts: [{ block: [2, 2, 0.1], color: '#ff0000', glow: true }] })]]);
  const redness = (open) => {
    const door = { shape: 'panel', size: [2, 2, 0.1], model: 'door.json', at: [0, 0.6, 3], facing: 'south' };
    const stage = new Stage({ room: { sky: '#000000', things: { door } } });
    stage.enter('room');
    stage.thing('door').open = open;
    const { pixels } = new Renderer(160, 90).draw(stage, art);
    return pixels.filter((paint) => (paint & 255) > 200).length;
  };
  assert.ok(redness(0) > 1000, 'shut, it fills the middle of the picture');
  assert.ok(redness(1) < redness(0) / 2, 'open, only its edge and side show');
});

test('something solid that is held up stands on the bottom of the picture, whichever way they look', () => {
  const art = new Map([['brick.json', modelArt({ parts: [{ block: [0.2, 0.2, 0.05], color: '#ff0000', glow: true }] })]]);
  for (const [yaw, pitch] of [[0, 0], [130, 25], [-60, -40]]) {
    const stage = new Stage({ room: { sky: '#000000', things: { brick: { shape: 'model', size: [0.2, 0.2, 0.05], model: 'brick.json', at: [0, 0] } } } });
    stage.enter('room');
    Object.assign(stage.camera, { yaw, pitch });
    const rows = (held) => {
      stage.thing('brick').held = held;
      const { pixels } = new Renderer(160, 90).draw(stage, art);
      return Array.from({ length: 90 }, (_, y) => (pixels[y * 160 + 80] & 255) > 200);
    };
    const up = rows(1);
    assert.ok(up[89] && up[70] && !up[20], `looking ${yaw}, ${pitch}`);
    assert.ok(!rows(0).includes(true), 'and lowered, it is out of sight');
  }
});

test('a model with a size of its own keeps its parts where they are', () => {
  const block = { block: [1, 1, 1], at: [1, 0, 0] };
  const { places } = solidFrom({ size: [4, 2, 2], parts: [block] });
  const across = places.filter((_, i) => i % 3 === 0);
  assert.deepEqual([Math.min(...across), Math.max(...across)], [0.125, 0.375]);
});

test('tinted glass lets the room behind it through, darker from outside than from inside, but never a lamp less', () => {
  const pane = { skin: [[[-3, 0, 0], [3, 0, 0]], [[-3, 4, 0], [3, 4, 0]]], glass: 0.8, color: '#ffffff' };
  const seen = (at, yaw, paint, signs) => {
    const things = {
      pane: { shape: 'model', size: [6, 4, 0.01], at: [0, 0], model: 'pane' },
      wall: { shape: 'box', size: [20, 20, 1], at: [0, -5, yaw ? -6 : 6], color: paint, glow: true },
    };
    const stage = new Stage({ room: { ambient: '#000000', things, signs } });
    stage.enter('room');
    Object.assign(stage.camera, { at, yaw });
    const renderer = new Renderer(32, 18);
    renderer.draw(stage, new Map([['pane', modelArt({ size: [6, 4, 0.01], parts: [pane] })]]));
    return renderer.surface.pixels[9 * 32 + 16] & 255;
  };
  const outside = seen([0, 0, -3], 0, '#808080');
  const inside = seen([0, 0, 3], 180, '#808080');
  assert.ok(outside < inside && inside < 128, `${outside} from outside, ${inside} from inside`);
  assert.equal(seen([0, 0, 3], 180, '#ffffff'), 255);
  const sign = { text: '', at: [0, 1.6, 4], facing: 'south', size: [6, 3], plate: '#808080', glow: true };
  assert.equal(seen([0, 0, -3], 0, '#000000', [sign]), outside, 'and a sign behind it as much as the rest');
});

test('a headlight glints on the outside of a windscreen, never on the inside, not even where it bends into the roof', () => {
  const screen = { skin: [[[-3, 0, 0], [3, 0, 0]], [[-3, 2, 0], [3, 2, 0]], [[-3, 2.2, 2], [3, 2.2, 2]]], glass: 0.8, color: '#101010' };
  const art = new Map([['screen', modelArt({ size: [6, 2.2, 4], parts: [screen] })]]);
  const brightest = (z, yaw, headlight) => {
    const things = { screen: { shape: 'model', size: [6, 2.2, 4], at: [0, 0], model: 'screen' } };
    const stage = new Stage({ room: { ambient: '#000000', sky: '#000000', lights: [{ at: headlight, color: '#ffffff', reach: 12, strength: 7 }], things } });
    stage.enter('room');
    Object.assign(stage.camera, { at: [0, 0, z], yaw });
    const { pixels } = new Renderer(64, 36).draw(stage, art);
    return pixels.reduce((most, pixel) => Math.max(most, pixel & 255), 0);
  };
  assert.ok(brightest(-3, 0, [0, 0.8, -2]) > 100, 'it glints from outside');
  for (const height of [0.6, 1.2, 1.8]) assert.equal(brightest(0.3, 180, [0, height, -4]), 0, `nothing on the inside, with the light ${height} metres up`);
});

test('a thin rod stays an unbroken line, one pixel wide, however far away it is', () => {
  const rows = (thin, at, part = { tube: [[0, 0, 0, 0.02], [0, 3, 0, 0.02]], round: 4 }) => {
    const stage = new Stage({ room: { sky: '#000000', things: { rod: { shape: 'model', size: [0.02, 3, 0.02], model: 'rod', at, glow: true } } } });
    stage.enter('room');
    const { pixels } = new Renderer(160, 90).draw(stage, new Map([['rod', modelArt({ parts: [{ ...part, thin, color: '#ffffff' }] })]]));
    return Array.from({ length: 90 }, (_, y) => pixels.slice(y * 160, (y + 1) * 160).filter((pixel) => (pixel & 255) > 200).length);
  };
  const lit = (counts) => counts.slice(counts.findIndex(Boolean), counts.findLastIndex(Boolean) + 1);
  for (const across of [0.03, 0.11, 0.17]) {
    const line = lit(rows(true, [across, 12]));
    assert.ok(line.length > 20 && line.every((count) => count === 1), `${across}: ${line}`);
    assert.deepEqual(lit(rows(true, [across, 12], { block: [0.02, 3, 0.02] })), line);
  }
  assert.ok(!lit(rows(false, [0.11, 12])).length, 'without it, it is lost between the pixels');
  assert.deepEqual(rows(true, [0, 0.5]), rows(false, [0, 0.5]), 'from close by it is drawn as it is');
});

test('only a tube or a block can be thin', () => {
  assert.deepEqual(problemsWith({ parts: [{ ball: [1, 1, 1], thin: true }] }), ['part 1 can only be "thin" if it is a tube or a block']);
  assert.deepEqual(problemsWith({ parts: [{ block: [1, 1, 1], thin: true }] }), []);
});

test('in the light of a film a model has its real slopes, however flat it is, and so do its pieces', () => {
  // Leaning back by 20 cm over a height of 1 metre, and only 20 cm deep.
  const slope = modelArt({ parts: [{ skin: [[[-2, 0, 0], [2, 0, 0]], [[-2, 1, 0.2], [2, 1, 0.2]]] }] });
  const facing = (cinematic, size) => {
    const stage = new Stage({ room: { cinematic, things: { slope: { shape: 'model', size, at: [0, 1.1, 3], model: 'slope' } } } });
    stage.enter('room');
    const renderer = new Renderer(160, 90);
    renderer.draw(stage, new Map([['slope', slope]]));
    const [x, y, z] = renderer.slopes.slice((45 * 160 + 80) * 3);
    return (Math.atan2(y, -z) * 180) / Math.PI; // degrees up
  };
  const about = (degrees, wanted) => assert.ok(Math.abs(degrees - wanted) < 0.5, `${degrees} degrees`);
  about(facing(true, [4, 1, 0.2]), 11.3);
  about(facing(true, [4, 1, 1]), 45); // stretched
  about(facing(undefined, [4, 1, 0.2]), 2.3); // as it always was in a room without
  const plate = solidFrom({ parts: [{ ball: [1, 1, 0.2] }] });
  const piece = brokenUp(plate, { index: 0, count: 3 });
  assert.deepEqual(piece.size, plate.size);
  assert.ok(piece.kept > 0 && piece.kept < piece.places.length / 3, 'the rest is where it broke');
});

test('in the light of a film a picture that was cut out of a sheet has no edges, which would show as loose dots', () => {
  const nothing = { frame: () => new Surface(20, 20) };
  const dots = (cinematic, size) => {
    const picture = { shape: 'box', size, at: [0.8, 1.1, 3], color: '#ffffff', glow: true, sides: { front: 'cut', back: 'cut', ...(size[2] > 0.1 && { top: 'cut', bottom: 'cut' }) } };
    const stage = new Stage({ room: { sky: '#000000', cinematic, things: { picture } } });
    stage.enter('room');
    return new Renderer(160, 90).draw(stage, new Map([['cut', nothing]])).pixels.filter((paint) => paint & 255).length;
  };
  assert.equal(dots(true, [1, 1, 0.0005]), 0);
  assert.ok(dots(true, [1, 1, 0.2]) > 20, 'a real box keeps its sides');
});

test('a part in its "own" color takes the one of its thing, and everything else is shared', () => {
  const solid = solidFrom({ size: [1, 2, 1], simpler: true, parts: [{ block: [1, 1, 1], color: 'own' }, { block: [1, 1, 1], at: [0, 1, 0], color: '#101010' }, { tube: [[0, 0, 0, 0.01], [0, 2, 0, 0.01]], thin: true, color: 'own' }] });
  const red = inItsColor(solid, '#aa0000');
  const blue = inItsColor(solid, '#0000aa');
  const first = (some) => some.paints[solid.owned[0]];
  assert.equal(first(red), color('#aa0000'));
  assert.equal(first(blue), color('#0000aa'));
  assert.ok(red.paints.includes(color('#101010')));
  assert.equal(red.threads[0].paint, color('#aa0000'));
  assert.equal(red.places, blue.places);
  assert.equal(inItsColor(solid, '#aa0000'), red, 'each color is made once');
  assert.ok(fromAfar(red, 1).paints.includes(color('#aa0000')), 'from afar as well');
  const plain = solidFrom({ parts: [{ block: [1, 1, 1] }] });
  assert.equal(inItsColor(plain, '#aa0000'), plain);
});

test('a "shade" is the light painted on a part in its own color', () => {
  const solid = solidFrom({ size: [1, 2, 1], parts: [{ block: [1, 1, 1], color: 'own' }, { block: [1, 1, 1], at: [0, 1, 0], color: 'own', shade: '#80ff00' }] });
  const { paints } = inItsColor(solid, '#c08040');
  assert.deepEqual([...new Set(paints)], [color('#c08040'), color('#608000')]);
  assert.match(problemsWith({ parts: [{ block: [1, 1, 1], color: '#ffffff', shade: '#808080' }] })[0], /"shade" if its color is "own"/);
});

const car = {
  size: [2, 1.5, 4],
  parts: [
    { block: [1.8, 1, 3.8], color: '#203040' },
    { ball: [0.1, 0.1, 0.04], at: [0.7, 0.6, -1.9], color: '#dfe4e6', lit: '#fff6de', mirrored: true },
    { skin: [[[-0.85, 0.7, 1.92], [0.85, 0.7, 1.92]], [[-0.85, 0.8, 1.92], [0.85, 0.8, 1.92]]], color: '#8a1014', lit: '#ff3a2a' },
  ],
};

test('the "lit" parts of a model shine once its lamps are on, and dazzle more than anything else that glows', () => {
  assert.deepEqual(problemsWith(car), []);
  const out = solidFrom({ ...car, simpler: true });
  const on = litUp(out);
  assert.equal(litUp(out), on, 'made once');
  assert.ok(out.glows.every((glow) => glow === 0) && !out.shining);
  const lamps = [...on.glows.keys()].filter((i) => on.glows[i]);
  assert.deepEqual(new Set(lamps.map((i) => on.paints[i])), new Set([color('#fff6de'), color('#ff3a2a')]));
  assert.ok(lamps.every((i) => on.glows[i] > 1 && on.glows[i] % 2 === 1));
  const strongest = (paint) => Math.max(...lamps.filter((i) => on.paints[i] === color(paint)).map((i) => on.glows[i]));
  assert.ok(strongest('#fff6de') > 1.5 * strongest('#ff3a2a'), 'a red one less than a white one');
  const places = on.shining.map(({ at, ahead }) => [...at.map((value, i) => Math.round(value * car.size[i] * 10) / 10), ahead]);
  assert.deepEqual(places, [[0.7, 0.6, -1.9, -1], [-0.7, 0.6, -1.9, -1], [-0.8, 0.8, 1.9, 1], [0.8, 0.8, 1.9, 1]], 'one that goes all the way across shines at both ends');
  assert.equal(fromAfar(on, 5).shining, on.shining, 'also from afar, where the lamps themselves are too small to be drawn');
  const plain = solidFrom({ size: [1, 1, 1], parts: [{ block: [1, 1, 1] }] });
  assert.equal(litUp(plain), plain);
});

test('a lamp that is on can be seen from far away, and only by whoever it shines at', () => {
  const stage = new Stage({ road: { spots: { here: { at: [0, 0], look: [0, 1, 100] } }, things: { car: { shape: 'model', size: car.size, at: [0, 90], facing: 'south', model: 'car.json', lampsOn: true } } } });
  stage.enter('road');
  stage.standAt('here');
  const art = new Map([['car.json', { solid: solidFrom({ ...car, simpler: true }) }]]);
  const seen = (paint) => {
    const renderer = new Renderer(640, 360);
    renderer.drawRoom(stage, art);
    return [...renderer.surface.pixels.keys()].filter((i) => renderer.surface.pixels[i] === color(paint) && renderer.glow[i] > 1).length;
  };
  assert.ok(seen('#fff6de') >= 12, `${seen('#fff6de')} pixels`);
  assert.equal(seen('#ff3a2a'), 0);
  stage.thing('car').yaw += 180;
  assert.equal(seen('#fff6de'), 0);
  assert.ok(seen('#ff3a2a') >= 12);
  stage.thing('car').lampsOn = false;
  assert.equal(seen('#ff3a2a'), 0);
});

test('from afar a "simpler" model has fewer parts and points, but the same size', () => {
  const arch = Array.from({ length: 33 }, (_, i) => [Math.cos((i / 32) * Math.PI), Math.sin((i / 32) * Math.PI)]);
  const hood = { skin: [-1, 0, 1].map((north) => arch.map(([east, up]) => [-east, up, north])) };
  const file = { size: [2, 1, 2], parts: [hood, { block: [0.1, 0.1, 0.1] }, { block: [0.02, 1, 0.02], thin: true }] };
  assert.deepEqual(problemsWith({ ...file, simpler: true }), []);
  assert.match(problemsWith({ parts: file.parts, simpler: true }).join(), /"simpler": true, and needs a "size"/);
  const solid = solidFrom({ ...file, simpler: true });
  assert.equal(fromAfar(solid, 0.01), solid, 'close by it is whole');
  assert.equal(fromAfar(solidFrom(file), 9).paints.length, solid.paints.length, 'others stay as they are');
  const sizes = [0.01, 0.05, 0.1, 0.2, 5].map((metres) => fromAfar(solid, metres).paints.length);
  for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] <= sizes[i - 1]);
  assert.ok(sizes.at(-1) < sizes[0] / 4);
  assert.equal(fromAfar(solid, 0.1).threads.length, 1, 'what is thin and long stays a line');
  const top = ({ places }) => Math.max(...places.filter((_, i) => i % 3 === 1));
  assert.ok(Math.abs(top(fromAfar(solid, 5)) - top(solid)) < 0.32);
});
