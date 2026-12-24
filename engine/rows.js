// Which pixels of a row a triangle can be on. A long thin one that lies at a
// slant, such as the edge of a plank, has a big box around it and hardly
// anything in it. So before a row is filled, this tells where to begin and end.

const LEVEL = 1e-9; // how little a side may tell apart two pixels beside each other before rounding could matter

/** One triangle at a time: ask with(corners), then on(row) for each row, and read first and last. */
export class Rows {
  first = 0;
  last = -1;
  left = 0;
  right = 0;
  // For each side: where it is at the middle of row 0, how far it goes across for each row, and 1 if the triangle is to the right of it, -1 if to the left, 0 to leave it out.
  at0 = 0;
  step0 = 0;
  way0 = 0;
  at1 = 0;
  step1 = 0;
  way1 = 0;
  at2 = 0;
  step2 = 0;
  way2 = 0;

  /** The corners, twice the area of the triangle, and the first and last pixel of the box around it. */
  with(ax, ay, bx, by, cx, cy, area, left, right) {
    this.left = left;
    this.right = right;
    this.way0 = wayOf((cy - ay) / area);
    this.step0 = this.way0 === 0 ? 0 : (cx - ax) / (cy - ay);
    this.at0 = ax + (0.5 - ay) * this.step0;
    this.way1 = wayOf((ay - by) / area);
    this.step1 = this.way1 === 0 ? 0 : (bx - ax) / (by - ay);
    this.at1 = ax + (0.5 - ay) * this.step1;
    this.way2 = wayOf((by - cy) / area);
    this.step2 = this.way2 === 0 ? 0 : (cx - bx) / (cy - by);
    this.at2 = bx + (0.5 - by) * this.step2;
  }

  /** No pixel of the row before first or after last is in the triangle. Those between may still be just outside it. */
  on(row) {
    let from = this.left;
    let to = this.right;
    if (this.way0 !== 0) {
      const x = this.at0 + row * this.step0;
      if (this.way0 > 0) from = Math.max(from, x - 1.5);
      else to = Math.min(to, x + 0.5);
    }
    if (this.way1 !== 0) {
      const x = this.at1 + row * this.step1;
      if (this.way1 > 0) from = Math.max(from, x - 1.5);
      else to = Math.min(to, x + 0.5);
    }
    if (this.way2 !== 0) {
      const x = this.at2 + row * this.step2;
      if (this.way2 > 0) from = Math.max(from, x - 1.5);
      else to = Math.min(to, x + 0.5);
    }
    this.first = Math.ceil(from);
    this.last = Math.floor(to);
  }
}

const wayOf = (slope) => (slope > LEVEL ? 1 : slope < -LEVEL ? -1 : 0);
