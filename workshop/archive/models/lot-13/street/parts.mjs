// What the street across from the elevator is made of: a whole house from a short description, shops, doors, washing lines, lamps.
import { Front, IRON, Model, PALE, SHADE, WOOD, dim, mix } from './kit.mjs';
export const plaster = (color, spots = 0.05) => ({ color, speckle: [color, mix(color, '#ffffff', spots), dim(color, 1 - spots), color], grain: [0.5, 0.35, 0.5] });
export function makers({ STREET, F, r, lamp, front, tiles, furnished, WARM, night }) {
  const warm = () => WARM[Math.floor(r() * WARM.length)];
  /** A shop: a wide window full of light under a sign and an awning. */
  function shop(f, s, w, { color = '#2f4a3f', awning = null, wares = ['#c8553d', '#e0b050', '#4f7f7a', '#efe0bb', '#8a4a2c'], high = 3.1 } = {}) {
    const paint = { color, shine: 0.2 }; const hole = { s, w, y: 0.45, h: high - 0.45 }; f.cut(hole, 0.3, paint); f.box(s - w / 2 - 0.14, s + w / 2 + 0.14, 0, 0.45, 0, 0.08, paint); f.box(s - w / 2 - 0.2, s + w / 2 + 0.2, high, high + 0.55, 0, 0.16, paint, { under: SHADE });
    f.plate(s - w * 0.3, s + w * 0.3, high + 0.17, high + 0.39, 0.17, { color: '#e8c070', speckle: ['#e8c070', color, '#e8c070'], grain: [0.12, 0.3, 1], glow: true });
    f.room(hole, 0.3, '#ffc063', { depth: 2.4, wide: 0.05, floor: 0.4, tall: high, dark: 0.8, lamp: [0, 0.85], back: ({ a, b, floor, far, near }) => { const g = (c) => ({ color: c, glow: true }); for (let k = 0; k < 4; k++) { f.plate(a + 0.1, b - 0.1, floor + 0.3 + k * 0.6, floor + 0.7 + k * 0.6, far + 0.05, { ...g(wares[0]), speckle: wares, grain: [0.16, 0.42, 1] }); f.plate(a + 0.1, b - 0.1, floor + 0.24 + k * 0.6, floor + 0.3 + k * 0.6, far + 0.06, g('#6b4326')); } f.box(a + 0.15, b - 0.15, floor, floor + 0.55, near - 0.7, near - 0.15, g('#8a5a34'), { top: { ...g(wares[1]), speckle: wares, grain: 0.14 }, under: null }); } });
    for (let k = 0; k <= Math.round(w / 1.1); k++) { const q = s - w / 2 + (w * k) / Math.round(w / 1.1); f.box(q - 0.045, q + 0.045, 0.45, high, -0.2, -0.1, paint, { top: null, under: null }); } f.box(s - w / 2, s + w / 2, high - 0.65, high - 0.57, -0.2, -0.1, paint);
    if (awning) { const n = Math.round(w / 0.34); for (let i = 0; i < n; i++) { const [a, b] = [s - w / 2 - 0.1 + ((w + 0.2) * i) / n, s - w / 2 - 0.1 + ((w + 0.2) * (i + 1)) / n]; const c = { color: i % 2 ? '#efe2c4' : awning }; f.m.quad(f.p(a, high - 0.25, 1.25), f.p(b, high - 0.25, 1.25), f.p(b, high + 0.5, 0.17), f.p(a, high + 0.5, 0.17), c); f.m.quad(f.p(a, high - 0.5, 1.25), f.p(b, high - 0.5, 1.25), f.p(b, high - 0.25, 1.25), f.p(a, high - 0.25, 1.25), c); f.m.quad(f.p(a, high + 0.5, 0.17), f.p(b, high + 0.5, 0.17), f.p(b, high - 0.25, 1.25), f.p(a, high - 0.25, 1.25), { color: dim(c.color, 0.7) }); } }
    lamp(f.p(s, high - 0.75, 0.55), { reach: 7, strength: 0.75, bounce: 0.35 }, [0.2, 0.24, 0.2]);
  }
  /** A street door under an arch, with a light over it. */
  function door(f, s, { w = 1.7, h = 3.4, arch = 'round', color = '#5b3a22', trim = PALE } = {}) { const hole = { s, w, y: 0, h, arch }; const line = f.cut(hole, 0.4); f.surround(hole, 0.28, 0.14, trim, { sill: false }); f.m.skin([line.map(([q]) => f.p(q, 0, -0.38)), line.map(([q, up]) => f.p(q, Math.min(up, h - w * 0.42), -0.38))], { color, stones: { size: [0.42, 0.8], joint: 0.05, rough: 0.1, uneven: 0, even: true, colors: [color, dim(color, 0.88)], gap: dim(color, 0.5) } }); f.m.skin([line.map(([q, up]) => f.p(q, Math.min(up, h - w * 0.42), -0.38)), line.map(([q, up]) => f.p(q, up, -0.38))], { color: '#ffc566', glow: true }); }
  /**
   * A whole house. x: [west, east]. wall: what it is built of. bays: where its windows are. floors: for each floor from the first,
   * { w, h, arch, bars, balcony, shutters, plants, lit, sill }. eave and ridge: metres above the street.
   */
  function house(name, { x: [x0, x1], wall, trim = PALE, bays, floors, eave, ridge = eave + 1.5, ground, band = trim, frame = WOOD, roof, side = null, wave = null, cornice = 'brackets', quoins = null, depth = 8, bloom = ['#c8443a', '#e07a9a', '#e8b04a'] }) {
    const low = new Model(`elevator-street-${name}-low`), high = new Model(`elevator-street-${name}-high`); const fl = front(low, { wave }), fh = front(high, { wave }); ground?.(fl, low);
    floors.forEach((spec, i) => {
      const f = i < 2 ? fl : fh; const base = F[i + 1];
      for (const [k, s] of (spec.bays ?? bays).entries()) {
        const { w = 1.15, h = 2.4, arch, bars = [2, 3], balcony = 0, shutters = null, plants = 0, lit = 0.6, scene = null, sill = balcony ? 0.12 : 0.75, belly = 0, bow = 0, wide = 0.6, iron = IRON } = { ...spec, ...(spec.each?.(k, s) ?? {}) }; const hole = { s, w, y: base + sill, h, arch }; const on = scene ? true : r() < lit;
        f.cut(hole, 0.3); f.surround(hole, 0.17, 0.09, trim, { sill: !balcony }); f.panes(hole, 0.3, { lit: on ? warm() : null, bars, frame, thick: 0.07, room: { wide: Math.max(0.05, Math.min(0.7, s - w / 2 - x0 - 0.12, x1 - s - w / 2 - 0.12)), floor: base + 0.05, tall: Math.min(eave - 0.12, base + Math.max(3.2, sill + h + 0.15)), dark: 0.6, lamp: [(r() - 0.5) * 0.5, 0.84], back: scene ? (ctx) => scene(f, ctx, k) : on ? furnished(f, { curtain: r() < 0.55 ? ['#e8d3a0', '#c9705a', '#d9c7a8', '#8fae9a'][Math.floor(r() * 4)] : null }) : null } });
        if (shutters) f.shutters(hole, { color: shutters }); if (balcony) f.balcony(s, w + wide * 2, base + 0.08, balcony, { slab: trim, belly, bow, iron, each: 0.19, thick: 0.026 });
        if (plants && r() < plants) { const c = bloom[Math.floor(r() * bloom.length)]; if (balcony) f.plants(s - w / 2 - wide + 0.15, s + (r() < 0.5 ? 0 : w / 2 + wide - 0.15), base + 0.15, balcony - 0.2, { r, bloom: c, high: 0.55 }); else f.plants(s - w / 2, s + w / 2, base + sill, 0.22, { r, bloom: c, high: 0.34, hang: 0.15 }); }
      }
      if (band && i) f.box(x0, x1, base - 0.12, base + 0.03, 0, 0.12, band, { under: SHADE });
    });
    fl.box(x0, x1, F[1] - 0.25, F[1], 0, 0.26, trim, { under: SHADE }); fl.wall(x0, x1, 0, F[3], wall); fh.wall(x0, x1, F[3], eave, wall);
    if (quoins) for (const [s, way] of [[x0, 1], [x1, -1]]) for (let up = 5; up < eave - 0.5; up += 0.74) for (const f of [up < F[3] ? fl : fh]) f.box(...[s, s + way * (Math.round(up / 0.74) % 2 ? 0.62 : 0.42)].sort((a, b) => a - b), up, up + 0.36, 0, 0.07, quoins, { under: null });
    if (cornice === 'brackets') { fh.teeth(x0, x1, eave - 0.34, eave - 0.06, 0.6, 0.55, 0.16, 0.6, { color: '#6b4a30' }); fh.box(x0 - 0.05, x1 + 0.05, eave - 0.06, eave + 0.08, -0.3, 0.72, { color: '#8a6242' }, { under: { color: '#5a3d28' }, top: night('#b06a4c') }); } else if (cornice) { fh.teeth(x0, x1, eave - 0.45, eave - 0.2, 0.34, 0.42, 0.18, 0.34, trim); fh.box(x0, x1, eave - 0.2, eave + 0.05, 0, 0.5, trim, { under: SHADE }); fh.box(x0, x1, eave + 0.05, eave + 0.2, -0.3, 0.62, trim, { top: night('#cbb78e') }); }
    if (roof) roof(high, fh); else tiles(high, x0 - 0.1, x1 + 0.1, eave + 0.08, ridge, 9 - 0.72, 9 + 4.2);
    for (const [f, way] of [[new Front(high, { origin: [x0, STREET, 9 + depth], along: [0, -1] }), 'west'], [new Front(high, { origin: [x1, STREET, 9], along: [0, 1] }), 'east']]) { // the gables, up to the tiles, and a board along their edge
      const at = (z) => (way === 'west' ? 9 + depth - z : z - 9); const slope = (ridge - eave - 0.08) / 4.92; const line = [[9 - 0.72, eave + 0.08], [9, eave + 0.08 + 0.72 * slope], [9 + 4.2, ridge], [9 + depth, eave + 0.08]].sort((a, b) => at(a[0]) - at(b[0])); const inner = line.filter(([z]) => z >= 9); const own = side === way ? wall : night(wall.color, 0.8);
      f.m.skin([inner.map(([z]) => f.p(at(z), eave)), inner.map(([z, up]) => f.p(at(z), up))], own); if (side !== way) f.wall(0, depth, eave - 1.6, eave, own); f.m.skin([line.map(([z, up]) => f.p(at(z), up - 0.2, 0.1)), line.map(([z, up]) => f.p(at(z), up + 0.01, 0.1))], night('#8a6242', 0.8));
    }
    let wing = null; if (side) for (const [model, from, to] of [[low, 0, F[3]], [high, F[3], eave]]) { const f = new Front(model, side === 'west' ? { origin: [x0, STREET, 9 + depth], along: [0, -1] } : { origin: [x1, STREET, 9], along: [0, 1] }); for (let i = 1; i < 6; i++) if (F[i] >= from && F[i] < to - 1) for (const s of [2, 5.4]) { const hole = { s, w: 1, y: F[i] + 0.8, h: Math.min(2, eave - F[i] - 1.5) }; const on = r() < 0.5; f.cut(hole, 0.22); f.surround(hole, 0.14, 0.07, trim); f.panes(hole, 0.22, { lit: on ? warm() : null, bars: [2, 2], frame, room: { floor: F[i] + 0.05, tall: Math.min(eave - 0.12, F[i] + 3.2), depth: 1.7, wide: 0.4 } }); if (r() < 0.6) f.plants(s - 0.5, s + 0.5, F[i] + 0.8, 0.2, { r, bloom: bloom[1], high: 0.34 }); } f.wall(0, depth, from, to, wall); wing = f; }
    return { low, high, fl, fh, side: wing };
  }
  /** Washing on a line between two places, [s, up, out]. */
  const washing = (m, f, a, b, colors = ['#efe6d0', '#c8553d', '#7fa3b0', '#e8c070', '#efe6d0', '#6f8f6a']) => { m.rod([f.p(...a), f.p(...b)], 0.02, { color: '#8a8272' }); const n = colors.length; for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.6); const at = a.map((v, k) => v + (b[k] - v) * t); const [w, h] = [0.36 + 0.2 * r(), 0.55 + 0.4 * r()]; f.plate(at[0] - w / 2, at[0] + w / 2, at[1] - h, at[1], at[2], { color: colors[i] }); } };
  /** Little lamps on a string that hangs a bit. */
  const bulbs = (m, f, a, b, sag = 0.5, n = 9) => { const pts = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const at = a.map((v, k) => v + (b[k] - v) * t); at[1] -= sag * 4 * t * (1 - t); return f.p(...at); }); m.rod(pts, 0.02, { color: '#2a2622' }); for (const p of pts.slice(1, -1)) m.ball([p[0], p[1] - 0.07, p[2]], [0.15, 0.18, 0.15], { color: '#ffe2a0', glow: true, round: 6, steps: 3 }); };
  /** A small lamp on the wall beside a window. */
  const sconce = (f, s, up, light = {}) => { f.m.rod([f.p(s, up + 0.1, 0), f.p(s, up + 0.1, 0.28)], 0.04, IRON); lamp(f.p(s, up, 0.32), { reach: 6.6, strength: 1.05, ...light }, [0.24, 0.32, 0.24]); };
  return { shop, door, house, washing, bulbs, sconce };
}
