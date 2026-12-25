// What a drop leaves where it lands: a round stain that lies flat on the floor,
// drawn out the way the drop came in.

import { toView, turnedToView } from './camera.js';

const SPREADS = 1.1; // metres from the middle to the edge, for a drop that was 1 metre across
const LONGEST = 1.9; // times as long as it is wide, for a drop that came in low
const RAGGED = [0.12, 0.08]; // how uneven the edge is, in three waves round it and in five
const OUTERMOST = 1 + RAGGED[0] + RAGGED[1];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Draws one, behind whatever stands in front of the floor. The paint already has the light on it. */
export function drawStain({ view, surface, depth }, { at, velocity, size, seed }, paint) {
  const [vx, vy, vz] = velocity;
  const along = Math.hypot(vx, vz);
  const long = Math.min(LONGEST, 1 + along / (Math.abs(vy) + 0.5));
  const [east, north] = along ? [vx / along, vz / along] : [1, 0];
  const radius = size * SPREADS;
  const [length, width] = [[east * long * radius, 0, north * long * radius], [-north * radius, 0, east * radius]];
  drawPatch({ view, surface, depth }, { at, length, width, reach: OUTERMOST }, paint, (u, v) => {
    const round = Math.atan2(v, u);
    const edge = 1 + RAGGED[0] * Math.sin(3 * round + seed) + RAGGED[1] * Math.sin(5 * round + seed * 2);
    return u * u + v * v <= edge * edge;
  });
}

/**
 * Draws something flat, whichever way it is turned. length and width go from its
 * middle to its edges, square to each other and in metres. covers(u, v) tells
 * what is part of it, -1 to 1 each way, or up to `reach` where it sticks out. All
 * of it if left out.
 */
export function drawPatch({ view, surface, depth }, { at, length: far, width: aside, reach = 1 }, paint, covers) {
  const middle = toView(view, at);
  if (middle[2] <= view.near) return;
  const [length, width] = [far, aside].map(([x, y, z]) => turnedToView(view, x, y, z));
  const up = cross(length, width);
  const lies = dot(up, middle);
  if (Math.abs(lies) < 1e-9) return; // seen from the side
  const [across, down] = [dot(length, length), dot(width, width)];
  const [fromU, fromV] = [dot(middle, length) / across, dot(middle, width) / down];
  const { focal, centerX, centerY, near } = view;
  const box = boxOf(view, surface, middle, length, width, reach);
  for (let y = box.top; y <= box.bottom; y++) {
    const high = (centerY - y - 0.5) / focal;
    for (let x = box.left; x <= box.right; x++) {
      const right = (x + 0.5 - centerX) / focal;
      const forward = lies / (up[0] * right + up[1] * high + up[2]); // to where it is, that way
      if (!(forward > near)) continue;
      const u = (forward * (length[0] * right + length[1] * high + length[2])) / across - fromU;
      if (u > reach || u < -reach) continue;
      const v = (forward * (width[0] * right + width[1] * high + width[2])) / down - fromV;
      if (v > reach || v < -reach) continue;
      const index = y * surface.width + x;
      if (depth[index] <= 1 / forward && (!covers || covers(u, v))) surface.pixels[index] = paint;
    }
  }
}

/** The part of the screen something flat can be on: all of it if some of it is too close to say. */
function boxOf(view, { width, height }, middle, length, side, reach) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => middle.map((value, i) => value + (u * length[i] + v * side[i]) * reach));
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
