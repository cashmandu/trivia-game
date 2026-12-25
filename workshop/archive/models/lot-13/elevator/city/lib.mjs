// What the ride's models are built with. Everything outside the glass carries its own light: the colours below are already lit.
// Places are metres [east, up, north] in the room `elevator`. Up 0 is the floor upstairs, so the museum's lowest floor is at GROUND.
export const GROUND = -11;
export const STREET = -12.2; // the lane is a little lower than the museum's floor, so the houses across it are soon below her
export const EYE = [0, 1.6, 0.22]; // where Carter stands. The city passes her, so seen from the city she goes from GROUND + 1.6 up to 1.6
const r3 = (v) => Math.round(v * 1000) / 1000 || 0;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const text = (v) => `#${v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const [p, q] = [hex(a), hex(b)]; return text(p.map((v, i) => v + (q[i] - v) * t)); };
export const dim = (a, k) => text(hex(a).map((v) => v * k));
export const times = (a, light) => text(hex(a).map((v, i) => v * light[i]));

/** Gathers parts in one place and hands them over as a model file and the thing that shows it. */
export class Block {
  constructor(name) { this.name = name; this.parts = []; this.low = [1e9, 1e9, 1e9]; this.high = [-1e9, -1e9, -1e9]; }
  see(p) { for (let k = 0; k < 3; k++) { this.low[k] = Math.min(this.low[k], p[k]); this.high[k] = Math.max(this.high[k], p[k]); } }
  /** A flat piece: its lower left, lower right, upper right, upper left, as seen from its front. */
  quad(a, b, c, d, color, more) { return this.skin([[a, b], [d, c]], color, more); }
  skin(rows, color, more = {}) { rows.flat().forEach((p) => this.see(p)); this.parts.push({ skin: rows, color, ...more }); return this; }
  loft(at, slices, color, more = {}) { for (const [y, w, d] of slices) { this.see([at[0] - w / 2, at[1] + y, at[2] - d / 2]); this.see([at[0] + w / 2, at[1] + y, at[2] + d / 2]); } this.parts.push({ loft: slices, at, color, round: 6, steps: 1, ...more }); return this; }
  ball(at, size, color, more = {}) { this.see(at.map((v, k) => v - size[k] / 2)); this.see(at.map((v, k) => v + size[k] / 2)); this.parts.push({ ball: size, at, color, round: 6, steps: 4, ...more }); return this; }
  /** Straight pieces of the same thickness: rails, rods, masts. */
  rod(points, thick, color) { points.forEach((p) => this.see(p)); this.parts.push({ tube: points.map((p) => [...p, thick]), color, round: 4, steps: 1, thin: true }); return this; }
  done({ still = false, label = 'City' } = {}) {
    const base = [(this.low[0] + this.high[0]) / 2, this.low[1], (this.low[2] + this.high[2]) / 2].map((v) => Math.round(v * 2) / 2 || 0); // so that windows drawn as stones line up with the houses
    base[1] = r3(this.low[1]);
    const wide = (k) => r3(Math.max(0.05, 2 * Math.max(this.high[k] - base[k], base[k] - this.low[k])));
    const size = [wide(0), r3(Math.max(0.05, this.high[1] - this.low[1])), wide(2)];
    const off = (p) => [r3(p[0] - base[0]), r3(p[1] - base[1]), r3(p[2] - base[2]), ...p.slice(3)];
    const parts = this.parts.map((part) => (part.skin ? { ...part, skin: part.skin.map((row) => row.map(off)) } : part.tube ? { ...part, tube: part.tube.map(off) } : { ...part, at: off(part.at) }));
    const model = `models/${this.name}.json`;
    return { file: model, model: { about: `Outside the elevator: ${this.name.replace(/^elevator-/, '').replaceAll('-', ' ')}. Carries its own light.`, size, parts },
      thing: { label, shape: 'model', size, ...(still ? {} : { on: 'city' }), at: base.map(r3), color: '#141a34', model, glow: true, covers: false } };
  }
}

export const LIT = ['#ffd58c', '#ffc873', '#ffe3b0', '#f7b25c'];
/** Windows of houses far away: a whole front as one grid of them, so many of ten lit. The game blends what is smaller than a pixel. */
export const panes = (w, h, joint, dark, lit) => ({ size: [w, h], joint, rough: 0, uneven: 0, even: true, colors: [...Array.from({ length: Math.round(12 * (1 - lit)) }, (_, i) => (i % 3 ? dark : mix(dark, '#5a6aa0', 0.18))), ...Array.from({ length: Math.round(12 * lit) }, (_, i) => LIT[i % LIT.length])] });
