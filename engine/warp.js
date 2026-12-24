// The finished picture of the room twists into one place, like water down a
// drain, and what is behind it opens up there: the tunnel of another room. Each
// pixel shows one that was somewhere else before, so none are blended.

import { toView } from './camera.js';
import { color, mix } from './surface.js';
import { drawTunnel } from './tunnel.js';

const TURNS = 1.15; // times round, at the edge of the hole, when all of it has gone
const DRAINED = 1.1; // how much has gone down by then, as the square of half the picture's diagonal
const OPENS = 1.7; // the hole grows slowly at first; 1 is evenly
const OVER = 1.12; // it ends up this far past the corners of the picture
const TIGHT = 0.16; // how close to the middle the twist gets no stronger, in half diagonals
const NOTCHES = 36; // round the rim, like the edge of a coin
const RIM = [[0.006, '#fff6d8'], [0.016, '#ffd873'], [0.024, '#c98a2e'], [0.028, '#4a2a14']]; // how far out each colour goes, in half diagonals
const GLOWS = [[0.045, 0.55], [0.08, 0.42], [0.115, 0.3], [0.15, 0.2], [0.185, 0.11], [0.22, 0.05]]; // light from the rim on what goes past it: how far, and how much
const GLOW = '#ffcf6a';
const HOLDS_ON = 2.2; // how much later something near gives in; 1 is no later
const STEPS = 2048; // distances the twist is worked out for
const LOOKS = 24; // how often to look further out for what is behind something near

/** How the warp stands: at is a place, a thing or "camera", through a room with a tunnel, near how many metres off things hold on longest. */
export const openWarp = (at, through, near) => ({ at, through, near, amount: 0 });

/** What every distance from the middle shows, for some amount: how far out it was, and turned by how much. */
class Drain {
  constructor() {
    this.cos = new Float64Array(STEPS + 1);
    this.sin = new Float64Array(STEPS + 1);
  }

  /** farthest: how far a corner is from the middle, in half diagonals. */
  set(amount, farthest) {
    this.hole = amount ** OPENS * farthest * OVER;
    this.toStep = STEPS / farthest;
    const gone = amount * DRAINED;
    for (let i = 0; i <= STEPS; i++) {
      const out = Math.max(i, 0.5) / this.toStep;
      const was = Math.sqrt(out * out + gone * gone) / out;
      const angle = (amount * TURNS * 2 * Math.PI * (TIGHT + this.hole)) / (out + TIGHT);
      this.cos[i] = Math.cos(angle) * was;
      this.sin[i] = Math.sin(angle) * was;
    }
    return this;
  }
}

const [drain, late] = [new Drain(), new Drain()];
let copy = null; // the picture as it was

/** middleOf(thing) gives where the middle of a thing is in the room. art has the pictures, for the end of the tunnel. */
export function drawWarp(renderer, stage, middleOf, art) {
  const { surface, depth, owner, view } = renderer;
  const { width, height, pixels } = surface;
  const { amount, near, through } = stage.warp;
  if (amount <= 0) return;
  if (copy?.pixels.length !== pixels.length) {
    copy = { pixels: new Uint32Array(pixels.length), depth: new Float32Array(pixels.length), owner: new Uint16Array(pixels.length) };
    copy.hole = new Uint8Array(pixels.length);
  }
  copy.pixels.set(pixels);
  copy.depth.set(depth);
  copy.owner.set(owner);
  copy.hole.fill(0);

  const target = middleOn(view, stage, middleOf);
  // It ends up in the middle of the picture, where the tunnel is seen from inside it.
  const ease = amount * amount * (3 - 2 * amount);
  const middleX = target[0] + (view.centerX - target[0]) * ease;
  const middleY = target[1] + (view.centerY - target[1]) * ease;
  const diagonal = Math.hypot(view.centerX, view.centerY);
  const farthest = Math.hypot(Math.max(middleX, width - middleX), Math.max(middleY, height - middleY)) / diagonal;
  drain.set(amount, farthest);
  const holding = near > 0;
  if (holding) late.set(amount ** HOLDS_ON, farthest);
  const close = holding ? 1 / near : Infinity;
  const notch = amount * TURNS * 2 * Math.PI;
  const rim = RIM.map(([out, paint]) => [out, color(paint)]);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const dx = x + 0.5 - middleX;
      const dy = y + 0.5 - middleY;
      const out = Math.sqrt(dx * dx + dy * dy) / diagonal;
      const step = Math.min(STEPS, (out * drain.toStep) | 0);
      if (holding && out > late.hole) {
        // Something near is in front of all that, and goes in after it.
        const c = late.cos[step];
        const s = late.sin[step];
        const fromX = Math.floor(middleX + dx * c - dy * s);
        const fromY = Math.floor(middleY + dx * s + dy * c);
        if (fromX >= 0 && fromY >= 0 && fromX < width && fromY < height) {
          const from = fromY * width + fromX;
          if (copy.depth[from] > close) {
            pixels[index] = copy.pixels[from];
            depth[index] = copy.depth[from];
            owner[index] = copy.owner[from];
            continue;
          }
        }
      }
      if (out < drain.hole) {
        copy.hole[index] = 1;
        depth[index] = 0;
        owner[index] = 0;
        continue;
      }
      const c = drain.cos[step];
      const s = drain.sin[step];
      let awayX = dx * c - dy * s;
      let awayY = dx * s + dy * c;
      let from = folded(middleX + awayX, width) + folded(middleY + awayY, height) * width;
      // What is behind something near cannot be seen, so what is beside it goes there.
      for (let i = 0; holding && i < LOOKS && copy.depth[from] > close; i++) {
        awayX *= 1.08;
        awayY *= 1.08;
        from = folded(middleX + awayX, width) + folded(middleY + awayY, height) * width;
      }
      let paint = copy.pixels[from];
      depth[index] = copy.depth[from];
      owner[index] = copy.owner[from];
      const past = out - drain.hole;
      if (past < GLOWS.at(-1)[0]) paint = atTheRim(paint, past, Math.atan2(dy, dx) + notch, rim, amount);
      pixels[index] = paint;
    }
  }
  if (stage.flight) drawTunnel(renderer, stage.rooms[through], stage.flight, { middle: [middleX, middleY], only: copy.hole, art });
}

/** Where in the picture it all goes to. */
function middleOn(view, stage, middleOf) {
  const { at } = stage.warp;
  const thing = typeof at === 'string' && stage.things.get(at);
  const [right, up, forward] = toView(view, thing ? middleOf(thing) : stage.place(at));
  if (forward <= view.near) return [view.centerX, view.centerY];
  return [view.centerX + (right * view.focal) / forward, view.centerY - (up * view.focal) / forward];
}

/** Past an edge of the picture, it goes back the way it came, as in a mirror. */
function folded(at, size) {
  if (at >= 0 && at < size) return at | 0;
  let place = Math.floor(at) % (2 * size);
  if (place < 0) place += 2 * size;
  return place < size ? place : 2 * size - 1 - place;
}

function atTheRim(paint, past, angle, rim, amount) {
  const size = Math.min(1, amount * 5); // it starts out thin
  const notched = past - 0.004 * size * (Math.cos(angle * NOTCHES) > 0 ? 1 : 0);
  for (const [out, gold] of rim) if (notched < out * size) return gold;
  for (const [out, share] of GLOWS) if (past < out * size) return mix(paint, GLOW, share);
  return paint;
}
