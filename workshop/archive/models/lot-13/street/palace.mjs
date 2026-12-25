// The museum from the street: a palace of golden stone, six floors high, with a glass dome: node palace.mjs
// The ground floor stays as it was. Over it stand giant columns, three floors high, and the gala behind tall lit arches on top.
import { readFileSync, writeFileSync } from 'node:fs';
import { Front, GLASS, IRON, Model, PALE, SHADE, STONE, masonry } from './kit.mjs'; import { LOT, before, putThings, saveModel } from './save.mjs';
const ASHLAR = masonry(['#b89a68', '#ad8f5d', '#c2a675'], '#6a5333'); const WARMTH = ['#ffb84f', '#f5a742', '#ffc763']; const LAMP = '#ffd9a0';
const FLOORS = [0, 6.86, 11.4, 15.9, 20.4, 24.9, 31]; // metres above the street
const things = {}; const add = (model, about) => { const { model: made, thing } = model.done({ label: 'Museum' }); saveModel(model.name, about, made.size, made.parts); things[model.name.replaceAll('-', ' ')] = thing; };
saveModel('museum-front-lamp', 'A lamp that lights up the front of the museum from a ledge.', [0.3, 0.34, 0.3], [{ loft: [[0, 0.1, 0.1], [0.06, 0.24, 0.24], [0.24, 0.28, 0.28], [0.34, 0.08, 0.08]], color: LAMP, glow: true, round: 6, steps: 1 }]);
const lamp = (name, at, light) => { things[name] = { label: 'Lamp', shape: 'model', size: [0.4, 0.2, 0.24], at, color: LAMP, model: 'models/museum-front-lamp.json', covers: false, glow: true, light: { up: 0.17, ...light } }; };
{ // What stood higher than the ground floor makes room, line by line.
  const file = `${LOT}models/museum-front.json`; const was = before('models/museum-front.json'); const foot = (p) => (p.skin ? Math.min(...p.skin.flat().map(([, y]) => y)) : p.tube ? Math.min(...p.tube.map(([, y]) => y)) : p.at[1]);
  const kept = new Set(was.parts.filter((p) => foot(p) < 6.79).map((p) => JSON.stringify(p))); const isPart = /^    (\{.*\}),?$/; const lines = readFileSync(file, 'utf8').split('\n').filter((l) => { const m = isPart.exec(l); return !m || kept.has(JSON.stringify(JSON.parse(m[1]))); });
  const last = lines.findLastIndex((l) => isPart.test(l)); lines[last] = lines[last].replace(/,$/, ''); writeFileSync(file, lines.join('\n')); console.log('museum-front', kept.size, 'of', was.parts.length, 'parts');
}
{ // The stone walls behind it, which stop light as well, end under the new floors.
  const file = `${LOT}stage.json`; writeFileSync(file, readFileSync(file, 'utf8').replace(/("from": \[(-11.05|-14|11.05),0\],\n +"to": \[(11.05|-11.05|14),0\],\n +"height": )[\d.]+/g, '$16.8'));
}
/** The walls at the sides, over the houses next door, with a few windows. */
function sides(m, high, deep) { for (const [along, origin] of [[[0, 1], [14, 0, 0]], [[0, -1], [-14, 0, deep]]]) { const f = new Front(m, { along, origin }); for (const y of FLOORS.slice(3, 6)) for (const s of [3.2, 6.6, 10, 13.4]) { const w = { s: origin[2] ? deep - s : s, y: y + 1, w: 1.1, h: 2.2 }; f.cut(w, 0.25); f.surround(w, 0.16, 0.08, PALE); f.panes(w, 0.25, { lit: (s * 7 + y) % 3 < 1.3 ? WARMTH[1] : null, bars: [2, 2] }); } f.wall(0, deep, 9, high, ASHLAR); f.box(0, deep, high - 0.5, high - 0.2, 0, 0.35, PALE, { under: SHADE }); } }
/** A chandelier in the room behind a window. */
const chandelier = (m) => ({ b, a, L, near, far }) => { const [x, y, z] = m.p((a + b) / 2, L[1] + 0.35, (near + far) / 2); m.m.ball([x, y, z], [0.7, 0.5, 0.7], { color: '#fff3d0', glow: true }); m.m.ball([x, y - 0.32, z], [0.34, 0.34, 0.34], { color: '#ffe2a0', glow: true }); };

const base = new Model('museum-floors-low'), high = new Model('museum-floors-high');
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
sides(high, 31.6, 16); add(base, 'The front of the museum from the first to the second floor: the balcony of the columns, tall windows, stone balustrades.'); add(high, 'The front of the museum from the third floor to the top: four giant columns, the tall lit arches of the gala, a balustrade with urns and the glass dome.');
// Banners between the columns of the wings.
const cloth = new Model('museum-banners'); const b = new Front(cloth); for (const s of [-6.98, 6.98]) { const y = [14.2, 23]; b.box(s - 0.55, s + 0.55, y[1], y[1] + 0.08, 0, 0.75, IRON); const gold = { color: '#d9a94a' }; b.box(s - 0.5, s + 0.5, y[0], y[1], 0.6, 0.62, { color: '#8a0d1f' }); b.plate(s - 0.5, s - 0.42, y[0], y[1], 0.63, gold); b.plate(s + 0.42, s + 0.5, y[0], y[1], 0.63, gold); b.plate(s - 0.5, s + 0.5, y[0], y[0] + 0.1, 0.63, gold); } add(cloth, 'Two red banners between the columns of the museum.');
// The lights. None of them has a bounce, so none has to be worked out for the street below: two floodlights on the roofs across
// light the front as a whole, and lamps on the ledges draw the columns and the mouldings from below.
[[-9, 12.2, -19.2], [9, 9.8, -19.2]].forEach((at, i) => lamp(`museum floodlight ${i + 1}`, at, { aim: [at[0] / 3, 21, 0], spread: 74, reach: 46, strength: 0.75, bounce: 0 }));
[-4.2, 0, 4.2].forEach((s, i) => lamp(`museum front light ${i + 1}`, [s, 11.42, -0.95], { aim: [s, 19, -0.1], spread: 95, reach: 18, strength: 2.2, bounce: 0 }));
[-10.1, 10.1].forEach((s, i) => lamp(`museum wing light ${i + 1}`, [s, 11.42, -0.75], { aim: [s, 18, 0], spread: 120, reach: 17, strength: 2, bounce: 0 }));
[-1, 1].forEach((s, i) => lamp(`museum side light ${i + 1}`, [s * 19, 12.4, 4], { aim: [s * 14, 20, 6], spread: 130, reach: 24, strength: 1.5, bounce: 0 }));
[-9.4, 0, 9.4].forEach((s, i) => lamp(`museum top light ${i + 1}`, [s, 24.95, -1], { aim: [s, 30, -0.1], spread: 130, reach: 12, strength: 2.4, bounce: 0 }));
putThings('lobby', things);
