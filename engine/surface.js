// A grid of solid-colour pixels. Everything in the game is drawn onto one of
// these, never with the browser's canvas shapes, because those blur edges.
// It has no browser dependency, so the checker can draw scenes too.

import { drawText, textWidth } from './font.js';

export const CLEAR = 0;

const parsed = new Map();

/** '#rrggbb' to the packed number a Surface stores. */
export function color(hex) {
  if (typeof hex === 'number') return hex;
  let value = parsed.get(hex);
  if (value === undefined) {
    const match = /^#([0-9a-f]{6})$/i.exec(hex);
    if (!match) throw new Error(`Colours must look like #aabbcc, got "${hex}"`);
    const rgb = parseInt(match[1], 16);
    value = pack(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
    parsed.set(hex, value);
  }
  return value;
}

export function pack(r, g, b) {
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/** Blend two colours into a third solid colour. */
export function mix(from, to, amount) {
  const a = color(from);
  const b = color(to);
  const channel = (shift) => {
    const start = (a >> shift) & 255;
    return Math.round(start + (((b >> shift) & 255) - start) * amount);
  };
  return pack(channel(0), channel(8), channel(16));
}

export class Surface {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint32Array(width * height);
  }

  fill(paint) {
    this.pixels.fill(paint === CLEAR ? CLEAR : color(paint));
  }

  set(x, y, paint) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.pixels[y * this.width + x] = color(paint);
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return CLEAR;
    return this.pixels[y * this.width + x];
  }

  rect(x, y, width, height, paint) {
    const value = color(paint);
    const left = Math.max(0, Math.round(x));
    const right = Math.min(this.width, Math.round(x + width));
    const top = Math.max(0, Math.round(y));
    const bottom = Math.min(this.height, Math.round(y + height));
    if (right <= left) return;
    for (let row = top; row < bottom; row++) {
      this.pixels.fill(value, row * this.width + left, row * this.width + right);
    }
  }

  frame(x, y, width, height, paint) {
    this.rect(x, y, width, 1, paint);
    this.rect(x, y + height - 1, width, 1, paint);
    this.rect(x, y, 1, height, paint);
    this.rect(x + width - 1, y, 1, height, paint);
  }

  line(x1, y1, x2, y2, paint) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= steps; i++) {
      this.set(Math.round(x1 + ((x2 - x1) * i) / steps), Math.round(y1 + ((y2 - y1) * i) / steps), paint);
    }
  }

  ellipse(cx, cy, rx, ry, paint) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      const reach = 1 - ((y - cy) / ry) ** 2;
      if (reach < 0) continue;
      const half = rx * Math.sqrt(reach);
      this.rect(Math.round(cx - half), y, Math.max(1, Math.round(half * 2)), 1, paint);
    }
  }

  /** Fill a shape given as [[x, y], ...]. */
  polygon(points, paint) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const crossings = [];
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        const middle = y + 0.5;
        if (y1 <= middle !== y2 <= middle) crossings.push(x1 + ((middle - y1) / (y2 - y1)) * (x2 - x1));
      });
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        this.rect(crossings[i], y, crossings[i + 1] - crossings[i], 1, paint);
      }
    }
  }

  /** Copy another surface at its own size. Clear pixels are skipped. */
  copy(source, x, y) {
    for (let row = 0; row < source.height; row++) {
      const targetRow = row + y;
      if (targetRow < 0 || targetRow >= this.height) continue;
      for (let column = 0; column < source.width; column++) {
        const targetColumn = column + x;
        if (targetColumn < 0 || targetColumn >= this.width) continue;
        const value = source.pixels[row * source.width + column];
        if (value !== CLEAR) this.pixels[targetRow * this.width + targetColumn] = value;
      }
    }
  }

  text(message, x, y, paint) {
    drawText(this, message, Math.round(x), Math.round(y), color(paint));
  }

  textCentered(message, cx, y, paint) {
    this.text(message, cx - textWidth(message) / 2, y, paint);
  }
}
