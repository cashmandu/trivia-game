// What a drop leaves where it lands: a round stain that lies flat on the floor,
// drawn out the way the drop came in.

import { toView } from './camera.js';

const SPREADS = 1.1; // metres from the middle to the edge, for a drop that was 1 metre across
const LONGEST = 1.9; // times as long as it is wide, for a drop that came in low
const RAGGED = [0.12, 0.08]; // how uneven the edge is, in three waves round it and in five
const OUTERMOST = 1 + RAGGED[0] + RAGGED[1];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a, b) => a.map((value, i) => value - b[i]);

/** Draws one, behind whatever stands in front of the floor. The paint already has the light on it. */
export function drawStain({ view, surface, depth }, { at, velocity, size, seed }, paint) {
  const [vx, vy, vz] = velocity;
  const along = Math.hypot(vx, vz);
  const long = Math.min(LONGEST, 1 + along / (Math.abs(vy) + 0.5));
  const [east, north] = along ? [vx / along, vz / along] : [1, 0];
  const radius = size * SPREADS;
  const [middle, tip, side] = [[0, 0], [east * long, north * long], [-north, east]].map(([dx, dz]) => toView(view, [at[0] + dx * radius, at[1], at[2] + dz * radius]));
  if (middle[2] <= view.near) return;
  const [length, width] = [less(tip, middle), less(side, middle)];
  const up = cross(length, width);
  const lies = dot(up, middle);
  if (Math.abs(lies) < 1e-9) return; // seen from the side
  const [across, down] = [dot(length, length), dot(width, width)];
  const box = boxOf(view, surface, middle, length, width);
  for (let y = box.top; y <= box.bottom; y++) {
    for (let x = box.left; x <= box.right; x++) {
      const ray = [(x + 0.5 - view.centerX) / view.focal, (view.centerY - y - 0.5) / view.focal, 1];
      const forward = lies / dot(up, ray); // to the floor, that way
      if (!(forward > view.near)) continue;
      const spot = ray.map((value, i) => value * forward - middle[i]);
      const [u, v] = [dot(spot, length) / across, dot(spot, width) / down];
      if (Math.abs(u) > OUTERMOST || Math.abs(v) > OUTERMOST) continue;
      const round = Math.atan2(v, u);
      const edge = 1 + RAGGED[0] * Math.sin(3 * round + seed) + RAGGED[1] * Math.sin(5 * round + seed * 2);
      const index = y * surface.width + x;
      if (u * u + v * v <= edge * edge && depth[index] <= 1 / forward) surface.pixels[index] = paint;
    }
  }
}

/** The part of the screen a stain can be on: all of it if some of the stain is too close to say. */
function boxOf(view, { width, height }, middle, length, side) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => middle.map((value, i) => value + (u * length[i] + v * side[i]) * OUTERMOST));
  if (corners.some(([, , forward]) => forward <= view.near)) return { left: 0, top: 0, right: width - 1, bottom: height - 1 };
  const xs = corners.map(([right, , forward]) => view.centerX + (right * view.focal) / forward);
  const ys = corners.map(([, up, forward]) => view.centerY - (up * view.focal) / forward);
  return {
    left: Math.max(0, Math.floor(Math.min(...xs))),
    right: Math.min(width - 1, Math.ceil(Math.max(...xs))),
    top: Math.max(0, Math.floor(Math.min(...ys))),
    bottom: Math.min(height - 1, Math.ceil(Math.max(...ys))),
  };
}
