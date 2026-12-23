// The eyes of the person on the feed. Positions are metres: x is east,
// y is up, z is north. Yaw 0 looks north and grows clockwise.

import { CAMERA } from './config.js';

const NEAR = 0.05;

export const toRadians = (degrees) => (degrees * Math.PI) / 180;
export const toDegrees = (radians) => (radians * 180) / Math.PI;

export class Camera {
  constructor() {
    this.at = [0, 0, 0]; // where the feet are
    this.eyeHeight = CAMERA.eyeHeight;
    this.yaw = 0;
    this.pitch = 0; // degrees, up is positive
    this.carried = null; // what the person is riding on
  }

  get eye() {
    return [this.at[0], this.at[1] + this.eyeHeight, this.at[2]];
  }

  /** Everything the renderer needs for one frame, worked out once. */
  view(width, height) {
    const yaw = toRadians(this.yaw);
    const pitch = toRadians(this.pitch);
    return {
      eye: this.eye,
      sinYaw: Math.sin(yaw),
      cosYaw: Math.cos(yaw),
      sinPitch: Math.sin(pitch),
      cosPitch: Math.cos(pitch),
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
export function toView(view, [x, y, z]) {
  const dx = x - view.eye[0];
  const dy = y - view.eye[1];
  const dz = z - view.eye[2];
  const right = dx * view.cosYaw - dz * view.sinYaw;
  const ahead = dx * view.sinYaw + dz * view.cosYaw;
  return [right, dy * view.cosPitch - ahead * view.sinPitch, ahead * view.cosPitch + dy * view.sinPitch];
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
