// The eyes of the person on the feed. Positions are metres: x is east,
// y is up, z is north. Yaw 0 looks north and grows clockwise.

import { CAMERA } from './config.js';

const NEAR = 0.05;
const NOTHING = { at: [0, 0, 0], pitch: 0, lean: 0 };

export const toRadians = (degrees) => (degrees * Math.PI) / 180;
export const toDegrees = (radians) => (radians * 180) / Math.PI;

export class Camera {
  constructor() {
    this.at = [0, 0, 0]; // where the feet are
    this.eyeHeight = CAMERA.eyeHeight;
    this.bob = 0; // metres the view is above the eyes for a moment, in the rhythm of a walk
    this.yaw = 0;
    this.pitch = 0; // degrees, up is positive
    this.lean = 0; // degrees the head hangs to the right; 90 is lying on that side
    this.carried = null; // what the person is riding on
    this.felt = null; // what their body adds to the view by itself, in a room that is lifelike
  }

  get eye() {
    return [this.at[0], this.at[1] + this.eyeHeight, this.at[2]];
  }

  /** Where the picture is taken from, and what the body goes along with: the eyes with the bob of a walk, and with what their weight does. */
  get viewpoint() {
    const [x, y, z] = this.eye;
    const [east, up, north] = (this.felt ?? NOTHING).at;
    return [x + east, y + this.bob + up, z + north];
  }

  /** Everything the renderer needs for one frame, worked out once. */
  view(width, height) {
    const yaw = toRadians(this.yaw);
    const felt = this.felt ?? NOTHING;
    const pitch = toRadians(this.pitch + felt.pitch);
    const lean = toRadians(this.lean + felt.lean);
    return {
      eye: this.viewpoint,
      sinYaw: Math.sin(yaw),
      cosYaw: Math.cos(yaw),
      sinPitch: Math.sin(pitch),
      cosPitch: Math.cos(pitch),
      sinLean: Math.sin(lean),
      cosLean: Math.cos(lean),
      focal: width / 2 / Math.tan(toRadians(CAMERA.horizontalFieldOfView) / 2),
      centerX: width / 2,
      centerY: height / 2,
      near: NEAR,
    };
  }

  /** The yaw and pitch that would put a point in the middle of the feed. */
  anglesTo([x, y, z]) {
    const [ex, ey, ez] = this.eye;
    const flat = Math.hypot(x - ex, z - ez);
    return { yaw: toDegrees(Math.atan2(x - ex, z - ez)), pitch: toDegrees(Math.atan2(y - ey, flat)) };
  }
}

/** World position to camera position: right, up, forward. */
export const toView = (view, [x, y, z]) => turnedToView(view, x - view.eye[0], y - view.eye[1], z - view.eye[2]);

/** The same for a direction, or a step from one place to another. */
export function turnedToView({ sinYaw, cosYaw, sinPitch, cosPitch, sinLean, cosLean }, dx, dy, dz) {
  const right = dx * cosYaw - dz * sinYaw;
  const ahead = dx * sinYaw + dz * cosYaw;
  const up = dy * cosPitch - ahead * sinPitch;
  return [right * cosLean - up * sinLean, up * cosLean + right * sinLean, ahead * cosPitch + dy * sinPitch];
}

/** Which edges of the picture a camera position is past, and whether it is behind the eye: one bit for each. */
export function edgesPast(right, up, forward, { focal, centerX, centerY, near }, { width, height }) {
  const x = right * focal + forward * centerX; // across the picture, times forward
  const y = forward * centerY - up * focal; // and down it
  return (x < 0 ? 1 : 0) | (x > forward * width ? 2 : 0) | (y < 0 ? 4 : 0) | (y > forward * height ? 8 : 0) | (forward < near ? 16 : 0);
}

/** Is all that lies between these camera positions behind the eye, or past the same edge of the picture? */
export function isOutside(points, view, surface) {
  let past = 31;
  for (const [right, up, forward] of points) past &= edgesPast(right, up, forward, view, surface);
  return past > 0;
}

/** Where a world position lands on the feed, or null when it is behind. */
export function project(view, point) {
  const [right, up, forward] = toView(view, point);
  if (forward <= view.near) return null;
  return {
    x: view.centerX + (right * view.focal) / forward,
    y: view.centerY - (up * view.focal) / forward,
    depth: 1 / forward,
    scale: view.focal / forward, // pixels per metre at that distance
  };
}

/** Turn from one heading to another the short way round. */
export function turnBetween(from, to, amount) {
  const difference = ((((to - from) % 360) + 540) % 360) - 180;
  return from + difference * amount;
}
