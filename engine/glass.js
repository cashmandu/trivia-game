// Panes of glass, clear or tinted. They are drawn last, over the finished room:
// what is behind a pane gets darker, and from outside the street shows in it.
// Each pixel is worked out once, so it still ends up one solid colour.

import { pack } from './surface.js';
import { isOutside, toView } from './camera.js';
import { gleam, lampsReaching, lightAt, parts } from './lighting.js';

const FROM_INSIDE = 0.62; // how much of the tint someone behind the glass notices, whose eyes are used to it
const STRAIGHT_ON = 0.08; // how much shows in glass seen from straight ahead
const ASIDE = 0.22; // and how much more at a slant
const GLINT = 70; // how bright a lamp glints in it, out of 255
const DAZZLING = 205; // a lamp this bright, out of 255, shines through any tint
const SPOT = new Float64Array(6); // a place on the glass, and which way it faces there
const HERE = new Float64Array(6); // the same for the pixel being drawn, as seen from the eye: right, up, forward, and the way the glass faces
const STREET = [150, 132, 108]; // what is around it, in full light

/**
 * panes: { points, normals, tint, paint } each a triangle in the room. The
 * normals, one for each corner, point outwards. tint is 0 for clear glass to 1
 * for black.
 */
export function drawGlass(renderer, panes, { room }, lamps) {
  if (!panes.length) return;
  const { view, surface, depth } = renderer;
  const sky = parts(room.sky ?? '#000000').map((value) => value * 255);
  const drawn = panes
    .map((pane) => ({ ...pane, seen: pane.points.map((point, i) => [...toView(view, point), ...pane.normals[i]]) }))
    .filter(({ seen }) => !isOutside(seen, view, surface))
    .sort((a, b) => far(b) - far(a));
  for (const { points, seen, normals, tint, paint } of drawn) {
    const normal = [0, 1, 2].map((k) => (normals[0][k] + normals[1][k] + normals[2][k]) / 3);
    const outside = isInFront(view.eye, points, normal);
    const keep = 1 - tint * (outside ? 1 : FROM_INSIDE);
    const through = parts(paint).map((value) => keep * (0.6 + 0.4 * value));
    const middle = [0, 1, 2].map((k) => (points[0][k] + points[1][k] + points[2][k]) / 3);
    let light; // on a pane seen from outside, and the lamps near it, once some of it turns out to show
    let near;
    fill(seen, view, surface, (index) => {
      const forward = HERE[2];
      if (1 / forward <= depth[index]) return;
      const right = HERE[0];
      const up = HERE[1];
      const nx = HERE[3];
      const ny = HERE[4];
      const nz = HERE[5];
      const under = surface.pixels[index];
      let red = under & 255;
      let green = (under >> 8) & 255;
      let blue = (under >> 16) & 255;
      const dazzles = Math.max(0, (Math.min(red, green, blue) - DAZZLING) / (255 - DAZZLING));
      red *= through[0] + (1 - through[0]) * dazzles;
      green *= through[1] + (1 - through[1]) * dazzles;
      blue *= through[2] + (1 - through[2]) * dazzles;
      if (outside) {
        light ??= lightAt(middle, room.ambient, lamps, normal);
        near ??= lampsReaching(lamps, middle, middle).map(({ lamp }) => lamp).filter((lamp) => !lamp.soft); // light off a floor makes no glint
        const across = right * view.cosLean + up * view.sinLean;
        const over = up * view.cosLean - right * view.sinLean;
        const ahead = forward * view.cosPitch - over * view.sinPitch;
        const x = across * view.cosYaw + ahead * view.sinYaw;
        const y = over * view.cosPitch + forward * view.sinPitch;
        const z = ahead * view.cosYaw - across * view.sinYaw;
        const long = Math.sqrt(x * x + y * y + z * z) || 1;
        const into = -(x * nx + y * ny + z * nz) / long;
        const slant = 1 - Math.min(1, Math.max(0, into));
        const amount = STRAIGHT_ON + ASIDE * slant * slant * slant;
        const bounced = y / long + 2 * into * ny; // how steeply up it is reflected
        const side = Math.atan2(x / long + 2 * into * nx, z / long + 2 * into * nz);
        // The sky above, then roofs and windows, then the street.
        const above = Math.min(1, Math.max(0, (bounced - 0.42) * 6));
        const houses = 0.2 + 0.35 * Math.max(0, Math.sin(side * 9));
        const shows = (k) => STREET[k] * light[k] * houses * (1 - above) + sky[k] * above;
        red += (shows(0) - red) * amount;
        green += (shows(1) - green) * amount;
        blue += (shows(2) - blue) * amount;
        SPOT[0] = view.eye[0] + x;
        SPOT[1] = view.eye[1] + y;
        SPOT[2] = view.eye[2] + z;
        SPOT[3] = nx;
        SPOT[4] = ny;
        SPOT[5] = nz;
        for (const lamp of near) {
          const glint = gleam(lamp, SPOT, view.eye);
          const strong = glint * glint * GLINT;
          if (strong < 1) continue;
          red += lamp.tint[0] * strong;
          green += lamp.tint[1] * strong;
          blue += lamp.tint[2] * strong;
        }
      }
      surface.pixels[index] = pack(Math.min(255, red), Math.min(255, green), Math.min(255, blue));
    });
  }
}

/** Whether the eye is on the side of a pane that its normal points to. The normal of a bent one leans over to those of its neighbours, so the pane itself has to tell. */
function isInFront(eye, [a, b, c], normal) {
  const [abX, abY, abZ] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [acX, acY, acZ] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const x = abY * acZ - abZ * acY;
  const y = abZ * acX - abX * acZ;
  const z = abX * acY - abY * acX;
  const side = x * (eye[0] - a[0]) + y * (eye[1] - a[1]) + z * (eye[2] - a[2]);
  return side * (x * normal[0] + y * normal[1] + z * normal[2]) > 0;
}

const far = ({ seen }) => seen[0][2] + seen[1][2] + seen[2][2];

/** Visit every pixel of a triangle. HERE then holds its place seen from the eye and the way the glass faces there. */
function fill(corners, view, surface, visit) {
  const points = cutOff(corners, view.near).map(([right, up, forward, nx, ny, nz]) => ({
    x: view.centerX + (right * view.focal) / forward,
    y: view.centerY - (up * view.focal) / forward,
    d: 1 / forward,
    nx: nx / forward,
    ny: ny / forward,
    nz: nz / forward,
  }));
  for (let i = 2; i < points.length; i++) {
    const [a, b, c] = [points[0], points[i - 1], points[i]];
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(area) < 1e-9) continue;
    const top = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - 0.5));
    const bottom = Math.min(surface.height - 1, Math.floor(Math.max(a.y, b.y, c.y) - 0.5));
    for (let y = top; y <= bottom; y++) {
      const [left, right] = across([a, b, c], y + 0.5);
      // Neighbours share an edge, so a pixel right on it belongs to one of them only.
      for (let x = Math.max(0, Math.ceil(left - 0.5)); x < right - 0.5 && x < surface.width; x++) {
        const wb = ((x + 0.5 - a.x) * (c.y - a.y) - (c.x - a.x) * (y + 0.5 - a.y)) / area;
        const wc = ((b.x - a.x) * (y + 0.5 - a.y) - (x + 0.5 - a.x) * (b.y - a.y)) / area;
        const wa = 1 - wb - wc;
        const forward = 1 / (wa * a.d + wb * b.d + wc * c.d);
        HERE[0] = ((x + 0.5 - view.centerX) * forward) / view.focal;
        HERE[1] = ((view.centerY - y - 0.5) * forward) / view.focal;
        HERE[2] = forward;
        HERE[3] = (wa * a.nx + wb * b.nx + wc * c.nx) * forward;
        HERE[4] = (wa * a.ny + wb * b.ny + wc * c.ny) * forward;
        HERE[5] = (wa * a.nz + wb * b.nz + wc * c.nz) * forward;
        visit(y * surface.width + x);
      }
    }
  }
}

/** Where a triangle starts and ends on one row of pixels. */
function across(corners, y) {
  let [left, right] = [Infinity, -Infinity];
  for (let i = 0; i < 3; i++) {
    const [p, q] = [corners[i], corners[(i + 1) % 3]];
    if (p.y <= y === q.y <= y) continue;
    const x = p.x + ((y - p.y) / (q.y - p.y)) * (q.x - p.x);
    left = Math.min(left, x);
    right = Math.max(right, x);
  }
  return [left, right];
}

/** Only the part of a triangle in front of the eye. */
function cutOff(corners, near) {
  const kept = [];
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % 3];
    if (corner[2] >= near) kept.push(corner);
    if (corner[2] >= near === next[2] >= near) return;
    const share = (near - corner[2]) / (next[2] - corner[2]);
    kept.push(corner.map((value, k) => value + (next[k] - value) * share));
  });
  return kept;
}
