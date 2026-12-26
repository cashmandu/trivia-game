// Helpers for writing a model out of smooth surfaces. Places are metres: x to the driver's side (left), y up, z to the back.

export const r3 = (value) => Math.round(value * 1000) / 1000 + 0;
export const mix = (a, b, t) => a + (b - a) * t;
export const span = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
export const rad = (degrees) => (degrees * Math.PI) / 180;
export const [LEFT, RIGHT, UP, DOWN, AHEAD, BEHIND] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1]];

/** A smooth line through [at, value] points that never overshoots. */
export function curve(points) {
  const x = points.map(([at]) => at);
  const y = points.map(([, value]) => value);
  const h = x.slice(1).map((v, i) => v - x[i]);
  const d = h.map((v, i) => (y[i + 1] - y[i]) / v);
  const m = x.map((_, i) => {
    if (i === 0) return d[0];
    if (i === x.length - 1) return d[i - 1];
    if (d[i - 1] * d[i] <= 0) return 0;
    const [a, b] = [2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]];
    return (a + b) / (a / d[i - 1] + b / d[i]);
  });
  return (at) => {
    const v = Math.min(Math.max(at, x[0]), x[x.length - 1]);
    let i = 0;
    while (i < h.length - 1 && v >= x[i + 1]) i++;
    const t = (v - x[i]) / h[i];
    return (1 + 2 * t) * (1 - t) ** 2 * y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1];
  };
}

const less = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const flip = (rows) => rows.map((row) => [...row].reverse());
/** The same on the passenger's side. */
export const across = (rows) => rows.map((row) => row.map(([x, y, z]) => [-x, y, z]).reverse());

/** The same surface, turned so that it shows from the side that `way` points to. */
export function to(way, rows) {
  let total = 0;
  for (let j = 0; j + 1 < rows.length; j++) {
    for (let i = 0; i + 1 < rows[j].length; i++) {
      const [p, q, r, t] = [rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]];
      total += cross(less(t, p), less(q, r)).reduce((sum, v, k) => sum + v * way[k], 0);
    }
  }
  return total > 0 ? rows : flip(rows);
}

/** Collects the parts of one model. */
export class Model {
  parts = [];
  add(name, part) {
    this.parts.push({ name, ...part });
  }
  skin(name, way, rows, style) {
    this.add(name, { skin: way ? to(way, rows) : rows, ...style });
  }
}

const KINDS = ['skin', 'tube', 'loft', 'ball', 'block'];
/** Round everything to a millimetre, and move it if asked. */
export function tidy(parts, [dx, dy, dz] = [0, 0, 0]) {
  const move = ([x, y, z]) => [r3(x + dx), r3(y + dy), r3(z + dz)];
  return parts.map((part) => {
    const p = structuredClone(part);
    if (p.skin) p.skin = p.skin.map((row) => row.map(move));
    if (p.tube) p.tube = p.tube.map((q) => [...move(q), ...q.slice(3).map(r3)]);
    if (p.loft) p.loft = p.loft.map((q) => q.map(r3));
    if (p.ball) p.ball = p.ball.map(r3);
    if (p.block) p.block = p.block.map(r3);
    if (p.loft || p.ball || p.block) p.at = move(p.at ?? [0, 0, 0]);
    if (!KINDS.some((kind) => p[kind])) throw new Error(`${p.name} has no shape`);
    return p;
  });
}

export function text({ about, size, parts }) {
  return `{\n  "about": ${JSON.stringify(about)},\n${size ? `  "size": ${JSON.stringify(size)},\n` : ''}  "parts": [\n${parts.map((part) => `    ${JSON.stringify(part)}`).join(',\n')}\n  ]\n}\n`;
}
