// Makes every model of the elevator: walnut, brushed brass and dark marble, a
// milk-glass ceiling and a back wall of clear glass. All measures are metres in
// the cab, seen as if its doors face south: east, up, north from the middle of
// its floor. To change something, edit and run:
//
//   node src/elevator.mjs        (writes into ../models)

import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const WALNUT = { color: '#7a4f30', speckle: ['#7a4f30', '#845736', '#70472a', '#7e5233'], grain: [0.014, 5, 0.014], shine: 0.18 };
const DARK_WALNUT = { color: '#4c2f1c', shine: 0.2 };
const BRASS = { color: '#c39a52', shine: 0.55 }; // no "mirror" on what is seen from inside: that would look different when the cab faces the other way
const PALE_BRASS = { color: '#d2ab63', shine: 0.6 };
const DEEP_BRASS = { color: '#8f6a30', shine: 0.35 };
const BLACK = { color: '#201d1c', shine: 0.45 };
const GLASS = { color: '#161413', shine: 0.08 }; // of the displays
const MARBLE = { color: '#2b2928', shine: 0.7, stones: { size: [0.95, 0.9], joint: 0.004, colors: ['#2b2928', '#302d2b'], gap: '#1b1918', rough: 0.05, uneven: 0 } };

const HIGH = 2.45; // the ceiling
const LEAF = 0.6, TALL = 2.32; // metres; a door goes on 5 cm behind the wall, and 12 cm over the opening

const round = (v) => (typeof v === 'number' ? Number(v.toFixed(3)) : Array.isArray(v) ? v.map(round) : v);
const block = (style, [w, h, d], at, more) => ({ block: [w, h, d], at, ...style, ...more });
const rod = (style, a, b, thick, more) => ({ tube: [[...a, thick], [...b, thick]], round: 6, steps: 1, ...style, ...more });
const save = (name, about, size, parts) => {
  const clean = parts.flat(9).map((part) => Object.fromEntries(Object.entries(part).map(([k, v]) => [k, k === 'stones' || k === 'speckle' ? v : round(v)])));
  writeFileSync(`${OUT}${name}.json`, `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(size)},\n  "parts": [\n    ${clean.map((p) => JSON.stringify(p)).join(',\n    ')}\n  ]\n}\n`);
};
mkdirSync(OUT, { recursive: true });

const bothSides = (make) => [make(-1), make(1)];

// What one sees of an elevator from outside while its doors are shut. The cab has
// these pieces, and so has the doorway of an elevator that never opens: a change
// here changes both, so that they keep looking the same.
const SILL = [
  block(BRASS, [1.5, 0.04, 0.13], [0, -0.028, -0.965]),
  block(DEEP_BRASS, [1.1, 0.002, 0.012], [0, 0.012, -0.95], { thin: true }),
  block(BLACK, [1.1, 0.04, 0.26], [0, -0.03, -1.16]),
];
const LINING = [
  // Behind the wall outside, so that nobody looks into the shaft past the doors.
  bothSides((s) => block(BRASS, [0.8, 2.5, 0.059], [s * 0.95, 0, -1.0075])),
  block(BRASS, [1.1, 0.3, 0.059], [0, 2.2, -1.0075]),
  // The lining of the doorway in the wall outside.
  bothSides((s) => block(BRASS, [0.02, 2.2, 0.26], [s * 0.542, 0.01, -1.158])),
  block(BRASS, [1.1, 0.02, 0.26], [0, 2.182, -1.158]),
];
save('elevator-doorway', 'The doorway of an elevator that never opens: sill, threshold and lining, the same as on the cab, without a cab behind them. Its doors, lamp and card reader are the same things as on the real one.', [2.8, 2.6, 2.6], [SILL, LINING]);

// The cab without its lamp, walls and doors.
save('elevator-cab', 'The elevator: floor, glass back, ceiling, handrail and the frame of its doors. Walls, doors and lamp are things of their own.', [2.8, 2.6, 2.6], [
  block(MARBLE, [1.96, 0.04, 1.8], [0, -0.028, 0]),
  // A thin brass line round the floor, and the sill the doors run in.
  bothSides((s) => block(BRASS, [0.012, 0.002, 1.5], [s * 0.8, 0.012, 0], { thin: true })),
  bothSides((s) => block(BRASS, [1.6, 0.002, 0.012], [0, 0.012, s * 0.75], { thin: true })),
  SILL,
  // The back: a low walnut wall, and glass in a thin brass frame.
  block(WALNUT, [1.96, 0.33, 0.05], [0, 0.012, 0.875]),
  block(BLACK, [1.9, 0.09, 0.02], [0, 0.012, 0.84]),
  block(BRASS, [1.9, 0.035, 0.07], [0, 0.33, 0.87]),
  block(BRASS, [1.9, 0.045, 0.05], [0, 2.405, 0.875]),
  bothSides((s) => block(BRASS, [0.035, 2.06, 0.05], [s * 0.9325, 0.35, 0.875])),
  { skin: [[[0.915, 0.365, 0.885], [-0.915, 0.365, 0.885]], [[0.915, 2.405, 0.885], [-0.915, 2.405, 0.885]]], color: '#e8f2f0', glass: 0.05, shine: 0.6 },
  // The handrail on three sides.
  bothSides((s) => rod(PALE_BRASS, [s * 0.885, 0.92, -0.68], [s * 0.885, 0.92, 0.8], 0.036, { round: 8, thin: true })),
  rod(PALE_BRASS, [-0.9, 0.92, 0.785], [0.9, 0.92, 0.785], 0.036, { round: 8, thin: true }),
  [-0.6, 0.1, 0.72].map((z) => bothSides((s) => rod(BRASS, [s * 0.885, 0.915, z], [s * 0.95, 0.9, z], 0.02))),
  // The ceiling round the milk glass.
  block(DARK_WALNUT, [1.96, 0.05, 0.2], [0, HIGH, -0.8]), block(DARK_WALNUT, [1.96, 0.05, 0.2], [0, HIGH, 0.8]),
  bothSides((s) => block(DARK_WALNUT, [0.25, 0.05, 1.4], [s * 0.85, HIGH, 0])),
  // The frame of the doorway, seen from inside.
  bothSides((s) => block(BRASS, [0.03, 2.2, 0.092], [s * 0.56, 0.012, -0.876])),
  block(BRASS, [1.15, 0.03, 0.092], [0, 2.195, -0.876]),
  // The dark slot the doors slide into, seen from outside beside an open door.
  // Only a face, and a little back from the edge, so that from inside nothing of it shows.
  bothSides((s) => ({ skin: [0.012, 2.212].map((y) => [-1, 1].map((k) => [s * 0.562 + k * 0.013, y, -0.9235])), color: '#2b2018' })),
  LINING,
]);

/** The front of a wall in small pieces: a big one loses its grain as soon as a corner of it is behind the eyes. */
const sheet = (style, wide, high, across, up) => ({ skin: Array.from({ length: up + 1 }, (_, j) => Array.from({ length: across + 1 }, (_, i) => [(i / across - 0.5) * wide, (j / up) * high, -0.025])), ...style });
// A side wall, 1.8 long. Its front is the inside.
const line = (x) => block(BRASS, [0.014, 1.82, 0.016], [x, 0.36, -0.028], { thin: true });
save('elevator-side', 'A side wall of the elevator: three walnut panels between thin lines of brass.', [1.8, 2.45, 0.05], [
  sheet(WALNUT, 1.8, 2.45, 9, 5), block(DARK_WALNUT, [1.8, 2.45, 0.04], [0, 0, 0.005]),
  block(BLACK, [1.8, 0.1, 0.012], [0, 0, -0.03]),
  [0.36, 2.18].map((y) => block(BRASS, [1.8, 0.014, 0.008], [0, y, -0.028], { thin: true })),
  [-0.42, 0.42].map(line),
]);
save('elevator-return', 'The wall beside the elevator doors, seen from inside.', [0.4, 2.45, 0.05], [
  sheet(WALNUT, 0.4, 2.45, 2, 5), block(DARK_WALNUT, [0.4, 2.45, 0.04], [0, 0, 0.005]),
  block(BLACK, [0.4, 0.1, 0.012], [0, 0, -0.03]),
  [0.36, 2.18].map((y) => block(BRASS, [0.4, 0.014, 0.008], [0, y, -0.028], { thin: true })),
]);
save('elevator-lintel', 'The wall over the elevator doors, seen from inside, with the dark glass of the floor display.', [1.1, 0.25, 0.05], [
  block(WALNUT, [1.1, 0.25, 0.05], [0, 0, 0]),
  block(BRASS, [0.24, 0.13, 0.012], [0, 0.065, -0.03]),
  block(GLASS, [0.216, 0.106, 0.012], [0, 0.077, -0.034]),
]);

// The lamp: milk glass between thin bars.
save('elevator-lamp', 'The ceiling lamp of the elevator: milk glass between thin bars of brass.', [1.46, 0.05, 1.4], [
  block({ color: '#ffefd2', glow: true }, [1.46, 0.02, 1.4], [0, 0.02, 0]),
  [-0.73, -0.36, 0.36, 0.73].map((x) => block(DEEP_BRASS, [0.018, 0.02, 1.4], [x, 0, 0], { thin: true })),
  [-0.7, -0.34, 0.34, 0.7].map((z) => block(DEEP_BRASS, [1.46, 0.02, 0.018], [0, 0, z], { thin: true })),
]);

save('elevator-doorway-lamp', 'A strip of milk glass over the elevator doors, outside, as wide as the doorway.', [1.06, 0.02, 0.1], [block({ color: '#ffefd2', glow: true }, [1.06, 0.018, 0.1], [0, 0, 0], { thin: true })]);

// The buttons, on a plate of brass. The front of the plate faces into the cab.
const BUTTONS = [0, 1, 2, 3, 4, 5].map((n) => 0.09 + n * 0.066);
save('elevator-buttons', 'The brass plate with the round buttons, one for each floor, and a small dark display over them.', [0.2, 0.68, 0.03], [
  block(BRASS, [0.2, 0.68, 0.012], [0, 0, 0.003]),
  bothSides((s) => block(DEEP_BRASS, [0.006, 0.65, 0.004], [s * 0.088, 0.015, -0.004])),
  block(GLASS, [0.14, 0.1, 0.008], [0, 0.545, -0.005]),
  BUTTONS.map((y) => ({ loft: [[0, 0.046, 0.046], [0.006, 0.046, 0.046]], round: 14, steps: 1, facets: true, at: [0, y, -0.002], turn: [-90, 0, 0], ...DEEP_BRASS })),
  BUTTONS.map((y) => ({ loft: [[0, 0.036, 0.036], [0.01, 0.034, 0.034]], round: 14, steps: 1, at: [0, y, -0.003], turn: [-90, 0, 0], color: '#e9dfc8', shine: 0.5 })),
]);
save('elevator-button-lit', 'A round button that is lit: laid over the top one.', [0.05, 0.05, 0.02], [
  { loft: [[0, 0.05, 0.05], [0.009, 0.05, 0.05]], round: 14, steps: 1, at: [0, 0.025, 0.005], turn: [-90, 0, 0], color: '#ffb43c', glow: true },
  { loft: [[0, 0.034, 0.034], [0.011, 0.03, 0.03]], round: 14, steps: 1, at: [0, 0.025, 0.004], turn: [-90, 0, 0], color: '#fff3c8', glow: true },
]);
save('elevator-digits', 'One number of the floor display: only the holder of its sign.', [0.02, 0.02, 0.002], [block(BLACK, [0.02, 0.02, 0.002], [0, 0, 0])]);

// The doors: rays of brass from the middle of where they meet.
const SUN = [0, 1.12]; // where the rays come from
const RING = [0.13, 0.17, 0.3, 0.325]; // the disc, its rim, and the ring round it
const FIELD = { low: 0.09, high: 2.11, in: 0.028, out: 0.545 };
const RAYS = 8; // on each door
const FACE = 0.023; // metres from the middle of a door to its front. Closer than 0.02, light from the other side gets through in places (engine/lighting.js)
const clip = (points, keep, cross) => points.flatMap((p, i) => { const q = points[(i + 1) % points.length]; return [...(keep(p) ? [p] : []), ...(keep(p) !== keep(q) ? [cross(p, q)] : [])]; });
const along = (p, q, k, value) => p.map((v, i) => v + ((q[i] - v) * (value - p[k])) / (q[k] - p[k]));
/** A flat shape, as pieces that show from the side they face: -1 is south. */
function plate(points, z, side, style) {
  const corners = [...points]; if (corners.length % 2) corners.push(corners.at(-1));
  return Array.from({ length: corners.length / 2 - 1 }, (_, i) => {
    const [a, b, c, d] = [corners[0], corners[2 * i + 1], corners[2 * i + 2], corners[2 * i + 3]].map(([x, y]) => [x, y, z]);
    return { skin: side < 0 ? [[b, a], [c, d]] : [[a, b], [d, c]], ...style };
  });
}
const polar = (angle, r) => [SUN[0] + Math.sin(angle) * r, SUN[1] + Math.cos(angle) * r];
const inField = (points) => [[0, FIELD.in, 1], [0, FIELD.out, -1], [1, FIELD.low, 1], [1, FIELD.high, -1]].reduce((shape, [k, value, s]) => clip(shape, (p) => (p[k] - value) * s >= 0, (p, q) => along(p, q, k, value)), points);
function face(side) {
  const z = side * FACE;
  const parts = [];
  const rays = (n, from, share, style, lift) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i + 0.5 - share / 2) / n, (i + 0.5 + share / 2) / n].map((s) => s * Math.PI);
      parts.push(plate(inField([polar(a, from), polar(a, 2), polar(b, 2), polar(b, from)]), z + side * lift, side, style));
    }
  };
  const arc = (from, to, style, lift) => {
    const N = 10;
    const row = (r) => Array.from({ length: N + 1 }, (_, i) => polar((i / N) * Math.PI, r)).map(([x, y]) => [Math.max(FIELD.in, x), y, z + side * lift]);
    parts.push({ skin: side < 0 ? [row(from), row(to)] : [row(to), row(from)], ...style });
  };
  rays(RAYS, RING[3], 0.62, PALE_BRASS, 0.001);
  rays(RAYS, RING[3], 0.16, DEEP_BRASS, 0.002);
  arc(RING[2], RING[3], DEEP_BRASS, 0.0015);
  arc(RING[1], RING[2], PALE_BRASS, 0.001);
  arc(RING[0], RING[1], DEEP_BRASS, 0.0015);
  arc(0, RING[0], PALE_BRASS, 0.001);
  // The border.
  const bar = (w, h, x, y) => block(DEEP_BRASS, [w, h, 0.003], [x, y, z + side * 0.0015]);
  parts.push(bar(FIELD.out - FIELD.in, 0.01, (FIELD.out + FIELD.in) / 2, FIELD.low - 0.01), bar(FIELD.out - FIELD.in, 0.01, (FIELD.out + FIELD.in) / 2, FIELD.high), bar(0.008, FIELD.high - FIELD.low, FIELD.in - 0.004, FIELD.low));
  return parts;
}
/** One door, x from 0 where they meet to LEAF; s is -1 for the west one. */
function door(s, sides) {
  const parts = [block(BRASS, [LEAF, TALL, 2 * FACE], [LEAF / 2, 0, 0]), sides.map(face)].flat(9);
  const moved = (p) => [s * p[0] - (s * LEAF) / 2, ...p.slice(1)];
  return parts.map((part) => {
    if (part.skin) { const skin = part.skin.map((row) => row.map(moved)); return { ...part, skin: s < 0 ? skin.map((row) => row.reverse()) : skin }; }
    return { ...part, at: moved(part.at) };
  });
}
save('elevator-door-left', 'The east one of the two elevator doors, with half a sun in lighter and darker brass, on both sides.', [LEAF, TALL, 0.052], door(1, [-1, 1]));
save('elevator-door-right', 'The west one of the two elevator doors.', [LEAF, TALL, 0.052], door(-1, [-1, 1]));

// Beside the doors, outside.
save('elevator-card-reader', 'A card reader on the wall: black glass in a frame of brass. It is on the wall behind it.', [0.1, 0.17, 0.03], [
  block(BRASS, [0.1, 0.17, 0.02], [0, 0, 0.005]),
  block(BLACK, [0.084, 0.154, 0.006], [0, 0.008, -0.006]),
  block({ color: '#6f6a60' }, [0.046, 0.03, 0.002], [0, 0.05, -0.009]),
  block({ color: '#3a3734' }, [0.046, 0.006, 0.002], [0, 0.066, -0.01]),
]);
for (const [name, color] of [['red', '#ff4a34'], ['green', '#5df07a']]) save(`elevator-reader-${name}`, `The ${name} light of the card reader.`, [0.05, 0.016, 0.006], [block({ color, glow: true }, [0.05, 0.016, 0.004], [0, 0, 0])]);

// Upstairs the doors stand in a grey wall: a stone surround with a dark metal edge, and a strip of light under its ledge.
const STONE = { color: '#a8a39c', shine: 0.05 }, BASE = { color: '#4c4a48' }, METAL = { color: '#3a332c', shine: 0.5 };
save('elevator-surround', 'The surround of the elevator doors upstairs: pale grey stone, an edge of dark metal and a ledge. Its back is on the wall.', [2.1, 2.9, 0.5], [
  bothSides((s) => [
    block(METAL, [0.07, 2.27, 0.09], [s * 0.585, 0, -0.045]),
    block(STONE, [0.24, 2.15, 0.12], [s * 0.74, 0.3, -0.06]),
    block(BASE, [0.27, 0.3, 0.14], [s * 0.735, 0, -0.07]),
  ]),
  block(METAL, [1.24, 0.07, 0.09], [0, 2.2, -0.045]),
  block(STONE, [1.24, 0.18, 0.12], [0, 2.27, -0.06]),
  block(METAL, [1.72, 0.03, 0.15], [0, 2.45, -0.075]),
  block(STONE, [1.84, 0.1, 0.22], [0, 2.48, -0.11]),
]);
save('elevator-surround-lamp', 'The strip of light under the ledge of that surround.', [1.3, 0.02, 0.04], [block({ color: '#ffefd2', glow: true }, [1.3, 0.02, 0.04], [0, 0, 0], { thin: true })]);
