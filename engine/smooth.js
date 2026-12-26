// The picture on the feed. It is drawn at twice the size, so four looks fall in
// each pixel, and each pixel gets the average of its four. That keeps thin
// lines steady and edges soft as the camera moves. The light of a film goes over
// that, in rooms that have it. Lettering, labels, things held up and what is on
// the lens go on top, pixel for pixel, and stay sharp.

import { Cinematic } from './cinematic.js';
import { lampsIn } from './lighting.js';
import { Renderer } from './renderer.js';

const LOOKS = 2; // side by side in a pixel, and as many one above the other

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
    averaged(fine, over);
    if (stage.room.cinematic) {
      this.cinematic ??= new Cinematic(over.surface.width, over.surface.height);
      this.cinematic.draw(fine, over, stage);
    }
    return over.drawOver(stage, art, { ...options, lamps: plain });
  }
}

/** Fill a picture with the averages of one twice its size. What a pixel shows, and how far away, goes by the nearest of the four. */
function averaged(from, to) {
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
}
