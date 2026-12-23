import test from 'node:test';
import assert from 'node:assert/strict';
import { FEED } from '../engine/config.js';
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

test('the inside of a thick wall narrows the view through its doorway', () => {
  near(openings({}, [0.5, 0]), 49); // 1.2 metres wide, 5 away
  near(openings(thick, [0.5, 0]), 41); // and 6 away at the back
});

test('a thick wall reaches back from its front, whichever way it was drawn', () => {
  const turned = { ...thick, from: wall.to, to: wall.from };
  near(openings(turned, [0.5, 0]), 41);
  near(openings(thick, [0.5, 11], 180), 41); // 5 metres from the back
  near(openings({ ...thick, facing: 'north' }, [0.5, 0]), 49 * 1.25 - 12); // now 4 to 5 metres away
});

test('someone in the doorway of a thick wall sees its inside, and out both ways', () => {
  assert.equal(openings(thick, [0, 5.5]), FEED.width);
  assert.equal(openings(thick, [0, 5.5], 180), FEED.width);
  assert.ok(openings(thick, [0, 5.5], 90) < FEED.width / 3);
  assert.equal(openings({}, [0, 5], 90), FEED.width);
});
