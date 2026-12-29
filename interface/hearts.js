// The hearts under the name of the person on the feed: how many are left, one
// that breaks, one that comes back, and how they beat. The rules are in
// engine/hearts.js. For a mission without hearts it draws nothing.

import { FEED } from '../engine/config.js';

// Each letter is a shade: l light, h heart, d dark. Small letters of the outline are what stays of a lost one.
const HEART = ['.hh.hh.', 'hlhhhhh', 'hhhhhhd', '.hhhhd.', '..hhd..', '...d...'];
const SWOLLEN = ['.hhh.hhh.', 'hllhhhhhh', 'hlhhhhhhh', 'hhhhhhhhd', '.hhhhhhd.', '..hhhhd..', '...hhd...', '....d....'];
const CRACK = [3, 4, 3, 2, 3, 4]; // how far along each row it breaks
export const APART = 10; // pixels from one heart to the next
const PLATE = { height: 12, left: 3 };

const STRUCK = 0.17; // seconds a heart is white, as it is hit
const CRACKED = 0.42; // and until then it hangs there in two halves
const DROP = 260; // pixels a second faster every second, once they fall
const ASIDE = 14; // pixels a second each half drifts to its own side
const FILLING = 0.8; // seconds to fill up again

const CALM = 0.95; // seconds from one beat of the last heart to the next
const HURRIED = 0.55; // and when time is running out
const BEATS = [[0, 0.17], [0.26, 0.38]]; // the parts of that in which it is larger: a heart beats twice

const COLORS = { h: '#ff5353', l: '#ffd9d0', d: '#c4303f', lost: '#7a3a46' };

/** Is a beating heart larger at this moment? */
export function isSwollen(time, hurried) {
  const now = (time / (hurried ? HURRIED : CALM)) % 1;
  return BEATS.some(([from, to]) => now >= from && now < to);
}

/** Draw them on a dark plate whose top left corner is here. */
export function drawHearts(surface, x, y, { hearts, hurried, time, colors }) {
  if (!hearts.count) return;
  const { most, left, all, changes } = hearts;
  surface.rect(x, y, most * APART + PLATE.left * 2 - (APART - HEART[0].length), PLATE.height, colors.ink);
  const swollen = (all || left === 1) && isSwollen(time, hurried);
  const falling = [];
  for (let i = 0; i < most; i++) {
    const at = [x + PLATE.left + i * APART, y + 3];
    const change = changes.findLast(({ heart }) => heart === i);
    if (change?.won) fill(surface, at, change.seconds / FILLING);
    else if (i < left) drawHeart(surface, at, swollen);
    else {
      outline(surface, at);
      if (change) falling.push([at, change.seconds]);
    }
  }
  for (const [at, seconds] of falling) halves(surface, at, seconds, colors); // over all the others
}

const everyPixel = (picture, act) => picture.forEach((row, j) => [...row].forEach((letter, i) => letter !== '.' && act(i, j, letter)));
const isEdge = (i, j) => [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].some(([a, b]) => (HEART[b]?.[a] ?? '.') === '.');

/** One whole heart. */
export function drawHeart(surface, [x, y], swollen) {
  const aside = swollen ? 1 : 0;
  everyPixel(swollen ? SWOLLEN : HEART, (i, j, letter) => surface.rect(x + i - aside, y + j - aside, 1, 1, COLORS[letter]));
}

function outline(surface, [x, y]) {
  everyPixel(HEART, (i, j) => isEdge(i, j) && surface.rect(x + i, y + j, 1, 1, COLORS.lost));
}

/** From the bottom up. */
function fill(surface, at, amount) {
  outline(surface, at);
  const empty = Math.round(HEART.length * (1 - Math.min(1, amount)));
  everyPixel(HEART, (i, j, letter) => j >= empty && surface.rect(at[0] + i, at[1] + j, 1, 1, COLORS[letter]));
}

/** It goes white, cracks in two, and the halves fall off the bottom of the feed. */
function halves(surface, [x, y], seconds, colors) {
  const struck = seconds < STRUCK;
  const fallen = Math.max(0, seconds - CRACKED);
  const bottom = FEED.y + FEED.height;
  everyPixel(HEART, (i, j, letter) => {
    const side = i < CRACK[j] ? -1 : 1;
    const [across, down] = [x + i + (struck ? 0 : side) + Math.round(side * ASIDE * fallen), y + j + Math.round((DROP * fallen ** 2) / 2)];
    if (down < bottom) surface.rect(across, down, 1, 1, struck ? colors.paper : COLORS[letter]);
  });
}
