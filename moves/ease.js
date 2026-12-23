// How movement speeds up and slows down. All take and return 0 to 1.

export const between = (from, to, amount) => from + (to - from) * amount;
export const betweenPoints = (from, to, amount) => from.map((value, i) => between(value, to[i], amount));

export const smooth = (t) => t * t * (3 - 2 * t); // starts and stops gently
export const gravity = (t) => t * t; // keeps getting faster
export const settle = (t) => 1 - (1 - t) * (1 - t); // knocked into motion, then comes to rest

/** Gets up to speed, keeps an even speed, and slows down again. ramp: how much of the time getting up to speed takes. */
export function steady(t, ramp) {
  if (t > 0.5) return 1 - steady(1 - t, ramp);
  const top = 1 / (1 - ramp); // the even speed
  if (t >= ramp) return top * (t - ramp / 2);
  const x = t / ramp;
  return top * ramp * (x * x * x - (x * x * x * x) / 2);
}
