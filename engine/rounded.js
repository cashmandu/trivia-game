// People are flat pictures. This gives them a round side: whatever is near
// their outline on the side of the lamps gets a little lighter, and the other
// side darker. Their own picture stays as it is, only its light changes.

import { toView, turnedToView } from './camera.js';
import { isShown } from './mounts.js';
import { lampsOn } from './shading.js';

const SMALLEST = [30, 70]; // pixels tall; from the first they begin to be rounded and from the second they are. On anyone smaller it would only twinkle
const WIDTH = 0.035; // of how tall they look; how far from the outline it reaches
const WIDEST = 9; // pixels
const [ASIDE, ABOVE] = [1.65, 0.77]; // how much light from beside and from above counts
const [LIGHTER, DARKER] = [0.26, 0.5];
const COOL = 0.12; // how much less blue it takes away, as the rest of the shade does

export class Rounded {
  constructor(width, height) {
    this.soft = new Float32Array(width * height); // how much of someone is round each pixel
    this.spare = new Float32Array(width * height);
  }

  /** Shape everyone in the picture. ids has the number of each thing, as in over.owner. */
  draw(colors, { owner, view, surface: { width, height } }, stage, ids, lamps) {
    const { soft } = this;
    for (const thing of stage.things.values()) {
      if (thing.shape !== 'card' || thing.glow || thing.swims || thing.held !== null || !isShown(thing)) continue;
      const [right, up, forward] = toView(view, [thing.at[0], thing.at[1] + thing.size[1] / 2, thing.at[2]]);
      if (forward < 0.4) continue;
      const metre = view.focal / forward; // in pixels
      const tall = thing.size[1] * metre;
      if (tall < SMALLEST[0]) continue;
      const x = view.centerX + right * metre;
      const y = view.centerY - up * metre;
      const reach = (Math.max(thing.size[0], thing.size[1]) * metre) / 2 + 3;
      const area = {
        left: Math.max(0, Math.floor(x - reach)),
        end: Math.min(width, Math.ceil(x + reach)),
        top: Math.max(0, Math.floor(y - tall * 0.56 - 2)),
        bottom: Math.min(height, Math.ceil(y + tall * 0.56 + 2)),
      };
      const id = ids.get(thing);
      const radius = Math.min(WIDEST, Math.max(1, Math.round(tall * WIDTH)));
      if (!fitted(area, owner, width, height, id, radius + 1)) continue;
      const [aside, above] = lightFrom(thing, lamps, view);
      if (aside === 0 && above === 0) continue;
      const much = Math.min(1, (tall - SMALLEST[0]) / (SMALLEST[1] - SMALLEST[0]));
      this.soften(area, width, radius, owner, id);
      const { left, end, top, bottom } = area;
      for (let py = top; py < bottom; py++) {
        for (let px = left; px < end; px++) {
          const index = py * width + px;
          if (owner[index] !== id) continue;
          const across = soft[px > left ? index - 1 : index] - soft[px < end - 1 ? index + 1 : index]; // which way is out of the outline
          const down = soft[py < bottom - 1 ? index + width : index] - soft[py > top ? index - width : index];
          if (across === 0 && down === 0) continue; // the middle of someone
          const turn = Math.max(-1, Math.min(1, (across * aside + down * above) * radius));
          const light = 1 + much * turn * (turn > 0 ? LIGHTER : DARKER);
          const i = index * 3;
          colors[i] *= light;
          colors[i + 1] *= light;
          colors[i + 2] *= turn < 0 ? light + (1 - light) * COOL : light;
        }
      }
    }
  }

  /** How much of the square round each pixel someone fills. Past the edge of the picture they go on. */
  soften({ left, end, top, bottom }, width, radius, owner, id) {
    const { soft, spare } = this;
    for (let y = top; y < bottom; y++) {
      const [first, last] = [y * width + left, y * width + end - 1];
      let sum = owner[first] === id ? radius : 0;
      for (let x = 0; x < radius; x++) if (owner[Math.min(last, first + x)] === id) sum++;
      for (let index = first; index <= last; index++) {
        if (owner[index + radius < last ? index + radius : last] === id) sum++;
        spare[index] = sum;
        if (owner[index - radius > first ? index - radius : first] === id) sum--;
      }
    }
    const share = 1 / (radius * 2 + 1) ** 2;
    const reach = radius * width;
    for (let x = left; x < end; x++) {
      const [first, last] = [top * width + x, (bottom - 1) * width + x];
      let sum = spare[first] * radius;
      for (let y = 0; y < radius; y++) sum += spare[Math.min(last, first + y * width)];
      for (let index = first; index <= last; index += width) {
        sum += spare[index + reach < last ? index + reach : last];
        soft[index] = sum * share;
        sum -= spare[index - reach > first ? index - reach : first];
      }
    }
  }
}

/** Make an area no larger than what can be seen of someone in it, and some room round that. False if that is hardly anything. */
function fitted(area, owner, width, height, id, room) {
  let [left, end, top, bottom] = [area.end, area.left, area.bottom, area.top];
  for (let y = area.top; y < area.bottom; y++) {
    for (let x = area.left; x < area.end; x++) {
      if (owner[y * width + x] !== id) continue;
      if (x < left) left = x;
      if (x >= end) end = x + 1;
      if (y < top) top = y;
      bottom = y + 1;
    }
  }
  area.left = Math.max(0, left - room);
  area.end = Math.min(width, end + room);
  area.top = Math.max(0, top - room);
  area.bottom = Math.min(height, bottom + room);
  return end - left >= 2 && bottom - top >= 4;
}

/** Where most of someone's light comes from, seen from the eye: how much to the right, and how much from above. */
function lightFrom(thing, lamps, view) {
  let [aside, above, all] = [0, 0, 0];
  for (const { lamp, amount, from } of lampsOn(thing, lamps)) {
    const share = amount * Math.max(...lamp.tint);
    const [right, up] = turnedToView(view, ...from);
    aside += right * share;
    above += up * share;
    all += share;
  }
  return all === 0 ? [0, 0] : [(aside / all) * ASIDE, (above / all) * ABOVE];
}
