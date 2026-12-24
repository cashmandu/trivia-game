// Curtains. A panel that "gathers" doesn't swing round like a door when it
// opens: its rings run along the rail and it is drawn aside into deeper folds.
// Nobody holds the hem, so that comes after, swings past and settles.

const GATHERED = 0.2; // part of its width it still takes up once it is drawn aside
const DEEPER = 2.2; // times as deep as its folds are by then
const EDGES = 0.35; // and how deep the outermost ones stay, next to the middle ones, so that the bunch is round
const LOOSE = 1.4; // how the cloth hangs from the rail: 1 is straight down to the hem, more is steepest near the hem
const AIR = 0.35; // how soon the hem stops swinging: 0 is never, 1 is without swinging back at all
const GRAVITY = 9.8;
const STEP = 1 / 48; // seconds
const RESTING = 0.002; // metres
const AT_ONCE = 0.5; // opened by this much from one picture to the next, it was put there and not drawn

/** Metres a curtain still covers. */
export const coverOf = ({ size: [width], open }) => width * (1 - open * (1 - GATHERED));

/** What a curtain covers, from its left edge as seen from its front. */
export function coveredBy(thing) {
  const [width] = thing.size;
  const cover = coverOf(thing);
  return thing.gathers === 'right' ? [width - cover, width] : [0, cover];
}

/** The hem goes after the rings, as anything does that hangs. */
export function sway(thing, seconds) {
  const { hem, size: [width, height] } = thing;
  const drawn = width - coverOf(thing); // metres the free edge has gone along the rail
  if (Math.abs(thing.open - hem.open) > AT_ONCE) Object.assign(hem, { drawn, speed: 0 });
  hem.open = thing.open;
  if (hem.drawn === drawn) return;
  const pull = (1.5 * GRAVITY) / height;
  for (let left = seconds; left > 1e-6; left -= STEP) {
    const step = Math.min(STEP, left);
    hem.speed += ((drawn - hem.drawn) * pull - 2 * AIR * Math.sqrt(pull) * hem.speed) * step;
    hem.drawn += hem.speed * step;
  }
  if (Math.abs(drawn - hem.drawn) < RESTING && Math.abs(hem.speed) < RESTING) Object.assign(hem, { drawn, speed: 0 });
}

/** How many times as deep the folds are at a place along a curtain, and how fast that grows there. */
function foldsAt(along, open) {
  const round = 4 * (1 - EDGES) * open * DEEPER;
  return [1 + open * (DEEPER * EDGES - 1) + round * along * (1 - along), round * (1 - 2 * along)];
}

const hung = new Map(); // by the name of the curtain: how it hung last, which is how it mostly still does

/** The shape of a curtain as it hangs now. */
export function hanging(solid, thing) {
  if (!solid) return null; // not loaded yet
  const { name, open, hem, size: [width, , depth = 0], gathers } = thing;
  const lag = Math.abs(open - hem.open) > AT_ONCE ? 0 : width - coverOf(thing) - hem.drawn; // metres the hem is behind the rings
  if (!open && !lag) return solid;
  const last = hung.get(name);
  if (last && last.solid === solid && last.open === open && last.lag === lag) return last.shape;
  const side = gathers === 'right' ? -1 : 1;
  const [narrow, trailing] = [coverOf(thing) / width, lag / width];
  const places = solid.places.slice();
  const normals = solid.normals.slice();
  for (let i = 0; i < places.length; i += 3) {
    const along = side * places[i] + 0.5;
    const across = narrow + trailing * (1 - places[i + 1]) ** LOOSE;
    const [deep, deepens] = foldsAt(along, open);
    const slant = (side * normals[i + 2] * places[i + 2] * depth * deepens) / (deep * width);
    places[i] = side * (along * across - 0.5);
    places[i + 2] *= deep;
    const [x, y, z] = [(normals[i] - slant) / Math.max(across, 0.05), normals[i + 1], normals[i + 2] / deep];
    const length = Math.hypot(x, y, z) || 1;
    normals[i] = x / length;
    normals[i + 1] = y / length;
    normals[i + 2] = z / length;
  }
  const shape = { ...solid, places, normals };
  hung.set(name, { solid, open, lag, shape });
  return shape;
}
