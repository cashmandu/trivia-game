// The night sky over Barcelona: node sky.mjs. One dome for every place Carter sees it from: the arrival street, the glass elevator,
// the museum's windows and the auction hall's. Its lights are the city's glow in the haze, thin clouds lit from below, a moon with a halo,
// and stars. The bright stars are the real ones, where they stand over Barcelona on a late January evening.
import { mix, rng } from './kit.mjs'; import { before, dropModel, putThings, saveModel } from './save.mjs';
const ROOF = [-150, -30]; // where Carter sees the edge of the museum's roof when she looks up. A high cloud there looks like smoke from it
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
  const out = []; const place = (yaw, up, d) => { const [a, e] = [yaw * rad, up * rad]; return [eye[0] + Math.sin(a) * Math.cos(e) * d, eye[1] + Math.sin(e) * d, eye[2] + Math.cos(a) * Math.cos(e) * d]; }; const whole = (p) => p.map(Math.round), fine = (p) => p.map((v) => Math.round(v * 10) / 10);
  // The clear sky, in rows. Next to each other, places of the same colour are one piece. Each row reaches a little under the next, so that no line shows between them.
  const field = (y0, y1, wide, ups, d) => {
    for (let k = 1; k < ups.length; k++) {
      const mid = (ups[k - 1] + ups[k]) / 2; let run = null; const n = Math.round((y1 - y0) / wide);
      const end = (yaw) => { const line = [run.from]; while (yaw - line.at(-1) > 6) line.push(line.at(-1) + 5); line.push(yaw); out.push({ skin: [ups[k - 1] - 0.12, ups[k]].map((up) => line.map((q) => whole(place(q, up, d)))), color: run.c }); };
      for (let i = 0; i < n; i++) { const yaw = y0 + i * wide; const c = step(clear(yaw + wide / 2 + north, mid, moon)); if (run?.c === c) continue; if (run) end(yaw); run = { c, from: yaw }; } end(y1);
    }
  };
  const ups = [-3]; while (ups.at(-1) < top) { const d = ups.at(-1); ups.push(Math.min(top, d + (d < 9 ? 0.5 : d < 20 ? 0.8 : d < 34 ? 1.4 : d < 50 ? 3 : 6))); } field(from, to, 1, ups, far);
  const moonYaw = MOON - north; const near = Array.from({ length: 41 }, (_, i) => moon - 8 + i * 0.4); field(moonYaw - 8, moonYaw + 8, 0.5, near, far * 0.997);
  // Stars: bright ones, and a few faint ones where the lamps of the city do not drown them.
  const r = rng(seed); const faint = Array.from({ length: Math.round((to - from) / 0.9) }, () => ({ b: from + north + (to - from) * r(), up: 7 + (top - 7) * r() ** 1.25, m: 2.6 + 1.7 * r(), color: r() < 0.25 ? GOLD : BLUE }));
  for (const s of [...inSky, ...faint]) { const yaw = ((((s.b - north - from) % 360) + 360) % 360) + from; if (yaw > to || s.up < 3 || s.up > top) continue; const shows = clamp(1.05 - (s.m + 7 / (s.up + 4)) / 5.2, 0, 1); const by = Math.hypot((yaw - moonYaw) * Math.cos(s.up * rad), s.up - moon); if (shows < 0.12 || by < 5) continue; const size = far * (0.0054 + 0.0026 * clamp((2.2 - s.m) / 3)); out.push({ ball: Array(3).fill(Math.round(size * 10) / 10), at: fine(place(yaw, s.up, far * 0.985)), color: mix(clear(s.b, s.up, moon), s.color, clamp(0.42 + shows)), round: 4, steps: 2 }); }
  // The moon, with its seas.
  const size = far * moonSize; out.push({ ball: [size, size, size], at: fine(place(moonYaw, moon, far * 0.96)), color: '#fbf4de', round: 16, steps: 10 });
  for (const [x, y, w, h, c] of [[-0.18, 0.2, 0.34, 0.3, '#d9d2c0'], [0.14, 0.22, 0.26, 0.24, '#cfc8b8'], [0.24, 0.0, 0.2, 0.26, '#d9d2c0'], [-0.26, -0.06, 0.3, 0.34, '#e0d9c6']]) { const d = far * 0.96 - size * 0.5 - 1; const deg = (moonSize * 0.96) / rad; const [cy, cu] = [moonYaw + x * deg, moon + y * deg]; const [hw, hh] = [(w * deg) / 2, (h * deg) / 2]; out.push({ skin: [[fine(place(cy - hw * 0.5, cu - hh, d)), fine(place(cy + hw * 0.5, cu - hh, d))], [fine(place(cy - hw, cu, d)), fine(place(cy + hw, cu, d))], [fine(place(cy - hw * 0.5, cu + hh, d)), fine(place(cy + hw * 0.5, cu + hh, d))]], color: c }); }
  // Thin clouds, lit from below by the city and at the edge by the moon.
  const ragged = noise(seed + 2); let layer = 0; const LAYERS = [[0, 0.3, 0.3, 0.75], [0.3, 0.55, 0.75, 1], [0.55, 0.78, 1, 0.7], [0.78, 1, 0.7, 0.3]];
  const wisp = (mid, up, long, thick, k, tilt) => { layer++; const d = far * (0.975 - 0.0004 * layer); const n = Math.max(4, Math.round(long / 2.2)); const line = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const yaw = mid + (u - 0.5) * long; const body = Math.sin(Math.PI * u) ** 0.7 * (0.35 + 0.9 * ragged(yaw / 3.1 + layer * 9.7, layer * 3.3)); return [yaw, up + tilt * (u - 0.5) * long + 0.7 * thick * (ragged(yaw / 7 + layer * 4.1, 9) - 0.5), thick * body]; });
    for (const [a, b, da, db] of LAYERS) {
      let run = null; const end = () => { if (run) out.push({ skin: [run.low, run.high], color: run.c }); };
      for (let i = 1; i <= n; i++) {
        const [p, q] = [line[i - 1], line[i]]; const yaw = (p[0] + q[0]) / 2, h = (p[1] + q[1]) / 2; const ends = Math.min(1, Math.min(i - 0.5, n - i + 0.5) / (n * 0.28)); const low = clamp(1 - h / 26);
        const lit = mix(mix('#6f7098', '#d8a184', low), mix('#4d5788', '#8d7690', low), (a + b) / 2); const byMoon = Math.exp(-((Math.hypot(yaw - moonYaw, h - moon) / 9) ** 2)); // warm below, cool on top, silver by the moon
        const c = step(mix(clear(yaw + north, h, moon), mix(lit, '#c3cbe8', 0.55 * byMoon), k * ends * (da + db) * 0.5), 4); const at = ([s, y, t], share) => whole(place(s, y + t * share, d));
        if (run?.c !== c) { end(); run = { c, low: [at(p, a)], high: [at(p, b)] }; } run.low.push(at(q, a)); run.high.push(at(q, b));
      } end();
    } };
  for (let yaw = from + 6; yaw < to - 6; yaw += 17 + 15 * r()) { const up = 5.5 + 21 * r() ** 1.3; const [long, tilt] = [24 + 26 * r(), 0.05 * (r() - 0.35)]; const mid = clamp(yaw, from + long / 2 + 1, to - long / 2 - 1); const count = 3 + Math.floor(3 * r()); for (let i = 0; i < count; i++) wisp(mid + (r() - 0.5) * long * 0.7, up + (i - count / 2) * (0.7 + 0.7 * r()), long * (0.45 + 0.5 * r()), 0.6 + (0.05 * up + 0.5) * r(), 0.26 + 0.26 * r(), tilt); }
  for (let yaw = from + 9; yaw < to - 9; yaw += 13 + 9 * r()) wisp(yaw, 2.6 + 2.6 * r(), 14 + 12 * r(), 0.5 + 0.5 * r(), 0.3 + 0.2 * r(), 0);
  for (let yaw = from + 12; yaw < to - 12; yaw += 30 + 20 * r()) { const up = 33 + 24 * r(); if (up > top - 6 || (yaw > ROOF[0] && yaw < ROOF[1])) continue; for (let i = 0; i < 3; i++) wisp(yaw + (r() - 0.5) * 16, up + i * (1.6 + r()), 26 + 16 * r(), 1.6 + 1.8 * r(), 0.36 + 0.18 * r(), 0.08 * (r() - 0.3)); }
  return out;
}

// The museum's windows look 4 degrees past where the elevator's glass does, so that the moon keeps its place in both.
const NORTH = MOON - 27, TURN = 4, EYE = 104.63, FAR = 1499; const SIZE = [2 * FAR, 1603, 2 * FAR];
saveModel('city-sky', 'The night over Barcelona, all the way round: haze that the city lights, thin clouds, the moon and the stars. Carries its own light.', SIZE, parts({ from: -180, to: 180, top: 88, north: NORTH, moon: 13, eye: [0, EYE, 0], far: FAR }));
const old = before('stage.json').rooms; const sky = (at, more = {}) => ({ label: 'Sky', shape: 'model', size: SIZE, at, facing: TURN, color: '#141a34', model: 'models/city-sky.json', covers: false, glow: true, ...more });
for (const room of ['museum', 'auction']) putThings(room, { 'night sky': { ...old[room].things['night sky'], size: SIZE } });
// The hills and the little lit church were one model with the old sky.
const was = before('models/elevator-city-sky.json'); const hills = was.parts.slice(was.parts.findIndex((p) => p.ball?.[0] === 50) + 1); saveModel('elevator-city-hills', 'Outside the elevator: the hills behind the city, with their small lit church. Carries its own light.', was.size, hills); dropModel('elevator-city-sky');
for (const [room, x, z] of [['elevator', 0, 0], ['lobby', -3.4, 14.88]]) putThings(room, { hills: { ...old[room].things['night sky'], label: 'Hills', model: 'models/elevator-city-hills.json' }, 'night sky': sky([x, Math.round((1.6 - EYE) * 100) / 100, z]) });
