// Pictures of someone whose head or eyes have turned before the rest of them,
// put together from the pictures there are: the head of one side on the body of
// another. No pixel gets a new colour.

import { CLEAR, Surface } from './surface.js';

const [HIGHEST, LOWEST] = [0.1, 0.19]; // how far down someone their neck can be
const made = new WeakMap(); // by body, then by head

/** How wide someone is on each row, and where the middle of that is. */
function row({ width, pixels }, y) {
  let [left, right] = [-1, -1];
  for (let x = 0; x < width; x++) {
    if (pixels[y * width + x] === CLEAR) continue;
    if (left < 0) left = x;
    right = x;
  }
  return { wide: right - left + 1, middle: (left + right) / 2 };
}

/** The row where both pictures are narrowest, under the face. */
function neckOf(body, head) {
  let top = 0;
  while (top < body.height - 1 && row(body, top).wide < 2) top++;
  let best = null;
  for (let y = top + Math.floor(body.height * HIGHEST); y < top + body.height * LOWEST; y++) {
    const wide = row(body, y).wide + row(head, y).wide;
    if (!best || wide <= best.wide) best = { y, wide };
  }
  return best.y;
}

/** One side of someone with the head of another. flipped turns the head the other way round first. */
export function withHead(body, head, flipped) {
  if (head.height !== body.height || head.width !== body.width) return body;
  if (!made.has(body)) made.set(body, new Map());
  const known = made.get(body);
  const key = flipped ? `flipped ${idOf(head)}` : idOf(head);
  if (!known.has(key)) known.set(key, joined(body, head, flipped));
  return known.get(key);
}

const ids = new WeakMap();
let count = 0;
function idOf(picture) {
  if (!ids.has(picture)) ids.set(picture, `${count++}`);
  return ids.get(picture);
}

function joined(body, head, flipped) {
  const { width, height } = body;
  const neck = neckOf(body, head);
  const middle = row(head, neck).middle;
  const shift = Math.round(row(body, neck).middle - (flipped ? width - 1 - middle : middle));
  const whole = new Surface(width, height);
  whole.pixels.set(body.pixels.subarray(neck * width), neck * width);
  for (let y = 0; y < neck; y++) {
    for (let x = 0; x < width; x++) {
      const from = x - shift;
      if (from >= 0 && from < width) whole.pixels[y * width + x] = head.pixels[y * width + (flipped ? width - 1 - from : from)];
    }
  }
  return whole;
}

/** Someone looking out of the corner of their eyes. eyes: the row of dark pixels of each, as [x, y, how many]. to: -1 left, 1 right. */
export function withEyes(picture, eyes, to) {
  if (!made.has(picture)) made.set(picture, new Map());
  const known = made.get(picture);
  const key = `eyes ${to}`;
  if (!known.has(key)) {
    const { width } = picture;
    const whole = new Surface(width, picture.height);
    whole.pixels.set(picture.pixels);
    for (const [x, y, wide] of eyes) {
      // Everything in the row moves over by one, and what it leaves takes the colour beside it.
      const [first, last] = to > 0 ? [x, x + wide] : [x + wide - 1, x - 1];
      for (let at = last; at !== first; at -= to) whole.pixels[y * width + at] = picture.pixels[y * width + at - to];
      whole.pixels[y * width + first] = picture.pixels[y * width + first - to];
    }
    known.set(key, whole);
  }
  return known.get(key);
}
