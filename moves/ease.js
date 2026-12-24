// How movement speeds up and slows down. All take and return 0 to 1.

export const between = (from, to, amount) => from + (to - from) * amount;
export const betweenPoints = (from, to, amount) => from.map((value, i) => between(value, to[i], amount));

export const smooth = (t) => t * t * (3 - 2 * t); // starts and stops gently
export const gravity = (t) => t * t; // keeps getting faster
export const settle = (t) => 1 - (1 - t) * (1 - t); // knocked into motion, then comes to rest

/** The way a hand goes to something: quickest after a third of the time, and then slower and slower as it gets near. */
export const reaching = (t) => t * t * t * (35 - 105 * t + 126 * t * t - 70 * t * t * t + 15 * t * t * t * t);

/**
 * Gets up to speed, keeps an even speed, and slows down again, with a time of
 * its own for each: up and down are how much of the whole they take. 0 is for
 * what is already going at the start, or still going at the end.
 */
export function journey(t, up, down) {
  const top = 1 / (1 - up / 2 - down / 2); // the even speed
  const ramp = (x) => x * x * x - (x * x * x * x) / 2; // how far, for 0 to 1 of a ramp
  if (t < up) return top * up * ramp(t / up);
  if (t > 1 - down) return 1 - top * down * ramp((1 - t) / down);
  return top * (t - up / 2);
}

/** Gets up to speed, keeps an even speed, and slows down again. ramp: how much of the time getting up to speed takes. */
export function steady(t, ramp) {
  if (t > 0.5) return 1 - steady(1 - t, ramp);
  const top = 1 / (1 - ramp); // the even speed
  if (t >= ramp) return top * (t - ramp / 2);
  const x = t / ramp;
  return top * ramp * (x * x * x - (x * x * x * x) / 2);
}
