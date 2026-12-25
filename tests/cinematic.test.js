import test from 'node:test';
import assert from 'node:assert/strict';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';

const [WIDTH, HEIGHT] = [160, 90];
const lamp = { shape: 'box', size: [0.3, 0.3, 0.3], at: [-1.5, 1.9, 1], color: '#fff0c0', glow: true, light: { reach: 9 } };
const guest = { size: [0.8, 1.8], at: [0.6, 0], color: '#a08070' };
const table = { shape: 'box', size: [1, 0.8, 1], at: [-0.8, 1.2], color: '#907050' };
const stageWith = (things = {}, more = {}) => {
  const room = {
    ambient: '#505050',
    floors: [{ area: [-3, -4, 3, 3], color: '#a09080' }],
    ceilings: [{ area: [-3, -4, 3, 3], height: 3, color: '#a09080' }],
    walls: [{ from: [-3, 3], to: [3, 3], height: 3, color: '#a09080' }, { from: [3, 3], to: [3, -4], height: 3, color: '#a09080' }, { from: [-3, -4], to: [-3, 3], height: 3, color: '#a09080' }],
    spots: { here: { at: [0, -3], look: [0, 1.3, 3] } },
    things,
    ...more,
  };
  const stage = new Stage({ room });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
const drawn = (stage, renderer = new SmoothRenderer(WIDTH, HEIGHT)) => renderer.draw(stage, new Map(), { standIns: false }).pixels.slice();
const light = (paint) => (paint & 255) * 0.3 + ((paint >> 8) & 255) * 0.55 + ((paint >> 16) & 255) * 0.15;
const at = (x, y) => y * WIDTH + x;

test('a room that does not ask for it is drawn as always', () => {
  const renderer = new SmoothRenderer(WIDTH, HEIGHT);
  const before = drawn(stageWith({ lamp, guest, table }));
  drawn(stageWith({ lamp, guest, table }, { cinematic: true }), renderer);
  assert.deepEqual(drawn(stageWith({ lamp, guest, table }), renderer), before);
  assert.deepEqual(drawn(stageWith({ lamp, guest, table }, { cinematic: false }), renderer), before);
});

test('it is darker in a corner than on the wall beside it', () => {
  const [plain, film] = [false, true].map((cinematic) => drawn(stageWith({}, { ambient: '#ffffff', cinematic })));
  const row = Array.from({ length: WIDTH }, (_, x) => light(film[at(x, 40)]) / light(plain[at(x, 40)]));
  const corner = row.findIndex((_, x) => x > WIDTH / 2 && plain[at(x, 40)] !== plain[at(x - 1, 40)]);
  const edge = corner > 0 ? corner : row.indexOf(Math.min(...row.slice(WIDTH / 2, WIDTH - 20)));
  assert.ok(row[edge] < row[WIDTH / 2] - 0.05, `${row[edge]} in the corner, ${row[WIDTH / 2]} on the wall`);
});

test('a lamp gets a halo, and a wall that shines all over does not', () => {
  const [without, lit] = [false, true].map((cinematic) => drawn(stageWith({ lamp: { ...lamp, light: { reach: 0.4 } } }, { ambient: '#606060', cinematic })));
  const gained = (x) => light(lit[at(x, edge.y)]) / light(without[at(x, edge.y)]);
  const brightest = without.reduce((best, paint, i) => (light(paint) > light(without[best]) ? i : best), 0);
  const edge = { x: brightest % WIDTH, y: Math.floor(brightest / WIDTH) };
  while (light(without[at(edge.x, edge.y)]) > 150) edge.x--;
  assert.ok(gained(edge.x - 2) > gained(edge.x - 14) + 0.1, `${gained(edge.x - 2)} beside it, ${gained(edge.x - 14)} further away`);
  const [plain, film] = [false, true].map((cinematic) => drawn(stageWith({}, { walls: [{ from: [-9, 3], to: [9, 3], height: 9, color: '#e0e0e0', glow: true }], cinematic })));
  assert.ok(light(film[at(80, 45)]) < light(plain[at(80, 45)]) * 1.12, `${light(film[at(80, 45)])} instead of ${light(plain[at(80, 45)])}`);
});

test('a lamp that points away has no halo, and one that points here does', () => {
  const beside = (aim) => {
    const [without, lit] = [false, true].map((cinematic) => drawn(stageWith({ lamp: { ...lamp, at: [0, 1.15, 0], light: { reach: 9, aim, spread: 60, bounce: 0 } } }, { ambient: '#606060', walls: [], ceilings: [], cinematic })));
    let i = without.reduce((best, paint, k) => (light(paint) > light(without[best]) ? k : best), 0);
    while (light(without[i]) > 150) i--;
    return light(lit[i - 2]) - light(without[i - 2]);
  };
  const [here, away] = [beside([0, 1.3, -3]), beside([0, 1.3, 3])];
  assert.ok(here > away + 10, `${here} brighter beside it when it points here, ${away} when it points away`);
});

test('what it remembers from one picture to the next changes nothing', () => {
  const stage = stageWith({ lamp, guest, table }, { cinematic: true });
  const renderer = new SmoothRenderer(WIDTH, HEIGHT);
  const steps = [
    () => {},
    () => {},
    () => (stage.thing('table').at = [-0.5, 0, 1.2]),
    () => (stage.thing('guest').at = [0.9, 0, 0.3]),
    () => (stage.thing('table').hidden = true),
    () => (stage.camera.yaw = 9),
    () => (stage.camera.at = [0.3, 0, -2]),
  ];
  for (const [i, step] of steps.entries()) {
    step();
    const [kept, fresh] = [drawn(stage, renderer), drawn(stage)];
    const off = kept.filter((paint, k) => Math.abs(light(paint) - light(fresh[k])) > 3).length / kept.length;
    assert.ok(off < 0.002, `step ${i}: ${(off * 100).toFixed(2)}% of the picture is off`);
  }
});

test('lettering stays as sharp and as bright as it was', () => {
  const signs = [{ text: 'EXIT', at: [0, 1.6, 2.9], size: [2.4, 0.9], facing: 'south' }];
  const [plain, film] = [false, true].map((cinematic) => drawn(stageWith({}, { ambient: '#ffffff', signs, cinematic })));
  const letters = plain.map((paint, i) => (light(paint) < 20 && light(film[i]) < 20 ? 1 : 0)).reduce((sum, one) => sum + one);
  assert.ok(letters > 20, `${letters} dark pixels`);
  plain.forEach((paint, i) => light(paint) < 12 && assert.equal(film[i], paint));
});

test('a sign gives no halo, unless it is lit from inside', () => {
  const around = (glow) => {
    const signs = [{ text: ' ', at: [0, 1.6, 2.9], size: [2.4, 0.5], facing: 'south', plate: '#ffffff', glow }];
    const [plain, film] = [[], signs].map((some) => drawn(stageWith({}, { ambient: '#ffffff', signs: some, cinematic: true })));
    const top = film.findIndex((paint, i) => i % WIDTH === 80 && light(paint) > light(plain[i]) + 40);
    return light(film[top - 3 * WIDTH]) - light(plain[top - 3 * WIDTH]);
  };
  const [dull, lit] = [around(false), around(true)];
  assert.ok(dull < 2, `${dull} brighter beside a sign`);
  assert.ok(lit > 10, `${lit} brighter beside one that is lit`);
});

test('what shines by itself gets no shade from the corner it is in', () => {
  // A long strip of light under a ledge, seen at a slant.
  const strip = { shape: 'box', size: [5, 0.08, 0.05], at: [0, 1.9, 2.95], color: '#e8e0d0', glow: true };
  const ledge = { shape: 'box', size: [5, 0.1, 0.5], at: [0, 2, 2.75], color: '#806040' };
  const renderer = new SmoothRenderer(WIDTH, HEIGHT);
  const [alone, under] = [{ strip }, { strip, ledge }].map((things) => {
    const stage = stageWith(things, { ambient: '#ffffff', cinematic: true });
    stage.camera.at = [-2, 0, 0];
    return drawn(stage, renderer);
  });
  const { glow, surface: { width } } = renderer.fine;
  let shines = 0;
  for (let i = 0; i < under.length; i++) {
    const from = (Math.floor(i / WIDTH) * width + (i % WIDTH)) * 2;
    if (!(glow[from] && glow[from + 1] && glow[from + width] && glow[from + width + 1])) continue;
    shines++;
    assert.ok(Math.abs(light(under[i]) - light(alone[i])) < 3, `${light(under[i])} under a ledge, ${light(alone[i])} without`);
  }
  assert.ok(shines > 20, `${shines} pixels of it`);
});
