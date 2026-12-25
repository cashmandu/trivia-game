// MOCKUP ONLY, not part of the game. Three layers of light that go over any room,
// between the averaged feed and the small lettering on top of it:
//   shade  soft shade in corners and where things meet, and people shaped by the lamps near them
//   glow   lamps that glow, and the beams of spotlights in the air
//   film   deeper contrast, warm light and cool shade, and slightly darker corners of the lens
// None of them knows about a room or a story. All they use is what the renderer has already.
import { turnedToView, toView } from '../../engine/camera.js';
import { reaching } from '../../engine/lighting.js';
import { isShown } from '../../engine/mounts.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export const DEFAULTS = {
  shade: { strength: 1, near: 0.55, far: 1.9, people: 1 },
  glow: { halo: 1, beams: 1 },
  film: { strength: 1 },
};

export const STRONG = {
  shade: { strength: 1.25, near: 0.6, far: 2.2, people: 1.5 },
  glow: { halo: 1.6, beams: 1.8 },
  film: { strength: 1.8 },
};

export class Look {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    const size = width * height;
    this.rgb = new Float32Array(size * 3);
    // half size, for shade
    this.hw = width >> 1;
    this.hh = height >> 1;
    const half = this.hw * this.hh;
    this.pos = new Float32Array(half * 3);
    this.nor = new Float32Array(half * 3);
    this.kind = new Uint8Array(half); // 0 nothing, 1 gets shade, 2 only gives it
    this.ao = new Float32Array(half);
    this.tmp = new Float32Array(half);
    // glow, at a half, a quarter, an eighth and a sixteenth
    this.levels = [];
    for (let w = this.hw, h = this.hh, k = 0; k < 4; k++, w = Math.ceil(w / 2), h = Math.ceil(h / 2)) this.levels.push({ w, h, a: new Float32Array(w * h * 3), b: new Float32Array(w * h * 3) });
    this.qw = width >> 2;
    this.qh = height >> 2;
    this.air = new Float32Array(this.qw * this.qh * 3);
    this.airTmp = new Float32Array(this.qw * this.qh * 3);
    this.mask = new Float32Array(size);
    this.maskTmp = new Float32Array(size);
    this.spread = spiral(11);
    this.took = {};
  }

  draw(fine, over, stage, lamps, options) {
    const { rgb } = this;
    const { pixels } = over.surface;
    for (let i = 0, j = 0; i < pixels.length; i++, j += 3) {
      const p = pixels[i];
      rgb[j] = p & 255;
      rgb[j + 1] = (p >> 8) & 255;
      rgb[j + 2] = (p >> 16) & 255;
    }
    const time = (name, work) => {
      const start = performance.now();
      work();
      this.took[name] = performance.now() - start;
    };
    if (options.shade) time('shade', () => {
      this.corners(fine, over, options.shade);
      if (options.shade.people) this.people(over, stage, lamps, options.shade.people);
    });
    if (options.glow) time('glow', () => {
      if (options.glow.halo) this.halo(fine, over, lampsWithTheirThings(stage, lamps), options.glow.halo);
      if (options.glow.beams) this.beams(over, lamps, options.glow.beams);
    });
    if (options.film) time('film', () => this.film(fine, options.film.strength));
    for (let i = 0, j = 0; i < pixels.length; i++, j += 3) {
      let r = rgb[j];
      let g = rgb[j + 1];
      let b = rgb[j + 2];
      if (r < 0) r = 0;
      if (g < 0) g = 0;
      if (b < 0) b = 0;
      const most = r > g ? (r > b ? r : b) : g > b ? g : b;
      if (most > 255) {
        const k = 255 / most; // too bright for the screen: keep the hue, as the game does
        r *= k;
        g *= k;
        b *= k;
      }
      pixels[i] = ((255 << 24) | ((b + 0.5) << 16) | ((g + 0.5) << 8) | (r + 0.5)) >>> 0;
    }
  }

  /** Soft shade in corners and where things meet. */
  corners(fine, over, { strength, near, far }) {
    const { hw, hh, pos, nor, kind, ao, tmp, spread, width, rgb } = this;
    const wide = fine.surface.width;
    const { focal, centerX, centerY } = fine.view;
    const step = wide / hw; // pixels of the fine picture between two of these
    const way = fine.normals.map((flat) => (flat ? turnedToView(fine.view, ...flat.normal) : null));
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const px = i * step + 1;
        const py = j * step + 1;
        const from = py * wide + px;
        const at = j * hw + i;
        const d = fine.depth[from];
        if (d === 0) {
          kind[at] = 0;
          continue;
        }
        const f = 1 / d;
        pos[at * 3] = ((px + 0.5 - centerX) * f) / focal;
        pos[at * 3 + 1] = ((centerY - py - 0.5) * f) / focal;
        pos[at * 3 + 2] = f;
        const flat = fine.normals[fine.facing[from]];
        kind[at] = fine.glow[from] || flat?.upright ? 2 : 1;
        if (kind[at] === 2) continue;
        let n = way[fine.facing[from]];
        if (!n) {
          const s = fine.slopes;
          const length = Math.hypot(s[from * 3], s[from * 3 + 1], s[from * 3 + 2]) || 1;
          n = turnedToView(fine.view, s[from * 3] / length, s[from * 3 + 1] / length, s[from * 3 + 2] / length);
        }
        nor[at * 3] = n[0];
        nor[at * 3 + 1] = n[1];
        nor[at * 3 + 2] = n[2];
      }
    }
    const scale = focal / step;
    const count = spread.length / 2;
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const at = j * hw + i;
        ao[at] = 0;
        if (kind[at] !== 1) continue;
        const a = at * 3;
        const [x, y, z] = [pos[a], pos[a + 1], pos[a + 2]];
        const [nx, ny, nz] = [nor[a], nor[a + 1], nor[a + 2]];
        let total = 0;
        for (let ring = 0; ring < 2; ring++) {
          const reach = ring ? far : near;
          const pixels = Math.min((scale * reach) / z, ring ? 46 : 26);
          if (pixels < 1.2) continue;
          let sum = 0;
          for (let k = 0; k < count; k++) {
            const u = Math.round(i + spread[k * 2] * pixels);
            const v = Math.round(j + spread[k * 2 + 1] * pixels);
            if (u < 0 || v < 0 || u >= hw || v >= hh) continue;
            const q = v * hw + u;
            if (kind[q] === 0) continue;
            const dx = pos[q * 3] - x;
            const dy = pos[q * 3 + 1] - y;
            const dz = pos[q * 3 + 2] - z;
            const squared = dx * dx + dy * dy + dz * dz;
            if (squared >= reach * reach || squared < 1e-6) continue;
            const up = dx * nx + dy * ny + dz * nz - 0.012 * z;
            if (up <= 0) continue;
            const fade = 1 - squared / (reach * reach);
            sum += (up / Math.sqrt(squared)) * fade;
          }
          total += (sum / count) * (ring ? 0.85 : 1.7);
        }
        ao[at] = Math.min(1, total);
      }
    }
    // Even it out, without crossing from one thing to another behind it.
    for (let pass = 0; pass < 2; pass++) {
      this.blur(ao, tmp, 1, 0);
      this.blur(tmp, ao, 0, 1);
    }
    const { depth } = over;
    for (let y = 0; y < this.height; y++) {
      const fy = (y - 0.5) / 2;
      const y0 = Math.max(0, Math.floor(fy));
      const y1 = Math.min(hh - 1, y0 + 1);
      const ty = clamp(fy - y0, 0, 1);
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        const d = depth[index];
        if (d === 0) continue;
        const fx = (x - 0.5) / 2;
        const x0 = Math.max(0, Math.floor(fx));
        const x1 = Math.min(hw - 1, x0 + 1);
        const tx = clamp(fx - x0, 0, 1);
        let sum = 0;
        let weight = 0;
        const z = 1 / d;
        for (let k = 0; k < 4; k++) {
          const q = (k & 2 ? y1 : y0) * hw + (k & 1 ? x1 : x0);
          if (kind[q] !== 1) continue;
          const off = Math.abs(pos[q * 3 + 2] - z) / z;
          const w = ((k & 1 ? tx : 1 - tx) * (k & 2 ? ty : 1 - ty) + 0.02) * (off < 0.04 ? 1 : off < 0.12 ? 0.15 : 0.0001);
          sum += ao[q] * w;
          weight += w;
        }
        if (weight < 0.001) continue;
        if (this.isCard(over, index)) continue;
        const dark = smooth((z - 0.6) / 1.6) * (1 - Math.exp(-(sum / weight) * 1.9)) * 0.85 * strength;
        rgb[index * 3] *= 1 - dark * 0.94;
        rgb[index * 3 + 1] *= 1 - dark;
        rgb[index * 3 + 2] *= 1 - dark * 1.02;
      }
    }
  }

  isCard(over, index) {
    return this.cards?.[over.owner[index]] === 1;
  }

  blur(from, to, alongX, alongY) {
    const { hw, hh, pos, kind } = this;
    const WEIGHTS = [0.4, 0.24, 0.06];
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const at = j * hw + i;
        if (kind[at] !== 1) {
          to[at] = 0;
          continue;
        }
        const z = pos[at * 3 + 2];
        let sum = from[at] * WEIGHTS[0];
        let weight = WEIGHTS[0];
        for (let k = -2; k <= 2; k++) {
          if (k === 0) continue;
          const u = i + k * alongX;
          const v = j + k * alongY;
          if (u < 0 || v < 0 || u >= hw || v >= hh) continue;
          const q = v * hw + u;
          if (kind[q] !== 1 || Math.abs(pos[q * 3 + 2] - z) > z * 0.05) continue;
          const w = WEIGHTS[Math.abs(k)];
          sum += from[q] * w;
          weight += w;
        }
        to[at] = sum / weight;
      }
    }
  }

  /** People are flat pictures. Rounded by their outline, so that the side towards the lamps is lighter and the other one darker. */
  people(over, stage, lamps, strength) {
    const { width, height, rgb, mask, maskTmp } = this;
    const { owner, depth, view } = over;
    let id = 0;
    for (const thing of stage.things.values()) {
      id++;
      if (thing.shape !== 'card' || thing.glow || thing.swims || !isShown(thing) || thing.held !== null) continue;
      const [x, y, z] = [thing.at[0], thing.at[1] + thing.size[1] / 2, thing.at[2]];
      const [right, up, forward] = toView(view, [x, y, z]);
      if (forward < 0.4) continue;
      const tall = (thing.size[1] * view.focal) / forward;
      if (tall < 30) continue;
      const much = strength * Math.min(1, (tall - 30) / 40); // on anyone smaller it would only twinkle
      const cx = view.centerX + (right * view.focal) / forward;
      const cy = view.centerY - (up * view.focal) / forward;
      const reach = Math.max(thing.size[0], thing.size[1]) * view.focal / forward / 2 + 3;
      const left = clamp(Math.floor(cx - reach), 0, width);
      const end = clamp(Math.ceil(cx + reach), 0, width);
      const top = clamp(Math.floor(cy - tall * 0.56 - 2), 0, height);
      const bottom = clamp(Math.ceil(cy + tall * 0.56 + 2), 0, height);
      if (end - left < 4 || bottom - top < 8) continue;
      // Where its light comes from, seen from here.
      const from = [0, 0];
      let sum = 0;
      for (const lamp of lamps) {
        const amount = reaching(lamp, x, y, z, 0, 0, 0, true) * Math.max(...lamp.tint);
        if (amount <= 0) continue;
        const line = [lamp.x - x, lamp.y - y, lamp.z - z];
        const far = Math.hypot(...line) || 1;
        const seen = turnedToView(view, line[0] / far, line[1] / far, line[2] / far);
        from[0] += seen[0] * amount;
        from[1] += seen[1] * amount;
        sum += amount;
      }
      if (!sum) continue;
      const lx = (from[0] / sum) * 1.5;
      const ly = (from[1] / sum) * 0.7;
      const radius = clamp(Math.round(tall * 0.035), 1, 9);
      box(mask, maskTmp, width, left, top, end, bottom, radius, owner, id);
      for (let py = top; py < bottom; py++) {
        for (let px = left; px < end; px++) {
          const index = py * width + px;
          if (owner[index] !== id) continue;
          const a = mask[py * width + Math.max(left, px - 1)];
          const b = mask[py * width + Math.min(end - 1, px + 1)];
          const c = mask[Math.max(top, py - 1) * width + px];
          const d = mask[Math.min(bottom - 1, py + 1) * width + px];
          const nx = (a - b) * radius; // out of the outline
          const ny = (d - c) * radius;
          const turn = clamp((nx * lx + ny * ly) * 1.1, -1, 1);
          const k = 1 + much * (turn > 0 ? turn * 0.26 : turn * 0.5);
          rgb[index * 3] *= k;
          rgb[index * 3 + 1] *= k;
          rgb[index * 3 + 2] *= turn < 0 ? k + (1 - k) * 0.12 : k;
        }
      }
    }
  }

  /** What shines by itself also lights the lens around it. */
  halo(fine, over, lamps, strength) {
    const { levels, rgb, width, height } = this;
    const wide = fine.surface.width;
    const { glow } = fine;
    const { pixels } = fine.surface;
    const [first] = levels;
    first.a.fill(0);
    for (let j = 0; j < first.h; j++) {
      for (let i = 0; i < first.w; i++) {
        let [r, g, b] = [0, 0, 0];
        for (let v = 0; v < 4; v++) {
          for (let u = 0; u < 4; u++) {
            const from = (j * 4 + v) * wide + i * 4 + u;
            if (!glow[from]) continue;
            const p = pixels[from];
            const [pr, pg, pb] = [p & 255, (p >> 8) & 255, (p >> 16) & 255];
            const bright = pr * 0.35 + pg * 0.5 + pb * 0.15;
            const share = smooth((bright - 95) / 110);
            if (!share) continue;
            r += pr * share;
            g += pg * share;
            b += pb * share;
          }
        }
        const at = (j * first.w + i) * 3;
        first.a[at] = r / 16;
        first.a[at + 1] = g / 16;
        first.a[at + 2] = b / 16;
      }
    }
    // A wall that shines all over is a picture, not a lamp. Only what is brighter than all around it gets a halo.
    for (let k = 1; k < levels.length; k++) halve(levels[k - 1], levels[k]);
    const last = levels[levels.length - 1];
    soften(last.a, last.b, last.w, last.h);
    for (let j = 0; j < first.h; j++) {
      const fy = clamp((j + 0.5) / 8 - 0.5, 0, last.h - 1);
      const y0 = fy | 0;
      const y1 = Math.min(last.h - 1, y0 + 1);
      for (let i = 0; i < first.w; i++) {
        const fx = clamp((i + 0.5) / 8 - 0.5, 0, last.w - 1);
        const x0 = fx | 0;
        const x1 = Math.min(last.w - 1, x0 + 1);
        const at = (j * first.w + i) * 3;
        for (let n = 0; n < 3; n++) {
          const around = (last.a[(y0 * last.w + x0) * 3 + n] * (x0 + 1 - fx) + last.a[(y0 * last.w + x1) * 3 + n] * (fx - x0)) * (y0 + 1 - fy) + (last.a[(y1 * last.w + x0) * 3 + n] * (x0 + 1 - fx) + last.a[(y1 * last.w + x1) * 3 + n] * (fx - x0)) * (fy - y0);
          first.a[at + n] = Math.max(0, first.a[at + n] - around * 0.95) * 1.25;
        }
      }
    }
    this.bulbs(over, lamps, first);
    for (let k = 0; k < levels.length; k++) {
      const { w, h, a, b } = levels[k];
      if (k) halve(levels[k - 1], levels[k]);
      soften(a, b, w, h);
      soften(a, b, w, h);
    }
    const weights = [0.42, 0.52, 0.62, 0.6];
    for (let k = 0; k < levels.length; k++) this.add(levels[k].a, levels[k].w, levels[k].h, width / (this.hw >> k), weights[k] * strength, height);
  }

  /** Lamps whose bulb is a picture or a model without a glow of its own: a bright spot where the lamp is, as much of it as can be seen. */
  bulbs({ view, owner, surface: { width, height } }, lamps, { w, h, a }) {
    for (const { lamp, id } of lamps) {
      const [right, up, forward] = toView(view, [lamp.x, lamp.y, lamp.z]);
      if (forward < 0.5 || forward > 40) continue;
      if (lamp.toward) {
        const away = Math.hypot(view.eye[0] - lamp.x, view.eye[1] - lamp.y, view.eye[2] - lamp.z);
        const along = ((view.eye[0] - lamp.x) * lamp.towardX + (view.eye[1] - lamp.y) * lamp.towardY + (view.eye[2] - lamp.z) * lamp.towardZ) / away;
        if (along < lamp.outer) continue; // it shines another way
      }
      const x = view.centerX + (right * view.focal) / forward;
      const y = view.centerY - (up * view.focal) / forward;
      const size = clamp((0.16 * view.focal) / forward, 0.7, 9); // half of its width, in pixels
      let [seen, all, bright] = [0, 0, 0];
      for (let v = -2; v <= 2; v++) {
        for (let u = -2; u <= 2; u++) {
          const px = Math.round(x + u * size * 0.5);
          const py = Math.round(y + v * size * 0.5);
          all++;
          if (px >= 0 && py >= 0 && px < width && py < height && owner[py * width + px] === id) {
            seen++; // only a lamp that can be seen
            const at = (py * width + px) * 3;
            bright += this.rgb[at] * 0.3 + this.rgb[at + 1] * 0.55 + this.rgb[at + 2] * 0.15;
          }
        }
      }
      if (!seen) continue;
      const share = (seen / all) * Math.min(1.3, lamp.reach / 9) * 210 * smooth((bright / seen - 110) / 90); // and shines
      const half = size / 2;
      for (let j = Math.max(0, Math.floor(y / 2 - half - 1)); j < Math.min(h, y / 2 + half + 1); j++) {
        for (let i = Math.max(0, Math.floor(x / 2 - half - 1)); i < Math.min(w, x / 2 + half + 1); i++) {
          const near = clamp(half + 0.5 - Math.hypot(i + 0.5 - x / 2, j + 0.5 - y / 2), 0, 1);
          if (!near) continue;
          const at = (j * w + i) * 3;
          const most = Math.max(...lamp.tint);
          for (let n = 0; n < 3; n++) a[at + n] = Math.max(a[at + n], (lamp.tint[n] / most) * share * near);
        }
      }
    }
  }

  /** Add a small picture to the large one, smoothly. */
  add(small, w, h, step, share) {
    const { rgb, width, height } = this;
    const left = new Int32Array(width);
    const right = new Int32Array(width);
    const part = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      const fx = (x + 0.5) / step - 0.5;
      const x0 = clamp(Math.floor(fx), 0, w - 1);
      left[x] = x0 * 3;
      right[x] = Math.min(w - 1, x0 + 1) * 3;
      part[x] = clamp(fx - x0, 0, 1);
    }
    const row = new Float32Array(w * 3);
    for (let y = 0; y < height; y++) {
      const fy = (y + 0.5) / step - 0.5;
      const y0 = clamp(Math.floor(fy), 0, h - 1);
      const y1 = Math.min(h - 1, y0 + 1);
      const ty = clamp(fy - y0, 0, 1);
      let any = 0;
      for (let i = 0, a = y0 * w * 3, c = y1 * w * 3; i < row.length; i++) any += row[i] = (small[a + i] * (1 - ty) + small[c + i] * ty) * share;
      if (any < 0.5) continue; // nothing shines in this row
      for (let x = 0, at = y * width * 3; x < width; x++, at += 3) {
        const a = left[x];
        const b = right[x];
        const t = part[x];
        const r = rgb[at];
        const g = rgb[at + 1];
        const l = rgb[at + 2];
        if (r < 262) rgb[at] = r + (row[a] + (row[b] - row[a]) * t) * (1 - r / 262);
        if (g < 262) rgb[at + 1] = g + (row[a + 1] + (row[b + 1] - row[a + 1]) * t) * (1 - g / 262);
        if (l < 262) rgb[at + 2] = l + (row[a + 2] + (row[b + 2] - row[a + 2]) * t) * (1 - l / 262);
      }
    }
  }

  /** The beams of spotlights, as if there were a little dust in the air. */
  beams(over, lamps, strength) {
    const { qw, qh, air, airTmp } = this;
    const { view, depth } = over;
    air.fill(0);
    const { focal, centerX, centerY, eye } = view;
    let used = 0;
    for (const lamp of lamps) {
      if (!lamp.toward || lamp.half > 0.6 || lamp.reach < 4) continue;
      const [lx, ly, lz] = toView(view, [lamp.x, lamp.y, lamp.z]);
      if (Math.hypot(lx, ly, lz) > 26) continue;
      const [ax, ay, az] = turnedToView(view, ...lamp.toward);
      const { reach } = lamp;
      const outer = Math.cos(lamp.half * 0.85);
      const inner = Math.cos(lamp.half * 0.3);
      const tight = Math.min(2.4, (0.36 / lamp.half) ** 2); // a narrow beam is denser
      const [tr, tg, tb] = lamp.tint;
      // Which part of the picture its cone can be in.
      const squared = lx * lx + ly * ly + lz * lz;
      const la = lx * ax + ly * ay + lz * az;
      const area = coneArea(lx, ly, lz, ax, ay, az, lamp.half, reach, focal / 4, qw, qh);
      if (!area) continue;
      used++;
      for (let j = area.top; j < area.bottom; j++) {
        for (let i = area.left; i < area.right; i++) {
          const index = (j * 4 + 2) * this.width + i * 4 + 2;
          const d = depth[index];
          const far = d ? 1 / d : 60;
          let vx = (i * 4 + 2.5 - centerX) / focal;
          let vy = (centerY - j * 4 - 2.5) / focal;
          const length = Math.sqrt(vx * vx + vy * vy + 1);
          vx /= length;
          vy /= length;
          const vz = 1 / length;
          // The part of the line of sight that is near enough to the lamp.
          const mid = lx * vx + ly * vy + lz * vz;
          const gap = lx * lx + ly * ly + lz * lz - mid * mid;
          if (gap >= reach * reach) continue;
          const halfway = Math.sqrt(reach * reach - gap);
          let start = Math.max(0, mid - halfway);
          let stop = Math.min(far * length, mid + halfway);
          if (stop <= start) continue;
          // And of that, the part inside its cone.
          const va = vx * ax + vy * ay + vz * az;
          const A = va * va - outer * outer;
          const B = 2 * (outer * outer * mid - va * la);
          const C = la * la - outer * outer * squared;
          const under = B * B - 4 * A * C;
          if (under <= 0) {
            if (A <= 0) continue; // it passes beside the cone
          } else {
            const root = Math.sqrt(under);
            const t1 = Math.min((-B - root) / (2 * A), (-B + root) / (2 * A));
            const t2 = Math.max((-B - root) / (2 * A), (-B + root) / (2 * A));
            if (A < 0) {
              start = Math.max(start, t1);
              stop = Math.min(stop, t2);
            } else if (va > 0) start = Math.max(start, t2);
            else stop = Math.min(stop, t1);
          }
          if (stop <= start || va * ((start + stop) / 2) - la <= 0) continue;
          const STEPS = 6;
          const pace = (stop - start) / STEPS;
          let sum = 0;
          for (let k = 0; k < STEPS; k++) {
            const t = start + (k + 0.5) * pace;
            const px = vx * t - lx;
            const py = vy * t - ly;
            const pz = vz * t - lz;
            const away = Math.sqrt(px * px + py * py + pz * pz) || 0.01;
            const along = (px * ax + py * ay + pz * az) / away;
            const edge = smooth((along - outer) / (inner - outer));
            const fade = 1 - away / reach;
            sum += (edge * fade * fade) / (0.5 + away * 0.8);
          }
          const at = (j * qw + i) * 3;
          const amount = sum * pace * tight * 120 * strength;
          air[at] += tr * amount;
          air[at + 1] += tg * amount;
          air[at + 2] += tb * amount;
        }
      }
    }
    this.took.lamps = used;
    if (!used) return;
    for (let i = 0; i < air.length; i++) air[i] = 70 * (1 - Math.exp(-air[i] / 70)); // many beams never make a fog
    soften(air, airTmp, qw, qh);
    this.add(air, qw, qh, 4, 1);
  }

  /** Pools of light: what the lamps hardly reach falls away and cools down, what they light stays as it is. And slightly darker corners. */
  film(fine, strength) {
    const { rgb, width, height } = this;
    const wide = fine.surface.width;
    const { depth, glow } = fine;
    const { light, base } = fine.lighting;
    const ground = base[0] * 0.3 + base[1] * 0.55 + base[2] * 0.15;
    const [cx, cy] = [width / 2, height / 2];
    for (let y = 0; y < height; y++) {
      const v = ((y - cy) / cy) ** 2 * 0.7;
      for (let x = 0; x < width; x++) {
        const from = (y * wide + x) * 2;
        let lit = 0;
        for (let k = 0; k < 2; k++) {
          const i = from + k * (wide + 1); // two of the four, across from each other
          lit += depth[i] === 0 || glow[i] ? 1.2 : Math.min(1.2, ground + light[i * 3] * 0.3 + light[i * 3 + 1] * 0.55 + light[i * 3 + 2] * 0.15);
        }
        lit /= 2;
        const dim = smooth((1.05 - lit) / 1.05);
        const u = ((x - cx) / cx) ** 2;
        const corner = 1 - 0.26 * strength * smooth((u + v - 0.5) / 1.25);
        const at = (y * width + x) * 3;
        const r = rgb[at];
        const g = rgb[at + 1];
        const b = rgb[at + 2];
        const bright = Math.min(1, (r * 0.3 + g * 0.55 + b * 0.15) / 255);
        const curve = 1 + strength * 0.5 * (1 - bright) * (bright - 0.36); // the dark a little darker, the middle a little lighter, white as it was
        let gain = curve * corner * (1.04 - 0.27 * strength * dim);
        const most = Math.max(r, g, b);
        if (gain > 1) gain = 1 + (gain - 1) * smooth((252 - most) / 110); // what is bright already keeps its texture
        const cool = strength * Math.min(1, dim * 1.1 + (1 - bright) ** 4 * 0.35);
        const grey = bright * 255;
        const sat = 1 + 0.08 * strength;
        rgb[at] = (grey + (r - grey) * sat) * gain * (1 - 0.065 * cool);
        rgb[at + 1] = (grey + (g - grey) * sat) * gain;
        rgb[at + 2] = (grey + (b - grey) * sat) * gain * (1 + 0.1 * cool);
      }
    }
  }
}

/** The lamps that hang on a thing, each with the number of that thing. In the order of lampsIn(). */
function lampsWithTheirThings(stage, lamps) {
  const ids = [];
  let id = 0;
  for (const thing of stage.things.values()) {
    id++;
    if (thing.light && isShown(thing) && thing.held === null) ids.push(id);
  }
  const first = (stage.room.lights ?? []).length;
  return ids.map((one, i) => ({ lamp: lamps[first + i], id: one }));
}

/** Places round a middle, near ones closer together. */
function spiral(count) {
  const found = [];
  for (let k = 0; k < count; k++) {
    const r = ((k + 0.6) / count) ** 1.25;
    const turn = k * 2.399963;
    found.push(Math.cos(turn) * r, Math.sin(turn) * r);
  }
  return Float32Array.from(found);
}

function halve(from, to) {
  const { w: fw, h: fh, a: src } = from;
  const { w, h, a } = to;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [x1, y1] = [Math.min(fw - 1, i * 2 + 1), Math.min(fh - 1, j * 2 + 1)];
      const [p, q, r, s] = [(j * 2 * fw + i * 2) * 3, (j * 2 * fw + x1) * 3, (y1 * fw + i * 2) * 3, (y1 * fw + x1) * 3];
      const at = (j * w + i) * 3;
      for (let n = 0; n < 3; n++) a[at + n] = (src[p + n] + src[q + n] + src[r + n] + src[s + n]) / 4;
    }
  }
}

function soften(a, b, w, h) {
  const wide = w * 3;
  for (let j = 0; j < h; j++) {
    const start = j * wide;
    const last = start + wide - 3;
    for (let i = 0; i < wide; i++) {
      const n = i % 3;
      const at = start + i;
      const l = Math.max(start + n, at - 3);
      const l2 = Math.max(start + n, at - 6);
      const r = Math.min(last + n, at + 3);
      const r2 = Math.min(last + n, at + 6);
      b[at] = a[at] * 0.36 + (a[l] + a[r]) * 0.24 + (a[l2] + a[r2]) * 0.08;
    }
  }
  for (let j = 0; j < h; j++) {
    const at = j * wide;
    const u = Math.max(0, j - 1) * wide;
    const u2 = Math.max(0, j - 2) * wide;
    const d = Math.min(h - 1, j + 1) * wide;
    const d2 = Math.min(h - 1, j + 2) * wide;
    for (let i = 0; i < wide; i++) a[at + i] = b[at + i] * 0.36 + (b[u + i] + b[d + i]) * 0.24 + (b[u2 + i] + b[d2 + i]) * 0.08;
  }
}

/** Softens where someone is, in a part of the picture. */
function box(mask, tmp, width, left, top, end, bottom, radius, owner, id) {
  const size = radius * 2 + 1;
  for (let y = top; y < bottom; y++) {
    let sum = 0;
    const is = (x) => (x >= left && x < end && owner[y * width + x] === id ? 1 : 0);
    for (let x = left - radius; x <= left + radius; x++) sum += is(x);
    for (let x = left; x < end; x++) {
      tmp[y * width + x] = sum / size;
      sum += is(x + radius + 1) - is(x - radius);
    }
  }
  for (let x = left; x < end; x++) {
    let sum = 0;
    const is = (y) => tmp[clamp(y, top, bottom - 1) * width + x];
    for (let y = top - radius; y <= top + radius; y++) sum += is(y);
    for (let y = top; y < bottom; y++) {
      mask[y * width + x] = sum / size;
      sum += is(y + radius + 1) - is(y - radius);
    }
  }
}

/** The part of a small picture that a cone of light can show in, or null. */
function coneArea(lx, ly, lz, ax, ay, az, half, reach, focal, w, h) {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  const wide = Math.tan(Math.min(half, 1.2)) * reach;
  for (const share of [0, 0.5, 1]) {
    const [x, y, z] = [lx + ax * reach * share, ly + ay * reach * share, lz + az * reach * share];
    const r = wide * share + 0.05;
    if (z + r < 0.1) continue;
    if (z - r < 0.3) return { left: 0, right: w, top: 0, bottom: h };
    const s = focal / (z - r);
    left = Math.min(left, w / 2 + (x - r) * (x - r < 0 ? s : focal / (z + r)));
    right = Math.max(right, w / 2 + (x + r) * (x + r > 0 ? s : focal / (z + r)));
    top = Math.min(top, h / 2 - (y + r) * (y + r > 0 ? s : focal / (z + r)));
    bottom = Math.max(bottom, h / 2 - (y - r) * (y - r < 0 ? s : focal / (z + r)));
  }
  const area = { left: clamp(Math.floor(left), 0, w), right: clamp(Math.ceil(right), 0, w), top: clamp(Math.floor(top), 0, h), bottom: clamp(Math.ceil(bottom), 0, h) };
  return area.right > area.left && area.bottom > area.top ? area : null;
}
