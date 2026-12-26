// The beams of spotlights, as if there were a little dust in the air. For each
// pixel of a small picture: which part of the line of sight runs through the
// cone of light, and how much light there is along it.

import { toView, turnedToView } from './camera.js';
import { smooth } from './lighting.js';
import { soften } from './halo.js';

const SMALL = 4; // times smaller than the picture on the feed
const WIDEST = 0.6; // a half turn over 5.2; the light of a wider lamp fills the room and has no beam
const SHORTEST = 4; // metres
const FURTHEST = 26; // metres; a lamp further away than this has none either
const STEPS = 6; // places along the line of sight that are looked at
const DUST = 120;
const MOST = 70; // out of 255; many beams together never make a fog
const SKY = 60; // metres; how far one looks where there is nothing

export class Beams {
  constructor(width, height) {
    this.air = { w: width / SMALL, h: Math.floor(height / SMALL), a: null, b: null };
    this.air.a = new Float32Array(this.air.w * this.air.h * 3);
    this.air.b = new Float32Array(this.air.a.length);
  }

  /** Gives a small picture with what is to be added, or null if there is no beam in sight. */
  draw({ view, depth, surface: { width } }, lamps) {
    const { air } = this;
    let some = false;
    for (const lamp of lamps) {
      if (!lamp.toward || lamp.half > WIDEST || lamp.reach < SHORTEST) continue;
      const from = toView(view, [lamp.x, lamp.y, lamp.z]);
      if (Math.hypot(...from) > FURTHEST) continue;
      const toward = turnedToView(view, ...lamp.toward);
      const area = areaOf(from, toward, lamp, view.focal / SMALL, air);
      if (!area) continue;
      if (!some) air.a.fill(0);
      some = true;
      this.beam(area, from, toward, lamp, view, depth, width);
    }
    if (!some) return null;
    const { a } = air;
    for (let i = 0; i < a.length; i++) if (a[i] > 0) a[i] = MOST * (1 - Math.exp(-a[i] / MOST));
    soften(air);
    return air;
  }

  beam({ left, right, top, bottom }, [lx, ly, lz], [ax, ay, az], { reach, half, tint }, { focal, centerX, centerY }, depth, width) {
    const { w, a } = this.air;
    const outer = Math.cos(half * 0.85);
    const inner = Math.cos(half * 0.3);
    const dense = Math.min(2.4, (0.36 / half) ** 2) * DUST; // a narrow beam is denser
    const squared = lx * lx + ly * ly + lz * lz;
    const ofLamp = lx * ax + ly * ay + lz * az;
    const wide = outer * outer;
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const d = depth[(y * SMALL + 2) * width + x * SMALL + 2];
        const across = (x * SMALL + 2.5 - centerX) / focal;
        const up = (centerY - y * SMALL - 2.5) / focal;
        const length = Math.sqrt(across * across + up * up + 1);
        const vx = across / length;
        const vy = up / length;
        const vz = 1 / length;
        // The part of the line of sight that is near enough to the lamp.
        const middle = lx * vx + ly * vy + lz * vz;
        const gap = reach * reach - (squared - middle * middle);
        if (gap <= 0) continue;
        const halfway = Math.sqrt(gap);
        let start = Math.max(0, middle - halfway);
        let stop = Math.min((d ? 1 / d : SKY) * length, middle + halfway);
        if (stop <= start) continue;
        // And of that, the part inside its cone: where a square equation has its answers.
        const along = vx * ax + vy * ay + vz * az;
        const p = along * along - wide;
        const q = 2 * (wide * middle - along * ofLamp);
        const under = q * q - 4 * p * (ofLamp * ofLamp - wide * squared);
        if (under > 0) {
          const root = Math.sqrt(under);
          const one = (-q - root) / (2 * p);
          const other = (-q + root) / (2 * p);
          if (p < 0) {
            start = Math.max(start, Math.min(one, other));
            stop = Math.min(stop, Math.max(one, other));
          } else if (along > 0) start = Math.max(start, one, other);
          else stop = Math.min(stop, one, other);
        } else if (p <= 0) continue; // it passes beside the cone
        if (stop <= start || along * ((start + stop) / 2) <= ofLamp) continue;
        const pace = (stop - start) / STEPS;
        let sum = 0;
        for (let k = 0; k < STEPS; k++) {
          const t = start + (k + 0.5) * pace;
          const px = vx * t - lx;
          const py = vy * t - ly;
          const pz = vz * t - lz;
          const away = Math.sqrt(px * px + py * py + pz * pz) || 0.01;
          const inside = smooth(((px * ax + py * ay + pz * az) / away - outer) / (inner - outer));
          const left = 1 - away / reach;
          sum += (inside * left * left) / (0.5 + away * 0.8);
        }
        const amount = sum * pace * dense;
        const at = (y * w + x) * 3;
        a[at] += tint[0] * amount;
        a[at + 1] += tint[1] * amount;
        a[at + 2] += tint[2] * amount;
      }
    }
  }
}

/** The part of a small picture that a cone of light can show in, or null. */
function areaOf([x, y, z], [ax, ay, az], { half, reach }, focal, { w, h }) {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  const wide = Math.tan(half) * reach;
  for (const share of [0, 0.5, 1]) {
    const [px, py, pz] = [x + ax * reach * share, y + ay * reach * share, z + az * reach * share];
    const round = wide * share + 0.05;
    if (pz + round < 0.1) continue;
    if (pz - round < 0.3) return { left: 0, right: w, top: 0, bottom: h };
    const [near, far] = [focal / (pz - round), focal / (pz + round)];
    left = Math.min(left, (px - round) * (px < round ? near : far));
    right = Math.max(right, (px + round) * (px > -round ? near : far));
    top = Math.min(top, -(py + round) * (py > -round ? near : far));
    bottom = Math.max(bottom, -(py - round) * (py < round ? near : far));
  }
  const within = (value, most) => Math.min(most, Math.max(0, value));
  const area = { left: within(Math.floor(w / 2 + left), w), right: within(Math.ceil(w / 2 + right), w), top: within(Math.floor(h / 2 + top), h), bottom: within(Math.ceil(h / 2 + bottom), h) };
  return area.right > area.left && area.bottom > area.top ? area : null;
}
