// Small helpers for writing model parts as plain data.
export const { sin, cos, PI, hypot, sqrt, abs, min, max, floor, atan2 } = Math;
export const TAU = PI * 2;
export const rad = (d) => (d * PI) / 180;
export const deg = (r) => (r * 180) / PI;
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
/** Always the same row of random numbers. */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
/** Turns a point round east, then up, then north, as the game does. */
export const turned = ([x, y, z], turn = [0, 0, 0]) => {
  const [[sx, cx], [sy, cy], [sz, cz]] = turn.map((d) => [sin(rad(d)), cos(rad(d))]);
  [y, z] = [y * cx - z * sx, y * sx + z * cx];
  [x, z] = [x * cy + z * sy, z * cy - x * sy];
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  return [x, y, z];
};

// Materials.
export const GOLD = { color: '#d6a748', shine: 0.7, mirror: 0.35 };
export const LEAF = { color: '#e2b552', shine: 0.7, mirror: 0.3 }; // gold leaf in seams
export const DARK = { color: '#4a3524', shine: 0.5, mirror: 0.1 };

/** A grid of points from a function of two shares, 0 to 1: across (seen from outside, to the right) and up. */
export const surface = (fn, across, up) => range(up + 1).map((j) => range(across + 1).map((i) => fn(i / across, j / up)));
export const flip = (rows) => rows.map((r) => [...r].reverse());
/** The same sheet seen from both sides. */
export const sheet = (rows, style) => [{ skin: rows, ...style }, { skin: flip(rows), ...style }];

/** A flat plate with a round hole for each entry of `holes` ([x, y, r]), upright, round, standing at [0, radius]. */
export function plate(R, holes, T, { front, back = front, rim = front, inner = rim, round = 40 }) {
  const parts = [];
  const cells = holes.length ? holes : [[0, 0, 0]];
  cells.forEach(([hx, hy, hr], i) => {
    // How far one can go from the middle of this hole before the edge of the disc, or halfway to another hole.
    const lines = cells.flatMap(([ox, oy, or], j) => {
      if (j === i) return [];
      const [dx, dy] = [ox - hx, oy - hy]; const l = hypot(dx, dy); const at = (l * l + hr * hr - or * or) / (2 * l);
      return [{ n: [dx / l, dy / l], at }];
    });
    const reach = (a) => {
      const [cx, cy] = [cos(a), sin(a)]; const b = hx * cx + hy * cy;
      let far = -b + sqrt(max(0, b * b - (hx * hx + hy * hy - R * R)));
      for (const { n, at } of lines) { const c = n[0] * cx + n[1] * cy; if (c > 1e-6) far = min(far, at / c); }
      return far + 0.003;
    };
    const angles = range(round).map((k) => (k / round) * TAU);
    // The corners of the cell, where two borders meet, so that nothing is cut off.
    for (const { n, at } of lines) {
      const p = [hx + n[0] * at, hy + n[1] * at]; const d = [-n[1], n[0]]; const b = dot([...p, 0], [...d, 0]); const c = p[0] ** 2 + p[1] ** 2 - R * R;
      if (b * b - c > 0) for (const s of [-1, 1]) { const t = -b + s * sqrt(b * b - c); angles.push(atan2(p[1] + d[1] * t - hy, p[0] + d[0] * t - hx)); }
      for (const m of lines) if (m.n !== n) { const D = n[0] * m.n[1] - n[1] * m.n[0]; if (abs(D) > 1e-6) angles.push(atan2((n[0] * m.at - m.n[0] * at) / D, (at * m.n[1] - m.at * n[1]) / D)); }
    }
    const list = angles.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b).filter((a, k, all) => !k || a - all[k - 1] > 1e-5); list.push(list[0] + TAU);
    const at = (a, r, z) => [hx + cos(a) * r, hy + sin(a) * r, z];
    const inside = (z) => list.map((a) => at(a, hr, z)); const outside = (z) => list.map((a) => at(a, reach(a), z));
    parts.push({ skin: [outside(-T / 2), inside(-T / 2)].map((r) => [...r]), ...front }, { skin: [inside(T / 2), outside(T / 2)], ...back });
    if (hr) parts.push({ skin: [inside(-T / 2), inside(T / 2)], ...inner });
  });
  const edge = (z) => range(round * 1 + 1).map((k) => { const a = (k / round) * TAU; return [cos(a) * R, sin(a) * R, z]; });
  parts.push({ skin: [edge(T / 2), edge(-T / 2)], ...rim });
  return parts;
}
/** Everything in a list moved and turned together: only for parts without a turn of their own, or whose turn may be worked out by their points. */
export function placed(parts, at = [0, 0, 0], turn = [0, 0, 0]) {
  const go = (p) => add(turned(p, turn), at);
  return parts.map((part) => {
    const own = (p) => go(add(turned(p, part.turn), part.at ?? [0, 0, 0]));
    const { at: _, turn: __, ...rest } = part;
    if (part.skin) return { ...rest, skin: part.skin.map((r) => r.map(own)) };
    if (part.tube) return { ...rest, tube: part.tube.map(([x, y, z, ...more]) => [...own([x, y, z]), ...more]) };
    if (!part.turn) return { ...rest, at: go(part.at ?? [0, 0, 0]), turn };
    throw new Error('cannot place ' + JSON.stringify(part).slice(0, 80));
  });
}

const short = (v) => (typeof v === 'number' ? Number(v.toFixed(4)) : Array.isArray(v) ? v.map(short) : v);
/** A finished model: its parts in one list, with every number to a tenth of a millimetre. */
export function model(about, parts) {
  return { about, parts: parts.flat(9).filter(Boolean).map((part) => Object.fromEntries(Object.entries(part).map(([key, value]) => [key, short(value)]))) };
}
