// The view from a hill: roofs right below, the city beyond, its landmarks and the hills behind.
import { Block, dim, mix, panes, rng } from './pieces.mjs';
const GROUND = -11;
/** One belt of houses between two distances, on a grid. */
export function belt(name, { near, far, cell, tall, tone, haze, lit, win, seed, wide = 1.25, keep = () => true, cap = () => Infinity, tiles = 0, left = 1, right = 1 }) {
  const b = new Block(name, win[0]); const r = rng(seed); const [w, d] = cell;
  for (let z = near; z < far; z += d) {
    const share = (z - near) / Math.max(1, far - near);
    for (let x = -Math.ceil((z * wide * left + 30) / w) * w; x < z * wide * right + 30; x += w) {
      const gone = r(); const h = Math.min(cap(x + w / 2, z), tall[0] + (tall[1] - tall[0]) * r() ** 1.6); const paint = tone[Math.floor(r() * tone.length)]; const inset = Math.round(r() * 2) * win[0]; const deep = Math.round((d * (0.55 + 0.25 * r())) / win[0]) * win[0]; const l = r(); const extra = r();
      if (gone < 0.08 || !keep(x, z)) continue;
      const front = mix(paint, haze, 0.15 + share * 0.3); const y1 = GROUND + Math.round(h / win[1]) * win[1];
      const glass = panes(win[0], win[1], win[2], mix(dim(front, 0.5), '#1a2146', 0.5), Math.min(0.9, lit * (0.6 + 0.8 * l)));
      b.box([x + inset, x + w - win[0] * (r() < 0.5 ? 0 : 1)], [GROUND, y1], [z, z + deep], { front, windows: glass, roof: mix(dim(front, 0.5), haze, 0.15) });
      const [m0, m1] = [x + inset, x + w];
      if (extra < tiles) { // a tiled roof
        const top = y1 + 1.6 + 1.2 * l; const mid = z + deep / 2; const clay = mix(['#7a4a3c', '#6d4238', '#875443'][Math.floor(l * 3)], haze, 0.2 + share * 0.2);
        b.quad([m0 - 0.4, y1 - 0.1, z - 0.5], [m1 + 0.4, y1 - 0.1, z - 0.5], [m1 - 0.6, top, mid], [m0 + 0.6, top, mid], clay);
      } else if (extra < tiles + 0.3) { const c = m0 + (m1 - m0) * (0.25 + 0.4 * l); b.box([c, c + w * 0.22], [y1, y1 + 2.6], [z + deep * 0.3, z + deep * 0.6], { front: dim(front, 0.85) }); }
      else if (extra > 0.86) b.tube([[m0 + 2, y1, z + 2], [m0 + 2, y1 + 5, z + 2]], 0.22, dim(front, 0.6), { thin: true });
      else if (extra > 0.74) { // a roof terrace with a string of lamps
        const n = 5; for (let i = 0; i < n; i++) b.ball([m0 + 1 + ((m1 - m0 - 2) * i) / (n - 1), y1 + 2.1 - Math.sin((i / (n - 1)) * Math.PI) * 0.5, z + 0.6], [0.5, 0.5, 0.5], '#ffe2a6', { round: 4, steps: 2 });
      }
    }
  }
  const reach = far * wide + 60; b.quad([-reach * left, GROUND, near - 14], [reach * right, GROUND, near - 14], [reach * right, GROUND, far + 30], [-reach * left, GROUND, far + 30], mix('#2a2238', haze, 0.25)); // streets
  return b;
}
/** The unfinished basilica: rows of tall, slim, honeycombed towers, lit from below. */
export function basilica([x, z], k = 1, haze = '#5b4f73', G = GROUND) {
  const b = new Block('basilica');
  const stone = (t) => mix(mix('#ffcf85', '#b5794a', t), haze, 0.1 + 0.32 * t);
  const tower = (dx, dz, h, w, cap = '#f4d9a0') => {
    const at = [x + dx * k, G, z + dz * k]; const cut = [0, 0.22, 0.42, 0.6, 0.76, 0.9, 1]; const wide = [1, 0.98, 0.92, 0.8, 0.6, 0.32, 0.08].map((v) => v * w * k);
    for (let i = 0; i < 6; i++) b.loft(at, [[cut[i] * h * k, wide[i], wide[i]], [cut[i + 1] * h * k, wide[i + 1], wide[i + 1]]], stone(i / 6), { round: 8 });
    // slits all the way up
    for (let i = 1; i < 5; i++) for (const s of [-0.2, 0.2]) { const y0 = G + (cut[i] + 0.03) * h * k; const y1 = G + (cut[i + 1] - 0.03) * h * k; const ww = wide[i + 1]; b.quad([at[0] + (s - 0.07) * ww, y0, at[2] - wide[i] / 2 - 0.4], [at[0] + (s + 0.07) * ww, y0, at[2] - wide[i] / 2 - 0.4], [at[0] + (s + 0.07) * ww, y1, at[2] - wide[i] / 2 - 0.4], [at[0] + (s - 0.07) * ww, y1, at[2] - wide[i] / 2 - 0.4], dim(stone(i / 6), 0.5)); }
    b.ball([at[0], G + h * k + 1.2 * k, at[2]], [3 * k, 3.4 * k, 3 * k], cap, { round: 6, steps: 4 });
  };
  // the nave
  b.box([x - 24 * k, x + 24 * k], [G, G + 42 * k], [z + 4 * k, z + 34 * k], { front: stone(0.35), roof: stone(0.8) });
  for (let i = -2; i <= 2; i++) { const c = x + i * 9.4 * k; b.quad([c - 2 * k, G + 12 * k, z + 3.4 * k], [c + 2 * k, G + 12 * k, z + 3.4 * k], [c + 2 * k, G + 34 * k, z + 3.4 * k], [c - 2 * k, G + 34 * k, z + 3.4 * k], ['#ff9f5a', '#ffd06a', '#ffe9b8', '#8fd0d8', '#6fa6e0'][i + 2]); }
  tower(0, 24, 132, 17, '#eef4ff'); tower(-15, 22, 104, 11); tower(15, 22, 104, 11);
  tower(-26, 2, 84, 8.6); tower(-15, -1, 94, 9); tower(15, -1, 94, 9); tower(26, 2, 84, 8.6); tower(-5, -2, 74, 7); tower(5, -2, 74, 7);
  b.box([x + -1 * k, x + 1 * k], [G + 136 * k, G + 146 * k], [z + 23 * k, z + 25 * k], { front: '#eef4ff' }).box([x - 3.4 * k, x + 3.4 * k], [G + 140.4 * k, G + 142.2 * k], [z + 23 * k, z + 25 * k], { front: '#eef4ff' });
  return b;
}
/** The round glass tower with its colored lights. */
export function bullet([x, z], k = 1) {
  const b = new Block('glass tower'); const cut = [0, 0.3, 0.52, 0.68, 0.8, 0.9, 0.97, 1]; const wide = [30, 32, 32, 30.5, 27, 20, 11, 2];
  const base = ['#c23a5c', '#b63a78', '#7f4aa6', '#4a5cc0', '#3f74d0', '#5a94e2', '#8ab8f0'];
  for (let i = 0; i < 7; i++) b.loft([x, GROUND, z], [[cut[i] * 128 * k, wide[i] * k, wide[i] * k], [cut[i + 1] * 128 * k, wide[i + 1] * k, wide[i + 1] * k]], base[i], { round: 12, speckle: [base[i], base[Math.min(6, i + 1)], dim(base[i], 0.62), dim(base[i], 0.8), base[i]], grain: [3.4 * k, 4.2 * k, 3.4 * k] });
  return b;
}
/** Hills with a small lit church on the highest, and the mast beside it. */
export function hills({ from = -1300, to = 1300, z = 1150, seed = 8, church = -205, mast = -330 } = {}) {
  const b = new Block('hills'); const r = rng(seed);
  const height = (x, s) => 1.6 + (54 * Math.exp(-(((x - church) / 430) ** 2)) + 24 * Math.exp(-(((x - 420) / 380) ** 2)) + 13 + 4 * Math.sin(x / 83) + 3 * Math.sin(x / 37 + 1)) * s;
  for (const [s, dz, paint] of [[1, 0, '#2c3056'], [0.62, -90, '#252a4c']]) {
    const xs = Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40);
    b.skin([xs.map((x) => [x, GROUND, z + dz]), xs.map((x) => [x, height(x, s), z + dz])], paint);
  }
  for (let i = 0; i < 130; i++) { const x = from * 0.8 + r() * (to - from) * 0.8; const y = 2 + (height(x, 0.62) - 3) * r() ** 1.5; const s = 1.9 + 1.4 * r(); b.quad([x, y, z - 94], [x + s, y, z - 94], [x + s, y + s, z - 94], [x, y + s, z - 94], mix('#b98d5c', '#ffdf9e', r())); }
  const top = height(church, 1); const c = '#ffdca0';
  b.box([church - 9, church + 9], [top - 3, top + 7], [z - 6, z + 4], { front: '#e0b070' }).box([church - 6, church + 6], [top + 7, top + 13], [z - 5, z + 3], { front: c });
  for (const dx of [-7, 0, 7]) b.loft([church + dx, top + (dx ? 6 : 12), z - 5], [[0, 3.6, 3.6], [dx ? 9 : 14, 0.6, 0.6]], '#ffe9c0', { round: 5 });
  const my = height(mast, 1); b.box([mast - 1.4, mast + 1.4], [my - 2, my + 30], [z - 2, z], { front: '#5a5f8c' }).ball([mast, my + 31, z - 2], [5, 5, 5], '#ff5648', { round: 6, steps: 4 }).ball([mast, my + 15, z - 3], [4, 4, 4], '#ff5648', { round: 6, steps: 4 });
  return b;
}
/** A terrace of the museum right outside: paving, a balustrade, and clipped trees. */
export function terrace({ from = -9, to = 30, z = 6.5, trees = [[-9.8, 5], [10.4, 6]], back = 0.45 } = {}) {
  const b = new Block('terrace'); const stone = '#8b7552';
  b.quad([from, -0.12, back], [to, -0.12, back], [to, -0.12, z], [from, -0.12, z], '#4a4038', { stones: { size: [1.2, 0.8], joint: 0.03, colors: ['#5d5044', '#574b40', '#62553f'], gap: '#453a31', rough: 0, uneven: 0.2 } });
  b.box([from, to], [-0.12, 0.1], [z - 0.15, z + 0.2], { front: dim(stone, 0.75), roof: stone }).box([from, to], [0.78, 0.96], [z - 0.18, z + 0.22], { front: stone, roof: '#a58d64' });
  for (let x = from + 0.2; x < to; x += 0.42) b.loft([x, 0.1, z], [[0, 0.16, 0.16], [0.2, 0.24, 0.24], [0.5, 0.12, 0.12], [0.68, 0.17, 0.17]], Math.round(x * 10) % 3 ? dim(stone, 0.9) : dim(stone, 0.78), { round: 5 });
  for (const [x, h] of trees) { // cypresses beyond the balustrade
    const leaves = { speckle: ['#1c3a30', '#234638', '#18322c', '#2c5540'], grain: [0.16, 0.34, 0.16], round: 9 };
    b.loft([x, -3, z + 2.6], [[0, 0.7, 0.7], [1.2, 1.5, 1.5], [h * 0.55, 1.35, 1.35], [h + 1.6, 0.7, 0.7], [h + 3, 0.06, 0.06]], '#1c3a30', leaves);
  }
  return b;
}

/** Cranes of the port, with a red lamp on top, and the lights of a ship. */
export function port({ z = 420, places = [-150, -95, 60, 118, 170] } = {}) {
  const b = new Block('port', 3); const steel = '#4a4468';
  for (const [i, x] of places.entries()) { const h = 52 + (i % 3) * 7;
    for (const dx of [-7, 7]) b.box([x + dx - 1.1, x + dx + 1.1], [GROUND, GROUND + h * 0.62], [z, z + 2], { front: steel });
    b.box([x - 8.4, x + 8.4], [GROUND + h * 0.3, GROUND + h * 0.34], [z, z + 2], { front: steel }).box([x - 34, x + 14], [GROUND + h * 0.6, GROUND + h * 0.645], [z, z + 2], { front: mix(steel, '#ffb870', 0.25) });
    b.tube([[x, GROUND + h * 0.62, z], [x, GROUND + h, z]], 1.7, steel).tube([[x, GROUND + h, z], [x - 32, GROUND + h * 0.64, z]], 0.8, steel).tube([[x, GROUND + h, z], [x + 13, GROUND + h * 0.64, z]], 0.8, steel).ball([x, GROUND + h + 1.5, z - 1], [3, 3, 3], '#ff5648', { round: 6, steps: 4 });
    for (let k = 0; k < 5; k++) b.ball([x - 30 + k * 9, GROUND + h * 0.585, z - 1], [1.7, 1.5, 1.5], '#ffe9b0', { round: 5, steps: 3 });
  }
  return b;
}

/** The outside of the Monet room, next to the window furthest to the west. */
export function westWing({ x = -8.02, from = 0.25, to = 3.75, tall = 6.4 } = {}) {
  const b = new Block('west wing'); const more = { stones: { size: [0.95, 0.47], joint: 0.02, colors: ['#66543a', '#5e4d34', '#6d5b40'], gap: '#443724', rough: 0.1, uneven: 0 } };
  b.quad([x, -0.1, from], [x, -0.1, to], [x, tall, to], [x, tall, from], '#66543a', more).quad([x + 0.2, tall, from], [x + 0.2, tall, to], [x + 0.2, tall + 0.4, to], [x + 0.2, tall + 0.4, from], '#8a7350');
  return b;
}
/** The next wing of the museum, seen at a slant from the window to the east. It looks north. */
export function wing({ x = 5.52, from = 0.45, to = 22.4, tall = 9 } = {}) {
  const b = new Block('museum wing'); const wall = '#7d6644'; const side = (z0, z1, y0, y1, color, out = 0, more) => b.quad([x - out, y0, z1], [x - out, y0, z0], [x - out, y1, z0], [x - out, y1, z1], color, more);
  side(from, to, -0.1, tall, wall, 0, { stones: { size: [0.95, 0.47], joint: 0.02, colors: ['#7d6644', '#745e3e', '#86704c'], gap: '#54442c', rough: 0.1, uneven: 0 } });
  side(from, to, tall, tall + 0.4, '#a58d64', 0.3);
  return b;
}
