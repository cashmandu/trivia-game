// Makes the reception counter of the lobby and everything that stands on it, and the key card.
// Run it from anywhere: node counter.mjs <folder for the models>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const { sin, cos, PI } = Math;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const short = (v) => (typeof v === 'number' ? Number(v.toFixed(4)) : Array.isArray(v) ? v.map(short) : v);
const block = (name, size, at, style, more) => ({ name, block: size, at, facets: true, ...style, ...more });

// Materials.
const MARBLE = { color: '#978d7f', shine: 0.5 };
const WALNUT = { color: '#6d452a', shine: 0.3 };
const SLATS = { size: [0.1, 12], joint: 0.022, colors: ['#74492c', '#6b4328', '#7b4f31', '#6f462a'], gap: '#2c190d', rough: 0, uneven: 0 }; // like the walls
const BRASS = { color: '#c2974e', shine: 0.7, mirror: 0.3 };
const BLACK = { color: '#232125', shine: 0.5, mirror: 0.06 };
const GOLD = { color: '#e2b552', shine: 0.6, mirror: 0.15 };

function save(name, about, size, parts) {
  const lines = parts.flat(9).map((part) => '    ' + JSON.stringify(Object.fromEntries(Object.entries(part).map(([k, v]) => [k, short(v)]))).replace(/([,:])(?=\S)/g, '$1 '));
  writeFileSync(join(OUT, `${name}.json`), `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(size)},\n  "parts": [\n${lines.join(',\n')}\n  ]\n}\n`);
}

// --- The counter: 4.8 m of walnut slats between two slabs of marble, on a base of brass. Its top is a thing of its own, with a picture. ---
{
  const [W, H, D] = [4.8, 0.99, 0.75]; const SLAB = 0.09, BASE = 0.12, FRONT = -0.3; // the slats stand 7.5 cm back from the edge of the top
  const inner = W - 2 * SLAB; const deep = (front, back = 0.24) => [back - front, (back + front) / 2]; // how deep a part is, and where its middle is
  const part = (name, low, high, front, style, more) => { const [depth, middle] = deep(front); return block(name, [inner, high - low, depth], [0, low, middle], style, more); };
  save('lobby-counter', 'The reception counter without its top: walnut slats between two slabs of marble, with a base and a strip of brass.', [W, H, D], [
    [-1, 1].map((s) => block('end', [SLAB, H, D], [s * (W - SLAB) / 2, 0, 0], MARBLE)),
    part('base', 0, BASE, FRONT - 0.015, BRASS),
    // Eleven boards side by side: a wide one loses its slats as soon as one of its corners is behind the eye.
    Array.from({ length: 11 }, (_, i) => { const [depth, middle] = deep(FRONT); return block('slats', [inner / 11, H - 0.07 - BASE, depth], [((i + 0.5) / 11 - 0.5) * inner, BASE, middle], WALNUT, { stones: SLATS }); }),
    part('strip', H - 0.07, H, FRONT - 0.015, BRASS),
  ]);
}

// --- The computer, its screen to the south: a thin black panel on its bent foot. Its back is what guests see, with a
// little banana for a logo. It stands beside whoever types, turned to them, so that their hands and the keys stay in view. ---
const NIGHT = { color: '#26252b', shine: 0.3 }; // lighter than black, or its edges, its neck and the keys can't be told apart
const DEEP = { color: '#17161a', shine: 0.35 };
{
  const LOW = 0.035; // how far the panel is above the counter
  const front = (name, size, [x, y, z], style) => block(name, size, [x, y + LOW, z], style);
  // The banana lies on the back like a smile, a little tilted: rings of points, each [along, up, thick], pressed flat.
  const [LEAN, LARGE, MIDDLE] = [-22, 1.25, [0, LOW + 0.222]];
  const onBack = ([x, y, thick]) => { const a = (LEAN * PI) / 180; const [u, v] = [x * LARGE, (y - 0.026) * LARGE]; return [-(u * cos(a) - v * sin(a)) + MIDDLE[0], u * sin(a) + v * cos(a) + MIDDLE[1], 0.021, thick * LARGE]; };
  const peel = range(13).map((i) => { const s = i / 6 - 1; return [s * 0.06, 0.044 * s * s, 0.018 + 0.026 * (1 - Math.abs(s) ** 3)]; });
  const flat = (name, points, style) => ({ name, tube: points.map(onBack), flat: 0.16, round: 8, steps: 1, ...style });
  save('lobby-computer', 'A modern all-in-one computer: a thin black panel on a low foot, a little banana for a logo on its back, and a lit screen in front.', [0.58, 0.39, 0.2], [
    front('panel', [0.57, 0.35, 0.016], [0, 0, 0], NIGHT),
    front('back', [0.5, 0.29, 0.014], [0, 0.03, 0.014], NIGHT),
    front('bezel', [0.55, 0.32, 0.004], [0, 0.02, -0.0095], { color: '#17181c', shine: 0.5 }),
    front('screen', [0.52, 0.29, 0.004], [0, 0.035, -0.0125], { color: '#c9dcec', glow: true }),
    front('bar', [0.52, 0.04, 0.003], [0, 0.285, -0.014], { color: '#3c5a78', glow: true }),
    range(5).map((i) => front('name on the list', [0.26 + 0.05 * ((i * 3) % 4), 0.014, 0.003], [-0.06 + 0.025 * ((i * 3) % 4), 0.245 - i * 0.04, -0.014], { color: i === 2 ? '#c2974e' : '#7d93a8', glow: true })),
    flat('banana', peel, { color: '#f2c62c', shine: 0.15 }),
    flat('stem', [[0.058, 0.043, 0.017], [0.067, 0.058, 0.012], [0.071, 0.072, 0.013]], { color: '#d9b02a', shine: 0.15 }),
    flat('end of the stem', [[0.0705, 0.071, 0.0145], [0.072, 0.077, 0.0145]], { color: '#6b4718' }),
    flat('tip', [[-0.0595, 0.044, 0.0165], [-0.0665, 0.0535, 0.012]], { color: '#6b4718' }),
    block('neck', [0.13, 0.12, 0.012], [0, 0.005, 0.045], DEEP, { turn: [-6, 0, 0] }),
    block('foot', [0.2, 0.01, 0.17], [0, 0, 0.005], DEEP),
  ]);
}

// --- A keyboard and a mouse that go with it, for whoever sits to their south. The board is in the middle, where the hands are. ---
save('lobby-keyboard', 'A flat black keyboard with a black mouse beside it.', [0.76, 0.035, 0.14], [
  block('board', [0.43, 0.014, 0.125], [0, 0, 0], DEEP),
  block('keys', [0.41, 0.006, 0.105], [0, 0.014, 0], { color: '#3b3a42', speckle: ['#3f3e46', '#35343c', '#4a4952'], grain: [0.02, 0.05, 0.02] }),
  { name: 'mouse', ball: [0.062, 0.05, 0.11], at: [0.32, 0.008, 0], round: 8, steps: 5, ...NIGHT },
]);

// --- The machine that makes the key cards: a black box with a slot in its top. ---
save('lobby-key-machine', 'A small black machine that hands out key cards through a slot with a brass lip in its top.', [0.15, 0.09, 0.12], [
  block('foot', [0.15, 0.012, 0.12], [0, 0, 0], BRASS),
  block('box', [0.142, 0.07, 0.112], [0, 0.012, 0], BLACK, { taper: 0.94 }),
  block('lip', [0.108, 0.006, 0.026], [0, 0.081, 0.005], BRASS),
  block('slot', [0.096, 0.003, 0.012], [0, 0.0862, 0.005], { color: '#050506' }),
]);

// --- The key card, 86 x 54 mm: black, with a gold edge and a small gold emblem on both sides. It stands on its long edge. ---
save('keycard', 'A black key card with a gold edge and a small gold emblem, 86 by 54 millimetres.', [0.086, 0.054, 0.003], [
  block('edge', [0.086, 0.054, 0.0016], [0, 0, 0], GOLD),
  block('face', [0.0764, 0.0444, 0.0026], [0, 0.0048, 0], { color: '#141217', shine: 0.2 }),
  [-1, 1].map((s) => ({ name: 'emblem', skin: [[[0, 0.0175], [0.0095 * s, 0.027]], [[-0.0095 * s, 0.027], [0, 0.0365]]].map((row) => row.map(([x, y]) => [x, y, -0.0015 * s])), ...GOLD })),
]);

// --- A brass bell to call somebody. ---
save('lobby-bell', 'A brass desk bell on a black foot.', [0.1, 0.07, 0.1], [
  { name: 'foot', loft: [[0, 0.1, 0.1], [0.01, 0.1, 0.1], [0.014, 0.09, 0.09]], round: 14, steps: 1, ...BLACK },
  { name: 'dome', loft: [[0.014, 0.088, 0.088], [0.032, 0.082, 0.082], [0.046, 0.062, 0.062], [0.055, 0.03, 0.03], [0.057, 0.008, 0.008]], round: 14, steps: 1, ...BRASS },
  { name: 'button', ball: [0.014, 0.016, 0.014], at: [0, 0.062, 0], round: 6, steps: 3, ...BRASS },
]);

// --- A banker's lamp: a brass foot and stem, and a green glass shade that glows underneath. ---
{
  const [LONG, WIDE, HIGH] = [0.27, 0.14, 0.085]; const across = 8;
  const arch = (wide, high, y) => range(across + 1).map((i) => { const a = PI * (i / across); return [-cos(a) * wide / 2, y + sin(a) * high]; });
  const roof = arch(WIDE, HIGH, 0.29);
  // Seen from above, the left of a sheet that faces up is its front edge when the row starts in the west.
  const sheet = (outside) => { const rows = roof.map(([z, y]) => [-LONG / 2, LONG / 2].map((x) => [x, y, z])); return outside ? rows : rows.map((r) => [...r].reverse()); };
  const cap = (s) => ({ name: 'end of the shade', skin: [roof.map(([z, y]) => [s * LONG / 2, y, z]), roof.map(([z]) => [s * LONG / 2, 0.29, z])].map((r) => (s > 0 ? [...r].reverse() : r)), color: '#1f6a4a', shine: 0.7 });
  save('lobby-desk-lamp', 'A brass lamp with a shade of green glass.', [0.28, 0.4, 0.2], [
    { name: 'foot', loft: [[0, 0.17, 0.17], [0.012, 0.17, 0.17], [0.022, 0.13, 0.13], [0.028, 0.03, 0.03]], round: 16, steps: 1, ...BRASS },
    { name: 'stem', tube: [[0, 0.02, 0, 0.018], [0, 0.3, 0, 0.014]], round: 6, steps: 1, thin: true, ...BRASS },
    { name: 'shade', skin: sheet(true), color: '#1f6a4a', shine: 0.7, mirror: 0.12 },
    { name: 'inside', skin: sheet(false), color: '#ffe9b8', glow: true },
    cap(-1), cap(1),
    block('rim', [LONG + 0.006, 0.01, WIDE + 0.006], [0, 0.284, 0], BRASS),
    block('light', [LONG - 0.02, 0.006, WIDE - 0.02], [0, 0.281, 0], { color: '#ffeabf', glow: true }),
    { name: 'knob', ball: [0.022, 0.026, 0.022], at: [0, 0.385, 0], round: 6, steps: 4, ...BRASS },
  ]);
}

// --- White hydrangeas in a low black bowl. ---
{
  const heads = [[0, 0.26, 0, 0.17], [0.11, 0.21, 0.03, 0.15], [-0.11, 0.215, 0.01, 0.155], [0.03, 0.2, -0.1, 0.15], [-0.04, 0.2, 0.1, 0.15]];
  const leaves = [[0.16, 0.14, -0.06, 25], [-0.15, 0.14, -0.08, -160], [0.02, 0.135, 0.17, -80], [-0.17, 0.14, 0.09, 200], [0.12, 0.135, 0.13, -45]];
  save('lobby-flowers', 'White hydrangeas in a low black bowl.', [0.44, 0.36, 0.42], [
    { name: 'bowl', loft: [[0, 0.13, 0.13], [0.015, 0.14, 0.14], [0.05, 0.22, 0.22], [0.1, 0.27, 0.27], [0.13, 0.265, 0.265], [0.134, 0.24, 0.24]], round: 14, steps: 1, ...BLACK },
    leaves.map(([x, y, z, way]) => ({ name: 'leaf', ball: [0.15, 0.02, 0.08], at: [x, y, z], turn: [0, way, 14], round: 6, steps: 3, color: '#3f6a3a', shine: 0.2 })),
    heads.map(([x, y, z, wide]) => ({ name: 'blossom', ball: [wide, wide * 0.82, wide], at: [x, y, z], round: 10, steps: 6, color: '#bdb9ac', speckle: ['#cfcabd', '#b9b5a6', '#9da08c', '#dad6ca'], grain: 0.026 })),
  ]);
}
