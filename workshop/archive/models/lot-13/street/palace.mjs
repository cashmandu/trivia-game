// Mockups of a taller museum front for the street Carter arrives in: node museum.mjs <game folder> <a|b|c>. Changes only the copy it is given.
import { readFileSync, writeFileSync } from 'node:fs';
import { Front, GLASS, IRON, Model, PALE, SHADE, STONE, dim, masonry, mix, rng } from './kit.mjs';
const [folder, which] = process.argv.slice(2); const lot = `${folder}/scenarios/lot-13`; const stage = JSON.parse(readFileSync(`${lot}/stage.json`)); const room = stage.rooms.lobby;
const ASHLAR = masonry(['#b89a68', '#ad8f5d', '#c2a675'], '#6a5333'); const WARMTH = ['#ffb84f', '#f5a742', '#ffc763']; const LAMP = '#ffd9a0';
export const FLOORS = [0, 6.86, 11.4, 15.9, 20.4, 24.9, 31];
const add = (model, more) => { const { file, model: made, thing } = model.done(more); writeFileSync(`${lot}/${file}`, JSON.stringify(made)); room.things[model.name] = { ...thing, label: 'Museum' }; console.log(model.name, made.parts.length, 'parts'); };
const lamp = (name, at, light, size = [0.3, 0.34, 0.3]) => { room.things[name] = { label: 'Lamp', shape: 'model', size, at, color: LAMP, glow: true, model: 'models/mock-lamp.json', covers: false, light: { reach: 9, strength: 0.8, up: 0.17, ...light } }; };
writeFileSync(`${lot}/models/mock-lamp.json`, JSON.stringify({ size: [0.3, 0.34, 0.3], parts: [{ loft: [[0, 0.1, 0.1], [0.06, 0.24, 0.24], [0.24, 0.28, 0.28], [0.34, 0.08, 0.08]], color: LAMP, glow: true, round: 6, steps: 1 }] }));
/** Keeps what stands lower than `top` of the present front. */
function lower(top) { const file = `${lot}/models/museum-front.json`; const model = JSON.parse(readFileSync(file)); const foot = (p) => (p.skin ? Math.min(...p.skin.flat().map(([, y]) => y)) : p.tube ? Math.min(...p.tube.map(([, y]) => y)) : p.at[1]); model.parts = model.parts.filter((p) => foot(p) < top - 0.07); writeFileSync(file, JSON.stringify(model)); }
/** The stone walls behind the front, which stop light as well. */
function walls(high) { for (const w of room.walls) if (w.from[1] === 0 && w.to[1] === 0 && Math.abs(w.from[0]) <= 14 && Math.abs(w.to[0]) <= 14) w.height = high; }
/** A side wall over the houses next door, with a few windows. */
function sides(m, high, deep, stone, from = 9, windows = FLOORS.slice(3, 6)) { for (const [along, origin] of [[[0, 1], [14, 0, 0]], [[0, -1], [-14, 0, deep]]]) { const f = new Front(m, { along, origin }); for (const y of windows) for (const s of [3.2, 6.6, 10, 13.4]) { const w = { s: origin[2] ? deep - s : s, y: y + 1, w: 1.1, h: 2.2 }; f.cut(w, 0.25); f.surround(w, 0.16, 0.08, PALE); f.panes(w, 0.25, { lit: (s * 7 + y) % 3 < 1.3 ? WARMTH[1] : null, bars: [2, 2] }); } f.wall(0, deep, from, high, stone); f.box(0, deep, high - 0.5, high - 0.2, 0, 0.35, PALE, { under: SHADE }); } }
const chandelier = (m) => ({ b, a, L, near, far }) => { const [x, y, z] = m.p((a + b) / 2, L[1] + 0.35, (near + far) / 2); m.m.ball([x, y, z], [0.7, 0.5, 0.7], { color: '#fff3d0', glow: true }); m.m.ball([x, y - 0.32, z], [0.34, 0.34, 0.34], { color: '#ffe2a0', glow: true }); };

if (which === 'a') { // A palace: the same golden stone, a giant order of columns, and the gala behind tall arches on top
  lower(6.86); walls(6.8); const r = rng(3); const base = new Model('museum-floors-low'), high = new Model('museum-floors-high');
  const low = new Front(base), up = new Front(high); const inner = [-4.2, 0, 4.2], wings = [-12.45, -10.1, -7.75, 7.75, 10.1, 12.45];
  for (const s of [-1, 1]) { low.box(...[s * 6.4, s * 14].sort((a, b) => a - b), 6.42, 6.86, 0, 0.42, PALE, { under: SHADE }); low.box(...[s * 6.4, s * 14].sort((a, b) => a - b), 4.12, 6.42, -0.05, 0.02, ASHLAR); for (const x of [7.4, 10.15, 12.4]) { const w = { s: s * x, y: 4.55, w: 0.95, h: 1.3 }; low.surround(w, 0.16, 0.12, PALE); low.plate(w.s - w.w / 2, w.s + w.w / 2, w.y, w.y + w.h, 0.04, GLASS); low.box(w.s - 0.03, w.s + 0.03, w.y, w.y + w.h, 0.04, 0.07, { color: '#2b1d13' }, { top: null, under: null }); } }
  const lit = (y, s) => { const n = Math.sin(y * 12.9 + s * 78.2) * 43758.5; return n - Math.floor(n); };
  FLOORS.slice(1, 5).forEach((y, i) => { const f = i < 2 ? low : up; for (const s of [...inner, ...wings]) { const mid = Math.abs(s) < 6; const w = { s, y: y + (i === 0 ? 0.95 : 0.85), w: mid ? 1.55 : 1.15, h: i === 3 ? 2.35 : 2.75, arch: i === 0 && mid ? 'round' : undefined }; const on = lit(y, s) < 0.5; f.cut(w, 0.32); f.surround(w, 0.2, 0.12, PALE); f.panes(w, 0.32, { lit: on ? WARMTH[i % 3] : null, bars: [2, 3] });
      if (!w.arch) f.box(s - w.w / 2 - 0.34, s + w.w / 2 + 0.34, w.y + w.h + 0.24, w.y + w.h + 0.42, 0, 0.36, PALE, { under: SHADE });
      if (i === 1 && !w.arch) f.m.skin([[f.p(s - w.w / 2 - 0.36, w.y + w.h + 0.42, 0.26), f.p(s, w.y + w.h + 0.42, 0.26), f.p(s + w.w / 2 + 0.36, w.y + w.h + 0.42, 0.26)], [f.p(s - w.w / 2 - 0.34, w.y + w.h + 0.45, 0.26), f.p(s, w.y + w.h + 0.95, 0.26), f.p(s + w.w / 2 + 0.34, w.y + w.h + 0.45, 0.26)]], PALE);
      if (i > 0 && !mid) f.balcony(s, 1.7, y + 0.72, 0.6, { slab: PALE }); } });
  low.wall(-14, 14, 6.86, 15.9, ASHLAR); up.wall(-14, 14, 15.9, 24.9, ASHLAR);
  low.balcony(0, 12.6, 11.4, 1.15, { slab: PALE, brackets: false }); low.teeth(-6.2, 6.2, 10.8, 11.26, 0.85, 1.05, 0.26, 0.85);
  for (const s of [-1, 1]) low.box(...[s * 6.4, s * 14].sort((a, b) => a - b), 11.1, 11.4, 0, 0.4, PALE, { under: SHADE });
  for (const [f, y] of [[up, 15.9], [up, 20.4]]) for (const s of [-1, 1]) f.box(...[s * 6.5, s * 14].sort((a, b) => a - b), y - 0.12, y + 0.08, 0, 0.18, PALE, { under: SHADE });
  // The columns, three floors high, and flat ones on the wings.
  for (const s of [-6.05, -2.3, 2.3, 6.05]) { const [x, , z] = low.p(s, 0, 0.55); high.loft([x, 11.4, z], [[0, 1.25, 1.25], [0.35, 1.25, 1.25], [0.36, 1.05, 1.05], [0.6, 0.98, 0.98], [0.75, 0.86, 0.86], [6, 0.86, 0.86], [12, 0.74, 0.74], [12.1, 0.86, 0.86], [12.35, 0.8, 0.8], [12.9, 1.15, 1.15], [13.05, 1.25, 1.25]], { ...PALE, round: 12 }); }
  for (const s of [-13.7, -8.95, -11.3, 8.95, 11.3, 13.7]) { up.box(s - 0.3, s + 0.3, 11.4, 24.3, 0, 0.16, STONE); up.box(s - 0.4, s + 0.4, 23.7, 24.3, 0, 0.26, PALE, { under: SHADE }); }
  up.box(-14.1, 14.1, 24.3, 24.9, 0, 0.55, PALE, { under: SHADE }); up.box(-6.7, 6.7, 24.3, 24.9, 0, 1.25, PALE, { under: SHADE }); up.teeth(-14, 14, 24.05, 24.3, 0.45, 0.5, 0.2, 0.45);
  // The top floor: the gala.
  const tops = [[0, 2.7], [-4.2, 2.3], [4.2, 2.3], ...wings.map((s) => [s, 1.5])]; const top = new Front(high);
  for (const [s, w] of tops) { const hole = { s, y: 25.85, w, h: Math.abs(s) < 6 ? 4.3 : 3.6, arch: 'round' }; top.cut(hole, 0.45, PALE); top.surround(hole, 0.24, 0.16, PALE); top.panes(hole, 0.45, { lit: '#ffbe62', bars: [Math.abs(s) < 6 ? 4 : 2, 4], room: { depth: 4, dark: 0.75, lamp: [0, 0.8], back: chandelier(top) } }); }
  top.wall(-14, 14, 24.9, 31, ASHLAR); for (const s of [-6.05, -2.3, 2.3, 6.05]) { top.box(s - 0.42, s + 0.42, 24.9, 30.6, 0, 0.3, STONE); top.box(s - 0.52, s + 0.52, 30.2, 30.6, 0, 0.4, PALE, { under: SHADE }); }
  top.rail(-6.6, 6.6, 24.9, 1.15, 0.85, { each: 0.4 });
  top.teeth(-14, 14, 30.6, 31, 0.85, 0.8, 0.28, 0.85); top.box(-14.2, 14.2, 31, 31.35, 0, 1.0, PALE, { under: SHADE }); top.box(-14.3, 14.3, 31.35, 31.6, 0, 1.15, STONE);
  for (const s of [-1, 1]) top.rail(...[s * 6.6, s * 14].sort((a, b) => a - b), 31.6, 0.6, 1, { each: 0.45, fat: 0.17 }); top.box(-6.6, 6.6, 31.6, 33.4, -0.4, 0.5, STONE); top.box(-6.8, 6.8, 33.4, 33.75, -0.4, 0.75, PALE, { under: SHADE });
  for (const s of [-13.6, -10.2, -6.9, 6.9, 10.2, 13.6]) { const [x, , z] = top.p(s, 0, 0.35); high.loft([x, 32.6, z], [[0, 0.5, 0.5], [0.15, 0.3, 0.3], [0.6, 0.75, 0.75], [1, 0.8, 0.8], [1.15, 0.5, 0.5], [1.5, 0.12, 0.12]], PALE); }
  // The glass dome over the gala.
  const G = { color: '#ffcf86', glow: true }; const at = [0, 33.75, 5]; const rings = [[0, 7.6], [1.1, 7.4], [2.3, 6.5], [3.3, 5], [4, 3], [4.35, 1.2]]; for (let i = 1; i < rings.length; i++) high.loft(at, [[rings[i - 1][0], rings[i - 1][1], rings[i - 1][1]], [rings[i][0], rings[i][1], rings[i][1]]], { color: ['#ffc777', '#ffd18a', '#ffdc9f', '#ffe6b4', '#fff0c8'][i - 1], glow: true, round: 16 });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; high.rod(rings.map(([y, w]) => [Math.cos(a) * w * 0.51, at[1] + y, at[2] + Math.sin(a) * w * 0.51]), 0.12, { color: '#5b7a68' }); } high.loft(at, [[4.35, 1.5, 1.5], [4.7, 1.4, 1.4], [5.6, 1.1, 1.1], [6.1, 0.5, 0.5], [7.4, 0.06, 0.06]], { color: '#5b7a68', shine: 0.3 });
  sides(high, 31.6, 16, ASHLAR); add(base); add(high);
  // Banners between the columns of the wings.
  const cloth = new Model('museum-banners'); const b = new Front(cloth); for (const s of [-6.98, 6.98]) { const y = [14.2, 23]; b.box(s - 0.55, s + 0.55, y[1], y[1] + 0.08, 0, 0.75, IRON); for (const [o, st] of [[0.62, { color: '#a30f24' }]]) { b.box(s - 0.5, s + 0.5, y[0], y[1], o - 0.02, o, st); b.plate(s - 0.5, s - 0.42, y[0], y[1], o + 0.01, { color: '#d9a94a' }); b.plate(s + 0.42, s + 0.5, y[0], y[1], o + 0.01, { color: '#d9a94a' }); b.plate(s - 0.5, s + 0.5, y[0], y[0] + 0.1, o + 0.01, { color: '#d9a94a' }); } } add(cloth);
  for (const s of [-4.2, 0, 4.2]) lamp(`front light ${s}`, [s, 11.42, -0.95], { aim: [s, 19, -0.1], spread: 95, reach: 18, strength: 2.3, bounce: 0.05 }, [0.4, 0.2, 0.24]);
  for (const s of [-11.3, -8.95, 8.95, 11.3]) lamp(`wing light ${s}`, [s, 11.42, -0.75], { aim: [s, 18, 0], spread: 95, reach: 17, strength: 1.9, bounce: 0.05 }, [0.4, 0.2, 0.24]);
  for (const s of [-1, 1]) lamp(`side light ${s}`, [s * 15.6, 12.4, 5], { aim: [s * 14, 22, 6], spread: 120, reach: 20, strength: 1.5, bounce: 0.12 }, [0.4, 0.3, 0.4]);
  for (const s of [-9.4, 0, 9.4]) lamp(`top light ${s}`, [s, 24.95, -1], { aim: [s, 30, -0.1], spread: 130, reach: 12, strength: 2.4, bounce: 0.22 }, [0.4, 0.2, 0.24]);
  for (const s of [-9, 0, 9]) lamp(`first floor light ${s}`, [s, 6.9, -0.7], { aim: [s, 10, 0], spread: 140, reach: 9, strength: 0.9, bounce: 0.25 }, [0.4, 0.2, 0.24]);
}
else (await import(`./museum-${which}.mjs`)).default({ stage, FLOORS, WARMTH, room, lower, walls, sides, chandelier, add, lamp });
writeFileSync(`${lot}/stage.json`, JSON.stringify(stage));
