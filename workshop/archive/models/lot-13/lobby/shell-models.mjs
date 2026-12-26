// Makes the models of the lobby's architecture: what stands out from the walls and hangs under the ceiling.
// The walls themselves, the floor and the lamps are in the room `lobby` of stage.json. Run: node shell-models.mjs
import { writeFileSync } from 'node:fs';
import { RAIL, SOFFIT, HIGH, NICHE, FIELD, SIDE, DESK, LIFTS } from './shell-measures.mjs';

const OUT = new URL('../../../../../scenarios/lot-13/models/', import.meta.url).pathname;
const { sin, cos, PI } = Math;
const range = (n) => Array.from({ length: n }, (_, i) => i);

// What everything is made of.
const PALE = { color: '#d4c7ae' }; // smooth travertine
const HONEY = { color: '#b5925e' }; // the inside of a niche
const PLASTER = { color: '#dfd4be' };
const BRASS = { color: '#c0903f', shine: 0.75, mirror: 0.25 };
const DARK = { color: '#2b2522', shine: 0.15 }; // black marble
const BRONZE = { color: '#6a4a2a', shine: 0.6, mirror: 0.12 };
const GREEN = { color: '#294537' };
const LIGHT = { color: '#ffe9c4', glow: true };

const [R] = [NICHE.width / 2];

const round = (v) => (Array.isArray(v) ? v.map(round) : typeof v === 'number' ? Number(v.toFixed(3)) : v);
const block = (x, y, z, w, h, d, style, more = {}) => ({ block: [w, h, d], at: [x, y, z], ...style, ...more });
/** A strip on a wall whose front is at z = 0 and looks south: from x to x, from y to y, standing out so far. `sunk` goes into the wall. */
const strip = (x1, x2, y1, y2, out, style, more, sunk = 0.02) => block((x1 + x2) / 2, y1, (sunk - out) / 2, x2 - x1, y2 - y1, out + sunk, style, more);
/** An arch of moulding in front of a wall, around half a circle, with straight sides down to `foot`. Its edges are square, or sloped by
 *  `slope` inside and out. Sloped ones show from the front as well, so they stay a line where a square one would break up into dashes. */
function arch(x, spring, inner, outer, out, foot, style, sunk = 0.02, slope = 0) {
  const turns = range(13).map((i) => PI - (i * PI) / 12);
  const line = (r, z) => [[x - r, foot, z], ...turns.map((a) => [x + r * cos(a), spring + r * sin(a), z]), [x + r, foot, z]];
  const lines = [line(inner, sunk), line(inner + slope, -out), line(outer - slope, -out), line(outer, 0.02)];
  return lines.slice(1).map((high, i) => ({ skin: [lines[i], high], facets: true, ...style }));
}
/** The hollow of a niche: half a pillar of air with half a dome on top, its floor, and a line of light on it. */
function niche(x) {
  const { spring, deep } = NICHE; const across = range(13).map((i) => PI - (i * PI) / 12);
  const row = (y, share) => across.map((a) => [x + R * cos(a) * share, y, deep * sin(a) * share]);
  const dome = range(7).map((i) => (i * PI) / 12);
  return [
    { name: 'niche', skin: [row(RAIL, 1), row(2.4, 1), row(spring, 1)], ...HONEY },
    { name: 'niche dome', skin: dome.map((t) => across.map((a) => [x + R * cos(a) * cos(t), spring + R * sin(t), deep * sin(a) * cos(t)])), ...HONEY },
    // It starts over the brass rail, or one looks out of the building between the two.
    { name: 'niche floor', skin: [across.map((a) => [x + R * cos(a), RAIL + 0.009, -0.03]), row(RAIL + 0.012, 1)], ...PALE },
    { name: 'light line', ...block(x, RAIL + 0.012, 0.09, 1.1, 0.035, 0.05, LIGHT) },
    ...arch(x, spring, R - 0.015, R + 0.13, 0.05, RAIL, PALE, 0.01, 0.035),
  ];
}
/** A flat pillar in front of a wall. Its sides slope, for the same reason as those of an arch, so they catch some light too. */
function shaft(x, half, y1, y2, out, slope = 0.06) {
  const lines = [[-half, 0.02], [slope - half, -out], [half - slope, -out], [half, 0.02]];
  return { skin: [y1, y2].map((y) => lines.map(([dx, z]) => [x + dx, y, z])), facets: true, ...PALE };
}
const pilaster = (x, wide = 0.62) => [
  strip(x - wide / 2 - 0.05, x + wide / 2 + 0.05, 0, 0.3, 0.17, DARK),
  shaft(x, wide / 2, 0.3, 5.3, 0.12),
  strip(x - wide / 2 - 0.03, x + wide / 2 + 0.03, 5.0, 5.09, 0.15, BRASS),
  strip(x - wide / 2, x + wide / 2, 5.3, 5.55, 0.12, PALE),
  { skin: [[[x - 0.055, 0.3, -0.125], [x + 0.055, 0.3, -0.125]], [[x - 0.055, 5.02, -0.125], [x + 0.055, 5.02, -0.125]]], ...BRASS }, // only a front
];
/** Skirting, the brass rail on the panelling and the cornice, between two places along a wall. */
const foot = (x1, x2) => [strip(x1, x2, 0, 0.14, 0.03, DARK), strip(x1, x2, RAIL - 0.035, RAIL + 0.008, 0.045, BRASS)];
// Hollowed out, without a step, because the undersides of thin steps would break up into dots from afar.
const cornice = (x1, x2) => [{ name: 'cornice', skin: [[5.4, 0.01], [5.44, 0.05], [5.52, 0.08], [5.61, 0.14], [5.68, 0.22], [5.72, 0.31], [SOFFIT + 0.01, 0.32]].map(([y, out]) => [[x1, y, -out], [x2, y, -out]]), ...PALE }];

const save = (name, about, size, parts) => {
  const show = (v) => JSON.stringify(v).replace(/([,:])(?=\S)/g, '$1 ');
  writeFileSync(`${OUT}${name}.json`, `{\n  "about": ${JSON.stringify(about)},\n  "size": ${show(size)},\n  "parts": [\n${parts.map((p) => `    ${show(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, k === 'skin' ? v.map((r) => r.map(round)) : round(v)])))}`).join(',\n')}\n  ]\n}\n`);
  console.log(name, parts.length, 'parts');
};
/** Between some gaps, along a wall from x1 to x2. */
const between = (x1, x2, gaps) => { const out = []; let x = x1; for (const [a, b] of gaps) { if (a > x) out.push([x, a]); x = b; } if (x < x2) out.push([x, x2]); return out; };

save('lobby-side-wall', 'What stands out from an east or west wall of the lobby: pilasters, four lit niches, a rail and a cornice. Its front looks south.', [13, 6.4, 1.2], [
  ...foot(-6.5, 6.5), ...cornice(-6.5, 6.5), ...SIDE.pilasters.flatMap((x) => pilaster(x)), ...SIDE.niches.flatMap(niche)]);

// The south wall is seen from inside, so along it x runs from east to west: its model is turned round, facing north.
const door = { half: 1.5, high: 3.1 };
save('lobby-south-wall', 'What stands out from the wall with the front door, seen from inside: the frame of the door with a blind fanlight, and four niches.', [18, 6.4, 1.2], [
  ...between(-9, 9, [[-1.9, 1.9]]).flatMap(([a, b]) => foot(a, b)), ...cornice(-9, 9),
  ...[-8.6, -5.35, -2.24, 2.24, 5.35, 8.6].flatMap((x) => pilaster(x, 0.56)), ...[-6.97, -3.8, 3.8, 6.97].flatMap(niche),
  // Black marble jambs with a brass edge, a lintel, and the fanlight on it.
  ...[-1, 1].flatMap((s) => { const [a, b] = [s * (door.half + 0.02), s * 1.9].sort((p, q) => p - q); const e = [s * (door.half + 0.005), s * (door.half + 0.045)].sort((p, q) => p - q);
    return [strip(a, b, 0, door.high, 0.1, DARK), strip(...e, 0, door.high + 0.04, 0.115, BRASS)]; }),
  strip(-1.9, 1.9, door.high + 0.02, 3.5, 0.1, DARK), strip(-1.545, 1.545, door.high + 0.005, door.high + 0.045, 0.115, BRASS), strip(-2, 2, 3.5, 3.6, 0.2, PALE), strip(-1.9, 1.9, 3.46, 3.5, 0.15, BRASS),
  ...arch(0, 3.6, 1.42, 1.62, 0.1, 3.6, PALE), ...arch(0, 3.6, 1.38, 1.42, 0.07, 3.6, BRASS),
  { name: 'fanlight', skin: [range(13).map((i) => [1.4 * cos(PI - (i * PI) / 12), 3.6, -0.015]), range(13).map((i) => [1.4 * cos(PI - (i * PI) / 12), 3.6 + 1.4 * sin((i * PI) / 12), -0.015])], ...GREEN },
  ...arch(0, 3.6, 0.5, 0.54, 0.05, 3.6, BRASS),
  ...[1, 2, 3, 4, 5].map((i) => { const a = (i * PI) / 6; return { tube: [[0.52 * cos(a), 3.6 + 0.52 * sin(a), -0.03, 0.045], [1.4 * cos(a), 3.6 + 1.4 * sin(a), -0.03, 0.045]], round: 4, steps: 1, thin: true, ...BRASS }; }),
]);

/** A brass frame around a panel on the wall, with a shelf of light over it that shines down the panel. */
const panel = (x1, x2, high) => [
  strip(x1 - 0.06, x1, 0, high, 0.06, BRASS), strip(x2, x2 + 0.06, 0, high, 0.06, BRASS),
  strip(x1 - 0.06, x2 + 0.06, high, high + 0.16, 0.32, PALE), strip(x1 - 0.06, x2 + 0.06, high - 0.07, high + 0.001, 0.33, BRASS), 
  strip(x1 + 0.12, x2 - 0.12, high - 0.15, high - 0.065, 0.16, LIGHT, {}, -0.08),
];
/** The brass around the doors of an elevator. Its inner edge slopes, and so does the underside of its cap: see `arch`. */
const lift = (x) => {
  const [half, high, wide, out, slope] = [0.55, 2.2, 0.14, 0.05, 0.035];
  const line = (more, z) => [[x - half - more, 0, z], [x - half - more, high + more, z], [x + half + more, high + more, z], [x + half + more, 0, z]];
  const lines = [line(0, 0.24), line(0, -0.007), line(slope, -out), line(wide, -out), line(wide, 0.02)];
  const [end, top] = [half + wide + 0.02, high + wide];
  return [
    ...lines.slice(1).map((outer, i) => ({ skin: [lines[i], outer], facets: true, ...BRASS })),
    { skin: [[top, 0.045], [top + 0.03, 0.09], [top + 0.06, 0.09], [top + 0.06, -0.02]].map(([y, z]) => [[x - end, y, -z], [x + end, y, -z]]), facets: true, ...BRONZE },
  ];
};
save('lobby-north-wall', 'What stands out from the wall with the elevators and the reception: their brass frames, shelves of light, pilasters and a niche.', [18, 6.4, 1.2], [
  ...between(-9, 9, [[LIFTS.from - 0.06, LIFTS.to + 0.06], [DESK.from - 0.06, DESK.to + 0.06]]).flatMap(([a, b]) => foot(a, b)), ...cornice(-9, 9),
  ...[-8.2, -1.35, 5.35, 8.6].flatMap((x) => pilaster(x, 0.56)), ...niche(6.97),
  ...panel(LIFTS.from, LIFTS.to, LIFTS.high), ...panel(DESK.from, DESK.to, DESK.high),
  strip(LIFTS.from, LIFTS.doors[0] - 0.69, 0, 0.14, 0.03, DARK), strip(LIFTS.doors[0] + 0.69, LIFTS.doors[1] - 0.69, 0, 0.14, 0.03, DARK), strip(LIFTS.doors[1] + 0.69, LIFTS.to, 0, 0.14, 0.03, DARK), strip(DESK.from, DESK.to, 0, 0.14, 0.03, DARK),
  ...LIFTS.doors.flatMap(lift),
  // Brass bars where the walnut meets the green marble behind the reception.
  ...[0.3, 3.7].map((x) => block(x, 0.14, -0.02, 0.05, DESK.high - 0.17, 0.05, BRASS, { thin: true })),
]);

// The ceiling, measured from its middle at [0, 0, 7.1] and from the floor.
const [w, s, e, n] = FIELD.map((v, i) => (i % 2 ? v - 7.1 : v)); const mid = (s + n) / 2;
const edge = (dz, y1, y2, inset, thick, style) => [
  block(0, y1, s - inset - thick / 2, e - w + 2 * inset + 2 * thick, y2 - y1, thick, style), block(0, y1, n + inset + thick / 2, e - w + 2 * inset + 2 * thick, y2 - y1, thick, style),
  block(w - inset - thick / 2, y1, mid, thick, y2 - y1, n - s + 2 * inset, style), block(e + inset + thick / 2, y1, mid, thick, y2 - y1, n - s + 2 * inset, style)];
const BEAM = 6.17; const beam = (x1, x2, z1, z2, low = BEAM, style = PLASTER) => block((x1 + x2) / 2, low, (z1 + z2) / 2, x2 - x1, HIGH - low + 0.01, z2 - z1, style);
const ring = (r, thick, y, style, flat = 1) => ({ tube: range(28).map((i) => [r * cos((i / 28) * 2 * PI), y, 6 - 7.1 + r * sin((i / 28) * 2 * PI), thick]), closed: true, round: 4, steps: 1, flat, ...style });
save('lobby-ceiling', 'The raised middle of the lobby ceiling: a lip with a line of light behind it, coffers on both sides, and brass rings over the hanging art.', [18, 6.6, 13], [
  ...edge(0, SOFFIT - 0.03, SOFFIT + 0.2, -0.14, 0.14, PLASTER), ...edge(0, SOFFIT - 0.045, SOFFIT - 0.005, -0.16, 0.03, BRASS),
  ...edge(0, SOFFIT + 0.21, SOFFIT + 0.33, 0, 0.06, LIGHT), ...edge(0, SOFFIT, HIGH + 0.02, 0.08, 0.05, PLASTER),
  ...[-1, 1].flatMap((side) => [[3.05, 3.4], [5.2, 5.45]].map(([a, b]) => { const [x1, x2] = [side * a, side * b].sort((p, q) => p - q); return beam(x1, x2, s, n); })),
  ...[-1, 1].flatMap((side) => [4.63 - 7.1, 7.37 - 7.1].map((z) => { const [x1, x2] = [side * 3.4, side * 7.2].sort((p, q) => p - q); return beam(x1, x2, z - 0.125, z + 0.125, BEAM + 0.01); })),
  ring(2.62, 0.2, HIGH, PLASTER, 0.7),
]);
save('lobby-ceiling-light', 'A panel of warm light in a brass frame, for a coffer.', [1.4, 0.08, 1.9], [
  block(0, 0.02, 0, 1.28, 0.06, 1.78, LIGHT), ...[-1, 1].flatMap((k) => [block(k * 0.67, 0, 0, 0.06, 0.08, 1.9, BRASS), block(0, 0, k * 0.92, 1.28, 0.08, 0.06, BRASS)])]);
save('lobby-downlight', 'A small round lamp set into a ceiling.', [0.24, 0.04, 0.24], [
  { loft: [[0.01, 0.24, 0.24], [0.04, 0.24, 0.24]], round: 12, steps: 1, ...BRASS }, { loft: [[0, 0.17, 0.17], [0.02, 0.17, 0.17]], round: 12, steps: 1, ...LIGHT }]);
