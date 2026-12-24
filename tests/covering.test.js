import test from 'node:test';
import assert from 'node:assert/strict';
import { toRadians } from '../engine/camera.js';
import { CAMERA, FEED } from '../engine/config.js';
import { covering } from '../engine/covering.js';
import { Game } from '../engine/game.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { CLEAR, Surface, color } from '../engine/surface.js';
import { readScenario } from '../tools/scenario-files.js';

const [red, green, blue, white] = ['#ff0000', '#00ff00', '#0000ff', '#ffffff'].map(color);

/** A picture from rows of colours, each made `scale` pixels big. */
const pictureOf = (rows, scale = 40) => {
  const surface = new Surface(rows[0].length * scale, rows.length * scale);
  rows.forEach((row, y) => row.forEach((paint, x) => paint && surface.rect(x * scale, y * scale, scale, scale, paint)));
  return surface;
};
const quarters = pictureOf([[red, green], [blue, white]]);
const artOf = (pictures) => new Map(Object.entries(pictures).map(([name, surface]) => [name, { frame: () => surface }]));

const drawRoom = (room, art, look = {}) => {
  const stage = new Stage({ room: { ambient: '#ffffff', sky: '#000000', ...room } });
  stage.enter('room');
  Object.assign(stage.camera, look);
  return new Renderer(FEED.width, FEED.height).draw(stage, artOf(art));
};
const wall = { from: [-4, 5], to: [4, 5], height: 4, base: -0.4, color: '#777777', art: 'wall' };

test('a picture covers a wall once, the right way up, from its left end', () => {
  const surface = drawRoom({ walls: [wall] }, { wall: quarters });
  assert.deepEqual([[100, 60], [220, 60], [100, 120], [220, 120]].map(([x, y]) => surface.get(x, y)), [red, green, blue, white]);
});

test('a repeated picture starts at the bottom left, and doorways cut through it', () => {
  const surface = drawRoom(
    { walls: [{ ...wall, repeat: [2, 3], doorways: [{ along: 4, width: 1, height: 2 }] }] },
    { wall: quarters },
  );
  // The wall is 5 m away and runs from x = -4. Its foot is 0.4 m below the floor.
  const metre = FEED.width / 2 / Math.tan(toRadians(CAMERA.horizontalFieldOfView) / 2) / 5; // in pixels, that far away
  const at = (along, up) => surface.get(Math.round(160 + (along - 4) * metre), Math.round(90 + (1.6 + 0.4 - up) * metre));
  assert.equal(at(0.5, 0.5), blue);
  assert.equal(at(1.5, 0.5), white);
  assert.equal(at(2.5, 0.5), blue);
  assert.equal(at(0.5, 2), red);
  assert.equal(at(0.5, 3.5), blue); // the next row up
  assert.equal(at(4, 1), color('#000000')); // the doorway
});

test('a floor is seen with north at the top, and clear pixels are holes', () => {
  const tiles = pictureOf([[red, green], [CLEAR, white]]);
  const surface = drawRoom({ floors: [{ area: [-3, -3, 3, 3], color: '#777777', art: 'floor' }] }, { floor: tiles }, { pitch: -89.9, at: [0, 3, 0] });
  assert.deepEqual([[120, 50], [200, 50], [120, 130], [200, 130]].map(([x, y]) => surface.get(x, y)), [red, green, color('#000000'), white]);
});

test('without the picture, the plain colour is shown', () => {
  assert.equal(drawRoom({ walls: [wall] }, {}).get(160, 90), color('#777777'));
});

test('far away, fine detail settles into one steady shade', () => {
  const stripes = pictureOf(Array(100).fill(Array.from({ length: 100 }, (_, i) => (i % 2 ? white : '#000000'))), 1);
  const paint = covering(stripes, { covers: [1, 1], away: 60, focal: 200 });
  const shades = Array.from({ length: 50 }, (_, i) => paint(0.3 + i * 0.004, 0.5, 60) & 255);
  assert.ok(Math.max(...shades) - Math.min(...shades) < 40, `${Math.min(...shades)} to ${Math.max(...shades)}`);
});

test('the desk, its monitors and its items show their pictures', () => {
  const { scenario, rooms } = readScenario('gala');
  const { desk } = scenario;
  Object.assign(desk, { art: 'desk' });
  desk.monitors.left.art = 'monitor';
  desk.items.phone.looks = { resting: 'phone', answered: 'phone up' };
  const plain = (paint, ...size) => {
    const surface = new Surface(...size);
    surface.fill(paint);
    return surface;
  };
  const art = artOf({
    desk: plain(red, 480, 270),
    monitor: plain(green, 64, 96),
    phone: plain(blue, 20, 20),
    'phone up': plain(white, 20, 20),
  });
  const game = new Game({ scenario, rooms, art });
  game.player.show.card = null;
  game.stage.enter('museum');
  const phone = () => game.draw().get(66, 250);
  assert.equal(game.draw().get(2, 2), red);
  assert.equal(game.surface.get(30, 130), green);
  assert.equal(phone(), blue);
  game.desk.item('phone').state = 'ringing'; // no picture of its own
  assert.equal(phone(), blue);
  game.desk.item('phone').state = 'answered';
  assert.equal(phone(), white);
});
