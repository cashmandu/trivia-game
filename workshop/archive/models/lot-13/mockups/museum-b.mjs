// Version B of the taller museum: a modernista house. A front that waves, broken tiles, bony columns, a scaly roof and a tower.
import { Front, GLASS, Model, masonry, rng } from './kit.mjs';
export default function ({ FLOORS, WARMTH, room, lower, walls, sides, chandelier, add, lamp }) {
  const CREAM = ['#cbb992', '#c2ae86', '#d5c5a1', '#c7b58d']; lower(-1); walls(6.6);
  for (const w of room.walls) if (w.from[1] === 0 && w.to[1] === 0 && Math.abs(w.from[0]) <= 14 && Math.abs(w.to[0]) <= 14) { w.color = CREAM[0]; w.stones = { size: [1.7, 0.85], joint: 0.02, colors: CREAM, gap: '#8a7852', rough: 0.08, uneven: 0.5 }; }
  const SMOOTH = masonry(CREAM, '#8a7852', [1.7, 0.85], { rough: 0.08, uneven: 0.5 }), BONE = { color: '#d8c9a6' }, BONE_SHADE = { color: '#9c8a64' }, BRONZE = { color: '#3b3a30', shine: 0.4 }; const r = rng(8);
  const base = new Model('museum-floors-ground'), low = new Model('museum-floors-low'), high = new Model('museum-floors-high');
  const wave = (s, y) => 0.75 * Math.min(1, Math.max(0, (y - 6.4) / 2.2)) * (0.5 + 0.5 * Math.cos((s * Math.PI * 2) / 9.33)) + 0.05;
  const both = (s, a, b) => [s * a, s * b].sort((p, q) => p - q); const colors = ['#ffb347', '#ffd27a', '#4fb3a5', '#3f86c6', '#e8743b', '#ffe3a1', '#7ac06b'];
  // The street floor: the door in a parabola of stone, big oval windows, columns like bones.
  const g = new Front(base);
  const bone = (f, s, y0, y1, o, fat = 0.42, lean = 0) => { const h = y1 - y0; const at = f.p(s, y0, o); f.m.loft(at, [[0, fat * 1.7, fat * 1.5], [h * 0.08, fat * 1.2, fat * 1.1], [h * 0.3, fat * 0.72, fat * 0.72, lean * 0.3], [h * 0.52, fat * 0.95, fat * 0.95, lean * 0.5], [h * 0.75, fat * 0.7, fat * 0.7, lean * 0.75], [h * 0.93, fat * 1.25, fat * 1.2, lean], [h, fat * 1.8, fat * 1.5, lean]], { ...BONE, round: 10, steps: 2 }); };
  const arch = { s: 0, w: 3.04, y: 3.4, h: 2.3, arch: 'parabola', spring: 3.45 }; const fan = g.edge(arch);
  for (let i = 1; i < fan.length; i++) for (let k = 0; k < 4; k++) { const [[s0, y0], [s1, y1]] = [fan[i - 1], fan[i]]; const at = (s, y, t) => g.p(s, 3.5 + (y - 3.5) * t, 0.06); g.m.quad(at(s0, y0, k / 4), at(s1, y1, k / 4), at(s1, y1, (k + 1) / 4), at(s0, y0, (k + 1) / 4), { color: colors[Math.floor(r() * colors.length)], glow: true }); }
  for (let i = 2; i < fan.length - 1; i += 2) g.m.rod([g.p(fan[i][0], 3.45, 0.09), g.p(fan[i][0], fan[i][1], 0.09)], 0.05, BRONZE);
  g.box(-1.56, 1.56, 3.38, 3.54, 0, 0.16, BRONZE); g.surround({ ...arch, w: 3.1, y: 0, h: 5.75 }, 0.42, 0.34, BONE, { sill: false }); g.surround({ ...arch, w: 3.94, y: 0, h: 6.12 }, 0.22, 0.2, BONE_SHADE, { sill: false });
  for (const s of [-1, 1]) {
    bone(g, s * 2.46, 0, 6.5, -0.02, 0.62, -s * 0.2); g.box(s * 2.46 - 0.3, s * 2.46 + 0.3, 1.14, 2.0, 0, 0.32, { color: '#b0813f', shine: 0.7 }); for (const x of [5.35, 9, 13.4]) bone(g, s * x, 0, 6.5, 0.15, 0.55); g.box(...both(s, 2.9, 14), 0, 0.6, 0, 0.2, BONE);
    for (const [x, w] of [[4.05, 1.5], [7.2, 2.5], [11.2, 2.9]]) { const o = { s: s * x, w, y: 1.05, h: 3.7, arch: 'parabola', spring: 2.6 }; const line = g.edge(o); g.m.skin([line.map(([q]) => g.p(q, o.y, 0.05)), line.map(([q, y]) => g.p(q, y, 0.05))], w > 2 ? { color: '#f0a850', glow: true, speckle: ['#f0a850', '#e59a40', '#f7ba68', '#d98c38'], grain: [0.9, 1.4, 1] } : GLASS);
      g.surround(o, 0.26, 0.24, BONE); for (const q of w > 2 ? [-w / 6, w / 6] : [0]) g.box(o.s + q - 0.04, o.s + q + 0.04, o.y, o.y + o.h * 0.86, 0.05, 0.11, BRONZE); g.box(o.s - w / 2, o.s + w / 2, 2.9, 3, 0.05, 0.11, BRONZE); }
  }
  // First floor: a long gallery of wide openings behind bones.
  const f1 = new Front(low, { wave }); const ledge = (f, line) => f.m.skin(line.map(([y, o]) => f.cuts(-14, 14).map((s) => f.p(s, y, o))), BONE); ledge(f1, [[6.35, 0.1], [6.62, 0.75], [6.86, 0.8], [6.95, 0]]);
  for (const s of [-11.6, -7.1, 0, 7.1, 11.6]) {
    const w = { s, w: s ? 3.3 : 5.2, y: 7.7, h: 3, arch: 'parabola', spring: 8.9 }; f1.cut(w, 0.5, BONE_SHADE); f1.surround(w, 0.3, 0.22, BONE); f1.panes(w, 0.5, { lit: '#f3a84c', bars: [s ? 3 : 5, 2], frame: BRONZE, thick: 0.07, room: { depth: 3.4, dark: 0.6 } });
    for (const q of s ? [-0.55, 0.55] : [-1.3, 0, 1.3]) bone(f1, s + q, 7.7, 7.6 + 3 * (1 - (q / (w.w / 2)) ** 2 * 0.6), -0.08, 0.2);
  }
  for (const s of [-3.75, 3.75]) { const w = { s, w: 0.9, y: 8, h: 1.7, arch: 'round' }; f1.cut(w, 0.35, BONE_SHADE); f1.surround(w, 0.2, 0.14, BONE); f1.panes(w, 0.35, { bars: [1, 2], frame: BRONZE }); }
  f1.wall(-14, 14, 6.86, 11.4, SMOOTH);
  // Three floors of broken tiles, from sand to sea, with balconies like shells.
  const TILES = [['#d9c9a2', '#cdb98c', '#e2d6b6', '#c98f4e', '#8fae86', '#d9c9a2', '#d3bf92'], ['#cfcaa8', '#9dbf9f', '#6fa899', '#dcd3b0', '#c79a55', '#86b3a0', '#cfcaa8'], ['#6fa6a0', '#4f8f9c', '#8cbcae', '#3f7893', '#cfcaa8', '#5d9aa0', '#d1a95c']];
  FLOORS.slice(2, 5).forEach((y, i) => {
    const f = new Front(i ? high : low, { wave });
    for (const s of [-12.3, -9.33, -6.4, -2.3, 0, 2.3, 6.4, 9.33, 12.3]) {
      const w = { s, y: y + 0.85, w: s === 0 || Math.abs(s) === 9.33 ? 1.5 : 1.15, h: 2.7, arch: 'round' }; const on = (s * 13 + i * 7 + 200) % 5 < 2.6; f.cut(w, 0.3, BONE_SHADE); f.surround(w, 0.2, 0.13, BONE); f.panes(w, 0.3, { lit: on ? WARMTH[i] : null, bars: [2, 2], frame: BRONZE });
      f.balcony(s, w.w + 0.75, y + 0.72, 0.42, { bow: 0.38, belly: 0.2, slab: BONE, iron: BRONZE, each: 0.17, brackets: false }); f.m.ball(f.p(s, y + 0.4, 0.3), [w.w + 0.5, 0.65, 0.9], BONE);
    }
    f.wall(-14, 14, y, FLOORS[i + 3], { color: TILES[i][0], speckle: TILES[i], grain: 0.3, shine: 0.35 });
  });
  // The gala: tall parabolas with coloured glass.
  const top = new Front(high, { wave }); ledge(top, [[24.6, 0], [24.8, 0.4], [25, 0.42], [25.1, 0]]);
  for (const s of [-12, -9.33, -6.66, -2.67, 0, 2.67, 6.66, 9.33, 12]) {
    const w = { s, w: 1.95, y: 25.6, h: 4.5, arch: 'parabola', spring: 27.4 }; top.cut(w, 0.45, BONE_SHADE); top.surround(w, 0.24, 0.2, BONE); top.panes(w, 0.45, { lit: '#ffb95a', bars: [2, 1], frame: BRONZE, room: { depth: 4, dark: 0.75, back: chandelier(top) } });
    const line = top.edge(w); const from = 28.1; for (let i = 1; i < line.length; i++) for (let k = 0; k < 4; k++) { const [[s0, y0], [s1, y1]] = [line[i - 1], line[i]]; if (Math.min(y0, y1) < from) continue; const at = (s, y, t) => top.p(s, from + (y - from) * t, -0.42); top.m.quad(at(s0, y0, k / 4), at(s1, y1, k / 4), at(s1, y1, (k + 1) / 4), at(s0, y0, (k + 1) / 4), { color: colors[Math.floor(r() * colors.length)], glow: true }); }
  }
  top.wall(-14, 14, 24.9, 31, { color: '#3f7893', speckle: ['#3f7893', '#4f8f9c', '#35608a', '#6fa6a0', '#2f5580', '#cfcaa8', '#4a86a0'], grain: 0.3, shine: 0.35 });
  // The roof: a back of scales, with a spine of round tiles, a tower and chimneys.
  const hump = (s) => 33.6 + 1.9 * Math.cos((s * Math.PI * 2) / 18.6) + 0.35 * Math.sin(s); const ss = Array.from({ length: 41 }, (_, i) => -14 + 0.7 * i);
  const scales = { color: '#4d8f86', stones: { size: [0.55, 0.42], joint: 0.05, colors: ['#4d8f86', '#3f7f86', '#69a88f', '#b9793f', '#5b9c8c', '#38707f'], gap: '#274d50', rough: 0, uneven: 0 }, shine: 0.4 };
  high.skin([[30.75, 0], [30.95, 0.7], [31.2, 0.72]].map(([y, o]) => ss.map((s) => top.p(s, y, o))), BONE);
  const slope = (t) => ss.map((s) => { const a = (t / 4) * Math.PI * 0.5; const [x, , z] = top.p(s, 30, 0); return [x, 31.15 + (hump(s) - 31.15) * Math.sin(a), z - 0.6 + 3.4 * (1 - Math.cos(a))]; }); for (let k = 0; k < 4; k++) high.skin([slope(k), slope(k + 1)], scales);
  ss.forEach((s, i) => { const [x, , z] = top.p(s, 30, 0); high.ball([x, hump(s) + 0.12, z + 2.8], [0.78, 0.7, 0.8], { color: ['#e08a3c', '#4fa39a', '#d9b04c', '#3f86b0'][i % 4], shine: 0.5 }); });
  const T = [8.8, 3.4]; high.loft([T[0], 29, T[1]], [[0, 3.6, 3.6], [6, 3.3, 3.3], [8, 2.9, 2.9]], { color: '#d9c9a2', speckle: TILES[0], grain: 0.3, round: 16 });
  high.loft([T[0], 37, T[1]], [[0, 3.3, 3.3], [0.5, 3.4, 3.4], [1.6, 2.7, 2.7], [2.6, 2.9, 2.9], [3.6, 1.7, 1.7], [4.6, 0.5, 0.5], [6, 0.16, 0.16]], { ...scales, round: 16, steps: 2 }); high.ball([T[0], 43.2, T[1]], [0.6, 0.6, 0.6], { color: '#ffd77a', glow: true });
  for (let k = 0; k < 8; k++) { const a = Math.PI * (1 + k / 7); high.loft([T[0] + Math.cos(a) * 1.62, 34.2, T[1] + Math.sin(a) * 1.62], [[0, 0.5, 0.5], [1.3, 0.5, 0.5], [1.8, 0.1, 0.1]], { color: '#ffc46a', glow: true, round: 6 }); }
  for (const [x, z, h] of [[-9.5, 6, 4.2], [-6.8, 7, 3.4], [2.6, 6.5, 3.8]]) high.loft([x, 32.6, z], [[0, 1, 1], [h * 0.6, 0.62, 0.62], [h * 0.8, 1.1, 1.1], [h, 0.7, 0.7], [h + 0.7, 0.08, 0.08]], { color: '#cfcaa8', speckle: TILES[1], grain: 0.3, round: 10, steps: 2 });
  sides(high, 31, 16, SMOOTH); add(base); add(low); add(high);
  const pale = { color: '#ffe5c2' }; const box = [0.4, 0.2, 0.24];
  for (const s of [-9.33, 0, 9.33]) lamp(`front light ${s}`, [s, 6.98, -1.35], { ...pale, aim: [s, 16, -0.3], spread: 120, reach: 17, strength: 1.8, bounce: 0.08 }, box);
  for (const s of [-11.2, -4.6, 4.6, 11.2]) lamp(`middle light ${s}`, [s, 15.95, -1.3], { ...pale, aim: [s, 24, -0.3], spread: 130, reach: 14, strength: 2, bounce: 0.14 }, box);
  for (const s of [-9.33, 0, 9.33]) lamp(`top light ${s}`, [s, 25.05, -1.5], { ...pale, aim: [s, 32, -0.2], spread: 140, reach: 13, strength: 2, bounce: 0.25 }, box);
  for (const s of [-1, 1]) lamp(`side light ${s}`, [s * 15.6, 12.4, 5], { aim: [s * 14, 22, 6], spread: 120, reach: 20, strength: 1.5, bounce: 0.12 }, box);
  lamp('tower light', [8.8, 34, 0.4], { ...pale, aim: [8.8, 40, 3], spread: 120, reach: 12, strength: 1.6, bounce: 0.2 }, box);
}
