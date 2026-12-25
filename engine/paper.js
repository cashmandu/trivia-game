// Loose pieces as light as paper: the air soon stops them, they swing from side
// to side on the way down, and long thin ones turn over and over.

import { toView } from './camera.js';
import { drawPatch } from './stains.js';
import { scatter } from './lens.js';

const GRAVITY = 9.8; // metres a second, gained each second
const SWINGS = 4.5; // how far on in its swinging a piece is for each metre it comes down, in radians
const ASIDE = 0.5; // how fast it goes to the side in the middle of a swing, for each metre a second it sinks
const TURNS = 9; // radians a strip turns over for each metre it goes
const DIPS = 0.35; // how far one end of it goes up and down on the way
const NARROW = 0.15; // how wide a strip is for its length
const THROUGH = 0.5; // how much of the light comes through or round the paper, whichever way it is turned
const CLOSEST = 0.35; // metres; right in front of the lens a strip would be all there is to see

/** Slow one down. `flutters` is how fast it sinks in the end, in metres a second. */
export function flutter({ at, velocity, flutters, seed }, seconds) {
  const kept = Math.exp((-GRAVITY / flutters) * seconds); // the slower something sinks, the sooner the air stops it
  const swing = Math.cos(at[1] * SWINGS + seed * 2.4);
  const [way, aside] = [scatter(seed, 31) * Math.PI * 2, ASIDE * flutters * swing];
  const goes = [Math.sin(way) * aside, -flutters * (0.7 + 0.5 * Math.abs(swing)), Math.cos(way) * aside];
  goes.forEach((value, i) => (velocity[i] = value + (velocity[i] - value) * kept));
}

/**
 * Draws a strip, in the air or lying flat. lightOn(place, normal) is the light
 * that falls there on what faces that way, and shaded(light) its colour in it.
 */
export function drawStrip(renderer, { at, size, seed, landed }, lightOn, shaded) {
  if (toView(renderer.view, at)[2] < CLOSEST) return;
  const { long, wide, faces } = strip(at, seed, landed);
  const [length, width] = [long.map((value) => (value * size) / 2), wide.map((value) => (value * size * NARROW) / 2)];
  const above = faces[1] < 0 ? faces.map((value) => -value) : faces; // the lamps are up there, and paper is the same on both sides
  const [round, straight] = [lightOn(at), lightOn(at, above)];
  drawPatch(renderer, { at, length, width }, shaded(round.map((value, i) => value * THROUGH + straight[i] * (1 - THROUGH))));
}

/** The way it points, the way across it, and the way it faces. It turns with the way it has gone, so it lies still when that ends. */
function strip(at, seed, landed) {
  const gone = at[0] + at[1] + at[2];
  const heading = seed * 2.4 + (landed ? 0 : gone * 1.5);
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  if (landed) return { long: [sin, 0, cos], wide: [cos, 0, -sin], faces: [0, 1, 0] };
  const dip = DIPS * Math.sin(gone * 3 + seed);
  const [down, level] = [Math.sin(dip), Math.cos(dip)];
  const [s, c] = [Math.sin(gone * TURNS + seed), Math.cos(gone * TURNS + seed)];
  // Square to its length there are two ways: level, and as straight up as it can be. It turns from the one to the other.
  const [flat, over] = [[cos, 0, -sin], [-sin * down, level, -cos * down]];
  return { long: [sin * level, down, cos * level], wide: flat.map((value, i) => value * c + over[i] * s), faces: over.map((value, i) => value * c - flat[i] * s) };
}
