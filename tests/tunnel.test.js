import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../engine/renderer.js';
import { SmoothRenderer } from '../engine/smooth.js';
import { Stage } from '../engine/stage.js';
import { artPaths } from '../engine/assets.js';
import { Surface, pack } from '../engine/surface.js';
import { problemsWithTunnel } from '../engine/tunnel.js';
import { moves, withDefaults } from '../moves/index.js';

const end = { size: 0.2, colors: ['#123456'] };
const rooms = {
  hall: {
    ambient: '#ffffff',
    floors: [{ area: [-9, -9, 9, 20], color: '#406030' }],
    walls: [{ from: [-9, 12], to: [9, 12], height: 9, color: '#a03020' }],
    spots: { here: { at: [0, 0], look: [0, 1.6, 12] } },
    things: { mirror: { shape: 'box', size: [0.2, 0.2, 0.2], at: [1.5, 1.2, 4], color: '#ffffff' }, cup: { shape: 'box', size: [0.1, 0.1, 0.1], at: [-0.2, 1.4, 0.6], color: '#00ff00' } },
  },
  tunnel: { ambient: '#808080', tunnel: { end, light: 0.5 }, spots: { flying: { at: [0, 0], look: [0, 1.6, 50] } }, things: { crate: { shape: 'box', size: [1, 1, 1], at: [1, 1, 5], color: '#ffffff', hidden: true } } },
};
const stageIn = (room, spot) => {
  const stage = new Stage(rooms);
  stage.enter(room);
  stage.standAt(spot);
  return stage;
};
const start = (stage, beat) => moves[beat.move].start(stage, withDefaults(moves[beat.move], beat));
const pass = (stage, frames) => {
  for (let i = 0; i < frames; i++) stage.update(1 / 12);
};
const draw = (stage) => new Renderer(160, 90).draw(stage, new Map());
const share = ({ pixels }, paint) => pixels.filter((pixel) => pixel === paint).length / pixels.length;
const DISC = 0xff563412;

test('a tunnel is everywhere that nothing stands, with its end in the middle', () => {
  const stage = stageIn('tunnel', 'flying');
  const picture = draw(stage);
  assert.equal(picture.get(80, 45), DISC);
  assert.equal(share(picture, 0xff000000), 0);
  stage.thing('crate').visible = true;
  assert.notDeepEqual(draw(stage).pixels, picture.pixels);
});

test('the end stays where it is when they look aside', () => {
  const stage = stageIn('tunnel', 'flying');
  stage.camera.yaw = 20;
  const picture = draw(stage);
  assert.notEqual(picture.get(80, 45), DISC);
  assert.ok(share(picture, DISC) > 0);
});

test('a tunnel rushes past, and the same moment always looks the same', () => {
  const stage = stageIn('tunnel', 'flying');
  const before = draw(stage).pixels.slice();
  pass(stage, 3);
  const after = draw(stage).pixels.slice();
  assert.notDeepEqual(after, before);
  const copy = new Stage(rooms);
  copy.receive(structuredClone({ state: stage.state, roomName: stage.roomName }));
  assert.deepEqual(draw(copy).pixels, after);
  const kept = stage.snapshot();
  pass(stage, 5);
  stage.restore(kept);
  assert.deepEqual(draw(stage).pixels, after);
});

test('fly changes the speed and brings the end nearer, gently', () => {
  const stage = stageIn('tunnel', 'flying');
  const step = start(stage, { move: 'fly', speed: 30, end: 0.8 });
  const [ends, speeds] = [[], []];
  for (let i = 0; i <= 24; i++) {
    step(i / 24);
    ends.push(stage.flight.end);
    speeds.push(stage.flight.speed);
  }
  assert.equal(ends[0].toFixed(6), '0.200000');
  assert.deepEqual([ends.at(-1), speeds.at(-1)], [0.8, 30]);
  assert.ok(ends.every((value, i) => i === 0 || value >= ends[i - 1]));
  assert.ok(speeds[1] - speeds[0] < 0.2);
  assert.throws(() => start(stageIn('hall', 'here'), { move: 'fly', speed: 3 }), /no tunnel/);
});

test('a warp opens the tunnel, more and more of it, and the room of the tunnel carries on from there', () => {
  const stage = stageIn('hall', 'here');
  const plain = draw(stage).pixels.slice();
  const step = start(stage, { move: 'warp', at: 'mirror', through: 'tunnel' });
  step(0);
  assert.deepEqual(draw(stage).pixels, plain);
  const wall = plain[45 * 160 + 80];
  const left = [0.3, 0.5, 0.7, 1].map((t) => {
    step(t);
    stage.update(1 / 12);
    return share(draw(stage), wall);
  });
  assert.ok(left.every((value, i) => i === 0 || value < left[i - 1]));
  assert.equal(left.at(-1), 0);
  const [through, inside] = [new SmoothRenderer(80, 45), new SmoothRenderer(80, 45)];
  const last = through.draw(stage, new Map()).pixels;
  stage.enter('tunnel');
  stage.standAt('flying');
  assert.equal(stage.warp, null);
  assert.deepEqual(inside.draw(stage, new Map()).pixels, last);
});

test('what is near holds on longer', () => {
  const green = (near) => {
    const stage = stageIn('hall', 'here');
    start(stage, { move: 'warp', at: 'mirror', through: 'tunnel', near });
    stage.warp.amount = 0.55;
    return share(draw(stage), 0xff00ff00);
  };
  assert.ok(green(1) > 0.005);
  assert.ok(green(1) > green(0) * 3);
});

test('a warp the other way brings them out in another room, and leaves nothing behind', () => {
  const stage = stageIn('tunnel', 'flying');
  pass(stage, 7);
  const { gone } = stage.flight;
  stage.enter('hall');
  stage.standAt('here');
  start(stage, { move: 'warp', through: 'tunnel', seconds: 0 })(1);
  assert.equal(stage.flight.gone, gone);
  const step = start(stage, { move: 'warp', through: 'tunnel', amount: 0 });
  step(0.5);
  assert.ok(stage.warp.amount > 0 && stage.warp.amount < 1);
  step(1);
  assert.deepEqual([stage.warp, stage.flight], [null, null]);
  assert.deepEqual(draw(stage).pixels, draw(stageIn('hall', 'here')).pixels);
});

test('a warp into something behind them goes to the middle of the picture', () => {
  const stage = stageIn('hall', 'here');
  start(stage, { move: 'warp', at: [0, 1, -5], through: 'tunnel' });
  stage.warp.amount = 0.4;
  assert.equal(draw(stage).get(80, 45), DISC);
});

test('mistakes in a tunnel are explained', () => {
  assert.deepEqual(problemsWithTunnel({ speed: 4, end: { size: 0.1 } }), []);
  const problems = problemsWithTunnel({ sped: 4, colors: ['red'], ribs: 2.5, light: 3, moon: 'white', end: { colors: [] } }).join('\n');
  for (const word of ['sped', 'colors', 'ribs', 'light', 'moon', 'end']) assert.match(problems, new RegExp(word));
  assert.match(problemsWithTunnel({ end: { picture: 'wood.png' } }).join(), /"picture" in its "end"/);
  assert.match(problemsWithTunnel({ end: { art: 3 } }).join(), /picture file/);
});

test('the end can be a picture, which comes nearer and then fills the feed pixel for pixel', () => {
  const whole = new Surface(160, 90);
  for (let i = 0; i < whole.pixels.length; i++) whole.pixels[i] = pack(255, i % 160, Math.floor(i / 160));
  const art = new Map([['wood.png', { frame: () => whole }]]);
  const pictured = { ...rooms, tunnel: { ...rooms.tunnel, tunnel: { end: { ...end, art: 'wood.png' } } } };
  const shown = (size, renderer = new Renderer(160, 90)) => {
    const stage = new Stage(pictured);
    stage.enter('tunnel');
    stage.standAt('flying');
    stage.flight.end = size;
    return renderer.draw(stage, art);
  };
  assert.deepEqual(shown(1).pixels, whole.pixels);
  assert.deepEqual(shown(1, new SmoothRenderer(160, 90)).pixels, whole.pixels);
  // How far apart two places on it look only grows, and never by a jump.
  const wide = [];
  for (let size = 0.14; size <= 1; size += 0.02) {
    const row = Array.from({ length: 21 }, (_, i) => (shown(size).get(70 + i, 45) >> 8) & 255);
    wide.push(20 / (row[20] - row[0]));
  }
  assert.ok(wide.every((value, i) => i === 0 || value >= wide[i - 1] * 0.8) && wide[0] < 0.6 && wide.at(-1) === 1, 'it gets bigger');
  assert.ok(wide.every((value, i) => i === 0 || value < wide[i - 1] * 1.5), 'and never at once');
  assert.deepEqual(artPaths({ people: {} }, pictured).map(({ path }) => path), ['wood.png']);
});
