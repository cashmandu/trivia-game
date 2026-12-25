// Makes the furniture of the two lounges in the lobby and the pictures of their rugs.
// Run it as it is, or with another folder to write to: node lounge.mjs <folder with models/ and art/>
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = process.argv[2] ?? new URL('../../../../../scenarios/lot-13/', import.meta.url).pathname;
const { sin, cos, PI, hypot, max, min, abs } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const rad = (d) => (d * PI) / 180;
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// What everything is made of.
const VELVET = { color: '#1c4b38', shine: 0.16 };
const VELVET_DARK = { color: '#163a2b', shine: 0.1 };
const CREAM = { color: '#d9cbb0', shine: 0.04 };
const CREAM_DARK = { color: '#c4b495', shine: 0.04 };
const COGNAC = { color: '#8b4d29', shine: 0.32 };
const BRASS = { color: '#a17c3f', shine: 0.7, mirror: 0.4 };
const WALNUT = { color: '#5b3a24', shine: 0.35 };
const MARBLE = { color: '#d8d0c2', shine: 0.6, speckle: ['#d8d0c2', '#ddd6c9', '#d3cabb', '#c9bfae'], grain: [0.16, 0.05, 0.09] };
const SHADE = '#ffdfa8';

/** A soft block: rounded rectangles above each other, each [up, width, depth, how round its corners are, east, north]. Closed at both ends. */
function soft(loops, style, { corner = 2, place = (p) => p } = {}) {
  const ring = ([y, w, d, r, x0 = 0, z0 = 0]) => {
    const points = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], k) => range(corner + 1).map((i) => {
      const a = (k * PI) / 2 + ((i / corner) * PI) / 2; const [hw, hd] = [max(0, w / 2 - r), max(0, d / 2 - r)];
      return [x0 + sx * hw + cos(a) * r, y, z0 + sz * hd + sin(a) * r];
    }));
    return [...points, points[0]];
  };
  const middle = ([y, , , , x0 = 0, z0 = 0]) => Array(4 * (corner + 1) + 1).fill([x0, y, z0]);
  return { skin: [middle(loops[0]), ...loops.map(ring), middle(loops.at(-1))].map((row) => row.map(place)), ...style };
}
/** A cushion lying flat: wide, high and deep, with soft edges and a slightly domed top. */
const cushion = (w, h, d, y, style, { r = 0.07, edge = 0.05, dome = 0.015, x = 0, z = 0, place } = {}) => soft([
  [y, w - edge * 1.4, d - edge * 1.4, r, x, z], [y + h * 0.3, w, d, r, x, z], [y + h * 0.7, w, d, r, x, z], [y + h - dome, w - edge, d - edge, r, x, z], [y + h, w * 0.6, d * 0.6, r, x, z],
], style, { place });
const tilted = (degrees, [oy, oz]) => ([x, y, z]) => { const a = rad(degrees); return [x, oy + (y - oy) * cos(a) - (z - oz) * sin(a), oz + (z - oz) * cos(a) + (y - oy) * sin(a)]; };
const moved = (dx, dy, dz) => ([x, y, z]) => [x + dx, y + dy, z + dz];
/** What is straight, bent round a middle that is `r` in front of it. */
const bent = (r) => ([x, y, z]) => [(r + z) * sin(x / r), y, (r + z) * cos(x / r) - r];
const rod = (points, thick, style, more = {}) => ({ tube: points.map((p) => [...p, thick]), round: 5, steps: 1, thin: true, ...style, ...more });

// The sofa: three soft pieces side by side round the table, each an arc of 27 degrees at 1.75 m, and an arm at each end.
const R = 1.75; const ARC = rad(27) * R; // along the seats
const sofaPiece = () => {
  const w = ARC - 0.006; const place = bent(R);
  // Four soft pipes make the back; one row of points for each height.
  const pipes = 4, fine = 3; const columns = pipes * fine + 1;
  const back = [[0.4, 0.235, 0.02], [0.52, 0.2, 0.05], [0.66, 0.225, 0.05], [0.735, 0.265, 0.035], [0.765, 0.325, 0.012]].map(([y, z, deep]) => range(columns).map((i) => {
    const x = lerp(w / 2, -w / 2, i / (columns - 1)); const round = sin(((i % fine) / fine) * PI);
    return place([-x, y - (1 - round) * deep * 0.25, z + (1 - round) * deep]);
  }));
  const top = [[0.765, 0.325], [0.75, 0.4], [0.68, 0.445], [0.4, 0.45], [0.12, 0.42]];
  const outer = top.map(([y, z]) => range(5).map((i) => place([lerp(-w / 2, w / 2, i / 4), y, z])));
  const side = (s) => { // closes the piece where it ends
    const line = [[0.12, 0.42], [0.4, 0.45], [0.68, 0.445], [0.75, 0.4], [0.765, 0.325]]; const front = [[0.12, 0.26], [0.4, 0.26], [0.66, 0.25], [0.735, 0.28], [0.765, 0.325]];
    const rows = line.map((p, i) => [p, front[i]].map(([y, z]) => place([(s * w) / 2, y, z]))); return { skin: s > 0 ? rows.map((r) => [...r].reverse()) : rows, ...VELVET_DARK };
  };
  return { about: 'One of the three pieces of the curved green velvet sofa in the lobby.', size: [1, 0.8, 1], parts: [
    { name: 'back', skin: back.map((r) => r), ...VELVET }, { name: 'back outside', skin: [...outer].reverse().map((r) => [...r].reverse()), ...VELVET }, side(1), side(-1),
    { name: 'cushion', ...soft([[0.24, w - 0.06, 0.5, 0.05, 0, -0.03], [0.29, w, 0.55, 0.07, 0, -0.03], [0.39, w, 0.55, 0.07, 0, -0.03], [0.445, w - 0.05, 0.5, 0.07, 0, -0.03], [0.462, w * 0.6, 0.3, 0.07, 0, -0.03]], VELVET, { place }) },
    { name: 'body', skin: [[0.09, -0.21], [0.12, -0.25], [0.26, -0.27]].map(([y, z]) => range(5).map((i) => place([lerp(-w / 2, w / 2, i / 4), y, z]))), ...VELVET_DARK },
    { name: 'plinth', skin: [[0, -0.17], [0.095, -0.17]].map(([y, z]) => range(5).map((i) => place([lerp(-w / 2, w / 2, i / 4), y, z]))), ...BRASS },
    { name: 'plinth behind', skin: [[0, 0.36], [0.12, 0.36]].map(([y, z]) => range(5).map((i) => place([lerp(w / 2, -w / 2, i / 4), y, z]))), ...BRASS },
  ] };
};
const sofaArm = () => ({ about: 'The arm at either end of the curved sofa in the lobby.', size: [0.2, 0.8, 0.8], parts: [
  { name: 'arm', ...soft([[0.09, 0.15, 0.66, 0.07, 0, 0.07], [0.2, 0.17, 0.72, 0.08, 0, 0.07], [0.52, 0.18, 0.72, 0.085, 0, 0.07], [0.595, 0.15, 0.67, 0.07, 0, 0.08], [0.62, 0.05, 0.5, 0.02, 0, 0.1]], VELVET, { corner: 3 }) },
  { name: 'plinth', ...soft([[0, 0.12, 0.54, 0.05, 0, 0.09], [0.1, 0.12, 0.54, 0.05, 0, 0.09]], BRASS) },
] });

// A tub chair: the back goes round in one piece and gets lower towards the arms.
const tubChair = () => {
  const n = 14; // steps round the shell
  const path = range(n + 1).map((i) => { // from the front of one arm round the back to the other: [east, north, the way out, how far round]
    const t = lerp(-1, 1, i / n); const a = t * rad(118); const e = 0.8; const p = (v) => Math.sign(v) * abs(v) ** e;
    return { x: p(sin(a)) * 0.32, z: abs(t) > 0.76 ? lerp(0, -0.25, (abs(t) - 0.76) / 0.24) : p(max(0, cos(a))) * 0.24, t };
  });
  const out = path.map((_, i) => { const [a, b] = [path[max(0, i - 1)], path[min(n, i + 1)]]; const [dx, dz] = [b.x - a.x, b.z - a.z]; const l = hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
  const section = (high) => [[0, 0.38], [-0.005, high * 0.8], [0.015, high - 0.035], [0.06, high], [0.11, high - 0.04], [0.13, high * 0.72], [0.12, 0.3], [0.085, 0.13], [0.04, 0.12]];
  const across = path.map(({ x, z, t }, i) => {
    const s = max(0, 1 - max(0, abs(t) - 0.3) / 0.5); const high = lerp(0.6, 0.765, s * s * (3 - 2 * s));
    return section(high).map(([o, y]) => [x + out[i][0] * o, y, z + out[i][1] * o]);
  });
  // The fronts of the arms are rounded off.
  const nose = (points, [dx, dz], much) => { const c = points.reduce((m, p) => m.map((v, k) => v + p[k] / points.length), [0, 0, 0]); return points.map((p) => [lerp(p[0], c[0], much) + dx, lerp(p[1], c[1] + 0.02, much), lerp(p[2], c[2], much) + dz]); };
  const all = [nose(across[0], [0, -0.055], 0.97), nose(across[0], [0, -0.04], 0.3), ...across, nose(across[n], [0, -0.04], 0.3), nose(across[n], [0, -0.055], 0.97)];
  const rows = section(1).map((_, k) => all.map((p) => p[k]));
  return rows;
};
const roundChair = ({ about, cloth, dark, legs }) => ({ about, size: [1, 0.8, 1], parts: [
  { name: 'shell', skin: tubChair(), ...cloth },
  { name: 'body', ...soft([[0.13, 0.52, 0.46, 0.12, 0, -0.03], [0.2, 0.6, 0.53, 0.12, 0, -0.03], [0.32, 0.61, 0.54, 0.12, 0, -0.03]], dark) },
  { name: 'cushion', ...soft([[0.3, 0.58, 0.54, 0.14, 0, -0.04], [0.34, 0.61, 0.57, 0.15, 0, -0.04], [0.42, 0.61, 0.57, 0.15, 0, -0.04], [0.452, 0.56, 0.52, 0.14, 0, -0.04], [0.465, 0.36, 0.34, 0.12, 0, -0.04]], cloth) },
  ...[[-0.2, 1], [0.24, 1]].map(([z]) => ({ name: 'leg', tube: [[0.23, 0.16, z, 0.05], [0.265, 0, z * 1.12, 0.032]], round: 6, steps: 1, thin: true, mirrored: true, ...legs })),
] });

// A low leather armchair: two thick cushions in a frame of walnut.
const leatherChair = () => ({ about: 'A low armchair with cognac leather cushions in a walnut frame.', size: [1, 0.8, 1], parts: [
  { name: 'side', tube: [[0.36, 0.024, -0.3, 0.048], [0.36, 0.3, -0.29, 0.048], [0.36, 0.565, -0.27, 0.05], [0.36, 0.59, -0.23, 0.056], [0.36, 0.585, 0.3, 0.056], [0.36, 0.56, 0.35, 0.05], [0.36, 0.3, 0.375, 0.048], [0.36, 0.024, 0.4, 0.048]], round: 6, steps: 1, closed: true, mirrored: true, ...WALNUT },
  ...[[-0.22, 0.265], [0.26, 0.245]].map(([z, y]) => ({ name: 'bar', block: [0.7, 0.035, 0.05], at: [0, y, z], ...WALNUT })),
  { name: 'back bar', block: [0.7, 0.05, 0.035], at: [0, 0.6, 0.385], ...WALNUT },
  { name: 'seat', ...cushion(0.64, 0.165, 0.6, 0.295, COGNAC, { place: tilted(2.5, [0.38, -0.04]), z: -0.02, r: 0.06 }) },
  { name: 'back', ...soft([[0.4, 0.58, 0.1, 0.04, 0, 0.29], [0.43, 0.64, 0.15, 0.06, 0, 0.29], [0.7, 0.64, 0.15, 0.06, 0, 0.29], [0.745, 0.6, 0.11, 0.05, 0, 0.29], [0.765, 0.4, 0.05, 0.02, 0, 0.29]], COGNAC, { place: tilted(-12, [0.4, 0.29]), corner: 2 }) },
] });

const daybed = () => {
  const long = 2.1, n = 6, w = long / n;
  return { about: 'A long daybed: a green velvet mattress in soft pipes and a leather bolster on a walnut frame with brass feet.', size: [2.2, 0.7, 0.9], parts: [
    ...range(n).map((i) => ({ name: 'mattress', ...soft([[0.3, w - 0.02, 0.76, 0.06], [0.4, w, 0.78, 0.07], [0.44, w - 0.06, 0.73, 0.06], [0.458, w * 0.5, 0.6, 0.04]].map((l) => [...l, (i + 0.5) * w - long / 2, 0]), VELVET, { corner: 1 }) })),
    { name: 'frame', ...soft([[0.2, 2.04, 0.72, 0.03], [0.3, 2.04, 0.72, 0.03]], WALNUT) },
    ...[-0.29, 0.29].map((z) => ({ name: 'leg', tube: [[0.86, 0.22, z, 0.05], [0.9, 0, z * 1.05, 0.036]], round: 6, steps: 1, thin: true, mirrored: true, ...BRASS })),
    { name: 'bolster', tube: [[0, 0, -0.355, 0.05], [0, 0, -0.345, 0.17], [0, 0, -0.31, 0.2], [0, 0, 0.31, 0.2], [0, 0, 0.345, 0.17], [0, 0, 0.355, 0.05]], round: 10, steps: 1, at: [0.92, 0.555, 0], ...COGNAC },
  ] };
};

// Tables and what is on them.
const glass = (x, y, z) => [
  { name: 'foot', loft: [[0, 0.066, 0.066], [0.006, 0.012, 0.012]], at: [x, y, z], round: 6, steps: 1, color: '#cfd3cf', shine: 0.6 },
  rod([[x, y, z], [x, y + 0.09, z]], 0.01, { color: '#cfd3cf', shine: 0.6 }, { name: 'stem', round: 3 }),
  { name: 'champagne', loft: [[0.08, 0.012, 0.012], [0.11, 0.05, 0.05], [0.185, 0.056, 0.056]], at: [x, y, z], round: 6, steps: 1, color: '#e6b854', shine: 0.5 },
  { name: 'rim', loft: [[0.185, 0.056, 0.056], [0.225, 0.05, 0.05]], at: [x, y, z], round: 6, steps: 1, color: '#e9ebe4', shine: 0.7 },
];
const book = (w, h, d, at, turn, cover) => [
  { name: 'pages', block: [w - 0.02, h - 0.012, d - 0.02], at: [at[0], at[1] + 0.006, at[2]], turn: [0, turn, 0], color: '#e6dcc6' },
  { name: 'cover', block: [w, 0.008, d], at: [at[0], at[1] + h - 0.008, at[2]], turn: [0, turn, 0], color: cover, shine: 0.25 },
  { name: 'cover', block: [w, 0.008, d], at: [at[0], at[1], at[2]], turn: [0, turn, 0], color: cover, shine: 0.25 },
];
const disc = (y, wide, thick, style, round = 24) => ({ loft: [[y, wide - 0.02, wide - 0.02], [y + thick * 0.4, wide, wide], [y + thick * 0.75, wide, wide], [y + thick, wide - 0.012, wide - 0.012]], round, steps: 1, ...style });
const bigTable = () => ({ about: 'A low round marble table on a brass foot, with two glasses of champagne and two art books.', size: [1.12, 0.7, 1.12], parts: [
  { name: 'top', ...disc(0.355, 1.1, 0.045, MARBLE, 24) }, { name: 'rim', loft: [[0.335, 0.9, 0.9], [0.357, 1.02, 1.02]], round: 18, steps: 1, ...BRASS },
  { name: 'foot', loft: [[0, 0.64, 0.64], [0.02, 0.63, 0.63], [0.05, 0.4, 0.4], [0.16, 0.24, 0.24], [0.27, 0.34, 0.34], [0.34, 0.6, 0.6]], round: 14, steps: 1, ...BRASS },
  ...glass(0.3, 0.4, 0.2), ...glass(-0.3, 0.4, 0.24), ...book(0.36, 0.045, 0.28, [0.04, 0.4, -0.12], 18, '#1f2f4a'), ...book(0.29, 0.035, 0.23, [0.05, 0.445, -0.12], 34, '#b0452c'),
] });
const smallTable = () => ({ about: 'A small round marble table on a brass foot, with a glass, a book and a brass ball.', size: [0.72, 0.7, 0.72], parts: [
  { name: 'top', ...disc(0.385, 0.7, 0.035, { ...MARBLE }, 20) }, { name: 'foot', loft: [[0, 0.42, 0.42], [0.025, 0.41, 0.41], [0.04, 0.09, 0.09], [0.36, 0.08, 0.08], [0.388, 0.3, 0.3]], round: 14, steps: 1, ...BRASS },
  ...glass(0.17, 0.42, -0.08), ...book(0.27, 0.04, 0.21, [-0.07, 0.42, 0.06], -25, '#6e2b2a'), { name: 'ball', ball: [0.09, 0.09, 0.09], at: [-0.08, 0.504, 0.07], round: 8, steps: 5, ...BRASS },
] });
const shade = (y, low, top, high, round = 14) => [
  { name: 'shade', loft: [[y, low, low], [y + high, top, top]], round, steps: 1, color: SHADE, glow: true },
  { name: 'edge', loft: [[y - 0.012, low + 0.008, low + 0.008], [y + 0.014, low + 0.008, low + 0.008]], round, steps: 1, ...BRASS },
  { name: 'edge', loft: [[y + high - 0.014, top + 0.008, top + 0.008], [y + high + 0.012, top + 0.008, top + 0.008]], round, steps: 1, ...BRASS },
];
const lampTable = () => ({ about: 'A small round side table of walnut and brass with a table lamp.', size: [0.5, 1.15, 0.5], parts: [
  { name: 'top', ...disc(0.5, 0.46, 0.035, WALNUT, 18) }, { name: 'foot', loft: [[0, 0.32, 0.32], [0.025, 0.31, 0.31], [0.04, 0.06, 0.06], [0.48, 0.05, 0.05], [0.505, 0.22, 0.22]], round: 12, steps: 1, ...BRASS },
  { name: 'lamp foot', loft: [[0.535, 0.12, 0.12], [0.56, 0.17, 0.17], [0.66, 0.2, 0.2], [0.75, 0.13, 0.13], [0.79, 0.045, 0.045], [0.85, 0.03, 0.03]], round: 12, steps: 1, color: '#e2d8c4', shine: 0.5 },
  ...shade(0.83, 0.38, 0.28, 0.25),
] });
const floorLamp = () => ({ about: 'A slim brass floor lamp with a linen shade.', size: [0.5, 1.75, 0.5], parts: [
  { name: 'foot', loft: [[0, 0.32, 0.32], [0.022, 0.31, 0.31], [0.03, 0.05, 0.05]], round: 14, steps: 1, ...BRASS },
  rod([[0, 0.02, 0], [0, 1.45, 0]], 0.028, BRASS, { name: 'stem' }), ...shade(1.38, 0.46, 0.38, 0.3, 16),
] });

// Plants.
const pot = (wide, high, style, soil = true) => [
  { name: 'pot', loft: [[0, wide * 0.7, wide * 0.7], [0.03, wide * 0.74, wide * 0.74], [high * 0.6, wide * 0.97, wide * 0.97], [high - 0.03, wide, wide], [high, wide * 0.97, wide * 0.97]], round: 13, steps: 1, ...style },
  soil && { name: 'soil', loft: [[high - 0.02, wide * 0.86, wide * 0.86], [high + 0.012, wide * 0.84, wide * 0.84]], round: 9, steps: 1, color: '#3b2d20', speckle: ['#3b2d20', '#4a3a29', '#2d2218'], grain: 0.03 },
].filter(Boolean);
const olive = () => {
  const roll = dice(11); const leaves = ['#66784f', '#566a42', '#768a5c', '#465838', '#8b9b72'];
  const branch = (points) => ({ name: 'branch', tube: points, round: 5, steps: 1, thin: true, color: '#7a6a55' });
  const blobs = [[0, 2.3, 0, 0.8, 0.5], [0.05, 2.72, 0.05, 0.66, 0.42]]; // the heart of the crown, and around it smaller clumps, no two alike
  for (let i = 0; i < 9; i++) { const a = rad(i * 137.5), up = i / 8, far = 0.47 * sin(PI * lerp(0.28, 0.86, up)) + roll() * 0.12; blobs.push([cos(a) * far, lerp(1.92, 2.8, up) + roll() * 0.1, sin(a) * far, lerp(0.42, 0.62, roll()), lerp(0.24, 0.36, roll())]); }
  return { about: 'An old olive tree in a big dark pot.', size: [1.7, 3.05, 1.7], parts: [
    ...pot(0.66, 0.56, { color: '#3a3632', shine: 0.25 }),
    branch([[0, 0.5, 0, 0.13], [0.04, 0.7, 0.01, 0.105], [0.05, 0.92, 0.02, 0.095], [-0.02, 1.2, -0.02, 0.09], [0, 1.42, -0.01, 0.087], [0.02, 1.65, 0.01, 0.08], [0, 2.1, 0, 0.05]]),
    branch([[-0.02, 1.25, -0.02, 0.07], [-0.16, 1.6, 0.05, 0.05], [-0.38, 2, 0.1, 0.035]]), branch([[0.01, 1.4, 0, 0.065], [0.2, 1.72, -0.06, 0.05], [0.42, 2.08, -0.1, 0.035]]),
    branch([[0.01, 1.55, 0, 0.05], [0.04, 1.75, -0.2, 0.04], [0.1, 1.95, -0.4, 0.03]]),
    ...blobs.map(([x, y, z, w, h]) => ({ name: 'leaves', ball: [w, h, w * lerp(0.9, 1.05, roll())], at: [x, y, z], turn: [Math.round(roll() * 30 - 15), Math.round(roll() * 90), 0], round: 7, steps: 4, color: leaves[0], speckle: leaves, grain: [0.05, 0.03, 0.05], holes: 0.42 })),
  ] };
};
/** Big paddle leaves on long stems, as a strelitzia has them. */
const paddles = (seed) => {
  const roll = dice(seed); const parts = [...pot(0.52, 0.62, { color: '#cbbd9f', shine: 0.15 })]; const count = 10;
  for (let i = 0; i < count; i++) {
    const a = rad(i * 137.5 + roll() * 20); const old = i / count; // the first are the oldest: lower and further out
    const up = lerp(1.15, 2.05, old) + roll() * 0.12; const far = lerp(0.42, 0.12, old); const long = lerp(0.72, 0.86, roll()); const wide = lerp(0.27, 0.33, roll());
    const at = (r, y, s = 0) => [cos(a) * r - sin(a) * s, y, sin(a) * r + cos(a) * s];
    parts.push({ name: 'stem', tube: [[...at(0.03, 0.6), 0.035], [...at(far * 0.45, lerp(0.6, up, 0.55)), 0.028], [...at(far, up), 0.022]], round: 4, steps: 1, thin: true, color: '#58773a' });
    const droop = lerp(0.75, 0.2, old); const rib = range(5).map((k) => { const t = k / 4; return [far + long * (t * lerp(0.5, 0.85, droop)), up + long * (lerp(0.85, 0.5, droop) * t - droop * 0.9 * t * t)]; });
    const half = [0.1, 0.85, 1, 0.75, 0.06].map((v) => (v * wide) / 2);
    const rows = rib.map(([r, y], k) => [at(r, y + half[k] * 0.35, half[k]), at(r, y), at(r, y + half[k] * 0.35, -half[k])]);
    const green = ['#2f6b38', '#3a7a3e', '#285c33', '#468845'][Math.floor(roll() * 4)];
    parts.push({ name: 'leaf', skin: rows, color: green, shine: 0.3 }, { name: 'leaf', skin: rows.map((r) => [...r].reverse()), color: '#4c8244', shine: 0.15 });
  }
  return { about: 'A tall plant with big paddle leaves in a stone pot.', size: [2, 3, 2], parts };
};

// The rugs lie in the floor as pictures, so that the furniture keeps its shadows on them.
const CRC = range(256).map((n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function png(file, width, height, at) {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const c = at(x, y); if (c) raw.set([...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), 255], y * (width * 4 + 1) + 1 + x * 4); }
  const chunk = (name, body) => { const named = Buffer.concat([Buffer.from(name, 'latin1'), body]); const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)]; size.writeUInt32BE(body.length); sum.writeUInt32BE((named.reduce((s, b) => CRC[(s ^ b) & 255] ^ (s >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0); return Buffer.concat([size, named, sum]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6], 8);
  mkdirSync(`${OUT}/art`, { recursive: true }); writeFileSync(`${OUT}/art/${file}`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
const wool = (colors, roll) => colors[Math.floor(roll() ** 1.6 * colors.length)]; // mostly the first
function rugs() {
  let roll = dice(3); const n = 390, m = n / 2; const FIELD = ['#9a8f75', '#968b71', '#9f947a'], BAND = ['#234a3a', '#204535', '#274f3f'], LINE = ['#a8823f', '#a27c3a'];
  png('lobby-rug-round.png', n, n, (x, y) => { const r = hypot(x + 0.5 - m, y + 0.5 - m) / m; if (r > 1) return null; return wool(r > 0.9 ? BAND : r > 0.875 ? FIELD : r > 0.86 ? LINE : FIELD, roll); });
  roll = dice(5); const [w, h] = [282, 300]; const FIELD2 = ['#998a70', '#95866c', '#9e8f75'], EDGE = ['#553522', '#50311f', '#5a3926'];
  png('lobby-rug-square.png', w, h, (x, y) => { const e = min(x, y, w - 1 - x, h - 1 - y); return wool(e < 8 ? EDGE : e < 20 ? FIELD2 : e < 23 ? EDGE : FIELD2, roll); });
}

const short = (v) => (typeof v === 'number' ? Number(v.toFixed(3)) : Array.isArray(v) ? v.map(short) : v);
const show = (v) => JSON.stringify(v).replace(/([,:])(?=\S)/g, '$1 ');
mkdirSync(`${OUT}/models`, { recursive: true });
const models = { 'lobby-sofa-piece': sofaPiece(), 'lobby-sofa-arm': sofaArm(),
  'lobby-tub-chair': roundChair({ about: 'A round armchair in cream boucle on walnut legs.', cloth: CREAM, dark: CREAM_DARK, legs: WALNUT }), 'lobby-leather-chair': leatherChair(), 'lobby-daybed': daybed(),
  'lobby-low-table': bigTable(), 'lobby-small-table': smallTable(), 'lobby-lamp-table': lampTable(), 'lobby-floor-lamp': floorLamp(), 'lobby-olive-tree': olive(), 'lobby-tall-plant': paddles(4) };
for (const [name, { about, size, parts }] of Object.entries(models)) {
  const lines = parts.map((part) => `    ${show(Object.fromEntries(Object.entries(part).map(([k, v]) => [k, short(v)])))}`);
  writeFileSync(`${OUT}/models/${name}.json`, `{\n  "about": ${show(about)},\n  "size": ${show(size)},\n  "parts": [\n${lines.join(',\n')}\n  ]\n}\n`);
}
rugs();
