// The pieces the city outside Lot 13's windows is made of. Everything is a 3D
// model that paints its own light (glow), so no lamp has to reach it.
// Places are metres [east, up, north] from the middle of the windows, which look north. Up 0 is the museum's floor.
const r2 = (v) => Math.round(v * 100) / 100;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const [p, q] = [hex(a), hex(b)]; return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const dim = (a, k) => mix('#000000', a, k);

/** Gathers parts in one place and hands them over as a thing with a model that fits it. */
export class Block {
  constructor(name, snap = 0.5) { this.name = name; this.snap = snap; // the middle sits on a multiple of this, so that windows line up with the edges of the houses
    this.parts = []; this.low = [1e9, 1e9, 1e9]; this.high = [-1e9, -1e9, -1e9]; }
  see(p) { for (let k = 0; k < 3; k++) { this.low[k] = Math.min(this.low[k], p[k]); this.high[k] = Math.max(this.high[k], p[k]); } return p; }
  /** A flat piece: its lower left, lower right, upper right, upper left, as seen from its front. */
  quad(a, b, c, d, color, more = {}) { this.parts.push({ kind: 'skin', points: [[a, b], [d, c]].map((row) => row.map(this.see, this)), color, more }); return this; }
  skin(rows, color, more = {}) { this.parts.push({ kind: 'skin', points: rows.map((row) => row.map((p) => this.see(p))), color, more }); return this; }
  loft(at, slices, color, more = {}) { for (const [y, w, d] of slices) { this.see([at[0] - w / 2, at[1] + y, at[2] - d / 2]); this.see([at[0] + w / 2, at[1] + y, at[2] + d / 2]); } this.parts.push({ kind: 'loft', at, slices, color, more }); return this; }
  ball(at, size, color, more = {}) { this.see(at.map((v, k) => v - size[k] / 2)); this.see(at.map((v, k) => v + size[k] / 2)); this.parts.push({ kind: 'ball', at, size, color, more }); return this; }
  tube(points, thick, color, more = {}) { points.forEach((p) => this.see(p)); this.parts.push({ kind: 'tube', points, thick, color, more }); return this; }
  /** A house. windows: { size, joint, colors } makes its whole front a grid of them. */
  box([x0, x1], [y0, y1], [z0, z1], { front, left = dim(front, 0.72), right = dim(front, 0.72), roof = dim(front, 0.55), windows, sides = windows, eye = 1.6, hides = true }) {
    const stones = (w, gap) => (w ? { stones: { size: w.size, joint: w.joint, colors: w.colors, gap, rough: 0, uneven: 0, even: true } } : {});
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], front, stones(windows, front));
    // Nobody can see the far side of a house, or its roof from below, so those are left out.
    if (!hides || x0 > -9) this.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], left, stones(sides, left));
    if (!hides || x1 < 9) this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], right, stones(sides, right));
    if (!hides || y1 < eye + 0.5) this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], roof);
    return this;
  }
  /** at: where the middle of the windows is in the room, on the floor. turn: 0 looks north, 90 east, 180 south. */
  done([ox, oz], turn = 0) {
    const middle = (k) => Math.round((this.low[k] + this.high[k]) / 2 / this.snap) * this.snap;
    const base = [middle(0), this.low[1], middle(2)];
    const wide = (k) => r2(Math.max(0.05, 2 * Math.max(this.high[k] - base[k], base[k] - this.low[k])));
    const size = [wide(0), r2(this.high[1] - this.low[1]), wide(2)];
    const off = (p) => [r2(p[0] - base[0]), r2(p[1] - base[1]), r2(p[2] - base[2]), ...p.slice(3)];
    const parts = this.parts.map(({ kind, points, at, slices, size: s, thick, color, more }) => {
      if (kind === 'skin') return { skin: points.map((row) => row.map(off)), color, glow: true, ...more };
      if (kind === 'loft') return { loft: slices, at: off(at), color, glow: true, round: 8, steps: 1, ...more };
      if (kind === 'ball') return { ball: s, at: off(at), color, glow: true, round: 12, steps: 8, ...more };
      return { tube: points.map((p) => [...off(p), thick]), color, glow: true, round: 4, steps: 1, ...more };
    });
    const a = (turn * Math.PI) / 180; const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = [r2(ox + base[0] * c + base[2] * s), r2(base[1]), r2(oz - base[0] * s + base[2] * c)];
    const path = `models/city-${this.name.replaceAll(' ', '-')}.json`;
    return { path, model: { about: `The city outside: ${this.name}.`, size, parts }, thing: { label: 'City', shape: 'model', size, at, ...(turn && { facing: (360 - turn) % 360 }), color: '#141a34', model: path, covers: false, glow: true } };
  }
}

export const LIT = ['#ffd58c', '#ffc873', '#ffe3b0', '#f7b25c'];
/** Windows of a house, so many of ten lit. */
export const panes = (w, h, joint, dark, lit, extra = []) => ({ size: [w, h], joint, colors: [...Array.from({ length: Math.round(12 * (1 - lit)) }, (_, i) => (i % 3 ? dark : mix(dark, '#5a6aa0', 0.18))), ...Array.from({ length: Math.round(12 * lit) }, (_, i) => LIT[i % LIT.length]), ...extra] });

/** The night sky all the way round: warm haze over the roofs, up to deep blue. moon: [degrees round from the north, degrees up]. */
export function sky({ far = 1500, haze = '#7a5a63', stars = 72, moon, seed = 5, low = -4 } = {}) {
  const b = new Block('sky');
  const [from, to] = [-180, 180];
  const tones = [[low, haze], [1.5, mix(haze, '#5b4f73', 0.35)], [4, '#4f4a72'], [7, '#3b416e'], [11, '#2b3562'], [17, '#1f2a54'], [26, '#172146'], [40, '#101837'], [75, '#0b1029']];
  const tone = (d) => { const i = Math.max(1, tones.findIndex(([at]) => at >= d)); const [[a, p], [c, q]] = [tones[i - 1], tones[i]]; return mix(p, q, (d - a) / (c - a)); };
  const place = (yaw, up, r = far) => { const [a, e] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180]; return [r2(Math.sin(a) * Math.cos(e) * r), r2(1.6 + Math.sin(e) * r), r2(Math.cos(a) * Math.cos(e) * r)]; };
  const steps = []; for (let d = low; d < 75;) { const n = d + (d < 8 ? 0.6 : d < 20 ? 1.2 : d < 40 ? 3 : 9); steps.push([d, Math.min(75, n)]); d = n; }
  const N = 18; const yaws = Array.from({ length: N + 1 }, (_, i) => from + ((to - from) * i) / N);
  for (const [d, n] of steps) b.skin([yaws.map((y) => place(y, d)), yaws.map((y) => place(y, n))], tone((d + n) / 2));
  const r = rng(seed);
  for (let i = 0; i < stars; i++) { const [y, e] = [from + r() * (to - from), 7 + 40 * r() ** 1.3]; const s = far * (0.0044 + 0.0016 * r()); b.ball(place(y, e, far * 0.98), [s, s, s], mix('#5a6698', '#aab4e0', r()), { round: 4, steps: 2 }); }
  if (moon) { const s = far * 0.034; b.ball(place(moon[0], moon[1], far * 0.95), [s, s, s], '#f3ecd6', { round: 14, steps: 9 }); }
  return b;
}
