// The body of any car, from a few measures. Lengths along a car are metres from
// its front bumper, as in any data sheet. In the model its nose is at -z, x is
// the driver's side and y is up. The windows are dark panes laid on the paint, so
// nothing inside has to be drawn, and there is no gap that light could show through.

import { AHEAD, BEHIND, DOWN, LEFT, Model, UP, curve, mix, r3, rad, span } from '../../lot-13/sedan/lib.mjs';

export const OWN = { color: 'own', shine: 0.9, mirror: 0.25 }; // whatever color the thing has in stage.json
export const GLASS = { color: '#1a2129', shine: 1, mirror: 0.5 };
export const BLACK = { color: '#17181b', shine: 0.35 }; // plastic
export const CHROME = { color: '#a9aeb8', shine: 0.85, mirror: 0.55 };
export const DARK = { color: '#08090b' };
export const RED = { color: '#8a1014', shine: 0.9 };
export const AMBER = { color: '#c8641c', shine: 0.8 };
export const LAMP = { color: '#c3c8ca', shine: 1, mirror: 0.3 };
export const WHITE = { color: '#e9e9e2' };

const S = [-1, -0.93, -0.8, -0.58, -0.3, 0, 0.3, 0.58, 0.8, 0.93, 1];
const ROWS = [0, 0.3, 0.58, 0.82, 1]; // of the sides, from the sill to the windows
const SWELL = [[0.15, 0.93], [0.3, 0.965], [0.5, 0.985], [0.7, 1], [0.85, 0.995], [1, 0.955]]; // how far out the sides are, by how far up
const PANES = [0.05, 0.5]; // heights of a window: its lower edge and its middle

export class Car extends Model {
  constructor(spec) {
    super();
    const { long, wide, nose, tail, belt, sill = 0.2, swell = SWELL, front, back, frontBend = 3, backBend = 3.4, screen, end, roof, axles, radius, arch = radius + 0.045 } = spec;
    this.spec = spec;
    this.z = (along) => along - long / 2;
    const along = (points) => { const at = curve(points); return (z) => at(z + long / 2); };
    Object.assign(this, { sill, frontBend, backBend, arch, radius, axles: axles.map(this.z) });
    [this.nose, this.tail] = [this.z(nose), this.z(tail)]; // where the sides turn into the front and the back
    this.half = along(spec.plan ?? [[0, wide * 0.46], [nose + 0.5, wide * 0.495], [long * 0.5, wide * 0.5], [tail - 0.5, wide * 0.495], [long, wide * 0.47]]);
    this.belt = along(belt);
    this.swell = curve(swell);
    this.frontZ = this.asPainted(front, this.nose);
    this.backZ = this.asPainted(back, this.tail);
    this.roofY = along(roof.map(([at, y]) => [at, y]));
    this.roofX = along(roof.map(([at, , x]) => [at, x]));
    this.screen = screen.map(this.z);
    this.end = end.map(this.z);
    this.crown = spec.crown ?? 0.045;
  }

  /** How far out the front or the back is by height, straight from one row of its paint to the next, so that what lies on the paint fits it. */
  asPainted(points, z) {
    const smooth = curve(points.map(([y, at]) => [y, this.z(at)]));
    const rows = ROWS.map((v) => mix(this.sill, this.belt(z), v));
    return (y) => {
      let i = 0;
      while (i < rows.length - 2 && y > rows[i + 1]) i++;
      return mix(smooth(rows[i]), smooth(rows[i + 1]), (y - rows[i]) / (rows[i + 1] - rows[i]));
    };
  }

  // ---- Places on it
  side(z, y) { return this.half(z) * this.swell(y / this.belt(z)); }
  low(z) {
    const axle = this.axles.find((at) => Math.abs(z - at) < this.arch);
    return axle === undefined ? this.sill : Math.max(this.sill, this.radius + Math.sqrt(this.arch ** 2 - (z - axle) ** 2));
  }
  onFront(x, y, out = 0) {
    const s = Math.min(1, Math.abs(x / this.side(this.nose, y)));
    return [x, y, mix(this.frontZ(y), this.nose, s ** this.frontBend) - out];
  }
  onBack(x, y, out = 0) {
    const s = Math.min(1, Math.abs(x / this.side(this.tail, y)));
    return [x, y, mix(this.backZ(y), this.tail, s ** this.backBend) + out];
  }
  pillarA(v) { return mix(this.screen[0], this.screen[1], v); }
  pillarD(v) { return mix(this.end[0], this.end[1], v); }
  /** The part with the windows: how far back, and how far up from the belt to the roof, 0 to 1. */
  house(z, v, out = 0) {
    const over = Math.min(Math.max(z, this.screen[1]), this.end[1]);
    const y = this.belt(z);
    return [mix(this.side(z, y) - 0.01, this.roofX(over), v ** 1.1) + 0.016 * Math.sin(Math.PI * v) + out, mix(y, this.roofY(over), v), z];
  }
  windscreen(v, s, out = 0) {
    const [x, y, z] = this.house(this.pillarA(v), v);
    const k = 1 - s * s;
    return [s * x, y + mix(this.spec.cowl ?? 0.04, this.crown, v) * k + out * 0.6, z - (this.spec.bow ?? 0.13) * k * (1 - 0.4 * v) - out];
  }
  backWindow(v, s, out = 0) {
    const [x, y, z] = this.house(this.pillarD(v), v);
    const hatch = this.end[0] >= this.tail - 0.001; // then it goes on from the back, round the same corners
    const foot = hatch ? (this.backZ(this.belt(this.tail)) - this.tail) * (1 - Math.abs(s) ** this.backBend) : 0.1 * (1 - s * s);
    return [s * x, y + this.crown * (1 - s * s) * v + out * 0.4, z + mix(foot, (this.spec.endBow ?? 0.07) * (1 - s * s), v) + out];
  }
  /** Places along a side from a to b, with enough of them round a wheel. */
  along(a, b, n) {
    const round = this.axles.flatMap((axle) => [...span(-90, 90, 9).map((k) => axle + this.arch * 0.9999 * Math.sin(rad(k))), axle - this.arch - 0.004, axle + this.arch + 0.004]).filter((z) => z > a + 0.001 && z < b - 0.001);
    const even = span(a, b, n).filter((z, i, all) => i === 0 || i === all.length - 1 || !round.some((o) => Math.abs(o - z) < 0.09));
    return [...round, ...even].sort((p, q) => p - q);
  }

  // ---- The parts that every car has
  /** paint for the body, and top for what is above the belt. */
  shell({ paint = OWN, top = paint, roof = top, hood = paint } = {}) {
    const { nose, tail } = this;
    const zs = this.along(nose, tail, 11);
    this.skin('side', LEFT, ROWS.map((v) => zs.map((z) => { const y = mix(this.low(z), this.belt(z), v); return [this.side(z, y), y, z]; })), { ...paint, mirrored: true });
    const rows = (at, z) => ROWS.map((v) => { const y = mix(this.sill, this.belt(z), v); return S.map((s) => at.call(this, s * this.side(z, y), y)); });
    this.skin('front', AHEAD, rows(this.onFront, nose), paint);
    this.skin('back', BEHIND, rows(this.onBack, tail), paint);
    // The bonnet runs from the edge of the front to the foot of the windscreen.
    const foot = this.screen[0];
    const edge = S.map((s) => this.onFront(s * this.side(nose, this.belt(nose)), this.belt(nose)));
    const rise = this.spec.rise ?? 0.07;
    this.skin('bonnet', UP, [0, 0.12, 0.35, 0.65, 1].map((t) => {
      const z = mix(nose, foot, t);
      return S.map((s, i) => [s * this.side(z, this.belt(z)), this.belt(z) + mix(rise * Math.min(1, t / 0.35) ** 0.6, this.spec.cowl ?? 0.04, t) * (1 - s * s), mix(edge[i][2], this.windscreen(0, s)[2], t)]);
    }), hood);
    if (this.end[0] < tail - 0.001) {
      const last = S.map((s) => this.onBack(s * this.side(tail, this.belt(tail)), this.belt(tail)));
      this.skin('boot lid', UP, [0, 0.5, 0.9, 1].map((t) => {
        const z = mix(this.end[0], tail, t);
        return S.map((s, i) => [s * (this.side(z, this.belt(z)) - 0.01 * (1 - t)), this.belt(z) + 0.03 * (1 - s * s) * (1 - t ** 4), mix(this.backWindow(0, s)[2], last[i][2], t)]);
      }), paint);
    }
    this.skin('roof', UP, [0, 0.12, 0.5, 0.88, 1].map((t) => S.map((s) => {
      const [from, to] = [this.windscreen(1, s), this.backWindow(1, s)];
      const z = mix(this.screen[1], this.end[1], t);
      return [s * this.house(z, 1)[0], this.house(z, 1)[1] + this.crown * (1 - s * s) + 0.02 * (1 - s ** 4) * Math.min(1, Math.min(t, 1 - t) * 6), mix(from[2], to[2], t)];
    })), roof);
    for (const axle of this.axles) {
      const ks = span(-100, 100, 9);
      this.skin('wheel well', DOWN, [0.45, 0.97].map((k) => ks.map((a) => [this.half(axle) * k, Math.max(this.sill, this.radius + this.arch * Math.cos(rad(a))), axle + this.arch * Math.sin(rad(a))])), { ...DARK, mirrored: true });
      this.skin('inside of the wheel well', LEFT, [this.sill - 0.04, this.radius + this.arch].map((y) => [axle - this.arch - 0.02, axle + this.arch + 0.02].map((z) => [this.half(axle) * 0.6, y, z])), { ...DARK, mirrored: true });
    }
    this.add('underside', { block: [this.spec.wide * 0.8, 0.06, this.spec.long - 0.5], at: [0, this.sill - 0.05, 0], ...DARK });
    this.windows(top);
  }

  /** Windows between two places each. The first begins at the windscreen pillar if its start is null, the last ends at the rear one if its end is. */
  windows(paint) {
    const { windows = [], glassTop = 0.88, post = 0.07, endPost = 0.16, glass = GLASS } = this.spec;
    const edges = windows.map(([a, b]) => [a === null ? (v) => this.pillarA(v) + post : () => this.z(a), b === null ? (v) => this.pillarD(v) - (Array.isArray(endPost) ? mix(...endPost, v) : endPost) : () => this.z(b)]);
    const lines = [(v) => this.pillarA(v), ...edges.flat(), ...(this.spec.panels ?? []).map((at) => () => this.z(at)), (v) => this.pillarD(v)];
    const rows = [0, ...PANES, glassTop, 1];
    this.skin('round the windows', LEFT, rows.map((v) => lines.map((line) => this.house(line(v), v))), { ...paint, mirrored: true });
    for (const edge of edges) this.skin('window', LEFT, [...PANES, glassTop].map((v) => edge.map((line) => this.house(line(v), v, 0.008))), { ...glass, mirrored: true });
    const X = [-0.94, -0.6, 0, 0.6, 0.94];
    this.skin('round the windscreen', AHEAD, [0, 0.05, 0.5, 0.95, 1].map((v) => [-1, ...X, 1].map((s) => this.windscreen(v, s))), paint);
    this.skin('windscreen', AHEAD, [0.05, 0.5, 0.95].map((v) => X.map((s) => this.windscreen(v, s, 0.008))), glass);
    this.skin('foot of the windscreen', UP, [-0.05, 0.05].map((v) => X.map((s) => { const [x, y, z] = this.windscreen(Math.max(0, v), s, 0.014); return v < 0 ? [x, y - 0.004, z - 0.07] : [x, y, z]; })), BLACK);
    const { backGlass = [0.1, 0.9, 0.86] } = this.spec; // from how far up to how far up, and how wide
    const B = (backGlass ? [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((s) => s * backGlass[2]) : [-0.8, -0.4, 0, 0.4, 0.8]);
    const heights = backGlass ? [0, backGlass[0], mix(backGlass[0], backGlass[1], 0.5), backGlass[1], 1] : [0, 0.35, 0.7, 1];
    this.skin('round the back window', BEHIND, heights.map((v) => [-1, ...B, 1].map((s) => this.backWindow(v, s))), paint);
    if (backGlass) this.skin('back window', BEHIND, heights.slice(1, 4).map((v) => B.map((s) => this.backWindow(v, s, 0.008))), glass);
  }

  // ---- Details
  both(name, part) { this.add(name, { ...part, mirrored: true }); }
  /** A patch on the front or the back from one place across to another, between two heights that can change along the way. */
  patch(name, on, xs, lower, upper, out, style) {
    const at = on === 'front' ? this.onFront : this.onBack;
    const list = (value) => (Array.isArray(value) ? value : xs.map(() => value));
    const [lo, hi] = [list(lower), list(upper)];
    // It bends where the paint under it does, or that would show through.
    const middle = (Math.min(...lo) + Math.max(...hi)) / 2;
    const half = this.side(on === 'front' ? this.nose : this.tail, middle);
    const [first, last] = [Math.min(xs[0], xs.at(-1)), Math.max(xs[0], xs.at(-1))];
    const bends = S.map((s) => s * half).filter((x) => x > first + 0.02 && x < last - 0.02 && !xs.some((other) => Math.abs(other - x) < 0.03));
    const across = [...xs, ...bends].sort((a, b) => (xs[0] < xs.at(-1) ? a - b : b - a));
    const between = (values, x) => { let i = 0; while (i < xs.length - 2 && (x - xs[i + 1]) * (xs[1] - xs[0]) > 0) i++; return mix(values[i], values[i + 1], (x - xs[i]) / (xs[i + 1] - xs[i])); };
    const rows = 2 + Math.floor(Math.max(...hi.map((value, i) => value - lo[i])) / 0.09);
    this.skin(name, on === 'front' ? AHEAD : BEHIND, span(0, 1, rows).map((v) => across.map((x) => at.call(this, x, mix(between(lo, x), between(hi, x), v), out))), style);
  }
  /** A light on both sides of the back, with a dark edge round it, or it would get lost on a red car. */
  backLight(xs, lower, upper, style = RED, out = 0.012) {
    const list = (value, more) => (Array.isArray(value) ? value : xs.map(() => value)).map((y) => y + more);
    const wider = xs.map((x, i) => x + (i === 0 ? -0.014 : i === xs.length - 1 ? 0.012 : 0));
    this.patches('edge of the light', 'back', wider, list(lower, -0.014), list(upper, 0.014), out - 0.004, { color: '#17110f', shine: 0.5 });
    this.patches('back light', 'back', xs, lower, upper, out, style);
  }
  /** A headlight: dark glass with bright round lamps in it. lamps: [across, up, size] of each. */
  headlight(xs, lower, upper, lamps, out = 0.012) {
    this.patches('headlight', 'front', xs, lower, upper, out, { color: '#59616a', shine: 1, mirror: 0.35 });
    for (const [x, y, size] of lamps) this.both('lamp', { ball: [size, size, 0.04], at: [x, y, r3(this.onFront(x, y, out - 0.002)[2])], turn: [0, -r3((Math.atan2(this.onFront(x + 0.03, y)[2] - this.onFront(x - 0.03, y)[2], 0.06) * 180) / Math.PI), 0], round: 10, steps: 4, color: '#dfe4e6', shine: 1 });
  }
  /** The same on both sides. */
  patches(name, on, xs, ...rest) { for (const way of [1, -1]) this.patch(name, on, xs.map((x) => x * way), ...rest); }
  /** A line along one side at a height, or at one for each place: a crease, a strip of chrome, a sill. */
  strip(name, from, to, y, thick, style, { out = 0.002, n = 5, thin = false } = {}) {
    const height = typeof y === 'function' ? y : () => y;
    this.both(name, { tube: span(this.z(from), this.z(to), n).map((z) => [this.side(z, height(z)) + out, height(z), z, thick]), round: 4, steps: 1, ...(thin && { thin }), ...style });
  }
  /** A flat band along one side, such as black plastic under the doors. */
  band(name, from, to, low, high, style, out = 0.006) {
    const zs = this.along(this.z(from), this.z(to), 4);
    this.skin(name, LEFT, [0, 0.5, 1].map((v) => zs.map((z) => { const y = Math.max(mix(low, high, v), this.low(z)); return [this.side(z, y) + out, y, z]; })), { ...style, mirrored: true });
  }
  /** The gaps round the doors, as thin lines, which stay whole from far away. */
  seams(...places) {
    for (const at of places) {
      const z = this.z(at);
      this.both('line of a door', { tube: ROWS.map((v) => mix(this.low(z), this.belt(z), v)).map((y) => [this.side(z, y), y, z, 0.007]), round: 3, steps: 1, thin: true, ...DARK });
    }
  }
  handles(y, ...places) {
    for (const at of places) {
      const [style, long] = [this.spec.handle ?? OWN, 0.17];
      this.both('door handle', { tube: [[0, -0.004], [0.03, 0.022], [long - 0.03, 0.022], [long, -0.004]].map(([d, out]) => [this.side(this.z(at + d), y) + out, y, this.z(at + d), 0.024]), round: 4, steps: 1, ...style });
    }
  }
  mirrors(at, { style = OWN, size = [0.2, 0.13, 0.09], up = 0.06 } = {}) {
    const z = this.z(at);
    const [x, y] = this.house(z, 0);
    this.both('mirror', { ball: size, at: [r3(x + size[0] * 0.42), r3(y + up), z], turn: [0, -12, 0], round: 8, steps: 5, ...style });
    this.both('mirror glass', { block: [size[0] * 0.78, size[1] * 0.7, 0.01], at: [r3(x + size[0] * 0.44), r3(y + up - size[1] * 0.35), r3(z + size[2] * 0.48)], turn: [0, -12, 0], ...GLASS });
    this.both('foot of the mirror', { tube: [[x - 0.03, y - 0.005, z, 0.03], [x + size[0] * 0.2, y + up * 0.7, z, 0.03]], round: 4, steps: 1, ...BLACK });
  }
  roundLamp(on, x, y, size, style = LAMP, ring = CHROME, out = 0) {
    const way = on === 'front' ? -1 : 1;
    const z = (on === 'front' ? this.onFront(x, y, out) : this.onBack(x, y, out))[2];
    if (ring) this.both('ring of a lamp', { ball: [size * 1.16, size * 1.16, 0.07], at: [x, y, r3(z)], round: 12, steps: 5, ...ring });
    this.both('lamp', { ball: [size, size, 0.08], at: [x, y, r3(z + way * 0.012)], round: 12, steps: 5, ...style });
  }
  /** A Spanish number plate: white, blue at its left end, four numbers and three letters. */
  plate(on, y, { out = 0.012, wide = 0.52, tall = 0.11, x = 0 } = {}) {
    const way = on === 'front' ? -1 : 1;
    const z = (on === 'front' ? this.onFront(x, y, out) : this.onBack(x, y, out))[2];
    const flat = (from, to, low, high, off) => [low, high].map((v) => [from, to].map((u) => [x - way * u * wide, y + v * tall, z + way * off])); // u goes from the left, as you read it
    this.skin('number plate', on === 'front' ? AHEAD : BEHIND, flat(-0.5, 0.5, -0.5, 0.5, 0), WHITE);
    this.skin('its blue end', on === 'front' ? AHEAD : BEHIND, flat(-0.5, -0.41, -0.5, 0.5, 0.004), { color: '#2347a8' });
    for (const u of [-0.34, -0.235, -0.13, -0.025, 0.14, 0.245, 0.35]) this.skin('number', on === 'front' ? AHEAD : BEHIND, flat(u - 0.032, u + 0.032, -0.3, 0.3, 0.004), { color: '#22242a' });
  }
  /** A bumper of chrome or rubber across, as old cars have. */
  bumper(on, y, thick, out, style = CHROME, reach = 0.97) {
    const at = on === 'front' ? this.onFront : this.onBack;
    const half = this.side(on === 'front' ? this.nose : this.tail, y) * reach;
    this.add('bumper', { tube: [-1, -0.93, -0.6, 0, 0.6, 0.93, 1].map((s) => [...at.call(this, s * half, y, out), thick]), round: 6, steps: 1, ...style });
  }
  /** A line on the back that follows it, such as the edge of the boot lid. */
  seamOn(on, points) {
    const at = on === 'front' ? this.onFront : this.onBack;
    this.add('line of a lid', { tube: points.map(([x, y]) => [...at.call(this, x, y, 0.001), 0.007]), round: 3, steps: 1, thin: true, ...DARK });
  }
  wiper(on, from, to) {
    const at = (([v, s]) => (on === 'front' ? this.windscreen(v, s, 0.022) : this.backWindow(v, s, 0.022)));
    this.add('wiper', { tube: [from, to].map((place) => [...at(place), 0.014]), round: 3, steps: 1, ...DARK });
  }
  rails(from, to, style = BLACK, up = 0.05) {
    const at = (d, lift) => { const [x, y] = this.house(this.z(d), 1); return [x - 0.05, y + lift, this.z(d), 0.03]; };
    this.both('roof rail', { tube: [at(from, 0), at(from + 0.12, up), at((from + to) / 2, up + 0.005), at(to - 0.12, up), at(to, 0)], round: 5, steps: 1, ...style });
  }
  /** A box with round corners, seen from above, that gets smaller towards its top. rows: [height, share of its size]. */
  pod(name, [x, y, at], [wide, long], rows, style, square = 4) {
    const loop = (share) => span(0, 360, 21).map((a) => {
      const [c, s] = [Math.cos(rad(a)), Math.sin(rad(a))];
      const r = (Math.abs(c) ** square + Math.abs(s) ** square) ** (-1 / square) * share;
      return [x + (c * r * wide) / 2, s * r * (long / 2) * (share < 0.01 ? 0 : 1) + this.z(at)];
    });
    this.skin(name, UP, rows.map(([up, share]) => loop(share).map(([across, z]) => [across, y + up, z])), style);
  }
  antenna(at, long = 0.3) {
    const [, y] = this.house(this.z(at), 1);
    this.add('antenna', { tube: [[0, y + this.crown, this.z(at), 0.01], [0, y + this.crown + long, this.z(at) + long * 0.7, 0.006]], round: 3, steps: 1, ...DARK });
  }
  /** Black plastic round the wheels, as on cars that look as if they could leave the road. */
  flares(style = BLACK, wide = 0.055) {
    for (const axle of this.axles) {
      const ks = span(-104, 104, 11);
      const ring = (reach, out) => ks.map((k) => { const [y, z] = [Math.max(this.sill, this.radius + reach * Math.cos(rad(k))), axle + reach * Math.sin(rad(k))]; return [this.side(Math.max(this.nose, Math.min(this.tail, z)), y) + out, y, z]; });
      this.skin('flare', LEFT, [ring(this.arch + wide, 0.002), ring(this.arch + wide * 0.4, 0.018), ring(this.arch - 0.004, 0.012), ring(this.arch - 0.01, -0.06)], { ...style, mirrored: true });
    }
  }

  /** Four wheels. The kind of rim is one of RIMS, and spare puts one more somewhere. */
  wheels(kind, { tyre = 0.2, rim = 0.66, style } = {}) {
    for (const axle of this.axles) this.wheel(kind, [this.half(axle) - 0.035, this.radius, axle], { tyre, rim, style });
  }
  wheel(kind, [x, y, z], { tyre = 0.2, rim = 0.66, style, facing = 'side', mirrored = true } = {}) {
    const R = this.radius;
    const n = 16;
    // a: degrees round the wheel, r: from its middle, out: beyond its outer face
    const at = (a, r, out) => {
      const [across, up] = [r * Math.sin(rad(a)), r * Math.cos(rad(a))];
      return facing === 'side' ? [x + out, y + up, z + across] : facing === 'back' ? [x + across, y + up, z + out] : [x - across, y + up, z - out];
    };
    const way = { side: LEFT, back: BEHIND, front: AHEAD }[facing];
    const ring = (r, out, from = 0, to = 360, count = n) => span(from, to, count + 1).map((a) => at(a, r, out));
    const put = (name, rows, look) => this.skin(name, way, rows, { ...look, ...(mirrored && { mirrored }) });
    const TYRE = { color: '#191a1d', shine: 0.14 };
    this.add('tread', { skin: [ring(R, -tyre), ring(R, -0.02)].map((row) => (facing === 'side' ? [...row].reverse() : row)), ...TYRE, ...(mirrored && { mirrored }) });
    put('tyre', [ring(R, -0.02), ring(R * 0.93, 0), ring(R * rim, -0.012)], TYRE);
    RIMS[kind]({ R: R * rim, at, ring, put, style });
  }
}

const ALLOY = { color: '#b4b8be', shine: 0.8, mirror: 0.2 };
/** What is inside a tyre. */
const RIMS = {
  five: ({ R, at, ring, put, style = ALLOY }) => {
    put('behind the spokes', [ring(R, -0.012), ring(0.02, -0.05)], { color: '#1c1e22' });
    put('rim', [ring(R, -0.01), ring(R * 0.88, -0.016)], style);
    for (let k = 0; k < 5; k++) put('spoke', [[-13, 0.04], [-9, 0.9]].map(([a, r]) => [k * 72 + a * (r < 0.1 ? 5 : 1), k * 72 - a * (r < 0.1 ? 5 : 1)].map((b) => at(b, R * r, r < 0.1 ? 0.004 : -0.012))), style);
  },
  ten: ({ R, at, ring, put, style = ALLOY }) => {
    put('behind the spokes', [ring(R, -0.012), ring(0.02, -0.05)], { color: '#1c1e22' });
    put('rim', [ring(R, -0.01), ring(R * 0.9, -0.016)], style);
    for (let k = 0; k < 10; k++) put('spoke', [[-9, 0.2], [-5.5, 0.92]].map(([a, r]) => [k * 36 + a, k * 36 - a].map((b) => at(b, R * r, -0.01))), style);
    put('hub', [ring(R * 0.24, -0.004, 0, 360, 8), ring(0.002, 0.002, 0, 360, 8)], style);
  },
  cover: ({ R, at, ring, put, style = { color: '#9da2a8', shine: 0.5 } }) => {
    put('cover', [ring(R, -0.01), ring(R * 0.8, 0.002), ring(0.002, 0.012)], style);
    for (let k = 0; k < 7; k++) put('slot', [0.5, 0.78].map((r) => [-9, 9].map((a) => at(k * 51.4 + a, R * r, r < 0.6 ? 0.011 : 0.006))), { color: '#22242a' });
  },
  steel: ({ R, ring, put, style = { color: '#d9d6cc', shine: 0.4 } }) => {
    put('rim', [ring(R, -0.008), ring(R * 0.8, -0.03), ring(R * 0.55, -0.012), ring(R * 0.42, -0.012)], style);
    put('hub cap', [ring(R * 0.46, -0.012), ring(R * 0.36, 0.018), ring(0.002, 0.03)], CHROME);
  },
  black: ({ R, ring, put, style = { color: '#2b2d31', shine: 0.3 } }) => {
    put('rim', [ring(R, -0.008), ring(R * 0.8, -0.03), ring(R * 0.5, -0.01), ring(R * 0.3, -0.004), ring(0.002, -0.004)], style);
  },
};
