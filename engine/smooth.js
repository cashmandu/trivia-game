// The picture on the feed. It is drawn at twice the size, so four looks fall in
// each pixel, and each pixel gets the average of its four. That keeps thin
// lines steady and edges soft as the camera moves. The light of a film goes over
// that, in rooms that have it. Lettering, labels, things held up and what is on
// the lens go on top, pixel for pixel, and stay sharp.

import { Cinematic } from './cinematic.js';
import { FINE, dazzled } from './lifelike.js';
import { lampsIn } from './lighting.js';
import { Renderer } from './renderer.js';

const LOOKS = 2; // side by side in a pixel, and as many one above the other
const EIGHTHS = 8; // steps in which the picture goes up and down with a breath, for each of those looks

export class SmoothRenderer {
  constructor(width, height) {
    this.fine = new Renderer(width * LOOKS, height * LOOKS, { looks: LOOKS });
    this.over = new Renderer(width, height);
    this.cinematic = null; // made when a room first asks for it
  }

  draw(stage, art, options) {
    const { fine, over } = this;
    const lamps = lampsIn(stage, art);
    const plain = lamps.map((lamp) => ({ ...lamp })); // as they are before the room notes on them what they see
    fine.drawRoom(stage, art, { lamps });
    over.view = stage.camera.view(over.surface.width, over.surface.height);
    const { shift = 0, glare = 1 } = stage.camera.felt ?? {};
    averaged(fine, over, Math.round((-shift / FINE) * EIGHTHS));
    if (stage.room.cinematic) {
      this.cinematic ??= new Cinematic(over.surface.width, over.surface.height);
      this.cinematic.draw(fine, over, stage);
    }
    const picture = over.drawOver(stage, art, { ...options, lamps: plain });
    dazzled(picture, glare);
    return picture;
  }
}

/**
 * Fill a picture with the averages of one twice its size. What a pixel shows, and how far away, goes by the nearest of the four.
 * lower: how many eighths of a row of the large picture further down each pixel looks, up to one row either way.
 */
function averaged(from, to, lower = 0) {
  const { width, height, pixels } = to.surface;
  const { pixels: fine, width: wide } = from.surface;
  const { depth, owner } = from;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = (y * wide + x) * LOOKS;
      const [b, c, d] = [a + 1, a + wide, a + wide + 1];
      // Two colours at a time, with room above each for what they add up to.
      const redBlue = (fine[a] & 0xff00ff) + (fine[b] & 0xff00ff) + (fine[c] & 0xff00ff) + (fine[d] & 0xff00ff) + 0x20002;
      const green = (fine[a] & 0xff00) + (fine[b] & 0xff00) + (fine[c] & 0xff00) + (fine[d] & 0xff00) + 0x200;
      const index = y * width + x;
      pixels[index] = (0xff000000 | ((redBlue >>> 2) & 0xff00ff) | ((green >>> 2) & 0xff00)) >>> 0;
      let nearest = depth[b] > depth[a] ? b : a;
      if (depth[c] > depth[nearest]) nearest = c;
      if (depth[d] > depth[nearest]) nearest = d;
      to.depth[index] = depth[nearest];
      to.owner[index] = owner[nearest];
    }
  }
  if (lower) moved(from.surface, to.surface, lower);
}

/** The same colours for a picture that has gone up by a part of a row of the large one, or down. Three rows of that show in each pixel then. */
function moved({ width: wide, height: high, pixels: fine }, { width, height, pixels }, lower) {
  const up = lower < 0 ? 1 : 0; // whether the row above is one of the three, or the one below
  const third = up ? EIGHTHS + lower : lower; // how much of the last of them shows, and of the first the rest
  const first = EIGHTHS - third;
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y * LOOKS - up) * wide;
    const middle = (y * LOOKS + 1 - up) * wide;
    const last = Math.min(high - 1, y * LOOKS + 2 - up) * wide;
    for (let x = 0; x < width; x++) {
      const i = x * LOOKS;
      const [a, b, c, d, e, f] = [fine[top + i], fine[top + i + 1], fine[middle + i], fine[middle + i + 1], fine[last + i], fine[last + i + 1]];
      const redBlue = ((a & 0xff00ff) + (b & 0xff00ff)) * first + ((c & 0xff00ff) + (d & 0xff00ff)) * EIGHTHS + ((e & 0xff00ff) + (f & 0xff00ff)) * third + 0x100010;
      const green = ((a & 0xff00) + (b & 0xff00)) * first + ((c & 0xff00) + (d & 0xff00)) * EIGHTHS + ((e & 0xff00) + (f & 0xff00)) * third + 0x1000;
      pixels[y * width + x] = (0xff000000 | ((redBlue >>> 5) & 0xff00ff) | ((green >>> 5) & 0xff00)) >>> 0;
    }
  }
}
