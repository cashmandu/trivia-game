// What the mockups of house fronts are built with. A Front is a flat or wavy wall that faces somewhere: s goes from left to right as one
// looks at it, y up, and o out of the wall towards whoever looks. Openings are cut first, then wall() fills in what is left between them.
const r3 = (v) => Math.round(v * 1000) / 1000 || 0;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const text = (v) => `#${v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const [p, q] = [hex(a), hex(b)]; return text(p.map((v, i) => v + (q[i] - v) * t)); };
export const dim = (a, k) => text(hex(a).map((v) => v * k));

export class Model {
  constructor(name) { this.name = name; this.parts = []; this.low = [1e9, 1e9, 1e9]; this.high = [-1e9, -1e9, -1e9]; }
  see(p) { for (let k = 0; k < 3; k++) { this.low[k] = Math.min(this.low[k], p[k]); this.high[k] = Math.max(this.high[k], p[k]); } }
  skin(rows, style) { rows.flat().forEach((p) => this.see(p)); this.parts.push({ skin: rows, ...style }); return this; }
  quad(a, b, c, d, style) { return this.skin([[a, b], [d, c]], style); }
  loft(at, slices, style) { for (const [y, w, d, e = 0, n = 0] of slices) { this.see([at[0] + e - w / 2, at[1] + y, at[2] + n - d / 2]); this.see([at[0] + e + w / 2, at[1] + y, at[2] + n + d / 2]); } this.parts.push({ loft: slices, at, round: 8, steps: 1, ...style }); return this; }
  ball(at, size, style) { this.see(at.map((v, k) => v - size[k] / 2)); this.see(at.map((v, k) => v + size[k] / 2)); this.parts.push({ ball: size, at, round: 8, steps: 5, ...style }); return this; }
  rod(points, thick, style) { points.forEach((p) => this.see(p)); this.parts.push({ tube: points.map((p) => [...p, thick]), round: 4, steps: 1, thin: true, ...style }); return this; }
  /** The model file, and where it stands. */
  done(more = {}) {
    const base = [(this.low[0] + this.high[0]) / 2, this.low[1], (this.low[2] + this.high[2]) / 2].map((v, k) => (k === 1 ? r3(v) : Math.round(v * 2) / 2 || 0));
    const wide = (k) => r3(Math.max(0.05, 2 * Math.max(this.high[k] - base[k], base[k] - this.low[k])));
    const size = [wide(0), r3(Math.max(0.05, this.high[1] - this.low[1])), wide(2)];
    const off = (p) => [r3(p[0] - base[0]), r3(p[1] - base[1]), r3(p[2] - base[2]), ...p.slice(3)];
    const parts = this.parts.map((q) => (q.skin ? { ...q, skin: q.skin.map((row) => row.map(off)) } : q.tube ? { ...q, tube: q.tube.map(off) } : { ...q, at: off(q.at) }));
    return { file: `models/${this.name}.json`, model: { about: 'A mockup.', size, parts }, thing: { label: 'House', shape: 'model', size, at: base, color: '#c2a472', model: `models/${this.name}.json`, covers: false, ...more } };
  }
}

export const STONE = { color: '#c2a472' }, PALE = { color: '#d0b586' }, SHADE = { color: '#8f7449' }, IRON = { color: '#23201f', shine: 0.35 }, GLASS = { color: '#141b26', shine: 0.9, mirror: 0.55 }, WOOD = { color: '#4a2d1a', shine: 0.15 };
const EACH = 0.7; // metres between the points of a wall that waves

export class Front {
  /** origin: where s, y and o are 0. along: the way s goes, [east, north]. It looks out to the right of that way turned back: south for [1, 0]. */
  constructor(model, { origin = [0, 0, 0], along = [1, 0], wave = null } = {}) { this.m = model; this.origin = origin; this.a = along; this.n = [along[1], -along[0]]; this.wave = wave; this.holes = []; }
  p(s, y, o = 0) { const out = o + (this.wave ? this.wave(s, y) : 0); return [this.origin[0] + this.a[0] * s + this.n[0] * out, this.origin[1] + y, this.origin[2] + this.a[1] * s + this.n[1] * out]; }
  cuts(s0, s1) { if (!this.wave) return [s0, s1]; const n = Math.max(1, Math.ceil((s1 - s0) / EACH)); return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n); }
  levels(y0, y1) { if (!this.wave) return [y0, y1]; const n = Math.max(1, Math.ceil((y1 - y0) / 1.6)); return Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n); }
  plate(s0, s1, y0, y1, o, style) { const ss = this.cuts(s0, s1); this.m.skin(this.levels(y0, y1).map((y) => ss.map((s) => this.p(s, y, o))), style); return this; }
  /** Lies flat, seen from above, or from below with down. */
  flat(s0, s1, y, o0, o1, style, down = false) { const ss = this.cuts(s0, s1); const [near, far] = [ss.map((s) => this.p(s, y, o1)), ss.map((s) => this.p(s, y, o0))]; this.m.skin(down ? [far, near] : [near, far], style); return this; }
  /** Stands at right angles to the wall, seen from the left, or from the right. */
  cheek(s, y0, y1, o0, o1, style, right = false) { const [b, f] = [[o0, o1], [o1, o0]][right ? 1 : 0]; this.m.quad(this.p(s, y0, b), this.p(s, y0, f), this.p(s, y1, f), this.p(s, y1, b), style); return this; }
  box(s0, s1, y0, y1, o0, o1, style, { under = style, sides = style, top = style, ends = true } = {}) {
    this.plate(s0, s1, y0, y1, o1, style); if (top) this.flat(s0, s1, y1, o0, o1, top); if (under) this.flat(s0, s1, y0, o0, o1, under, true);
    if (ends) { this.cheek(s0, y0, y1, o0, o1, sides); this.cheek(s1, y0, y1, o0, o1, sides, true); } return this;
  }
  /** The upper edge of an opening, from left to right: flat, or an arch that rises from `spring`. */
  edge({ s, w, y, h, arch, spring = y + h - (arch === 'round' ? w / 2 : arch === 'flat' ? w * 0.16 : arch === 'pointed' ? w * 0.75 : h * 0.62) }) {
    const [a, b, top] = [s - w / 2, s + w / 2, y + h]; if (!arch) return [[a, top], [b, top]];
    const n = w > 2 ? 12 : 8; return Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; const c = arch === 'parabola' ? 1 - t * t : arch === 'pointed' ? Math.sqrt(Math.max(0, 1 - ((1 + Math.abs(t)) / 2) ** 2)) / Math.sqrt(0.75) : Math.sqrt(Math.max(0, 1 - t * t)); return [s + (t * w) / 2, spring + (top - spring) * c]; });
  }
  /** Cuts an opening and lines its sides, `deep` metres. */
  cut(hole, deep, style = SHADE) {
    const line = this.edge(hole); this.holes.push({ s0: hole.s - hole.w / 2, s1: hole.s + hole.w / 2, y0: hole.y, y1: hole.y + hole.h, line, arch: hole.arch });
    const [a, b] = [line[0], line.at(-1)]; this.cheek(a[0], hole.y, a[1], -deep, 0, style, true); this.cheek(b[0], hole.y, b[1], -deep, 0, style);
    this.m.skin([line.map(([s, y]) => this.p(s, y, -deep)), line.map(([s, y]) => this.p(s, y, 0))], style); this.flat(hole.s - hole.w / 2, hole.s + hole.w / 2, hole.y, -deep, 0, style); return line;
  }
  wall(s0, s1, y0, y1, style) {
    const holes = this.holes.filter((h) => h.s1 > s0 && h.s0 < s1 && h.y1 > y0 && h.y0 < y1); const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) { const [low, high] = [ys[i - 1], ys[i]]; if (high - low < 1e-4) continue; let from = s0;
      for (const h of holes.filter((q) => q.y0 < high - 1e-4 && q.y1 > low + 1e-4).sort((a, b) => a.s0 - b.s0)) { if (h.s0 > from + 1e-4) this.plate(from, h.s0, low, high, 0, style); from = Math.max(from, h.s1); }
      if (s1 > from + 1e-4) this.plate(from, s1, low, high, 0, style); }
    for (const h of holes) if (h.arch) this.m.skin([h.line.map(([s, y]) => this.p(s, y, 0)), h.line.map(([s]) => this.p(s, h.y1, 0))], style);
    return this;
  }
  /** A moulding round an opening. */
  surround(hole, wide, o, style, { sill = true, foot = hole.y } = {}) {
    const line = this.edge(hole); const [a, b] = [line[0], line.at(-1)]; const mid = [hole.s, a[1]];
    const inner = [[a[0], foot], ...line, [b[0], foot]]; const outer = inner.map(([s, y], i) => { if (i === 0) return [s - wide, y]; if (i === inner.length - 1) return [s + wide, y]; if (!hole.arch) return [s + (i === 1 ? -wide : wide), y + wide]; const [ds, dy] = [s - mid[0], y - mid[1]]; const far = Math.hypot(ds, dy) || 1; return [s + (ds / far) * wide, y + (dy / far) * wide]; });
    this.m.skin([inner.map(([s, y]) => this.p(s, y, o)), outer.map(([s, y]) => this.p(s, y, o))], style); this.m.skin([outer.map(([s, y]) => this.p(s, y, o)), outer.map(([s, y]) => this.p(s, y, 0))], style); this.m.skin([inner.map(([s, y]) => this.p(s, y, 0)), inner.map(([s, y]) => this.p(s, y, o))], SHADE);
    if (sill) this.box(hole.s - hole.w / 2 - wide - 0.08, hole.s + hole.w / 2 + wide + 0.08, hole.y - 0.14, hole.y, 0, o + 0.12, style, { under: SHADE }); return this;
  }
  /** What fills an opening, `deep` behind the wall: panes with bars, dark or in front of a lit room. */
  panes(hole, deep, { lit = null, bars = [2, 3], frame = WOOD, thick = 0.06, room = {}, glass = GLASS } = {}) {
    const line = this.edge(hole); const [a, b] = [hole.s - hole.w / 2, hole.s + hole.w / 2]; const top = hole.y + hole.h; const at = (s) => { const i = Math.max(1, line.findIndex(([q]) => q >= s - 1e-6)); const [[p, u], [q, v]] = [line[i - 1], line[i]]; return u + ((v - u) * (s - p)) / Math.max(1e-6, q - p); };
    if (!lit) this.m.skin([line.map(([s]) => this.p(s, hole.y, -deep)), line.map(([s, y]) => this.p(s, y, -deep))], glass); else this.room(hole, deep, lit, room);
    const o = -deep + 0.05; const bar = (s0, s1, y0, y1) => this.plate(s0, s1, y0, y1, o, frame);
    bar(a, a + thick, hole.y, line[0][1]); bar(b - thick, b, hole.y, line.at(-1)[1]); bar(a, b, hole.y, hole.y + thick * 1.3);
    this.m.skin([line.map(([s, y]) => this.p(s + (hole.s - s) * 0.09, y - thick, o)), line.map(([s, y]) => this.p(s, y, o))], frame);
    for (let i = 1; i < bars[0]; i++) { const s = a + ((b - a) * i) / bars[0]; bar(s - thick / 2, s + thick / 2, hole.y, at(s)); }
    for (let i = 1; i < bars[1]; i++) { const y = hole.y + ((top - hole.y) * i) / bars[1]; if (y < line[0][1] + 1e-6 || !hole.arch) bar(a, b, y - thick / 2, y + thick / 2); }
    return this;
  }
  /** A room behind a window, bright near its lamp: walls, ceiling and floor that carry their own light. `lit` is the colour of its walls. */
  room({ s, w, y, h }, deep, lit, { depth = 2.6, wide = 0.7, floor = y - 0.1, tall = y + h + 0.35, lamp = [0, 0.75], paint = '#ffe2a4', dark = 0.62, back = null } = {}) {
    const [a, b] = [s - w / 2 - wide, s + w / 2 + wide]; const [near, far] = [-deep - 0.01, -deep - depth]; const L = [s + lamp[0], floor + (tall - floor) * lamp[1], far * 0.6 + near * 0.4];
    const shine = (x, yy, o) => { const d = Math.hypot(x - L[0], yy - L[1], o - L[2]); return dark + (1.12 - dark) / (1 + (d / 1.35) ** 2); }; const paintAt = (c, k) => ({ color: mix(dim(c, Math.min(1, k)), paint, Math.max(0, k - 0.9) * 0.6), glow: true });
    const n = Math.max(3, Math.ceil((b - a) / 0.8)), rows = Math.max(3, Math.ceil((tall - floor) / 0.8));
    for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { const [s0, s1, y0, y1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, floor + ((tall - floor) * k) / rows, floor + ((tall - floor) * (k + 1)) / rows]; this.m.quad(this.p(s0, y0, far), this.p(s1, y0, far), this.p(s1, y1, far), this.p(s0, y1, far), paintAt(lit, shine((s0 + s1) / 2, (y0 + y1) / 2, far))); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const [s0, s1, o0, o1] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, far + ((near - far) * k) / 2, far + ((near - far) * (k + 1)) / 2]; const c = [(s0 + s1) / 2, (o0 + o1) / 2];
      this.m.quad(this.p(s0, tall, o0), this.p(s1, tall, o0), this.p(s1, tall, o1), this.p(s0, tall, o1), paintAt(mix(lit, '#ffdc93', 0.45), shine(c[0], tall, c[1]))); this.m.quad(this.p(s0, floor, o1), this.p(s1, floor, o1), this.p(s1, floor, o0), this.p(s0, floor, o0), paintAt('#7a4f30', shine(c[0], floor, c[1]))); }
    for (let k = 0; k < rows; k++) for (let j = 0; j < 2; j++) { const [y0, y1, o0, o1] = [floor + ((tall - floor) * k) / rows, floor + ((tall - floor) * (k + 1)) / rows, far + ((near - far) * j) / 2, far + ((near - far) * (j + 1)) / 2];
      const l = paintAt(dim(lit, 0.9), shine(a, (y0 + y1) / 2, (o0 + o1) / 2)), q = paintAt(dim(lit, 0.9), shine(b, (y0 + y1) / 2, (o0 + o1) / 2)); this.m.quad(this.p(a, y0, o1), this.p(a, y0, o0), this.p(a, y1, o0), this.p(a, y1, o1), l); this.m.quad(this.p(b, y0, o0), this.p(b, y0, o1), this.p(b, y1, o1), this.p(b, y1, o0), q); }
    if (back) back({ a, b, floor, tall, near, far, L, shine, paintAt }); return this;
  }
  /** A stone balustrade. */
  rail(s0, s1, y, o, high = 0.85, { style = PALE, each = 0.32, fat = 0.13 } = {}) {
    this.box(s0, s1, y, y + 0.1, o - 0.2, o, style, { under: SHADE }); this.box(s0, s1, y + high - 0.12, y + high, o - 0.22, o + 0.03, style, { under: SHADE }); const n = Math.max(1, Math.round((s1 - s0) / each));
    for (let i = 0; i < n; i++) { const [x, yy, z] = this.p(s0 + ((i + 0.5) * (s1 - s0)) / n, y + 0.1, o - 0.1); const t = high - 0.22; this.m.loft([x, yy, z], [[0, fat * 0.55, fat * 0.55], [t * 0.35, fat, fat], [t * 0.75, fat * 0.45, fat * 0.45], [t, fat * 0.75, fat * 0.75]], { ...style, round: 5 }); } return this;
  }
  /** A balcony with an iron railing: straight, or with a belly. */
  balcony(s, w, y, deep, { high = 0.95, belly = 0, slab = STONE, iron = IRON, each = 0.2, brackets = true, thick = 0.022, bow = 0 } = {}) {
    const [a, b] = [s - w / 2, s + w / 2]; const n = bow ? 8 : 1; const out = (t) => deep + bow * (1 - (2 * t - 1) ** 2); const pts = Array.from({ length: n + 1 }, (_, i) => [a + (w * i) / n, out(i / n)]);
    this.m.skin([pts.map(([q]) => this.p(q, y - 0.14, 0)), pts.map(([q, o]) => this.p(q, y - 0.14, o))], SHADE); this.m.skin([pts.map(([q, o]) => this.p(q, y - 0.14, o)), pts.map(([q, o]) => this.p(q, y, o + 0.04))], slab); this.m.skin([pts.map(([q, o]) => this.p(q, y, o + 0.04)), pts.map(([q]) => this.p(q, y, 0))], slab); this.cheek(a, y - 0.14, y, 0, deep, slab); this.cheek(b, y - 0.14, y, 0, deep, slab, true);
    if (brackets) for (const q of w > 2.4 ? [a + 0.25, s, b - 0.25] : [a + 0.2, b - 0.2]) { const [x, yy, z] = this.p(q, y - 0.62, 0); this.m.loft([x, yy, z], [[0, 0.1, 0.1], [0.26, 0.2, deep * 0.8], [0.48, 0.22, deep * 1.5]], { ...slab, round: 4, turn: [0, 0, 0] }); }
    const line = [[a, 0.05], ...pts.map(([q, o]) => [q, o - 0.03]), [b, 0.05]]; const rails = belly ? [0.05, high] : [0.06, high - 0.12, high];
    for (const up of rails) this.m.rod(line.map(([q, o]) => this.p(q, y + up, o)), up === high ? 0.045 : 0.028, iron);
    const at = (d) => { let left = d; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (left <= l) { const t = left / l; return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; } left -= l; } return line.at(-1); };
    const long = line.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - line[i][0], q[1] - line[i][1]), 0); const count = Math.round(long / each);
    for (let i = 0; i <= count; i++) { const [q, o] = at((long * i) / count); const pushed = (k) => (o > 0.1 ? o + belly * k : o); this.m.rod(belly ? [this.p(q, y + 0.05, o), this.p(q, y + high * 0.3, pushed(1)), this.p(q, y + high * 0.65, pushed(0.35)), this.p(q, y + high, o)] : [this.p(q, y + 0.05, o), this.p(q, y + high, o)], thick, iron); }
    return this;
  }
  shutters({ s, w, y, h }, style = { color: '#3f5a45' }, wide = w * 0.5) { for (const side of [-1, 1]) { const c = s + side * (w / 2 + wide / 2 + 0.05); this.box(c - wide / 2, c + wide / 2, y, y + h, 0.02, 0.07, { ...style, stones: { size: [9, 0.13], joint: 0.035, rough: 0, uneven: 0, even: true, colors: [style.color], gap: dim(style.color, 0.62) } }, { under: null, top: style, sides: style }); } return this; }
  /** Leaves in a box on a ledge or a railing. */
  plants(s0, s1, y, o, { r, high = 0.4, leaf = ['#3f6b3a', '#4f7f45', '#2f5530', '#5f8f4c'], bloom = null, hang = 0 } = {}) {
    const n = Math.max(2, Math.round((s1 - s0) / 0.3)); for (let i = 0; i < n; i++) { const s = s0 + ((i + 0.5) * (s1 - s0)) / n; const k = 0.75 + 0.5 * r(); this.m.ball(this.p(s, y + high * 0.42 * k - hang * r(), o), [0.42 * k, (high + hang) * k, 0.36 * k], { color: leaf[0], speckle: bloom ? [...leaf, ...leaf, bloom] : leaf, grain: 0.07, round: 6, steps: 4 }); } return this;
  }
  /** Teeth or brackets under a ledge. */
  teeth(s0, s1, y0, y1, o, each, wide, deep, style = PALE) { const n = Math.round((s1 - s0) / each); for (let i = 0; i < n; i++) { const c = s0 + ((i + 0.5) * (s1 - s0)) / n; this.box(c - wide / 2, c + wide / 2, y0, y1, o - deep, o, style, { top: null, under: SHADE }); } return this; }
}
export const masonry = (colors, gap, size = [0.95, 0.47], more = {}) => ({ color: colors[0], stones: { size, joint: 0.02, colors, gap, rough: 0.18, uneven: 0.2, ...more } });
