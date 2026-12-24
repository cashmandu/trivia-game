// Draws pictures of the feed in the background, on a processor core of its own.
// The page sends how the stage stands and gets the finished picture back. See
// painters.js for the other end.

import { FEED } from './config.js';
import { artFrom } from './assets.js';
import { SmoothRenderer } from './smooth.js';
import { Stage } from './stage.js';

const PRACTICE = 1500; // milliseconds

const renderer = new SmoothRenderer(FEED.width, FEED.height);
let stage;
let art;

self.addEventListener('message', async ({ data }) => {
  try {
    if (data.hire) {
      const { rooms, files } = data.hire;
      stage = new Stage(rooms);
      art = await artFrom(files);
      self.postMessage({ ready: true });
      practise(rooms);
      return;
    }
    stage.receive(data);
    const pixels = renderer.draw(stage, art, data.options).pixels.slice();
    self.postMessage({ turn: data.turn, pixels }, [pixels.buffer]);
  } catch (error) {
    self.postMessage({ failed: error.message });
  }
});

/** Draw a few rooms that nobody gets to see. The browser takes a while to get up to speed, and this way the first scene does not stutter. */
function practise(rooms) {
  const until = performance.now() + PRACTICE;
  const names = Object.keys(rooms).filter((name) => Object.keys(rooms[name].spots ?? {}).length);
  for (let i = 0; names.length && performance.now() < until; i++) {
    const name = names[i % names.length];
    stage.enter(name);
    stage.standAt(Object.keys(rooms[name].spots)[0]);
    renderer.draw(stage, art);
  }
  stage.reset();
}
