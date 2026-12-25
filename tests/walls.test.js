import test from 'node:test';
import assert from 'node:assert/strict';
import { toRadians } from '../engine/camera.js';
import { CAMERA, FEED } from '../engine/config.js';
import { masonry, stoneAt } from '../engine/masonry.js';
import { Renderer } from '../engine/renderer.js';
import { Stage } from '../engine/stage.js';
import { color } from '../engine/surface.js';

const [stone, sky] = ['#aa9885', '#0000ff'];
const wall = { from: [-9, 5], to: [9, 5], height: 4, color: stone, doorways: [{ along: 9, width: 1.2, height: 2 }] };

/** How many pixels of open sky show through the doorway, on a row at eye height. */
function openings(changes, at, yaw = 0, y = 90) {
  const stage = new Stage({ room: { ambient: '#ffffff', sky, walls: [{ ...wall, ...changes }], spots: { here: { at } } } });
  stage.enter('room');
  stage.standAt('here');
  stage.camera.yaw = yaw;
  const surface = new Renderer(FEED.width, FEED.height).draw(stage, new Map());
  return Array.from({ length: FEED.width }, (_, x) => surface.get(x, y)).filter((paint) => paint === color(sky)).length;
}

const near = (found, expected) => assert.ok(Math.abs(found - expected) <= 1, `${found} pixels, not about ${expected}`);
const thick = { thick: 1, facing: 'south' };
/** How wide the doorway looks from so many metres away, in pixels. */
const doorwayFrom = (away) => (1.2 / away) * (FEED.width / 2 / Math.tan(toRadians(CAMERA.horizontalFieldOfView) / 2));

test('the inside of a thick wall narrows the view through its doorway', () => {
  near(openings({}, [0.5, 0]), doorwayFrom(5));
  near(openings(thick, [0.5, 0]), doorwayFrom(6)); // the back is a metre further
});

test('a thick wall reaches back from its front, whichever way it was drawn', () => {
  const turned = { ...thick, from: wall.to, to: wall.from };
  near(openings(turned, [0.5, 0]), doorwayFrom(6));
  near(openings(thick, [0.5, 11], 180), doorwayFrom(6)); // 5 metres from the back
  near(openings({ ...thick, facing: 'north' }, [0.5, 0]), doorwayFrom(5)); // now 4 to 5 metres away
});

test('someone in the doorway of a thick wall sees its inside, and out both ways', () => {
  assert.equal(openings(thick, [0, 5.5]), FEED.width);
  assert.equal(openings(thick, [0, 5.5], 180), FEED.width);
  assert.ok(openings(thick, [0, 5.5], 90) < FEED.width / 3);
  assert.equal(openings({}, [0, 5], 90), FEED.width);
});

test('a round doorway is as wide as a square one below its arch, and narrows above it', () => {
  // Eyes are 1.6 m up. Its arch starts 1.4 m up and ends at 2.
  const round = { doorways: [{ along: 9, width: 1.2, height: 2, round: true }] };
  const row = (up) => Math.round(90 - ((up - 1.6) / 4) * (FEED.width / 2 / Math.tan(toRadians(CAMERA.horizontalFieldOfView) / 2)));
  near(openings(round, [0, 1], 0, row(1.2)), doorwayFrom(4));
  near(openings(round, [0, 1], 0, row(1.85)), doorwayFrom(4) * Math.sqrt(1 - (0.45 / 0.6) ** 2));
  near(openings({}, [0, 1], 0, row(1.85)), doorwayFrom(4));
  assert.ok(openings({ ...round, ...thick }, [0, 1], 0, row(1.85)) < openings(round, [0, 1], 0, row(1.85))); // the inside of the arch
});

test('stones have joints between them close by, and melt into one tone far away', () => {
  const wall = masonry({ size: [0.6, 0.3], joint: 0.03, colors: ['#c0a060'], gap: '#000000', rough: 0 });
  const brightness = (pixel) => Array.from({ length: 400 }, (_, i) => stoneAt(wall, i * 0.013, 0.15 + (i % 7) * 0.3, pixel) & 255);
  const close = brightness(0.005);
  assert.ok(Math.min(...close) < 10 && Math.max(...close) > 150);
  const far = brightness(2);
  assert.ok(Math.max(...far) - Math.min(...far) < 60);
  assert.equal(stoneAt(wall, 1, 1, 0.01), stoneAt(wall, 1, 1, 0.01));
});

test('even stones line up from row to row, and others do not', () => {
  const joints = (more, up) => {
    const wall = masonry({ size: [0.6, 0.3], joint: 0.03, colors: ['#c0a060'], gap: '#000000', rough: 0, uneven: 0, ...more });
    return Array.from({ length: 200 }, (_, i) => (stoneAt(wall, i * 0.01, up, 0.005) & 255) < 60).join();
  };
  assert.equal(joints({ even: true }, 0.15), joints({ even: true }, 0.45));
  assert.notEqual(joints({}, 0.15), joints({}, 0.45));
});

test('walls and floors that are with a thing go and come back with it, also for a painter and after going back', () => {
  const things = { front: { size: [1, 1], at: [0, 30] } };
  const stage = new Stage({ room: { sky, things, walls: [{ ...wall, with: 'front' }, wall], floors: [{ area: [0, 0, 1, 1], color: stone, with: 'front' }] } });
  stage.enter('room');
  const there = () => [stage.room.walls.length, stage.room.floors.length];
  assert.deepEqual(there(), [2, 1]);
  assert.equal(stage.room, stage.rooms.room); // nothing is worked out for a room that is all there
  const before = stage.snapshot();
  stage.thing('front').visible = false;
  assert.deepEqual(there(), [1, 0]);
  assert.equal(stage.room, stage.room); // the same one each time, so that what is known about it holds
  const painter = new Stage(stage.rooms);
  painter.receive(structuredClone({ state: stage.state, roomName: 'room' }));
  assert.deepEqual([painter.room.walls.length, painter.room.floors.length], [1, 0]);
  stage.restore(before);
  assert.deepEqual(there(), [2, 1]);
});
