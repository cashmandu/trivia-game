// Mockup of a real night sky over Barcelona: node sky.mjs <game folder>. Changes only the copy it is given.
// The same sky everywhere: over the street, from the elevator and through the windows upstairs. The city under it stays as it is.
// The stars are the real ones, where they stand over Barcelona on a late January evening, when the moon comes up where the game has it.
import { readFileSync, writeFileSync } from 'node:fs';
import { dim, mix, rng } from './kit.mjs';
const [folder] = process.argv.slice(2); const lot = `${folder}/scenarios/lot-13`; const stage = JSON.parse(readFileSync(`${lot}/stage.json`));
const rad = Math.PI / 180; const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)); const LATITUDE = 41.4, SIDEREAL = 5.1; const MOON = 71; // the way to the moon, degrees from north
const smooth = (t) => t * t * (3 - 2 * t);
/** Soft, wide unevenness, the same every time. */
function noise(seed) { const r = rng(seed); const v = Array.from({ length: 256 }, () => r()); return (x, y) => { const [i, j] = [Math.floor(x), Math.floor(y)]; const [a, b] = [smooth(x - i), smooth(y - j)]; const at = (p, q) => v[(((p * 57 + q * 131) % 256) + 256) % 256]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; }
// From the haze over the lamps of the city up to the dark.
const TONES = [[-5, '#8f6a68'], [0, '#86656a'], [1.5, '#755e70'], [4, '#595378'], [7, '#424878'], [11, '#303d6c'], [17, '#1f315f'], [26, '#152650'], [40, '#0e1c42'], [62, '#0a1533'], [90, '#081028']];
const tone = (d) => { const i = Math.max(1, TONES.findIndex(([at]) => at >= d)); const [[a, p], [c, q]] = [TONES[i - 1], TONES[i]]; return mix(p, q, clamp((d - a) / (c - a))); };
const uneven = noise(4);
/** The colour of the clear sky, `b` degrees from north and `up` degrees above the horizon. */
function clear(b, up, moon) {
  const crowd = 0.25 + 0.75 * Math.exp(-(((((b - 47 + 540) % 360) - 180) / 48) ** 2)); // the middle of the city glows most
  let c = mix(tone(up), '#d99a66', 0.34 * crowd * Math.exp(-Math.max(0, up) / 4.2) * (0.8 + 0.4 * uneven(b / 14, 3)));
  const far = Math.hypot((((b - MOON + 540) % 360) - 180) * Math.cos(up * rad), up - moon); return mix(c, '#aebbe6', 0.2 * Math.exp(-((far / 9) ** 2)) + 0.3 * Math.exp(-((far / 3.2) ** 2)));
}
const step = (c, k = 3) => `#${[1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) / k) * k).toString(16).padStart(2, '0')).join('')}`;
// The bright stars: hours, degrees, brightness (lower is brighter), colour.
const [BLUE, WHITE, GOLD, RED] = ['#cfdcff', '#f2f4ff', '#ffe2b4', '#ffc08a'];
const STARS = [[11.06, 61.75, 1.8, GOLD], [11.03, 56.38, 2.3, WHITE], [11.9, 53.69, 2.4, WHITE], [12.26, 57.03, 3.3, WHITE], [12.9, 55.96, 1.8, WHITE], [13.4, 54.93, 2.2, WHITE], [13.79, 49.31, 1.9, BLUE], // the Plough
  [2.53, 89.26, 2, GOLD], [14.85, 74.16, 2.1, RED], [15.35, 71.83, 3, WHITE], // the Pole Star and its guards
  [0.68, 56.54, 2.2, GOLD], [0.15, 59.15, 2.3, WHITE], [0.95, 60.72, 2.2, BLUE], [1.43, 60.24, 2.7, WHITE], [1.91, 63.67, 3.4, BLUE], // Cassiopeia
  [5.92, 7.41, 0.5, RED], [5.24, -8.2, 0.1, BLUE], [5.42, 6.35, 1.6, BLUE], [5.8, -9.67, 2.1, BLUE], [5.68, -1.94, 1.8, BLUE], [5.6, -1.2, 1.7, BLUE], [5.53, -0.3, 2.2, BLUE], [5.59, -5.9, 2.8, BLUE], // Orion
  [6.75, -16.72, -1.4, WHITE], [6.38, -17.96, 2, BLUE], [7.14, -26.39, 1.8, WHITE], [6.98, -28.97, 1.5, BLUE], [7.4, -29.3, 2.4, BLUE], [7.65, 5.22, 0.4, WHITE], [7.45, 8.29, 2.9, BLUE], // the two dogs
  [7.58, 31.89, 1.6, WHITE], [7.76, 28.03, 1.1, GOLD], [6.63, 16.4, 1.9, WHITE], [6.38, 22.51, 2.9, RED], [6.73, 25.13, 3, GOLD], [5.28, 46, 0.1, GOLD], [5.99, 44.95, 1.9, WHITE], [5.99, 37.21, 2.6, WHITE], [4.95, 33.17, 2.7, GOLD], [5.44, 28.61, 1.7, BLUE], // the Twins, the Charioteer
  [4.6, 16.51, 0.9, RED], [3.79, 24.1, 2.9, BLUE], [3.82, 24.05, 3.6, BLUE], [3.75, 24.11, 3.7, BLUE], [3.77, 24.37, 3.9, BLUE], [3.41, 49.86, 1.8, WHITE], [3.14, 40.96, 2.1, BLUE], [3.08, 53.51, 2.9, GOLD], [3.72, 47.79, 3, BLUE], // the Bull, the Seven Sisters, Perseus
  [2.12, 23.46, 2, GOLD], [1.91, 20.81, 2.6, WHITE], [0.14, 29.09, 2.1, BLUE], [1.16, 35.62, 2.1, RED], [2.06, 42.33, 2.3, GOLD], [23.06, 15.21, 2.5, BLUE], [23.08, 28.08, 2.4, RED], [0.22, 15.18, 2.8, BLUE], [0.73, -17.99, 2, GOLD], [3.04, 4.09, 2.5, RED],
  [10.14, 11.97, 1.4, BLUE], [10.33, 19.84, 2, GOLD], [11.24, 20.52, 2.6, WHITE], [9.76, 23.77, 3, GOLD], [9.46, -8.66, 2, GOLD], [20.69, 45.28, 1.3, WHITE], [21.31, 62.59, 2.5, WHITE], [17.94, 51.49, 2.2, GOLD]];
const inSky = STARS.map(([h, d, m, color]) => { const [t, e, l] = [(SIDEREAL - h) * 15 * rad, d * rad, LATITUDE * rad]; const s = Math.sin(l) * Math.sin(e) + Math.cos(l) * Math.cos(e) * Math.cos(t); return { up: Math.asin(s) / rad, b: (Math.atan2(-Math.cos(e) * Math.sin(t), Math.sin(e) * Math.cos(l) - Math.cos(e) * Math.sin(l) * Math.cos(t)) / rad + 360) % 360, m, color }; });

/** The parts of the sky from yaw `from` to `to`, `north` degrees being the way north. `eye` is where one stands, in the model. */
function parts({ from, to, top, north, moon = 15, eye, far = 1500, moonSize = 0.033, seed = 7 }) {
  const out = []; const place = (yaw, up, d) => { const [a, e] = [yaw * rad, up * rad]; return [eye[0] + Math.sin(a) * Math.cos(e) * d, eye[1] + Math.sin(e) * d, eye[2] + Math.cos(a) * Math.cos(e) * d].map((v) => Math.round(v * 100) / 100); };
  const quad = (y0, y1, u0, u1, v0, v1, d, color) => out.push({ skin: [[place(y0, u0, d), place(y1, v0, d)], [place(y0, u1, d), place(y1, v1, d)]], color, glow: true });
  const field = (y0, y1, wide, ups, d) => { for (let k = 1; k < ups.length; k++) { const mid = (ups[k - 1] + ups[k]) / 2; let run = null; for (let i = 0; i < Math.round((y1 - y0) / wide); i++) { const yaw = y0 + (i + 0.5) * wide; const c = step(clear(yaw + north, mid, moon)); if (run && (run.c !== c || yaw - run.at > 18)) { out.push({ skin: [run.line.map((q) => place(q, ups[k - 1], d)), run.line.map((q) => place(q, ups[k], d))], color: run.c, glow: true }); run = null; } if (!run) run = { c, at: yaw, line: [y0 + i * wide] }; run.line.push(y0 + (i + 1) * wide); } if (run) out.push({ skin: [run.line.map((q) => place(q, ups[k - 1], d)), run.line.map((q) => place(q, ups[k], d))], color: run.c, glow: true }); } };
  const ups = [-3]; while (ups.at(-1) < top) { const d = ups.at(-1); ups.push(Math.min(top, d + (d < 9 ? 0.5 : d < 20 ? 0.8 : d < 34 ? 1.4 : d < 50 ? 3 : 6))); } field(from, to, 1, ups, far);
  const moonYaw = MOON - north; const near = Array.from({ length: 41 }, (_, i) => moon - 8 + i * 0.4); field(moonYaw - 8, moonYaw + 8, 0.5, near, far * 0.997);
  // Stars: bright ones, and a few faint ones where the lamps of the city do not drown them.
  const r = rng(seed); const faint = Array.from({ length: Math.round((to - from) / 2.2) }, () => ({ b: from + north + (to - from) * r(), up: 14 + (top - 14) * r() ** 1.2, m: 3.3 + 1.1 * r(), color: r() < 0.25 ? GOLD : BLUE }));
  for (const s of [...inSky, ...faint]) { const yaw = ((((s.b - north - from) % 360) + 360) % 360) + from; if (yaw > to || s.up < 3 || s.up > top) continue; const shows = clamp(1.05 - (s.m + 7 / (s.up + 4)) / 5.2, 0, 1); const by = Math.hypot((yaw - moonYaw) * Math.cos(s.up * rad), s.up - moon); if (shows < 0.12 || by < 5) continue; const size = far * (0.0054 + 0.0026 * clamp((2.2 - s.m) / 3)); out.push({ ball: [size, size, size], at: place(yaw, s.up, far * 0.985), color: mix(clear(s.b, s.up, moon), s.color, clamp(0.42 + shows)), glow: true, round: 4, steps: 2 }); }
  // The moon, with its seas.
  const size = far * moonSize; out.push({ ball: [size, size, size], at: place(moonYaw, moon, far * 0.96), color: '#fbf4de', glow: true, round: 16, steps: 10 });
  for (const [x, y, w, h, c] of [[-0.18, 0.2, 0.34, 0.3, '#d9d2c0'], [0.14, 0.22, 0.26, 0.24, '#cfc8b8'], [0.24, 0.0, 0.2, 0.26, '#d9d2c0'], [-0.26, -0.06, 0.3, 0.34, '#e0d9c6']]) { const d = far * 0.96 - size * 0.5 - 1; const deg = (moonSize * 0.96) / rad; const [cy, cu] = [moonYaw + x * deg, moon + y * deg]; const [hw, hh] = [(w * deg) / 2, (h * deg) / 2]; out.push({ skin: [[place(cy - hw * 0.5, cu - hh, d), place(cy + hw * 0.5, cu - hh, d)], [place(cy - hw, cu, d), place(cy + hw, cu, d)], [place(cy - hw * 0.5, cu + hh, d), place(cy + hw * 0.5, cu + hh, d)]], color: c, glow: true }); }
  // Thin clouds, lit from below by the city and at the edge by the moon.
  const ragged = noise(seed + 2); let layer = 0; const LAYERS = [[0, 0.3, 0.3, 0.75], [0.3, 0.55, 0.75, 1], [0.55, 0.78, 1, 0.7], [0.78, 1, 0.7, 0.3]];
  const wisp = (mid, up, long, thick, k, tilt) => { layer++; const d = far * (0.975 - 0.0004 * layer); const n = Math.max(4, Math.round(long / 2.2)); const line = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const yaw = mid + (u - 0.5) * long; const body = Math.sin(Math.PI * u) ** 0.7 * (0.35 + 0.9 * ragged(yaw / 3.1 + layer * 9.7, layer * 3.3)); return [yaw, up + tilt * (u - 0.5) * long + 0.7 * thick * (ragged(yaw / 7 + layer * 4.1, 9) - 0.5), thick * body]; });
    for (const [a, b, da, db] of LAYERS) for (let i = 1; i <= n; i++) { const [p, q] = [line[i - 1], line[i]]; const yaw = (p[0] + q[0]) / 2, h = (p[1] + q[1]) / 2; const ends = Math.min(1, Math.min(i - 0.5, n - i + 0.5) / (n * 0.28)); const low = clamp(1 - h / 26); const under = mix('#6f7098', '#d8a184', low), over = mix('#4d5788', '#8d7690', low); const sky = clear(yaw + north, h, moon); const byMoon = Math.exp(-((Math.hypot(yaw - moonYaw, h - moon) / 9) ** 2)); let c = mix(under, over, (a + b) / 2); c = mix(c, '#c3cbe8', 0.55 * byMoon); quad(p[0], q[0], p[1] + p[2] * a, p[1] + p[2] * b, q[1] + q[2] * a, q[1] + q[2] * b, d, step(mix(sky, c, k * ends * (da + db) * 0.5))); } };
  for (let yaw = from + 6; yaw < to - 6; yaw += 17 + 15 * r()) { const up = 5.5 + 21 * r() ** 1.3; const [long, tilt] = [24 + 26 * r(), 0.05 * (r() - 0.35)]; const mid = clamp(yaw, from + long / 2 + 1, to - long / 2 - 1); const count = 3 + Math.floor(3 * r()); for (let i = 0; i < count; i++) wisp(mid + (r() - 0.5) * long * 0.7, up + (i - count / 2) * (0.7 + 0.7 * r()), long * (0.45 + 0.5 * r()), 0.6 + (0.05 * up + 0.5) * r(), 0.26 + 0.26 * r(), tilt); }
  for (let yaw = from + 9; yaw < to - 9; yaw += 13 + 9 * r()) wisp(yaw, 2.6 + 2.6 * r(), 14 + 12 * r(), 0.5 + 0.5 * r(), 0.3 + 0.2 * r(), 0);
  for (let yaw = from + 12; yaw < to - 12; yaw += 30 + 20 * r()) { const up = 33 + 24 * r(); if (up > top - 6) continue; for (let i = 0; i < 3; i++) wisp(yaw + (r() - 0.5) * 16, up + i * (1.6 + r()), 26 + 16 * r(), 1.6 + 1.8 * r(), 0.36 + 0.18 * r(), 0.08 * (r() - 0.3)); }
  void dim; return out;
}
const save = (name, model) => { writeFileSync(`${lot}/models/${name}.json`, JSON.stringify(model)); console.log(name, model.parts.length, 'parts', (JSON.stringify(model).length / 1024).toFixed(0), 'KB'); }; const load = (name) => JSON.parse(readFileSync(`${lot}/models/${name}.json`));
const { elevator, lobby } = stage.rooms; const NORTH = MOON - 31; // the moon stands 31 degrees to the right of straight ahead
{ const model = load('elevator-city-sky'); const at = elevator.things['night sky'].at; const last = model.parts.findIndex((p) => p.ball?.[0] === 50); model.parts = [...parts({ from: -66, to: 66, top: 60, north: NORTH, eye: [-at[0], 1.6 - at[1], -at[2]] }), ...model.parts.slice(last + 1)]; save('elevator-city-sky', model); }
{ const model = load('city-sky'); model.parts = parts({ from: -180, to: 180, top: 88, north: MOON - 27, moon: 11, eye: [0, 104.63, 0], far: 1499 }); save('city-sky', model); }
{ const far = 1700; const low = far * Math.sin(3 * rad); save('street-sky', { about: 'A mockup: the sky over the street.', size: [far * 2, Math.round(far + low), far * 2], parts: parts({ from: -180, to: 180, top: 88, north: NORTH, eye: [0, low, 0], far }) }); lobby.things['street sky'] = { label: 'Sky', shape: 'model', size: [far * 2, Math.round(far + low), far * 2], at: [0, Math.round((1.6 - low) * 100) / 100, 0], color: '#141a34', model: 'models/street-sky.json', glow: true, covers: false }; }
writeFileSync(`${lot}/stage.json`, JSON.stringify(stage));
