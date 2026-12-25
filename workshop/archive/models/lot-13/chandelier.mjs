// Makes the big chandelier of the four-door room: crossed black bars, most of
// them with a strip of light set into one side, on cords from a round plate.
// To change it, edit BARS and run this from the game's folder:
//
//   node workshop/archive/models/lot-13/chandelier.mjs

import { writeFileSync } from 'node:fs';

const OUT = 'scenarios/lot-13/models/crossed-bars-chandelier.json';
const SIZE = [8.4, 3.06, 7.4]; // metres; the thing in stage.json has the same size
const BLACK = '#201e1d';
const LIGHT = '#ffdc9f';
const CORD = '#5b564e';
const THICK = 0.15;
const STRIP = THICK * 0.7;
const STANDS_OUT = 0.04; // with less, a strip seen from the side breaks into dots
const CORNERS = Math.SQRT2; // a tube with four sides is measured across its corners

// The middle of a bar, its heading and slope in degrees, its length, and the side with the light.
const BARS = [
  [[-0.4, 1.32, 0.3], 20, 13, 7.8, null],
  [[-1.7, 0.84, -1], 32, 10, 5.8, 'under'],
  [[0.6, 1.04, -0.8], -24, -12, 7, 'under'],
  [[0.9, 1.54, 0.7], -42, -15, 7.4, 'left'],
  [[2.1, 0.94, -0.2], 56, 17, 5.6, 'under'],
  [[-2.1, 1.22, 0.2], 115, 19, 5, 'left'],
  [[2.2, 1.27, 0.8], 86, -17, 4.4, 'under'],
  [[-0.3, 0.64, 1.4], 6, -8, 5.4, 'right'],
  [[-0.3, 0.44, -0.3], 74, -8, 5.2, 'under'],
  [[0.2, 1.77, -0.4], 100, 7, 6.6, null],
];
// Which bar a cord holds, how far from its middle, and where on the plate it starts.
const CORDS = [[0, -2.4, -0.5, 0.1], [0, 2.2, 0.35, 0.35], [3, -2.3, -0.2, 0.45], [3, 2.1, 0.5, -0.2], [9, -2.2, 0.05, -0.55], [9, 2, 0, 0.55]];

const round = (value) => Number(value.toFixed(3));
const radians = (degrees) => (degrees * Math.PI) / 180;
const plus = (a, b, times = 1) => a.map((value, i) => value + b[i] * times);
const unit = (v) => v.map((value) => value / Math.hypot(...v));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const way = (heading, slope) => [Math.cos(radians(heading)) * Math.cos(radians(slope)), Math.sin(radians(slope)), Math.sin(radians(heading)) * Math.cos(radians(slope))];
const spot = ([middle, heading, slope], along) => plus(middle, way(heading, slope), along);
const square = (a, b, wide) => ({ tube: [a, b].map((end) => [...end, wide * CORNERS, 45].map(round)), round: 4, steps: 1, facets: true });

function bar([middle, heading, slope, length, lit]) {
  const [a, b] = [-length / 2, length / 2].map((along) => spot([middle, heading, slope], along));
  const black = { name: 'bar', ...square(a, b, THICK), color: BLACK, shine: 0.25 };
  if (!lit) return [black];
  const along = way(heading, slope);
  const left = unit(cross(along, [0, 1, 0]));
  const up = cross(left, along);
  const out = { under: up.map((value) => -value), left, right: left.map((value) => -value) }[lit];
  const off = THICK / 2 - STRIP / 2 + STANDS_OUT;
  const ends = [plus(plus(a, out, off), along, 0.05), plus(plus(b, out, off), along, -0.05)];
  return [black, { name: 'strip', ...square(...ends, STRIP), thin: true, color: LIGHT, glow: true }];
}

const cords = CORDS.map(([number, along, east, north]) => ({
  name: 'cord', tube: [spot(BARS[number], along), [east, SIZE[1] - 0.16, north]].map((end) => [...end, 0.02].map(round)), round: 3, steps: 1, thin: true, color: CORD,
}));
const plate = { name: 'plate', loft: [[0, 1.5, 1.5], [0.04, 1.6, 1.6], [0.2, 1.6, 1.6]], at: [0, round(SIZE[1] - 0.2), 0], round: 20, steps: 1, color: BLACK, shine: 0.25 };

const show = (value) => JSON.stringify(value).replace(/([,:])(?=\S)/g, '$1 ');
const parts = [...BARS.flatMap(bar), ...cords, plate].map((part) => `    ${show(part)}`);
writeFileSync(OUT, `{\n  "about": "One big chandelier: ten crossed black bars, eight with a strip of light, on thin cords from a round plate.",\n  "size": ${show(SIZE)},\n  "parts": [\n${parts.join(',\n')}\n  ]\n}\n`);
console.log(`${OUT} is ready`);
