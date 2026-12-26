// What has walls and a roof of its own, such as a car or a hut, is darker
// inside: only a little of the light outside gets in through its windows, and
// none of its own headlights. A lamp in there still lights it as usual. The
// headlights of another car count as an ordinary lamp, so that it stays dim.

import { facingOf, isShown } from './mounts.js';

const SOFT = 0.06; // metres in which it gets dark, from the outside in
const OFF = 0.08; // metres; a surface is judged from this far in front of it, which tells the two sides of a door apart
const CLOSE = 0.8; // metres; a surface that faces the inside from nearer than this is still in its shade, such as that of a door that is opening
const GRAZING = 0.15; // metres inside, that it has to look in for that

/** The inside of every thing in a room that has one. */
export const insidesOf = (things) => [...things.values()].filter((thing) => thing.inside && isShown(thing)).map((thing) => new Inside(thing));

/** The insides that a lamp is not in, each with how much of its light gets there. `on` is what the lamp hangs on, if anything. */
export function outsideOf(insides, { at: [x, y, z], strength, on }) {
  return insides
    .filter((inside) => inside.deep(x, y, z) <= 0)
    .map((inside) => ({ inside, letsIn: isPartOf(on, inside.thing) ? 0 : (inside.thing.inside.letsIn ?? 0) / Math.max(1, strength) }));
}

const isPartOf = (thing, whole) => Boolean(thing) && (thing === whole || isPartOf(thing.mount?.by, whole));

/** How much of a lamp's light is left at a spot, from 0 to 1. The spot is [x, y, z] and the way it faces. */
export function leftInside(outside, spot) {
  let left = 1;
  for (const { inside, letsIn } of outside) {
    inside.look(spot);
    left *= 1 - (1 - letsIn) * inside.dark;
  }
  return left;
}

class Inside {
  constructor(thing) {
    const { inside: { outline }, at: [x, y, z] } = thing;
    const yaw = (facingOf(thing) * Math.PI) / 180;
    Object.assign(this, { thing, outline, x, y, z, sin: Math.sin(yaw), cos: Math.cos(yaw) });
    this.numbers = [x, y, z, yaw, ...outline.flat()]; // all that this depends on
    this.dark = 0; // the spot last looked at: from 0 for outside to 1 for inside
    this.box = null; // the last box asked about, and the answer: every lamp asks for the same one in turn
    this.held = 'none';
  }

  /** Look how dark a spot is, [x, y, z] and the way it faces. */
  look(spot) {
    const near = this.deep(spot[0] + spot[3] * OFF, spot[1] + spot[4] * OFF, spot[2] + spot[5] * OFF);
    this.dark = smooth(near / SOFT);
    if (this.dark === 1) return;
    const far = this.deep(spot[0] + spot[3] * CLOSE, spot[1] + spot[4] * CLOSE, spot[2] + spot[5] * CLOSE);
    if (far > 0) this.dark = Math.max(this.dark, smooth(far / GRAZING) * smooth(far / (far - Math.min(0, near))));
  }

  /** About how many metres inside a point is, or 0 or less if it is outside. */
  deep(x, y, z) {
    const { outline } = this;
    const up = y - this.y;
    const top = outline.length - 1;
    const high = Math.min(up - outline[0][0], outline[top][0] - up);
    if (high <= 0) return high;
    let i = 0;
    while (up > outline[i + 1][0]) i++;
    const below = outline[i];
    const above = outline[i + 1];
    const t = (up - below[0]) / (above[0] - below[0]);
    const east = x - this.x;
    const north = z - this.z;
    const aside = Math.abs(east * this.cos - north * this.sin);
    const back = east * this.sin + north * this.cos;
    return Math.min(high, below[1] + (above[1] - below[1]) * t - aside, back - below[2] - (above[2] - below[2]) * t, below[3] + (above[3] - below[3]) * t - back);
  }

  /** Is "all", "some" or "none" of a box in here, from corner low to corner high? In doubt it says some. */
  holds(low, high) {
    if (this.box !== low) {
      this.box = low;
      this.held = this.lookAt(low, high);
    }
    return this.held;
  }

  lookAt(low, high) {
    const { outline, sin, cos } = this;
    const [bottom, top] = [low[1] - this.y, high[1] - this.y];
    if (top + CLOSE <= outline[0][0] || bottom - CLOSE >= outline.at(-1)[0]) return 'none';
    // The box as the thing itself has it: how far to its side, and how far back.
    const [east, north] = [(low[0] + high[0]) / 2 - this.x, (low[2] + high[2]) / 2 - this.z];
    const [wide, long] = [(high[0] - low[0]) / 2, (high[2] - low[2]) / 2];
    const side = east * cos - north * sin;
    const back = east * sin + north * cos;
    const across = Math.abs(cos) * wide + Math.abs(sin) * long;
    const along = Math.abs(sin) * wide + Math.abs(cos) * long;
    const most = (k, way) => Math.max(...outline.map((row) => row[k] * way)) * way;
    if (Math.abs(side) - across - CLOSE >= most(1, 1) || back + along + CLOSE <= most(2, -1) || back - along - CLOSE >= most(3, 1)) return 'none';
    // All of it is, if its corners are at the lowest, at the highest and at every height in between where the outline bends.
    const heights = [bottom - OFF, top + OFF, ...outline.map(([height]) => height).filter((height) => height > bottom - OFF && height < top + OFF)];
    for (const up of heights) {
      for (const a of [side - across - OFF, side + across + OFF]) {
        for (const b of [back - along - OFF, back + along + OFF]) if (this.deep(this.x + a * cos + b * sin, this.y + up, this.z - a * sin + b * cos) < SOFT) return 'some';
      }
    }
    return 'all';
  }
}

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
