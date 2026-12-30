// A browser draws fast because it has guessed what every value of the stage is
// like: "this is always a whole number", "nothing is ever in here". The first
// time that a guess is wrong, it throws away the drawing code it had prepared
// and starts again. That picture then takes twice as long, once for each of the
// painters, so the view stands still and jumps, in the middle of a scene. This
// makes the wrong guesses come out before the mission starts.

/** Let the browser see that a number on this stage can be a fraction, and that what is empty now can be filled. Nothing is drawn, and the stage given stays as it is. */
export function loosen({ things, camera, lens }) {
  for (const change of [anyNumber, anyThing]) structuredClone(change({ things: [...things.values()], camera, lens }));
}

const isPlain = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const each = (object, change) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value)]));

/** The same, with a fraction for every number and for whatever is empty. */
function anyNumber(value) {
  if (value === null || typeof value === 'number') return 0.5;
  if (Array.isArray(value)) return value.some(isPlain) ? value.map((one) => (isPlain(one) ? anyNumber(one) : one)) : value;
  return isPlain(value) ? each(value, anyNumber) : value;
}

/** The same, with nothing in it where there is something with values of its own. */
function anyThing({ things, camera, lens }) {
  const emptied = (object) => each(object, (value) => (isPlain(value) ? null : value));
  return { things: things.map(emptied), camera: emptied(camera), lens: emptied(lens) };
}
