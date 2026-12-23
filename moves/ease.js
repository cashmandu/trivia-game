// How movement speeds up and slows down. All take and return 0 to 1.

export const between = (from, to, amount) => from + (to - from) * amount;
export const betweenPoints = (from, to, amount) => from.map((value, i) => between(value, to[i], amount));

export const smooth = (t) => t * t * (3 - 2 * t); // starts and stops gently
export const gravity = (t) => t * t; // keeps getting faster
