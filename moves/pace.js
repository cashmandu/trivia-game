// How fast people move, the same in every scenario. A move that is given no
// "seconds" takes its time from here, and "hurry" doubles the speed.

export const WALKING = 2.4; // metres a second
const SETTING_OFF = 0.6; // seconds that getting going and stopping add to a walk
const TURNING = 100; // degrees a second in a long turn
const STARTING_TO_TURN = 0.35; // seconds that starting and stopping add to a turn
const LONGEST_RAMP = 1 / 3; // most of a journey's time that goes on getting up to speed
export const FOOTSTEP = 0.5; // seconds from one footstep to the next, as in the heels recordings
const RUNNING_STEP = 0.27; // the same when they run
const PULLING_AWAY = 3; // metres a second gained each second, for things faster than people

/** The fastest a view may turn at any moment, in degrees a second. */
export const FASTEST_TURN = 160;

/** The most a turn may speed up or slow down from one frame to the next, in degrees a second. */
export const SHARPEST_CHANGE = 60;

/** Metres a second somebody walks or hurries: their own pace, if they have one that suits their steps, or else everybody's. */
export function speedOf(thing, hurry) {
  if (!thing?.pace) return WALKING * (hurry ? 2 : 1);
  const [walking, hurrying = walking * 1.5] = thing.pace;
  return hurry ? hurrying : walking;
}

/** Seconds it takes to walk some metres, from standing still to standing still. */
export const walkTime = (metres, hurry, speed = speedOf(null, hurry)) => (metres > 0.01 ? SETTING_OFF / (hurry ? 2 : 1) + metres / speed : 0);

/** Seconds it takes to turn some degrees. */
export const turnTime = (degrees, hurry) => (degrees > 0.5 ? STARTING_TO_TURN + degrees / TURNING : 0) / (hurry ? 2 : 1);

/** Seconds from one dip of a walking or running head to the next: every other footstep. */
export const bobTime = (hurry) => 2 * (hurry ? RUNNING_STEP : FOOTSTEP);

/** How much of a journey goes on getting up to speed, and as much again on slowing down. */
export function rampOf(metres, seconds, hurry) {
  const speed = metres / seconds;
  const ramp = speed > 2 * WALKING ? speed / PULLING_AWAY : SETTING_OFF / (hurry ? 2 : 1);
  return Math.min(LONGEST_RAMP, ramp / seconds);
}
