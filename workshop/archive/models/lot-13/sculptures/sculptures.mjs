// Lot 13's seven sculptures in the four-door room, as Cashus picked them on 24
// December 2026 from three versions of each. It writes them into the game:
//
//   node workshop/archive/models/lot-13/sculptures/sculptures.mjs
//
// Then put the sizes it prints on the things in stage.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { problemsWith, solidFrom } from '../../../../../engine/solids.js';
import { DARK, GOLD, LEAF, PI, TAU, abs, add, cos, cross, dice, floor, lerp, max, min, mix, model, placed, plate, rad, range, sheet, sin, sub, surface, turned, unit } from './lib.mjs';

const file = (name) => new URL(`../../../../../scenarios/lot-13/models/${name}.json`, import.meta.url);

/* ---------- 1. Twisted clay, mended in gold ---------- */
const TALL = 1.7;
const middle = (h) => { const t = (h / TALL) * TAU * 0.98 + 0.35; return [0.07 * sin(t) - 0.024, 0]; };
const wide = (h) => lerp(0.31, 0.205, h / TALL);
const twist = (h) => rad(lerp(0, 178, h / TALL));
/** A point on the slab: h metres up, a round it, `out` metres off its skin, `thin` its thickness as a share of its width. */
const onSlab = (h, a, out = 0, thin = 0.32) => {
  const w = wide(h); const [x, z] = [cos(a), sin(a)]; const n = unit([x * thin, 0, z]);
  const [u, s] = [x * w + n[0] * out, z * w * thin + n[2] * out]; const t = twist(h); const [cx, cz] = middle(h);
  return [cx + u * cos(t) - s * sin(t), h, cz + u * sin(t) + s * cos(t)];
};

function mendedClay() {
  const roll = dice(7); const parts = [];
  const body = { color: '#a4523a', shine: 0.2 };
  // Two breaks right round it, and breaks between them.
  const [low, high] = [(a) => 0.52 + 0.2 * sin(a + 0.6) + 0.05 * sin(3 * a), (a) => 1.16 + 0.16 * sin(a - 1.1) + 0.06 * sin(4 * a + 1)];
  const seam = (points, closed) => ({ name: 'seam', tube: points.map(([h, a]) => onSlab(h, a, 0.004).concat(0.04)), closed, round: 5, steps: 1, thin: true, ...LEAF });
  const ragged = (f) => range(26).map((i) => { const a = (i / 26) * TAU; return [f(a) + (i % 2 ? 1 : -1) * (0.012 + 0.03 * roll()), a]; });
  const [ringLow, ringHigh] = [ragged(low), ragged(high)];
  const at = (ring, a) => { const i = Math.round((a / TAU) * 26) % 26; return ring[i]; };
  const between = (p, q, n = 5) => range(n + 1).map((i) => { const t = i / n; const w = i && i < n ? (roll() - 0.5) * 0.3 : 0; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) + w]; });
  parts.push({ name: 'clay', skin: surface((u, v) => onSlab(v * TALL, u * TAU), 32, 26), ...body });
  parts.push({ name: 'top', skin: [range(33).map((i) => onSlab(TALL, (i / 32) * TAU)), range(33).map(() => [middle(TALL)[0], TALL + 0.01, 0])], ...body });
  parts.push(seam(ringLow, true), seam(ringHigh, true));
  // One broad side of the middle is a piece of another pot: pale, with a painted blue line pattern.
  for (const [a, b, own] of [[3.9, 5.55, true], [0.85, 2.3, false]]) {
    const [p, q] = [at(ringLow, a), at(ringLow, b)]; const [r, s] = [at(ringHigh, a), at(ringHigh, b)];
    const [left, right] = [between(p, r), between(q, s)];
    parts.push(seam(left), seam(right));
    if (!own) continue;
    const along1 = (list, t) => { const x = min(list.length - 1.0001, max(0, t * (list.length - 1))); const i = floor(x); return [lerp(list[i][0], list[i + 1][0], x - i), lerp(list[i][1], list[i + 1][1], x - i)]; };
    const cols = 14; const rows = 12;
    const bottom = (u) => { const a1 = lerp(p[1], q[1], u); return [low(a1), a1]; }; const upper = (u) => { const a1 = lerp(r[1], s[1], u); return [high(a1), a1]; };
    const spot = (u, v) => { const [l, m] = [along1(left, v), along1(right, v)]; const a1 = lerp(l[1], m[1], u); return [lerp(bottom(u)[0], upper(u)[0], v), a1]; };
    parts.push({ name: 'other pot', skin: surface((u, v) => { const [h, a1] = spot(u, v); return onSlab(h, a1, 0.007); }, cols, rows), color: '#d9cdb4', shine: 0.5 });
    for (const [i, v] of [0.2, 0.34, 0.66, 0.8].entries()) parts.push({ name: 'blue line', tube: range(17).map((k) => { const [h, a1] = spot(k / 16, v + (i % 3 ? 0.03 * sin(k * 1.55) : 0)); return onSlab(h, a1, 0.01).concat(0.024); }), round: 4, steps: 1, thin: true, color: '#2d4d8c' });
  }
  for (const [p, q] of [[at(ringHigh, 5.1), [TALL, 4.4]], [at(ringHigh, 1.4), [TALL, 1.9]], [at(ringLow, 4.7), [0, 5.2]], [at(ringLow, 1.9), [0, 1.2]], [at(ringLow, 3.4), [0, 3.1]]]) parts.push(seam(between(p, q)));
  return model('A slab of red clay, twisted half round, that broke and was mended with gold. One piece is from another pot.', parts);
}

/* ---------- 2. One golden ring, turning ---------- */
const FOOT = [{ name: 'foot', loft: [[0, 0.52, 0.52], [0.06, 0.5, 0.5], [0.09, 0.3, 0.3], [0.17, 0.12, 0.12]], round: 18, steps: 1, color: '#6d5226', shine: 0.5, mirror: 0.15 }];
const circleAt = (r, n, f = () => []) => range(n).map((i) => { const a = (i / n) * TAU; return [cos(a) * r, sin(a) * r, 0, ...f(a, i)]; });

function turningRing() {
  const parts = [...FOOT]; const N = 13;
  for (let j = 0; j < N; j++) {
    const t = j / (N - 1); const r = 0.76 * (1 - 0.68 * t); const thick = lerp(0.075, 0.034, t);
    parts.push({ name: 'ring', tube: circleAt(r, 12, () => [thick]), closed: true, round: 7, steps: 3, at: [0, 0.13 + r, 0], turn: [0, -80 + 172 * t, 0], color: mix('#7a4a22', '#f0c860', t ** 0.8), shine: 0.65, mirror: 0.3 });
  }
  return model('One golden ring, caught at thirteen moments as it turns, from dark bronze to bright gold.', parts);
}

/* ---------- 3. Blue column, coming apart ---------- */
const UNIT = 0.36;
const square = (r, y, turn = 0) => range(4).map((i) => { const a = rad(45 + 90 * i + turn); return [cos(a) * r, y, sin(a) * r]; });
const [IN, OUT] = [0.12, 0.25];
/** One block: a square that swells to the middle and back. Leave out faces by [side, half]. */
const block = (y, turn, style, { tall = UNIT, scale = 1, without = [], turnTop = turn } = {}) => range(4).flatMap((i) => [0, 1].flatMap((half) => {
  if (without.some(([s, h]) => s === i && h === half)) return [];
  const t = (h) => lerp(turn, turnTop, h); const row = (r, at) => { const q = square(r * scale, y + at * tall, t(at)); return [q[i], q[(i + 1) % 4]]; };
  return [{ name: 'block', skin: half ? [row(OUT, 0.5), row(IN, 1)] : [row(IN, 0), row(OUT, 0.5)], ...style }];
}));

function risingColumn() {
  const parts = []; let y = 0; const N = 8;
  parts.push({ name: 'rod', tube: [[0, 0.1, 0, 0.022], [0, 2.2, 0, 0.022]], round: 5, steps: 1, thin: true, ...GOLD });
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1); const scale = lerp(1, 0.26, t ** 0.9); const tall = UNIT * lerp(1, 0.42, t);
    parts.push(...block(y, i * i * 3.2, { color: mix(mix('#223b80', '#3f6cc4', min(1, t * 1.6)), '#bcd8f2', max(0, t - 0.35) / 0.65), shine: 0.4 }, { tall, scale }).map((p) => p));
    y += tall + 0.012 + 0.125 * t ** 1.1;
  }
  return model('Blue blocks that come away from each other as they rise, smaller and paler, up a thin golden rod.', parts);
}

/* ---------- 4. Pebbles in an impossible balance ---------- */
function impossibleStones() {
  const S = (ball, at, turn, color, shine = 0.3) => ({ name: 'stone', ball, at, turn, color, shine, round: 18, steps: 10 });
  const parts = [
    S([0.7, 0.3, 0.56], [0, 0.15, 0], [0, 10, 0], '#4b4a4d'),
    S([0.36, 0.6, 0.34], [0.03, 0.585, 0], [0, 0, -5], '#a5643f'),
  ];
  // A long flat slab, laid across the tip of the tall stone. Far more weight hangs on one end than on the other, or so it seems.
  const lean = 5; const top = [0.03, 0.93, 0];
  const at = (x, up) => add(turned([x, up, 0], [0, 0, lean]), top);
  parts.push({ name: 'slab', ball: [1.56, 0.13, 0.4], at: top, turn: [0, 0, lean], color: '#b9b2a2', shine: 0.25, round: 22, steps: 8 });
  parts.push(S([0.42, 0.36, 0.38], add(at(-0.52, 0.03), [0, 0.18, 0]), [0, 0, 8], '#34363c', 0.45));
  const pile = add(at(0.55, 0.03), [0, 0, 0]);
  [[0.24, 0.12, '#5d6a63', 0], [0.17, 0.1, '#a5643f', 0.02], [0.2, 0.08, '#d5ccb8', -0.01], [0.12, 0.09, '#4b4a4d', 0.01], [0.08, 0.07, '#c99a4a', 0]].reduce((y, [w, h, color, dx]) => { parts.push({ ...S([w, h, w * 0.9], [pile[0] + dx, y + h / 2, 0], [0, 0, dx * 200], color), round: 12, steps: 8 }); return y + h * 0.95; }, pile[1]);
  // In the middle a tall thin one on its point, and the ochre one on top of it.
  parts.push(S([0.18, 0.5, 0.17], [0.05, 1.23, 0], [0, 0, 6], '#5d6a63', 0.35), S([0.4, 0.09, 0.3], [0.03, 1.5, 0], [0, 0, -4], '#a5643f'), S([0.25, 0.22, 0.23], [0.0, 1.645, 0], [0, 0, 0], '#c99a4a', 0.4));
  return model('Stones in a balance that should not hold: a long slab on the tip of a standing stone, with a pile on each end.', parts);
}

/* ---------- 5. Three discs with holes ---------- */
const DISC = { sun: { R: 0.85, at: [-0.35, 0, 0.16], turn: [0, 8, 0] }, night: { R: 0.575, at: [0.5, 0, -0.12], turn: [0, -14, 0] }, moon: { R: 0.31, at: [-0.2, 0, -0.42], turn: [0, 10, 0] } };
const YELLOW = { color: '#d9a520', shine: 0.3 }; const BLACK = { color: '#2b2b30', shine: 0.4 }; const WHITE = { color: '#d8d4c8', shine: 0.3 }; const RED = { color: '#b23a22', shine: 0.3 };
const set = (D, parts, up = 0) => placed(parts, [D.at[0], D.R + up, D.at[2]], D.turn);

function cutOuts() {
  const { sun, night, moon } = DISC; const T = 0.08;
  const holes = { sun: [[-0.2, 0.3, 0.3], [0.38, -0.02, 0.2], [-0.42, -0.32, 0.16], [0.36, 0.48, 0.12], [0.02, -0.5, 0.12]], night: [[0.1, 0.12, 0.27], [-0.3, -0.18, 0.12], [0.2, -0.32, 0.1]], moon: [[0.04, 0.06, 0.13], [-0.13, -0.12, 0.05]] };
  const parts = [
    ...set(sun, plate(sun.R, holes.sun, T, { front: YELLOW, rim: YELLOW, inner: RED, round: 44 })),
    ...set(night, plate(night.R, holes.night, T, { front: BLACK, rim: BLACK, inner: { color: '#3f8f86', shine: 0.3 }, round: 36 })),
    ...set(moon, plate(moon.R, holes.moon, T, { front: WHITE, rim: WHITE, inner: RED, round: 28 })),
  ];
  // The rounds that were cut out have rolled a little way off. One was put back in another colour's hole.
  const out = (R, at, turn, front) => parts.push(...placed(plate(R, [], T * 0.95, { front, rim: front, round: 24 }), [at[0], at[1], at[2]], turn));
  out(0.285, [-0.98, 0.285, -0.4], [0, 40, 0], YELLOW); out(0.185, [0.22, 0.185, -0.72], [0, -24, 0], YELLOW); out(0.25, [1.0, 0.045, -0.52], [90, 0, 0], BLACK); out(0.115, [0.98, 0.2, -0.5], [0, 30, 0], WHITE);
  // The yellow sun's smallest hole holds the black disc's smallest round.
  parts.push(...set(sun, placed(plate(0.115, [], T * 1.3, { front: BLACK, round: 18 }), [0.36, 0.48, 0])));
  return model('Three steel discs with round holes, so each shows the others through it. The pieces cut out have rolled away.', parts);
}

/* ---------- 6. Bronze loop with a drop ---------- */
// The same line as the picture: a drop that crosses over itself and closes in a small eye at the top.
const LINE = [[0, 0.52, 0], [0.36, 0.63, 0.05], [0.53, 0.98, 0.08], [0.43, 1.42, 0.09], [0.17, 1.86, 0.08], [-0.03, 2.16, 0.05], [-0.13, 2.45, 0.02], [-0.09, 2.76, 0], [0, 2.88, 0], [0.1, 2.76, 0], [0.13, 2.45, -0.02], [0.03, 2.16, -0.05], [-0.17, 1.86, -0.08], [-0.43, 1.42, -0.09], [-0.53, 0.98, -0.08], [-0.36, 0.63, -0.05]];
const WIDE = [0.46, 0.43, 0.36, 0.28, 0.21, 0.16, 0.13, 0.12, 0.12, 0.12, 0.13, 0.16, 0.21, 0.28, 0.36, 0.43];
/** A smooth closed line through points, n steps between each two. */
const smooth = (points, n) => points.flatMap((_, i) => range(n).map((s) => { const t = s / n; const at = (k) => points[(i + k + points.length) % points.length]; const [a, b, c, d] = [at(-1), at(0), at(1), at(2)]; return b.map((__, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); }));
const POLISHED = { color: '#8e5c34', shine: 0.7, mirror: 0.35 };
const FULL = smooth(LINE.map((p, i) => [...p, WIDE[i]]), 5); // [x, y, z, thick]
/** Which way is towards the middle of the opening, and across the line, at each point. */
const frames = FULL.map((p, i) => { const N = FULL.length; const go = unit(sub(FULL[(i + 1) % N].slice(0, 3), FULL[(i + N - 1) % N].slice(0, 3))); const inward = unit(cross([0, 0, 1], go)); return { p: p.slice(0, 3), w: p[3], go, inward, side: unit(cross(go, inward)) }; });

function dropLoop() {
  const parts = []; const N = frames.length;
  // A dark dish of stone below, with rings going out from where a drop fell.
  parts.push({ name: 'stone base', loft: [[0, 1.12, 0.78], [0.02, 1.2, 0.84], [0.2, 1.24, 0.88], [0.24, 1.2, 0.84]], round: 32, steps: 1, color: '#3a3b3f', shine: 0.5 }, { name: 'pin', tube: [[0, 0.2, 0, 0.16], [0, 0.36, 0, 0.13]], round: 8, steps: 1, ...DARK });
  for (const r of [0.2, 0.32, 0.44, 0.55]) parts.push({ name: 'ripple', tube: range(30).map((i) => { const a = (i / 30) * TAU; return [cos(a) * r, 0.242, sin(a) * r * 0.7, 0.022]; }), closed: true, round: 5, steps: 1, color: '#8b8d92', shine: 0.7, mirror: 0.2 });
  // The loop itself in five ridges that run along it without an end.
  const R = 5;
  parts.push({ name: 'core', tube: frames.map(({ p, w }) => [...p, w * 0.72]), closed: true, round: 8, steps: 1, color: '#4c3019', shine: 0.3 });
  for (let k = 0; k < R; k++) { const a = (k / R) * TAU + 0.3; parts.push({ name: 'ridge', tube: frames.map(({ p, w, inward, side }, i) => { const b = a + (i / N) * TAU; return [...add(add(p, inward, cos(b) * w * 0.3), side, sin(b) * w * 0.3), w * 0.35]; }), closed: true, round: 6, steps: 1, ...POLISHED, color: ['#99643a', '#8e5c34', '#a06b3e', '#8a5830', '#966138'][k] }); }
  // The drop, on a thread from where the line crosses itself.
  parts.push({ name: 'thread', tube: [[0, 1.98, 0, 0.012], [0, 1.58, 0, 0.012]], round: 4, steps: 1, thin: true, ...GOLD });
  parts.push({ name: 'drop', loft: [[1.02, 0.01, 0.01], [1.035, 0.14, 0.14], [1.09, 0.25, 0.25], [1.17, 0.3, 0.3], [1.26, 0.26, 0.26], [1.38, 0.14, 0.14], [1.5, 0.05, 0.05], [1.6, 0.01, 0.01]], round: 16, steps: 2, color: '#e8bb55', shine: 0.8, mirror: 0.45 });
  return model('The bronze loop in endless ridges, with a golden drop hanging in it over a dark base with rings like water.', parts);
}

/* ---------- 7. Mobile of stained glass ---------- */
// The wires are the ones that hang there already.
const wires = (tier) => JSON.parse(readFileSync(file(`mobile-${tier}`))).parts.filter((part) => part.name === 'wire');
/** How wide a leaf is at a share of its length: `lobes` 0 for a plain one, more for the wavy edge of an oak leaf. */
const leafWide = (t, lobes) => sin(PI * min(1, max(0, t)) ** 0.72) ** 0.85 * (1 + (lobes ? 0.2 * cos(t * TAU * lobes) : 0));
const leafAt = (L, W, bend, lobes) => (u, t) => [u * W * leafWide(t, lobes), -0.06 * L - t * L, bend * L * (t * t - 0.25 * t) + 0.18 * abs(u) * W];

function stainedGlass() {
  const LEAD = { color: '#1c1b1e', shine: 0.3 };
  const pane = (L, W, colors) => {
    const at = leafAt(L, W, 0.1, 0); const cuts = [0, 0.24, 0.46, 0.7, 1]; const parts = [];
    const edge = (s) => range(11).map((i) => [...at(s, i / 10), 0.03]);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const lean = 0.09; const spot = (u, v) => { const t = lerp(cuts[j], cuts[j + 1], v); const lift = (j === 0 && v === 0) || (j === 3 && v === 1) ? 0 : 1; return at(u * s, min(1, t + (abs(u) - 0.5) * lean * lift)); };
        const rows = range(4).map((r) => { const row = range(4).map((c) => spot(c / 3, 1 - r / 3)); return s < 0 ? row.reverse() : row; });
        const color = colors[(j * 2 + (s > 0 ? 1 : 0)) % colors.length];
        parts.push(...sheet(rows, { name: 'pane', color, shine: 0.8, glow: false }));
        if (j) parts.push({ name: 'lead', tube: range(4).map((c) => [...spot(c / 3, 0), 0.024]), round: 4, steps: 1, thin: true, ...LEAD });
      }
      parts.push({ name: 'lead', tube: edge(s), round: 5, steps: 1, thin: true, ...LEAD });
    }
    parts.push({ name: 'lead', tube: range(6).map((i) => [...at(0, i / 5), 0.032]), round: 5, steps: 1, thin: true, ...LEAD }, { name: 'stem', tube: [[0, 0.01, 0, 0.024], [0, -0.06 * L, 0, 0.024]], round: 4, steps: 1, thin: true, ...LEAD });
    // A brass bead at the tip keeps the leaf steady.
    parts.push({ name: 'bead', ball: [0.05, 0.05, 0.05], at: add(at(0, 1), [0, -0.03, 0]), round: 8, steps: 6, ...GOLD });
    return parts;
  };
  const [cool, warm, both] = [['#3f8f86', '#2f64ad', '#8fc3d6', '#3f8f86', '#4a57a8', '#8fc3d6', '#2f64ad', '#3aa07a'], ['#d9902a', '#e7c14a', '#c8452a', '#d9902a', '#e7c14a', '#c8452a', '#8f2b4b', '#d9902a'], ['#8f2b4b', '#c8452a', '#d9902a', '#7a4aa0', '#e7c14a', '#8f2b4b', '#c8452a', '#d9902a']];
  return {
    top: model('The top of a mobile of leaves in blue and green stained glass.', [wires('top'), placed(pane(0.92, 0.24, cool), [1.2706, 1.2021, -0.1955], [0, 35, 0]), placed(pane(0.5, 0.15, warm), [0.4398, 1.2999, -0.0586], [0, -50, 0])]),
    middle: model('The middle of a mobile of leaves in golden stained glass.', [wires('middle'), placed(pane(0.7, 0.19, warm), [0.7819, 0.7819, 0.1955], [0, -25, 0])]),
    bottom: model('The lowest part of a mobile of leaves in red stained glass.', [wires('bottom'), placed(pane(0.42, 0.13, both), [-0.3421, 0.4398, -0.0977], [0, 20, 0]), placed(pane(0.48, 0.14, cool), [0.3909, 0.518, 0.0977], [0, 50, 0])]),
  };
}

/* ---------- Into the game ---------- */
/** The box a model needs, so that every part stays as large as it was written. */
function boxOf({ parts }) {
  const wrong = problemsWith({ parts });
  if (wrong.length) throw new Error(wrong.join('\n'));
  const { places } = solidFrom({ parts, size: [1, 1, 1] });
  const far = [0, 0, 0];
  places.forEach((v, i) => { far[i % 3] = max(far[i % 3], abs(v) * (i % 3 === 1 ? 1 : 2)); });
  return far.map((v) => Number((v + 0.002).toFixed(3)));
}

const mobile = stainedGlass();
const all = {
  'twisted-clay': mendedClay(), 'golden-rings': turningRing(), 'blue-column': risingColumn(), 'balanced-pebbles': impossibleStones(),
  'three-discs': cutOuts(), 'bronze-loop': dropLoop(), 'mobile-top': mobile.top, 'mobile-middle': mobile.middle, 'mobile-bottom': mobile.bottom,
};
for (const [name, { about, parts }] of Object.entries(all)) {
  const size = boxOf({ parts });
  writeFileSync(file(name), `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(size)},\n  "parts": [\n    ${parts.map((part) => JSON.stringify(part)).join(',\n    ')}\n  ]\n}\n`);
  console.log(name, JSON.stringify(size));
}
