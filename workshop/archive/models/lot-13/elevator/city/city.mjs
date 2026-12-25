// The city behind the houses across the lane, after the look that was chosen for the museum's windows ("skyline over rooftops").
import { Block, EYE, GROUND, STREET, LIT, dim, mix, panes, rng } from './lib.mjs';
const HAZE = '#6b5570'; const WIDE = 1.45; // how far to each side for a metre ahead: a little more than one sees through the glass
const TOWER = [14, 370], BULLET = [-15, 560]; // bearing in degrees, metres north
const eastOf = ([degrees, north]) => EYE[0] + Math.tan((degrees * Math.PI) / 180) * (north - EYE[2]);
const degreesTo = (x, z) => (Math.atan2(x - EYE[0], z - EYE[2]) * 180) / Math.PI;

/** The night: warm haze over the roofs up to deep blue, stars, the moon, and the hills with their small lit church. So far away that it stands still. */
export function sky() {
  const b = new Block('elevator-city-sky'); const FAR = 1500; const r = rng(5);
  const tones = [[-3, HAZE], [1.5, mix(HAZE, '#5b4f73', 0.35)], [4, '#4f4a72'], [7, '#3b416e'], [11, '#2b3562'], [17, '#1f2a54'], [26, '#172146'], [40, '#101837'], [62, '#0b1029']];
  const tone = (d) => { const i = Math.max(1, tones.findIndex(([at]) => at >= d)); const [[a, p], [c, q]] = [tones[i - 1], tones[i]]; return mix(p, q, (d - a) / (c - a)); };
  const place = (yaw, up, far = FAR) => { const [a, e] = [(yaw * Math.PI) / 180, (up * Math.PI) / 180]; return [Math.sin(a) * Math.cos(e) * far, 1.6 + Math.sin(e) * far, Math.cos(a) * Math.cos(e) * far]; };
  const yaws = Array.from({ length: 9 }, (_, i) => -66 + 16.5 * i);
  for (let d = -3; d < 60;) { const n = d + (d < 8 ? 0.8 : d < 20 ? 1.5 : d < 40 ? 4 : 10); b.skin([yaws.map((y) => place(y, d)), yaws.map((y) => place(y, n))], tone((d + n) / 2)); d = n; }
  for (let i = 0; i < 70; i++) { const s = FAR * (0.0046 + 0.002 * r()); b.ball(place(-62 + 124 * r(), 8 + 38 * r() ** 1.2, FAR * 0.98), [s, s, s], mix('#6a76a8', '#d4dcf8', r() ** 1.5), { round: 4, steps: 2 }); }
  b.ball(place(31, 15, FAR * 0.95), [50, 50, 50], '#f3ecd6', { round: 14, steps: 9 });
  const Z = 1150, CHURCH = eastOf([-29, Z]);
  const height = (x, s) => 1.6 + (96 * Math.exp(-(((x - CHURCH) / 430) ** 2)) + 44 * Math.exp(-(((x - 640) / 420) ** 2)) + 15 + 5 * Math.sin(x / 83) + 3 * Math.sin(x / 37 + 1)) * s;
  for (const [s, dz, paint] of [[1, 0, '#2c3056'], [0.62, -90, '#252a4c']]) { const xs = Array.from({ length: 41 }, (_, i) => -1900 + 95 * i); b.skin([xs.map((x) => [x, GROUND - 30, Z + dz]), xs.map((x) => [x, height(x, s), Z + dz])], paint); }
  for (let i = 0; i < 110; i++) { const x = -1500 + r() * 3000; const y = 2 + (height(x, 0.62) - 3) * r() ** 1.5; const s = 3.4 + 1.6 * r(); b.quad([x, y, Z - 94], [x + s, y, Z - 94], [x + s, y + s, Z - 94], [x, y + s, Z - 94], mix('#a98058', '#ffdf9e', r())); }
  const top = height(CHURCH, 1); const box = (x0, x1, y0, y1, color) => b.quad([x0, y0, Z - 6], [x1, y0, Z - 6], [x1, y1, Z - 6], [x0, y1, Z - 6], color);
  box(CHURCH - 9, CHURCH + 9, top - 3, top + 7, '#e0b070'); box(CHURCH - 6, CHURCH + 6, top + 7, top + 13, '#ffdca0'); for (const dx of [-7, 0, 7]) b.loft([CHURCH + dx, top + (dx ? 6 : 12), Z - 7], [[0, 3.6, 3.6], [dx ? 9 : 14, 0.6, 0.6]], '#ffe9c0', { round: 5 });
  return b;
}

/** The unfinished basilica: rows of tall, slim, honeycombed towers, lit from below. */
function basilica(b, [x, z], k) {
  const stone = (t) => mix(mix('#ffcf85', '#b5794a', t), '#5b4f73', 0.08 + 0.3 * t); const G = GROUND;
  const tower = (dx, dz, h, w, cap = '#f4d9a0') => {
    const at = [x + dx * k, G, z + dz * k]; const cut = [0.2, 0.42, 0.6, 0.76, 0.9, 1]; const wide = [0.98, 0.92, 0.8, 0.6, 0.32, 0.08].map((v) => v * w * k);
    for (let i = 0; i < 5; i++) b.loft(at, [[cut[i] * h * k, wide[i], wide[i]], [cut[i + 1] * h * k, wide[i + 1], wide[i + 1]]], stone((i + 1) / 6), { round: 8 });
    for (let i = 0; i < 4; i++) for (const s of [-0.2, 0.2]) { const [y0, y1, ww, front] = [G + (cut[i] + 0.03) * h * k, G + (cut[i + 1] - 0.03) * h * k, wide[i + 1], at[2] - wide[i] / 2 - 0.4]; b.quad([at[0] + (s - 0.07) * ww, y0, front], [at[0] + (s + 0.07) * ww, y0, front], [at[0] + (s + 0.07) * ww, y1, front], [at[0] + (s - 0.07) * ww, y1, front], dim(stone((i + 1) / 6), 0.5)); }
    b.ball([at[0], G + h * k + 1.2 * k, at[2]], [3 * k, 3.4 * k, 3 * k], cap);
  };
  const box = (x0, x1, y0, y1, dz, color) => b.quad([x + x0 * k, G + y0 * k, z + dz * k], [x + x1 * k, G + y0 * k, z + dz * k], [x + x1 * k, G + y1 * k, z + dz * k], [x + x0 * k, G + y1 * k, z + dz * k], color);
  tower(-5, -2, 74, 7); tower(5, -2, 74, 7); tower(-15, -1, 94, 9); tower(15, -1, 94, 9); tower(-26, 2, 84, 8.6); tower(26, 2, 84, 8.6);
  for (let i = -2; i <= 2; i++) box(i * 9.4 - 2, i * 9.4 + 2, 14, 34, 3.4, ['#ff9f5a', '#ffd06a', '#ffe9b8', '#8fd0d8', '#6fa6e0'][i + 2]);
  box(-24, 24, 8, 42, 4, stone(0.35)); tower(-15, 22, 104, 11); tower(15, 22, 104, 11); tower(0, 24, 132, 17, '#eef4ff'); box(-1, 1, 136, 146, 23, '#eef4ff'); box(-3.4, 3.4, 140.4, 142.2, 22.9, '#eef4ff');
}
/** The round glass tower with its coloured lights. */
function glassTower(b, [x, z], k) {
  const cut = [0, 0.3, 0.52, 0.68, 0.8, 0.9, 0.97, 1]; const wide = [30, 32, 32, 30.5, 27, 20, 11, 2]; const paint = ['#c23a5c', '#b63a78', '#7f4aa6', '#4a5cc0', '#3f74d0', '#5a94e2', '#8ab8f0'];
  for (let i = 0; i < 7; i++) b.loft([x, GROUND, z], [[cut[i] * 128 * k, wide[i] * k, wide[i] * k], [cut[i + 1] * 128 * k, wide[i + 1] * k, wide[i + 1] * k]], paint[i], { round: 10, speckle: [paint[i], paint[Math.min(6, i + 1)], dim(paint[i], 0.62), dim(paint[i], 0.8), paint[i]], grain: [4 * k, 5 * k, 4 * k] });
}
export function landmarks() { const b = new Block('elevator-city-landmarks'); basilica(b, [eastOf(TOWER), TOWER[1]], 0.94); glassTower(b, [eastOf(BULLET), BULLET[1]], 0.98); return b; }

/** Roofs further off, each front one grid of windows. `cap` keeps them low where a landmark stands behind. */
function belt(b, { near, far, cell: [w, d], tall, tone, lit, win, seed, cap = () => 99 }) {
  const r = rng(seed); const snap = (v) => Math.round(v / win[0]) * win[0];
  for (let z = near; z < far; z += d) for (let x = -Math.ceil((z * WIDE + 10) / w) * w; x < z * WIDE + 10; x += w) {
    const share = (z - near) / (far - near); const h = Math.min(cap(x + w / 2, z), tall[0] + (tall[1] - tall[0]) * r() ** 1.6); const paint = tone[Math.floor(r() * tone.length)]; const inset = snap(r() * 6); const [l, extra] = [r(), r()];
    if (r() < 0.07) continue;
    const front = mix(paint, HAZE, 0.15 + share * 0.3); const y1 = GROUND + Math.round(h / win[1]) * win[1]; const [x0, x1] = [x + inset, x + w - (r() < 0.5 ? 0 : win[0])]; const glass = panes(...win, mix(dim(front, 0.5), '#1a2146', 0.5), Math.min(0.9, lit * (0.6 + 0.8 * l)));
    b.quad([x0, GROUND, z], [x1, GROUND, z], [x1, y1, z], [x0, y1, z], front, { stones: { ...glass, gap: front } });
    const s = x0 > 0 ? x0 : x1; const deep = z + d * 0.6; const side = dim(front, 0.72); if (x0 > 0) b.quad([s, GROUND, deep], [s, GROUND, z], [s, y1, z], [s, y1, deep], side); else if (x1 < 0) b.quad([s, GROUND, z], [s, GROUND, deep], [s, y1, deep], [s, y1, z], side);
    if (extra < 0.3) { const c = x0 + (x1 - x0) * (0.25 + 0.4 * l); b.quad([c, y1, z + 4], [c + w * 0.22, y1, z + 4], [c + w * 0.22, y1 + 2.8, z + 4], [c, y1 + 2.8, z + 4], dim(front, 0.85)); }
  }
}
const inFrontOf = ([degrees], half) => (x, z) => Math.abs(degreesTo(x, z) - degrees) < half;
export function far() {
  const b = new Block('elevator-city-far-roofs'); const [church, glass] = [inFrontOf(TOWER, 6.5), inFrontOf(BULLET, 3)];
  belt(b, { near: 150, far: 330, cell: [21, 45], tall: [12, 24], tone: ['#4b3f5c', '#5a4657', '#43406a', '#64504f'], lit: 0.45, win: [3, 3.6, 1.3], seed: 11, cap: (x, z) => (church(x, z) || glass(x, z) ? 13 : 99) });
  belt(b, { near: 390, far: 600, cell: [36, 90], tall: [17, 32], tone: ['#45436c', '#4d466d', '#3d3f68'], lit: 0.5, win: [4.5, 5, 1.8], seed: 3, cap: (x, z) => (glass(x, z) ? 18 : 99) });
  return b;
}

/** The roofs right behind the houses across the lane. Every window is a piece of its own, and what never shows from the elevator is left out. */
export function near() {
  const b = new Block('elevator-city-near-roofs'); const r = rng(33); const boxes = []; const pieces = []; const church = inFrontOf(TOWER, 7.5);
  const add = (points, color, own, more) => pieces.push({ points, color, own, more });
  for (const [z, w, tall] of [[27, 9, [6.5, 9.5]], [45, 11, [7.5, 12]], [66, 13, [8.5, 13.5]], [92, 15, [9, 15]], [122, 18, [10, 16]]]) for (let x = -Math.ceil((z * WIDE) / w) * w + 3; x < z * WIDE; x += w) {
    const [a, l, e, t] = [r(), r(), r(), r()]; const cap = church(x + w / 2, z) ? 6.6 + z * 0.02 : 99; const h = Math.min(cap, tall[0] + (tall[1] - tall[0]) * a); const share = z / 122;
    const front = mix(['#a07c50', '#8f6e54', '#b08a58', '#86685a', '#997654'][Math.floor(t * 5)], '#54445c', 0.1 + share * 0.5); const [x0, x1, y1, z1] = [x + r() * 0.8, x + w - (r() < 0.3 ? 1.6 : 0), GROUND + h, z + 7 + 4 * l]; const own = boxes.push([x0, x1, STREET, y1, z, z1]) - 1;
    add([[x0, STREET, z], [x1, STREET, z], [x1, y1, z], [x0, y1, z]], front, own); const side = dim(front, 0.68); if (x0 > 0) add([[x0, STREET, z1], [x0, STREET, z], [x0, y1, z], [x0, y1, z1]], side, own); else if (x1 < 0) add([[x1, STREET, z], [x1, STREET, z1], [x1, y1, z1], [x1, y1, z]], side, own);
    const ledge = mix(front, '#ffd9a0', 0.22); add([[x0 - 0.2, y1 - 0.35, z - 0.25], [x1 + 0.2, y1 - 0.35, z - 0.25], [x1 + 0.2, y1, z - 0.25], [x0 - 0.2, y1, z - 0.25]], ledge, own);
    if (e < 0.6 && cap > 50) { // a tiled roof
      const [top, mid] = [y1 + 1.3 + l, (z + z1) / 2]; const clay = mix(['#9c5f49', '#8a5241', '#a86a50'][Math.floor(l * 3)], '#54445c', 0.15 + share * 0.45);
      add([[x0 - 0.3, y1 - 0.05, z - 0.4], [x1 + 0.3, y1 - 0.05, z - 0.4], [x1 - 0.5, top, mid], [x0 + 0.5, top, mid]], clay, own); if (l > 0.5) { const c = x0 + (x1 - x0) * t; add([[c, y1 + 0.8, z + 2], [c + 0.9, y1 + 0.8, z + 2], [c + 0.9, y1 + 2.6, z + 2], [c, y1 + 2.6, z + 2]], dim(front, 0.9), own); }
    } else { // a terrace: a hut, or a string of lamps
      add([[x0, y1, z], [x1, y1, z], [x1, y1, z1], [x0, y1, z1]], mix(dim(front, 0.6), '#4a3d55', 0.3), own);
      if (t < 0.5) { const c = x0 + (x1 - x0) * (0.15 + 0.4 * l); add([[c, y1, z + 3], [c + w * 0.3, y1, z + 3], [c + w * 0.3, y1 + 2.5, z + 3], [c, y1 + 2.5, z + 3]], dim(front, 0.85), own); if (l > 0.4) add([[c + 0.6, y1 + 0.1, z + 2.9], [c + 1.6, y1 + 0.1, z + 2.9], [c + 1.6, y1 + 2, z + 2.9], [c + 0.6, y1 + 2, z + 2.9]], LIT[1], own); }
      else { const n = 6; const s = 0.16 + z * 0.0045; for (let i = 0; i < n; i++) { const c = [x0 + 0.8 + ((x1 - x0 - 1.6) * i) / (n - 1), y1 + 2.1 - Math.sin((i / (n - 1)) * Math.PI) * 0.5, z + 0.8]; add([[c[0] - s / 2, c[1], c[2]], [c[0] + s / 2, c[1], c[2]], [c[0] + s / 2, c[1] + s, c[2]], [c[0] - s / 2, c[1] + s, c[2]]], '#ffe2a6', own); } }
    }
    // The windows, floor by floor from the top.
    const [ww, wh, step, floor] = [1.2 + z * 0.006, 1.9, 2.5 + z * 0.012, 3.1]; const n = Math.max(1, Math.floor((x1 - x0 - 0.6) / step)); const glass = mix(dim(front, 0.42), '#1a2146', 0.55); const lit = 0.3 + 0.35 * r();
    for (let y = y1 - 0.75 - wh; y > STREET + 0.4; y -= floor) for (let i = 0; i < n; i++) { const on = r() < lit; const paint = LIT[Math.floor(r() * 4)]; if (!on && z > 70) continue; const c = (x0 + x1) / 2 + (i - (n - 1) / 2) * step; add([[c - ww / 2, y, z - 0.08], [c + ww / 2, y, z - 0.08], [c + ww / 2, y + wh, z - 0.08], [c - ww / 2, y + wh, z - 0.08]], on ? mix(paint, HAZE, share * 0.2) : glass, own); }
  }
  // What stands in the way: the houses across the lane (with the lane open between them) and every house in front.
  const walls = [[-30, 1.2, STREET, STREET + 9.5, 9, 13], [6.6, 30, STREET, STREET + 9.5, 9, 13], ...boxes]; const eyes = [-6, -3, 0, 1.6];
  const blocked = (eye, p, own) => walls.some(([x0, x1, y0, y1, z0, z1], i) => { if (i - 2 === own) return false; let [s0, s1] = [0, 0.999]; for (const [from, to, low, high] of [[EYE[0], p[0], x0, x1], [eye, p[1], y0, y1], [EYE[2], p[2], z0, z1]]) { const d = to - from; if (Math.abs(d) < 1e-9) { if (from < low || from > high) return false; continue; } const [u, v] = [(low - from) / d, (high - from) / d]; s0 = Math.max(s0, Math.min(u, v)); s1 = Math.min(s1, Math.max(u, v)); } return s0 < s1; });
  const shows = ({ points: [a, , c, d], own }) => eyes.some((eye) => [0.02, 0.35, 0.65, 0.98].some((s) => [0.05, 0.5, 0.97].some((t) => { const p = a.map((v, k) => (v + (points2(a, c, d, s, t)[k] - a[k]))); return Math.abs(degreesTo(p[0], p[2])) < 57 && !blocked(eye, p, own); })));
  for (const piece of pieces) if (shows(piece)) b.quad(...piece.points, piece.color, piece.more);
  return b;
}
/** A place on a flat four-cornered piece, by how far across and how far up. */
const points2 = (a, c, d, s, t) => a.map((v, k) => v + (d[k] - v) * t + (c[k] - d[k]) * s);

/** The ground, which everything else moves with: a lane and a small square behind it, light where the lanterns are. */
export function ground(lightOn) {
  const b = new Block('elevator-city-ground'); const stones = ['#a8916a', '#94805c', '#b89f78', '#9c8762'];
  for (let x = -10; x < 14; x += 2.4) for (let z = 1.6; z < 27; z += 2.4) { if (z > 11 && (x < -2 || x > 8.5)) continue; const light = lightOn([x + 1.2, STREET, z + 1.2], [0, 1, 0]); b.quad([x, STREET, z], [x + 2.4, STREET, z], [x + 2.4, STREET, z + 2.4], [x, STREET, z + 2.4], '#a8916a', { stones: { size: [0.8, 0.6], joint: 0.03, rough: 0.2, uneven: 0.4, colors: stones.map((c) => mixLight(c, light)), gap: mixLight('#4a3c28', light) } }); }
  b.quad([-190, STREET - 0.05, 20], [190, STREET - 0.05, 20], [190, STREET - 0.05, 640], [-190, STREET - 0.05, 640], '#2d2538');
  return b;
}
const mixLight = (c, light) => `#${[1, 3, 5].map((i, k) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * light[k]))).toString(16).padStart(2, '0')).join('')}`;
