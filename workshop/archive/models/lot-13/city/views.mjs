// What stands outside each window. All of it is far away and only seen through
// the windows, so each piece is made for the side it is seen from.

import { Block, dim, sky } from './pieces.mjs';
import { basilica, belt, bullet, hills, port, terrace, westWing, wing } from './skyline.mjs';

const HAZE = '#6b5570';
const DUSK = '#4a3d55';
const NEAR = ['#5e4a44', '#6b5344', '#4a3f52', '#735a45'];
const MIDDLE = ['#4b3f5c', '#5a4657', '#43406a', '#64504f'];
const FAR = ['#45436c', '#4d466d', '#3d3f68'];

/** Give a piece another name, when two rooms or sides have one of the same kind. */
const named = (name, block) => Object.assign(block, { name });

/** The four-door room, to the north and the east, and the art hallway, which looks south. */
export function museum() {
  const north = [
    sky({ moon: [27, 9] }),
    hills(),
    belt('far roofs', { near: 375, far: 600, cell: [30, 60], tall: [17, 30], tone: FAR, haze: HAZE, lit: 0.5, win: [3.75, 4.6, 1.6], seed: 3, wide: 0.9 }),
    basilica([16, 455], 0.94),
    bullet([128, 560], 0.95),
    // Lower in front of the basilica, so that it stands free.
    belt('middle roofs', { near: 150, far: 330, cell: [18, 39], tall: [13, 25], tone: MIDDLE, haze: HAZE, lit: 0.42, win: [3, 3.6, 1.3], seed: 11, tiles: 0.25, wide: 1, cap: (x) => (Math.abs(x - 14) < 34 ? 15 : Infinity) }),
    belt('near roofs', { near: 44, far: 130, cell: [12, 24], tall: [8, 16], tone: NEAR, haze: DUSK, lit: 0.36, win: [2, 3.2, 1], seed: 21, tiles: 0.55, wide: 1 }),
    terrace({ from: -8, to: 14.3 }),
    westWing(),
  ];
  const east = [
    belt('roofs to the east', { near: 40, far: 112, cell: [12, 24], tall: [8, 16], tone: NEAR, haze: DUSK, lit: 0.36, win: [2, 3.2, 1], seed: 33, tiles: 0.5, wide: 0.6, keep: (x) => x > -40 && x < 46 }),
    belt('towers to the east', { near: 171, far: 300, cell: [18, 39], tall: [14, 32], tone: MIDDLE.slice(0, 3), haze: HAZE, lit: 0.45, win: [3, 3.6, 1.3], seed: 13, tiles: 0.1, wide: 0.75, keep: (x) => x > -90 }),
    named('terrace to the east', terrace({ from: -9.4, to: 5.4, trees: [[-6.4, 5.2]] })),
    wing(),
  ];
  // Carter only comes up to this window from the east, so she looks out to the west, on the right.
  const south = [
    belt('roofs to the port', { near: 150, far: 300, cell: [18, 39], tall: [12, 25], tone: MIDDLE.slice(0, 3), haze: HAZE, lit: 0.45, win: [3, 3.6, 1.3], seed: 17, tiles: 0.2, wide: 0.9, left: 0.25 }),
    belt('roofs to the south', { near: 44, far: 130, cell: [12, 24], tall: [8, 16], tone: NEAR, haze: DUSK, lit: 0.38, win: [2, 3.2, 1], seed: 41, tiles: 0.55, wide: 0.9, left: 0.25 }),
    port({ z: 360, places: [40, 120, 195, 270] }),
    named('terrace to the south', terrace({ from: -14, to: 13, trees: [[-6.2, 5], [11.5, 6]] })),
  ];
  return [...north.map((block) => block.done([-19.2, 32.8])), ...east.map((block) => block.done([-11.4, 29.6], 90)), ...south.map((block) => block.done([-25.875, 3.2], 180))];
}

/**
 * The auction hall, to the north and the south. Its windows start higher up and
 * are smaller, so the houses stand closer. Everybody looks west there.
 */
export function auction() {
  const warm = ['#6d564c', '#7a5f4c', '#5a4b5c', '#836850'];
  const close = (name, seed, left, right, cap) => belt(name, { near: 30, far: 104, cell: [12, 22], tall: [13, 25], tone: warm, haze: DUSK, lit: 0.45, win: [2, 3.2, 1], seed, tiles: 0.35, wide: 1, left, right, cap });
  const beyond = (name, seed, left, right, cap) => belt(name, { near: 150, far: 260, cell: [18, 39], tall: [20, 38], tone: MIDDLE, haze: HAZE, lit: 0.48, win: [3, 3.6, 1.3], seed, tiles: 0.2, wide: 1, left, right, cap });
  const free = (slope, half, height) => (x, z) => (Math.abs(x + z * slope) < half ? height : Infinity); // no house in front of the basilica
  const north = [
    named('hills by the auction', hills({ church: -620, mast: -760 })),
    basilica([-150, 440], 0.94),
    bullet([-400, 540], 0.95),
    beyond('middle roofs by the auction', 11, 1.5, 0.4, free(0.33, 30, 16)),
    close('near roofs by the auction', 21, 1.6, 0.6, free(0.36, 15, 10)),
  ];
  const south = [
    beyond('port roofs by the auction', 17, 0.4, 1.5),
    close('south roofs by the auction', 41, 0.6, 1.6),
    named('port by the auction', port({ z: 330, places: [70, 128, 205, 262, 345] })),
    backWing(),
  ];
  return [...north.map((block) => block.done([-53.5, 24.5])), ...south.map((block) => block.done([-53.5, 8], 180))];
}

/** The outside of the corridor behind the auction hall, right below its southern windows: a low wing with its lights on. */
function backWing() {
  const block = new Block('back wing', 1);
  const wall = '#7d6644';
  const side = dim(wall, 0.8);
  const stones = { size: [0.95, 0.47], joint: 0.02, colors: ['#7d6644', '#745e3e', '#86704c'], gap: '#54442c', rough: 0.1, uneven: 0 };
  const [front, low, high] = [1.2, 1.5, 2.75];
  block.quad([1.4, -0.1, front], [6.4, -0.1, front], [6.4, 3.15, front], [1.4, 3.15, front], wall, { stones });
  block.quad([1.4, -0.1, 3.2], [1.4, -0.1, front], [1.4, 3.15, front], [1.4, 3.15, 3.2], side);
  block.quad([6.4, -0.1, front], [6.4, -0.1, 0.15], [6.4, 3.15, 0.15], [6.4, 3.15, front], side);
  for (const x of [2, 3.55, 5.1]) {
    const pane = (from, to, bottom, top, out, color) => block.quad([x + from, bottom, front - out], [x + to, bottom, front - out], [x + to, top, front - out], [x + from, top, front - out], color);
    pane(-0.1, 1.1, low - 0.1, high + 0.1, 0.02, '#a58d64');
    for (const from of [0, 0.53]) for (const [bottom, top] of [[low, 2.2], [2.26, high]]) pane(from, from + 0.47, bottom, top, 0.04, '#ffd58c');
  }
  return block.box([1.2, 6.6], [3.15, 3.4], [1.05, 3.4], { front: '#a58d64', left: '#7d6b4b', eye: 9 });
}
