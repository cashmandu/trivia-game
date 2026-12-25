// Version C of the taller museum: today's front stays as it is, and a tower of bronze and glass stands behind it.
import { Front, GLASS, Model, rng } from './kit.mjs';
export default function ({ stage, room, chandelier, add, lamp }) {
  const base = new Model('museum-floors-low'), high = new Model('museum-floors-high'), roof = new Model('museum-roof-garden'); const r = rng(21);
  const BRONZE = { color: '#8a6238', shine: 0.5 }, EDGE = { color: '#a87a45', shine: 0.5 }, UNDER = { color: '#5a4028' }; const [Z, HALF] = [3.4, 12]; const steps = [8.4, 11.4, 15.9, 20.4, 24.9]; const bare = { top: null, under: null };
  for (let i = 0; i < 4; i++) {
    const f = new Front(i < 2 ? base : high, { origin: [0, 0, Z] }); const [y0, y1] = [steps[i], steps[i + 1]]; const bays = 8; const w = (HALF * 2) / bays;
    for (let k = 0; k < bays; k++) {
      const s = -HALF + w * (k + 0.5); const tone = ['#f3ad55', '#e99c45', '#f6bb68', '#dfa368'][Math.floor(r() * 4)]; const hole = { s, w: w - 0.04, y: y0 + 0.25, h: y1 - y0 - 0.5 }; if (r() > 0.72) { f.plate(s - w / 2, s + w / 2, hole.y, hole.y + hole.h, -0.15, GLASS); continue; }
      f.room(hole, 0.15, tone, { depth: 3.6, wide: 0, floor: y0 + 0.24, tall: y1 - 0.2, dark: 0.45, lamp: [(r() - 0.5) * 1.2, 0.9], back: ({ L }) => { f.m.ball(f.p(L[0], L[1] - 0.2, L[2]), [0.42, 0.3, 0.42], { color: '#fff3d0', glow: true }); if (r() < 0.6) { const p = s + (r() - 0.5) * 0.8; f.plate(p - 0.5, p + 0.5, y0 + 1.5, y0 + 2.7, -3.68, { color: ['#7a3a2c', '#2f5a5c', '#c8923a', '#4a3f6a'][Math.floor(r() * 4)], glow: true }); } } });
    }
    f.box(-HALF - 0.1, HALF + 0.1, y1 - 0.25, y1 + 0.25, -0.2, 0.35, EDGE, { under: UNDER });
    for (let k = 0; k <= bays * 3; k++) { const s = -HALF + (k * w) / 3; f.box(s - 0.06, s + 0.06, y0 + 0.25, y1 - 0.25, -0.1, k % 3 ? 0.28 : 0.42, BRONZE, bare); }
  }
  // The gala floor hangs out over the old roof, all glass and light.
  const top = new Front(high, { origin: [0, 0, 0.6] }); const W2 = 13.4; const bays = 7, w = (W2 * 2) / bays;
  for (let k = 0; k < bays; k++) top.room({ s: -W2 + w * (k + 0.5), w: w - 0.02, y: 25.6, h: 5 }, 0.1, '#ffb95a', { depth: 6, wide: 0, floor: 25.55, tall: 31.1, dark: 0.8, lamp: [0, 0.75], back: chandelier(top) });
  top.box(-W2 - 0.2, W2 + 0.2, 24.95, 25.55, -3, 0.3, EDGE, { under: { color: '#c08a4a' } }); top.box(-W2 - 0.2, W2 + 0.2, 31.1, 31.9, -3, 0.45, EDGE, { under: UNDER });
  for (let k = 0; k <= bays * 2; k++) { const s = -W2 + (k * w) / 2; top.box(s - 0.07, s + 0.07, 25.55, 31.1, -0.08, k % 2 ? 0.12 : 0.26, BRONZE, bare); } top.box(-W2, W2, 26.55, 26.62, 0, 0.05, BRONZE); top.box(-W2, W2, 29.4, 29.5, 0, 0.08, BRONZE);
  for (const s of [-1, 1]) {
    const f = new Front(high, { along: [0, s], origin: [s * W2, 0, s > 0 ? 0.6 : 8] }); for (let k = 0; k < 3; k++) f.room({ s: 1.23 + k * 2.46, w: 2.44, y: 25.6, h: 5 }, 0.1, '#ffb95a', { depth: 3, wide: 0, floor: 25.55, tall: 31.1, dark: 0.72, lamp: [0, 0.75] });
    for (let k = 0; k <= 6; k++) f.box(k * 1.23 - 0.07, k * 1.23 + 0.07, 25.55, 31.1, -0.08, 0.16, BRONZE, bare); f.box(0, 7.4, 24.95, 25.55, 0, 0.2, EDGE, { under: UNDER }); f.box(0, 7.4, 31.1, 31.9, 0, 0.3, EDGE, { under: UNDER });
    const q = new Front(base, { along: [0, s], origin: [s * HALF, 0, s > 0 ? Z : Z + 12] }); const panes = { size: [2.4, 9], joint: 0.12, rough: 0, uneven: 0, even: true, colors: ['#e9a04a', '#1a2230', '#f0b060', '#d08a3c'], gap: '#5a4028' };
    for (let i = 0; i < 4; i++) { const [y0, y1] = [steps[i], steps[i + 1]]; q.plate(0, 12, y0 + 0.25, y1 - 0.25, -0.1, { color: '#e59a40', glow: true, stones: panes }); q.box(0, 12, y1 - 0.25, y1 + 0.25, -0.1, 0.3, EDGE, { under: UNDER }); }
  }
  // A garden on the old roof: olive trees and strings of lamps.
  const garden = new Front(roof, { origin: [0, 8.4, 1.4] });
  for (const s of [-9.6, -7.2, -3.4, 3.4, 7.2, 9.6]) { const [x, y, z] = garden.p(s, 0, 0); roof.loft([x, y, z], [[0, 0.7, 0.7], [0.6, 0.9, 0.9]], { color: '#7a5230' }); roof.rod([[x, y + 0.6, z], [x + 0.1, y + 1.8, z]], 0.14, { color: '#5b4632' }); for (const [dx, dy, dz, k] of [[0, 2.5, 0, 1.9], [-0.6, 2.1, 0.2, 1.3], [0.6, 2.2, -0.2, 1.4]]) roof.ball([x + dx, y + dy, z + dz], [k, k * 0.8, k], { color: '#6f8258', speckle: ['#6f8258', '#7f9468', '#5a6d48', '#93a67c'], grain: 0.14 }); }
  for (let k = 0; k < 6; k++) { const [a, b] = [-11 + k * 3.67, -11 + (k + 1) * 3.67]; const pts = Array.from({ length: 7 }, (_, i) => garden.p(a + ((b - a) * i) / 6, 3.3 - 0.55 * Math.sin((i / 6) * Math.PI), 0.9)); roof.rod(pts, 0.02, { color: '#2a2622' }); for (const p of pts) roof.ball([p[0], p[1] - 0.08, p[2]], [0.15, 0.17, 0.15], { color: '#ffe2a0', glow: true, round: 6, steps: 3 }); roof.rod([garden.p(a, 0, 0.9), garden.p(a, 3.3, 0.9)], 0.05, { color: '#2a2622' }); }
  roof.quad([-14, 8.38, 0.1], [14, 8.38, 0.1], [14, 8.38, 16], [-14, 8.38, 16], { color: '#8d7a5c' });
  for (const [y, o] of [[25.0, 0.34], [31.14, 0.49]]) top.box(-W2 - 0.2, W2 + 0.2, y, y + 0.09, o - 0.03, o, { color: '#ffdc94', glow: true });
  const guests = Object.entries(stage.rooms.museum.things).filter(([k, t]) => /^hall guest /.test(k) && t.art && t.size?.[1] > 1.6).slice(0, 16); guests.forEach(([, t], i) => { room.things[`gala guest ${i + 1}`] = { label: 'Guest', size: t.size, art: t.art, facing: 'camera', color: t.color, at: [-12.4 + i * 1.62 + (i % 3) * 0.25, 25.56, 1.35 + (i % 4) * 0.5] }; });
  for (const s of [-9, 0, 9]) lamp(`gala light ${s}`, [s, 29.6, 2.6], { reach: 9, strength: 0.7, bounce: 0.5 }, [0.2, 0.2, 0.2]);
  add(base); add(high); add(roof); const thin = [0.3, 0.16, 0.2];
  for (const s of [-8, 0, 8]) lamp(`garden light ${s}`, [s, 11.35, 0.6], { reach: 7, strength: 0.9, bounce: 0.5 }, [0.16, 0.18, 0.16]);
  for (const s of [-9, 0, 9]) lamp(`under light ${s}`, [s, 21, 2.2], { aim: [s, 26, 2], spread: 150, reach: 9, strength: 1.4, bounce: 0.3 }, thin);
  for (const s of [-10.5, -4, 4, 10.5]) lamp(`fin light ${s}`, [s, 8.8, 2.3], { aim: [s, 20, 3.2], spread: 90, reach: 17, strength: 2.2, bounce: 0.05 }, thin);
  lamp('crown light', [0, 25.4, -0.6], { aim: [0, 32, 0.4], spread: 170, reach: 14, strength: 0.7, bounce: 0.2 }, thin);
}
