// Pictures on walls, floors and ceilings. Far away, a smaller copy of the
// picture is used, so stone and tiles do not flicker as the camera moves.

import { shrunk } from './shrink.js';

const EDGE = 1e-6; // keeps the last row of pixels from starting a new copy

/**
 * A paint(across, down, forward) for Renderer.shape, with places in metres
 * from the top left of the wall or floor and `forward` the distance ahead.
 *
 * covers: [width, height] of the wall or floor
 * repeat: [width, height] of one copy of the picture, or the whole of it
 * away: how far the eye is from the flat surface, straight out
 */
export function covering(picture, { covers, repeat = covers, away, focal }) {
  const [wide, tall] = repeat;
  const [lastAcross, lastDown] = covers.map((metres) => metres - EDGE);
  const detail = Math.sqrt((picture.width * picture.height) / (wide * tall)); // pixels per metre
  const copies = [];
  const copyFor = (level) => (copies[level] ??= shrunk(picture, picture.height / 2 ** level));
  return (across, down, forward) => {
    // A pixel covers more of a surface seen at a slant, but only one way, so
    // go by the average of the two.
    const slant = Math.max(1, forward / Math.max(away, 0.01));
    const pixels = (forward / focal) * Math.sqrt(slant) * detail;
    const copy = copyFor(pixels < 1.5 ? 0 : Math.min(8, Math.round(Math.log2(pixels))));
    const u = Math.min(lastAcross, Math.max(0, across)) / wide;
    const v = Math.min(lastDown, Math.max(0, down)) / tall;
    const x = Math.floor((u - Math.floor(u)) * copy.width);
    const y = Math.floor((v - Math.floor(v)) * copy.height);
    return copy.pixels[y * copy.width + x];
  };
}
