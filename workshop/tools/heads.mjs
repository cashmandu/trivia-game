// All heads of one person side by side, from every picture they have. It is the
// way to find a face, a hairline or a collar that changes from one pose to the
// next, which nobody sees in a single picture and everybody sees in the game.
//
//   node workshop/tools/heads.mjs <scenario> <person> heads.png [--larger 4] [--whole]
//
// Says which picture is where. --whole shows the whole figure, not only the head.

import { existsSync, writeFileSync } from 'node:fs';
import { open, options, readPng, writePng } from './game.mjs';

const { words: [name, who, out], larger = 4, whole, game: folder } = options(process.argv.slice(2), ['whole']);
if (!out?.endsWith('.png')) throw new Error('Usage: node workshop/tools/heads.mjs <scenario> <person> <file.png>');
const { rooms, looks, place } = await open(name, folder);
const COLUMNS = whole ? 10 : 8;
const HEAD = [40, 36]; // pixels of a head with some room round it
const ABOVE = 2; // of them over the hair
const MOST = 4; // pictures of one strip; the rest of a walk shows the same head
const GROUND = [200, 190, 170];
const GAP = 2;

const pictures = new Map();
for (const { things = {} } of Object.values(rooms)) {
  const thing = things[who];
  for (const look of thing ? [thing, ...looks.otherPictures(thing)] : []) if (look?.art && !pictures.has(look.art)) pictures.set(look.art, look.frames ?? 1);
}
if (!pictures.size) throw new Error(`No room of ${name} has pictures of "${who}"`);

const cells = [];
for (const [path, frames] of pictures) {
  if (!path.endsWith('.png') || !existsSync(place(path))) continue;
  const { width, height, rgba } = readPng(place(path));
  const wide = width / frames;
  const few = Math.min(frames, MOST);
  for (let i = 0; i < few; i++) {
    const n = Math.floor((i * frames) / few);
    const at = (x, y) => (x < 0 || y < 0 || x >= wide || y >= height ? null : (y * width + n * wide + x) * 4);
    cells.push({ name: `${path}${frames > 1 ? `, picture ${n + 1}` : ''}`, rgba, at, ...cutOut(wide, height, (x, y) => rgba[at(x, y) + 3] > 127) });
  }
}

/** Which part of a picture to show: the head, in the middle of its cell, or everything. */
function cutOut(wide, height, isThere) {
  if (whole) return { left: 0, top: 0, size: [wide, height] };
  let top = 0;
  const across = (y) => Array.from({ length: wide }, (_, x) => x).filter((x) => isThere(x, y));
  while (top < height && !across(top).length) top++;
  const hair = Array.from({ length: 14 }, (_, i) => across(Math.min(height - 1, top + i))).flat();
  const middle = Math.round((Math.min(...hair) + Math.max(...hair)) / 2);
  return { left: middle - HEAD[0] / 2, top: top - ABOVE, size: HEAD };
}

const [w, h] = [0, 1].map((k) => (Math.max(...cells.map(({ size }) => size[k])) + GAP) * larger);
const [width, height] = [w * Math.min(COLUMNS, cells.length), h * Math.ceil(cells.length / COLUMNS)];
const sheet = new Uint8Array(width * height * 4).fill(255);
cells.forEach(({ rgba, at, left, top, size }, i) => {
  const [x0, y0] = [(i % COLUMNS) * w, Math.floor(i / COLUMNS) * h];
  for (let y = 0; y < size[1] * larger; y++) {
    for (let x = 0; x < size[0] * larger; x++) {
      const from = at(left + Math.floor(x / larger), top + Math.floor(y / larger));
      const clear = from === null || rgba[from + 3] < 128;
      sheet.set(clear ? GROUND : rgba.subarray(from, from + 3), ((y0 + y) * width + x0 + x) * 4);
    }
  }
});
writeFileSync(out, writePng({ width, height, rgba: sheet }));
for (let i = 0; i < cells.length; i += COLUMNS) console.log(`row ${i / COLUMNS + 1}: ${cells.slice(i, i + COLUMNS).map((cell) => cell.name).join(' | ')}`);
