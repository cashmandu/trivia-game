// The old stone houses across the lane: the same fronts as in the street she arrived in (models/house-front-*.json), with the light of
// their lanterns already in the paint, and without everything that can't be seen from the elevator.
import { readFileSync } from 'node:fs';
import { Block, EYE, STREET, LIT, dim, mix, rng, times } from './lib.mjs';
const GAME = new URL('../../../../../../', import.meta.url).pathname; // where the game is
const FRONT = 9; // north of the walls. Two metres less for what stands out of them would still be far enough
const WALLS = { a: { height: 9.33, size: [0.62, 0.31], colors: ['#c0a06a', '#ab8d5a', '#d0b27c', '#b69662'], gap: '#58452a' }, c: { height: 9.33, size: [0.56, 0.28], colors: ['#b8925c', '#a5804d', '#c9a56e', '#ad8a56'], gap: '#523d25' } };
const WARM = [1, 0.8, 0.52]; const NIGHT = [0.17, 0.19, 0.27];
/** The lanterns: where their flames are, metres above the street. */
const LANTERNS = [[-7.4, 4.15, 8.05], [0.55, 4.15, 8.05], [6.8, 4.15, 8.05], [3.1, 4.6, 16.2]];
/** The light on a place that faces n: the night sky, what the street and the museum throw back, and the lanterns. */
export function lightOn([x, y, z], [nx, ny, nz]) {
  const up = y - STREET; const back = 0.4 * (1 - 0.35 * Math.min(1, up / 11)) * (0.62 + 0.38 * Math.max(0, -nz) - 0.25 * Math.max(0, ny));
  let warm = back;
  for (const [lx, ly, lz] of LANTERNS) { const d = [lx - x, ly - up, lz - z]; const far = Math.hypot(...d); if (far > 8) continue; const facing = Math.max(0, (d[0] * nx + d[1] * ny + d[2] * nz) / far); warm += 0.85 * (1 - (far / 8) ** 2) ** 2 * (0.25 + 0.75 * facing); }
  const light = WARM.map((w, k) => NIGHT[k] * (0.7 + 0.5 * ny) + w * warm); const most = Math.max(...light); return light.map((v) => (most > 1.08 ? (v * 1.08) / most : v)); // the same colour, never brighter than the stone itself
}
const bearing = (x, z) => (Math.atan2(x - EYE[0], z - EYE[2]) * 180) / Math.PI;

/** One front of a house with its wall, its middle `at` east. mirrored turns it round, west for east. */
export function house(b, kind, at, { mirrored = false, lit = 0.5, seed = 1, cut = (x) => x } = {}) {
  const { parts, size: [width] } = JSON.parse(readFileSync(`${GAME}scenarios/lot-13/models/house-front-${kind}.json`)); const wall = WALLS[kind]; const r = rng(seed);
  const side = mirrored ? -1 : 1; const place = ([x, y, z]) => [at + side * x, STREET + y, FRONT + z];
  const seen = (x0, x1) => bearing(x1, FRONT) > -56 && bearing(x0, FRONT) < 56;
  // The wall, in fields of a few stones with a light of their own.
  const [w, h] = [wall.size[0] * 2, wall.size[1] * 3]; const west = at - width / 2;
  for (let x = Math.floor(west / w) * w; x < at + width / 2; x += w) for (let y = 0; y < wall.height; y += h) {
    const [x0, x1, y1] = [Math.max(west, x), Math.min(at + width / 2, x + w), Math.min(wall.height, y + h)]; if (!seen(x0, x1)) continue;
    const light = lightOn([(x0 + x1) / 2, STREET + (y + y1) / 2, FRONT], [0, 0, -1]);
    b.quad([x0, STREET + y, FRONT], [x1, STREET + y, FRONT], [x1, STREET + y1, FRONT], [x0, STREET + y1, FRONT], times(wall.colors[0], light), { stones: { size: wall.size, joint: 0.03, rough: 0.35, uneven: 0.35, colors: wall.colors.map((c) => times(c, light)), gap: times(wall.gap, light) } });
  }
  for (const p of parts) {
    const points = p.skin ? p.skin.flat() : p.tube ?? [p.at]; const xs = points.map(([x]) => at + side * x); if (!seen(Math.min(...xs) - 0.7, Math.max(...xs) + 0.7)) continue;
    // Painted lighter and a little wider than in the street: thin black bars before a lit room flicker while the city sinks past.
    const isBar = p.name === 'mullion' || p.name === 'crosspiece'; if (isBar) p.block = p.block.map((v) => (v === 0.05 ? 0.085 : v));
    const shade = (c, n) => times(isBar ? '#8a6a48' : p.color, lightOn(c, n));
    if (p.block) {
      const [bw, tall, bd] = p.block; const n = Math.max(1, Math.ceil(bw / 1.3)); const floors = tall > 2.5 ? Math.ceil(tall / 0.9) : 1; const bh = tall / floors; // what is long comes in pieces, so that the light on it can change
      for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) {
        const mid = place([p.at[0] + (i + 0.5 - n / 2) * (bw / n), p.at[1] + k * bh, p.at[2]]); const [x0, x1, y0, y1, z0, z1] = [mid[0] - bw / n / 2, mid[0] + bw / n / 2, mid[1], mid[1] + bh, mid[2] - bd / 2, mid[2] + bd / 2];
        const c = [mid[0], (y0 + y1) / 2, z0];
        b.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], shade(c, [0, 0, -1]));
        if (bd > 0.05) {
          if (k === floors - 1) b.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], shade(c, [0, 1, 0]));
          if (k === 0 && y0 - STREET > 3) b.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], shade(c, [0, -1, 0]));
          if (i === 0 && x0 > 0) b.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], shade(c, [-1, 0, 0]));
          if (i === n - 1 && x1 < 0) b.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], shade(c, [1, 0, 0]));
        }
      }
    } else if (p.name === 'pane') {
      const rows = p.skin.map((row) => (mirrored ? [...row].reverse() : row).map(place)); const upstairs = p.skin[0][0][1] > 4;
      b.skin(rows, upstairs && r() < lit ? LIT[Math.floor(r() * LIT.length)] : mix('#182033', '#3a3030', r() * 0.5));
    } else if (p.name === 'roof') {
      const [x0, x1] = [west, at + width / 2]; const eave = STREET + 9.54; const ridge = STREET + 10.9; const n = Math.round(width / 1.65); // tiles as far as the ridge
      for (let i = 0; i < n; i++) { const edge = (k, z) => { const x = x0 + ((x1 - x0) * k) / n; return k === 0 ? cut(x, z) : x; }; if (!seen(edge(i, 0), edge(i + 1, 0))) continue;
        for (let k = 0; k < 4; k++) { const step = (s) => [eave + (ridge - eave) * s, FRONT - 0.62 + 4.4 * s]; const [[y0, z0], [y1, z1]] = [step(k / 4), step((k + 1) / 4)]; const light = lightOn([edge(i + 0.5, z0), y0, z0], [0, 0.9, -0.4]).map((v) => v * 1.35 + 0.06);
          b.quad([edge(i, z0), y0, z0], [edge(i + 1, z0), y0, z0], [edge(i + 1, z1), y1, z1], [edge(i, z1), y1, z1], times('#b06a4c', light), { stones: { size: [0.3, 0.55], joint: 0.05, rough: 0, uneven: 0, colors: ['#b06a4c', '#a86246', '#b87254', '#a25e44'].map((c) => times(c, light)), gap: times('#7d4834', light) } }); } }
    } else {
      const c = place(points.reduce((sum, q) => sum.map((v, k) => v + q[k] / points.length), [0, 0, 0])); const color = shade(c, [0, 0.2, -0.9]);
      if (p.skin) b.skin(p.skin.map((row) => (mirrored ? [...row].reverse() : row).map(place)), color);
      else if (p.tube) b.rod(p.tube.map(place), p.tube[0][3], mix(color, '#2a2a30', 0.5));
      else if (p.loft) b.loft(place(p.at), p.loft, color, { round: 6 }); else b.ball(place(p.at), p.ball, color);
    }
  }
}
/** A side wall of a house, from one corner on the ground to the other, seen from its front, with some windows in it. */
function sideWall(b, from, to, height, kind, windows) {
  const wall = WALLS[kind]; const [dx, dz] = [to[0] - from[0], to[1] - from[1]]; const length = Math.hypot(dx, dz); const n = [dz / length, 0, -dx / length]; const at = (s, y, out = 0) => [from[0] + dx * s + n[0] * out, STREET + y, from[1] + dz * s + n[2] * out];
  const [across, up] = [Math.round(length / 1.2), 9];
  for (let i = 0; i < across; i++) for (let k = 0; k < up; k++) {
    const [s0, s1, y0, y1] = [i / across, (i + 1) / across, (height * k) / up, (height * (k + 1)) / up]; const light = lightOn(at((s0 + s1) / 2, (y0 + y1) / 2), n);
    b.quad(at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1), times(wall.colors[0], light), { stones: { size: wall.size, joint: 0.03, rough: 0.35, uneven: 0.35, colors: wall.colors.map((c) => times(c, light)), gap: times(wall.gap, light) } });
  }
  for (const [s, y, w, h, color] of windows) {
    const half = w / 2 / length; const light = lightOn(at(s, y + h / 2), n); const edge = 0.12 / length;
    b.quad(at(s - half - edge, y - 0.12, 0.05), at(s + half + edge, y - 0.12, 0.05), at(s + half + edge, y + h + 0.16, 0.05), at(s - half - edge, y + h + 0.16, 0.05), times('#d0b586', light));
    b.quad(at(s - half, y, 0.07), at(s + half, y, 0.07), at(s + half, y + h, 0.07), at(s - half, y + h, 0.07), color ?? '#1c2436');
    b.quad(at(s - 0.03 / length, y, 0.09), at(s + 0.03 / length, y, 0.09), at(s + 0.03 / length, y + h, 0.09), at(s - 0.03 / length, y + h, 0.09), '#2b1d13');
  }
}
function lantern(b, [x, y, z], wall) {
  const iron = '#2b2622'; const at = [x, STREET + y - 0.25, z];
  b.loft(at, [[0, 0.22, 0.22], [0.45, 0.4, 0.4]], '#fff0c8', { facets: true }); b.loft(at, [[0.45, 0.52, 0.52], [0.65, 0.2, 0.2], [0.79, 0.05, 0.05]], iron, { facets: true }); b.loft(at, [[-0.08, 0.1, 0.1], [0, 0.26, 0.26]], iron, { facets: true });
  b.rod([[x, STREET + y + 0.5, z], [x, STREET + y + 0.75, z], [wall[0], STREET + y + 0.75, wall[1]]], 0.05, iron).rod([[x, STREET + y + 0.62, z], [wall[0], STREET + y + 0.2, wall[1]]], 0.035, iron);
}
function chimney(b, [x, y, z], [w, h, d]) {
  const c = lightOn([x, STREET + y, z], [0, 0, -1]).map((v) => v * 1.3); const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, STREET + y, STREET + y + h, z - d / 2, z + d / 2]; const stone = '#b0946a';
  b.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], times(stone, c)); const s = x > 0 ? x0 : x1; const row = x > 0 ? [[s, z1], [s, z0]] : [[s, z0], [s, z1]];
  b.quad([row[0][0], y0, row[0][1]], [row[1][0], y0, row[1][1]], [row[1][0], y1, row[1][1]], [row[0][0], y1, row[0][1]], dim(times(stone, c), 0.75));
  b.quad([x0 - 0.06, y1, z0 - 0.06], [x1 + 0.06, y1, z0 - 0.06], [x1 + 0.06, y1 + 0.1, z0 - 0.06], [x0 - 0.06, y1 + 0.1, z0 - 0.06], times('#d0b586', c)).quad([x0 - 0.06, y1 + 0.1, z0 - 0.06], [x1 + 0.06, y1 + 0.1, z0 - 0.06], [x1 + 0.06, y1 + 0.1, z1 + 0.06], [x0 - 0.06, y1 + 0.1, z1 + 0.06], dim(times('#d0b586', c), 0.8));
  for (const dx of w > 0.7 ? [-0.22, 0.22] : [0]) b.loft([x + dx, y1 + 0.1, z], [[0, 0.24, 0.24], [0.32, 0.19, 0.19]], times('#a5684a', c));
}
const [WEST_END, EAST_END] = [1.2, 4]; // the lane between the two houses
/** West of the lane, and east of it. */
export function houses() {
  const west = new Block('elevator-city-house-west'); house(west, 'a', WEST_END - 6.6, { mirrored: true, lit: 0.75, seed: 4 });
  lantern(west, LANTERNS[0], [LANTERNS[0][0], FRONT]); lantern(west, LANTERNS[1], [LANTERNS[1][0], FRONT]); chimney(west, [-2.2, 10.2, 11.6], [0.95, 1.3, 0.7]); chimney(west, [-9.6, 10.1, 11.2], [0.7, 1.1, 0.7]);
  west.rod([[-5.2, STREET + 10.6, 12.6], [-5.2, STREET + 12.5, 12.6]], 0.04, '#34344a').rod([[-5.7, STREET + 12.3, 12.6], [-4.7, STREET + 12.3, 12.6]], 0.03, '#34344a').rod([[-5.5, STREET + 12, 12.6], [-4.9, STREET + 12, 12.6]], 0.03, '#34344a');
  const east = new Block('elevator-city-house-east'); house(east, 'c', EAST_END + 2.8, { lit: 0.8, seed: 9, cut: (x, z) => x - 0.15 + Math.max(0, z - FRONT) * 0.26 }); // its side wall runs slantwise, and the roof with it
  house(east, 'a', EAST_END + 5.6 + 6.6, { lit: 0.6, seed: 12 });
  lantern(east, LANTERNS[2], [LANTERNS[2][0], FRONT]);
  sideWall(east, [6.6, 19], [EAST_END, FRONT], 9.5, 'c', [[0.24, 5.4, 1, 1.7, LIT[1]], [0.55, 5.4, 1, 1.7], [0.83, 5.4, 1, 1.7, LIT[0]], [0.55, 1.3, 1, 1.6, LIT[3]]]); lantern(east, LANTERNS[3], [5.9, 16.2]);
  chimney(east, [5.6, 10.1, 11.4], [0.75, 1.2, 0.7]); chimney(east, [11.4, 10.2, 11.8], [0.95, 1.2, 0.7]);
  return [west, east];
}
