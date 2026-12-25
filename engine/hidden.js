// What is hidden behind something nearer. Of a big model most triangles never
// show: they are behind a wall, out of the picture or behind something drawn
// before. The picture is cut into blocks, and each remembers how far away the
// furthest thing in it is. What is further away than that needs no drawing.

const BLOCK = 8; // pixels
const WORTH = 4; // triangles for each block; a model with fewer is quicker to draw than to look up
const SURE = 1 - 1e-5; // well past what rounding could change

export class Hidden {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.across = Math.ceil(width / BLOCK);
    this.down = Math.ceil(height / BLOCK);
    this.furthest = new Float32Array(this.across * this.down); // 1 / distance; it can only be out of date the safe way
  }

  /** Nothing is drawn yet. */
  clear() {
    this.furthest.fill(0);
  }

  /**
   * Before a model is drawn: bring the blocks it is in up to date. seen has
   * across, down and 1 / distance for each corner, all 0 behind the eye. depth
   * has a number for each pixel. Gives false if none of the model shows.
   */
  look(seen, triangles, depth) {
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    let nearest = 0;
    let furthest = Infinity;
    let behind = false;
    for (let i = 0; i < seen.length; i += 3) {
      const d = seen[i + 2];
      if (d === 0) {
        behind = true;
        continue;
      }
      if (seen[i] < left) left = seen[i];
      if (seen[i] > right) right = seen[i];
      if (seen[i + 1] < top) top = seen[i + 1];
      if (seen[i + 1] > bottom) bottom = seen[i + 1];
      if (d > nearest) nearest = d;
      if (d < furthest) furthest = d;
    }
    if (!behind && (right < 0 || bottom < 0 || left > this.width || top > this.height)) return false;
    const firstAcross = behind ? 0 : this.block(left, this.across);
    const lastAcross = behind ? this.across - 1 : this.block(right, this.across);
    const firstDown = behind ? 0 : this.block(top, this.down);
    const lastDown = behind ? this.down - 1 : this.block(bottom, this.down);
    if (triangles < WORTH * (lastAcross - firstAcross + 1) * (lastDown - firstDown + 1)) return true;
    let shows = behind;
    for (let y = firstDown; y <= lastDown; y++) {
      for (let x = firstAcross; x <= lastAcross; x++) if (nearest > this.update(x, y, depth, furthest) * SURE) shows = true;
    }
    return shows;
  }

  block(pixels, count) {
    return Math.min(count - 1, Math.max(0, Math.floor(pixels / BLOCK)));
  }

  /** Stops, with 0 to be safe, as soon as it finds something that even the far side of the model, at 1 / least, is in front of. */
  update(x, y, depth, least) {
    const { width, height } = this;
    const right = Math.min(width, (x + 1) * BLOCK);
    const bottom = Math.min(height, (y + 1) * BLOCK);
    let furthest = Infinity;
    for (let row = y * BLOCK; row < bottom; row++) {
      for (let i = row * width + x * BLOCK; i < row * width + right; i++) {
        if (depth[i] < furthest) furthest = depth[i];
      }
      if (furthest < least) {
        furthest = 0;
        break;
      }
    }
    this.furthest[y * this.across + x] = furthest;
    return furthest;
  }

  /** Is everything in a part of the picture, its last column and row included, nearer than 1 / d? */
  isBehind(left, top, right, bottom, depth, d) {
    const { width, across, furthest } = this;
    for (let y = Math.floor(top / BLOCK); y * BLOCK <= bottom; y++) {
      for (let x = Math.floor(left / BLOCK); x * BLOCK <= right; x++) {
        if (furthest[y * across + x] >= d || this.update(x, y, depth, d) >= d) continue;
        // Something further away is in this block, or maybe there is. Is it in the part that counts?
        const [from, to] = [Math.max(left, x * BLOCK), Math.min(right, x * BLOCK + BLOCK - 1)];
        for (let row = Math.max(top, y * BLOCK); row <= Math.min(bottom, y * BLOCK + BLOCK - 1); row++) {
          for (let i = row * width + from; i <= row * width + to; i++) if (depth[i] < d) return false;
        }
      }
    }
    return true;
  }

  /** Is a triangle out of the picture, or behind everything in the blocks it touches? */
  covers(ax, ay, ad, bx, by, bd, cx, cy, cd) {
    const { across, down, furthest } = this;
    const left = Math.min(ax, bx, cx);
    const right = Math.max(ax, bx, cx);
    const top = Math.min(ay, by, cy);
    const bottom = Math.max(ay, by, cy);
    if (right < 0 || bottom < 0 || left > this.width || top > this.height) return true;
    const lastAcross = Math.min(across - 1, Math.floor(right / BLOCK));
    const lastDown = Math.min(down - 1, Math.floor(bottom / BLOCK));
    const firstAcross = Math.max(0, Math.floor(left / BLOCK));
    const nearest = Math.max(ad, bd, cd);
    for (let y = Math.max(0, Math.floor(top / BLOCK)); y <= lastDown; y++) {
      for (let x = firstAcross; x <= lastAcross; x++) if (nearest > furthest[y * across + x] * SURE) return false;
    }
    return true;
  }
}
