// Where an endless street ends for the eye. The houses and cars that pass along
// it are drawn up to there and no further, as if a fence stood across it, so
// that a house comes in sight bit by bit. endless.js says where that is.

import { turnedToView } from './camera.js';
import { endInSight } from './endless.js';

export class Fence {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.stands = null; // 1 / how far away it is: in the middle of the first pixel, and how much more a pixel further right and one further down
    this.before = null; // the depths without it, while something is drawn up to it
  }

  /** Puts one up for this picture if there has to be one, and answers whether it did. */
  put(stage, view) {
    this.stands = null;
    const end = endInSight(stage);
    if (!end) return false;
    const { eye, focal, centerX, centerY } = view;
    const [east, north] = end.on;
    const far = (end.at[0] - eye[0]) * east + (end.at[1] - eye[2]) * north; // metres straight on to it
    if (far <= view.near) return false;
    const [right, up, forward] = turnedToView(view, east, 0, north).map((value) => value / far);
    const [across, down] = [right / focal, -up / focal];
    this.stands = [forward + (0.5 - centerX) * across + (0.5 - centerY) * down, across, down];
    return true;
  }

  /** Draws what shows only up to it. depth has 1 / distance for each pixel. */
  within(depth, draw) {
    if (!this.stands) return;
    this.before ??= new Float32Array(depth.length);
    const { before, width, height } = this;
    const [first, across, down] = this.stands;
    before.set(depth);
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0, row = first + down * y; x < width; x++, i++) {
        const fence = row + across * x;
        if (fence > depth[i]) depth[i] = fence;
      }
    }
    draw();
    // Where nothing was drawn, it is gone again.
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0, row = first + down * y; x < width; x++, i++) {
        const fence = row + across * x;
        if (fence > before[i] && depth[i] === Math.fround(fence)) depth[i] = before[i];
      }
    }
  }
}
