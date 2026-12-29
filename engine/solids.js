// Builds 3D models: solids made of triangles that look right from every side.
// A model file lists simple parts, each one a ball, a loft, a tube or a block.
// A picture can also be puffed up into a solid, which keeps the art as it is.

import { CLEAR, Surface, color, pack } from './surface.js';
import { toRadians } from './camera.js';
import { middles } from './shards.js';
import { masonry, problemsWithStones } from './masonry.js';
import { speckled } from './speckle.js';
import { laidFlat, problemsWithTexture, textureOf } from './textures.js';

const PARTS = {
  ball: { list: false, about: '[width, height, depth]' },
  loft: { list: true, about: 'a list of [height, width, depth] slices from the bottom up, and maybe how far each sits east and north' },
  tube: { list: true, about: 'a list of [east, up, north, thickness] along it, and maybe how many degrees it twists by there' },
  block: { list: false, about: '[width, height, depth]' },
  vault: { list: false, about: '[width, height, depth] of one bay of ceiling, seen from below' },
  skin: { list: true, rows: true, about: 'at least two rows of [east, up, north] points, all rows equally long' },
};
export const SETTINGS = ['at', 'turn', 'color', 'shade', 'shine', 'mirror', 'facets', 'round', 'steps', 'flat', 'closed', 'folds', 'bumps', 'taper', 'glow', 'lit', 'speckle', 'grain', 'holes', 'mirrored', 'glass', 'stones', 'thin', 'art', 'leather', 'wood'];

const OWN = 'own'; // as the color of a part: the one its thing has in stage.json. "shade" is what the light that is painted on it makes of a white wall there
const AFAR = [0.04, 0.08, 0.16, 0.32]; // metres in a pixel, from which on a "simpler" model leaves out all parts that are narrower
const STRAIGHT = 0.3; // of a pixel, how far its sheets may then be off
const DAZZLING = 25; // times as bright as white paint, for a lamp that is on

/** Every kind of part a model file can use. */
export const partKinds = Object.keys(PARTS);
export const kindOf = (part) => partKinds.find((kind) => part[kind]);

/** What is wrong with a model file, as a list of sentences. */
export function problemsWith({ parts, size, simpler } = {}) {
  if (!Array.isArray(parts) || !parts.length) return ['needs a list of "parts"'];
  if (size && !(size.length === 3 && size.every((metres) => metres > 0))) return ['needs "size" to be [width, height, depth]'];
  if (simpler !== undefined && !(simpler === true && size)) return ['can only have "simpler": true, and needs a "size" for it'];
  return parts.flatMap((part, i) => {
    const kind = kindOf(part);
    const say = (text) => `part ${i + 1} ${text}`;
    if (!kind) return [say(`needs one of ${partKinds.join(', ')}`)];
    const unknown = Object.keys(part).filter((key) => key !== kind && key !== 'name' && !SETTINGS.includes(key));
    const { list, rows } = PARTS[kind];
    const points = (row) => Array.isArray(row) && row.length >= 3 && row.every(Number.isFinite);
    const numbers = list ? part[kind] : [part[kind]];
    const right = Array.isArray(numbers) && numbers.length >= (list ? 2 : 1)
      && numbers.every(rows ? (row) => Array.isArray(row) && row.length >= 2 && row.length === numbers[0].length && row.every(points) : points);
    return [
      ...(part.stones ? problemsWithStones(part.stones).map(say) : []),
      ...problemsWithTexture(part).map(say),
      ...unknown.map((key) => say(`has an unknown setting "${key}"; use ${SETTINGS.join(', ')}`)),
      ...(part.thin && kind !== 'tube' && kind !== 'block' ? [say('can only be "thin" if it is a tube or a block')] : []),
      ...(part.shade && part.color !== OWN ? [say('can only have a "shade" if its color is "own"')] : []),
      ...(right ? [] : [say(`needs "${kind}" to be ${PARTS[kind].about}`)]),
    ];
  });
}

/**
 * A finished solid. Every corner has a place, the way the surface faces there
 * and where that is on the front picture. Places run from -0.5 to 0.5 across
 * and in depth, and from 0 to 1 upwards, so it fits a thing of any size.
 */
class Mesh {
  places = [];
  normals = [];
  corners = []; // three to a triangle, counted from 0
  paints = []; // one to a triangle
  shines = []; // one to a triangle, 0 to 1
  mirrors = []; // one to a triangle, 0 to 1
  glows = []; // one to a triangle, 1 for a part that gives light
  specks = []; // one to a triangle, which of the solid's speckles it has, counted from 1, or 0
  pictured = []; // the triangles that show the thing's own picture, by number
  glasses = []; // one to a triangle, how dark the glass is, or 0 for what is no glass
  textures = []; // one to a triangle, the leather or wood it is made of, if any
  laid = []; // [along, away] in metres for each corner of those, once the part is laid flat
  threads = []; // what must stay a line however far away it is: { from, to, thick } and the style of its triangles
  owned = []; // the triangles in the thing's own color, by number
  shades = []; // for each of those, what the light painted on it lets through, or null
  lamps = []; // the triangles of lamps that are out, as [number, the color it shines in once it is on]
  bulbs = []; // and each of those lamps, as [its first corner, the one after its last, the color]

  /** A sheet of points, joined row to row, with a hole wherever a point is null. Rows and columns can close up into a ring. */
  sheet(rows, { facets, ring = false, loop = false, ...style }) {
    const wide = rows[0].length;
    const across = ring ? wide : wide - 1;
    const down = loop ? rows.length : rows.length - 1;
    const point = (row, column) => rows[row % rows.length][column % wide];
    const faces = [];
    for (let row = 0; row < down; row++) {
      for (let column = 0; column < across; column++) {
        const [a, b, c, d] = [[row, column], [row, column + 1], [row + 1, column + 1], [row + 1, column]];
        for (const face of [[a, c, b], [a, d, c]]) if (face.every(([row, column]) => point(row, column))) faces.push(face);
      }
    }
    if (facets) {
      for (const face of faces) this.triangle(face.map(([row, column]) => point(row, column)), style);
      return;
    }
    // Smooth: each corner faces the average way of the triangles round it.
    const index = ([row, column]) => (row % rows.length) * wide + (column % wide);
    const facing = Array.from({ length: rows.length * wide }, () => [0, 0, 0]);
    for (const face of faces) {
      const normal = squareTo(...face.map(([row, column]) => point(row, column)));
      for (const corner of face) facing[index(corner)].forEach((value, i, all) => (all[i] = value + normal[i]));
    }
    const first = this.places.length / 3;
    rows.flat().forEach((place, i) => {
      this.places.push(...(place ?? [0, 0, 0]));
      this.normals.push(...unit(facing[i]));
    });
    if (style.texture) laidFlat(rows).flat().forEach((at, i) => (this.laid[first + i] = at));
    for (const face of faces) this.face(face.map((corner) => first + index(corner)), style);
  }

  /** One flat triangle that shares nothing with the ones beside it. */
  triangle(points, style, normal = unit(squareTo(...points))) {
    const first = this.places.length / 3;
    for (const point of points) {
      this.places.push(...point);
      this.normals.push(...normal);
    }
    this.face([first, first + 1, first + 2], style);
  }

  face(corners, { paint, shine = 0, mirror = 0, glow = false, speck = 0, glass = 0, art = false, own = false, shade = null, texture = null, lit = null }) {
    if (art) this.pictured.push(this.paints.length);
    if (own) {
      this.owned.push(this.paints.length);
      this.shades.push(shade);
    }
    if (lit !== null) this.lamps.push([this.paints.length, lit]);
    this.corners.push(...corners);
    this.paints.push(paint);
    this.shines.push(shine);
    this.mirrors.push(mirror);
    this.glows.push(glow ? 1 : 0);
    this.specks.push(speck);
    this.glasses.push(glass);
    this.textures.push(texture);
  }

  /** The middle of something thin, from end to end, so it can still be drawn where it is thinner than a pixel. */
  thread(points, thick, { paint, own = false, shine = 0, mirror = 0, glow = false }) {
    const first = this.places.length / 3;
    for (const point of points) {
      this.places.push(...point);
      this.normals.push(0, 0, 0);
    }
    for (let i = 1; i < points.length; i++) {
      this.threads.push({ from: first + i - 1, to: first + i, thick: (thick[i - 1] + thick[i]) / 2, paint, own, shine, mirror, glow });
    }
  }

  /** Turn plain lists into fast ones, sized to fill the box exactly, or to stay where they are in a box of a given size. */
  finished({ fit = true, within = null, inside = [1, 1, 1] } = {}) {
    if (within) {
      for (let i = 0; i < this.places.length; i++) this.places[i] /= within[i % 3];
      return { ...this.finished({ fit: false, inside: within }), size: within };
    }
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    this.places.forEach((value, i) => {
      low[i % 3] = Math.min(low[i % 3], value);
      high[i % 3] = Math.max(high[i % 3], value);
    });
    const size = low.map((value, i) => Math.max(high[i] - value, 1e-6));
    const places = Float64Array.from(this.places, (value, i) => (fit ? (value - low[i % 3]) / size[i % 3] - (i % 3 === 1 ? 0 : 0.5) : value));
    return {
      size: fit ? size : null, // how it was made, in metres
      places,
      normals: Float64Array.from(this.normals),
      corners: Uint32Array.from(this.corners),
      paints: Uint32Array.from(this.paints),
      shines: Float32Array.from(this.shines),
      mirrors: Float32Array.from(this.mirrors),
      glows: Uint8Array.from(this.glows),
      specks: Uint8Array.from(this.specks),
      glasses: Float32Array.from(this.glasses),
      hasGlass: this.glasses.some(Boolean),
      pictured: this.pictured,
      owned: this.owned,
      shades: this.shades,
      lamps: this.lamps,
      bulbs: this.bulbs.flatMap(([from, to, paint]) => bulbsOf(this.corners.slice(from, to), places, fit ? size : inside, paint)),
      textures: this.laid.length ? this.textures : null,
      laid: this.laid,
      threads: this.threads,
      blocking: Uint32Array.from(this.corners.filter((_, i) => !this.glasses[Math.floor(i / 3)])), // the corners of what light can't pass
      foot: footOf(places),
    };
  }
}

/** How much of the width and depth touches the ground, for the shadow. */
function footOf(places) {
  const reach = [0, 0];
  for (let i = 0; i < places.length; i += 3) {
    if (places[i + 1] > 0.06) continue;
    reach[0] = Math.max(reach[0], Math.abs(places[i]) * 2);
    reach[1] = Math.max(reach[1], Math.abs(places[i + 2]) * 2);
  }
  return reach;
}

/**
 * Turn a model file into a solid. With a "size" its parts stay where they are in
 * a box that big, standing on the middle of its floor. Without one, the box is
 * as big as the parts. One that is "simpler" from afar brings copies along that
 * have fewer parts.
 */
export function solidFrom({ parts, size, simpler = false }) {
  const mesh = new Mesh();
  const speckles = [];
  const plainFirst = parts.toSorted((a, b) => Boolean(textureOf(a)) - Boolean(textureOf(b))); // leather and wood take longer to paint, so they come after what may cover them
  for (const part of plainFirst) {
    const { color: paint = '#c9c2b4', shine = 0, mirror = 0, glow = false, facets = false, at = [0, 0, 0], turn = [0, 0, 0] } = part;
    if (part.speckle) speckles.push(speckled({ colors: part.speckle, grain: part.grain, holes: part.holes }));
    if (part.stones) speckles.push(masonry(part.stones));
    const texture = textureOf(part);
    const own = paint === OWN;
    const style = { paint: texture?.plain ?? color(own ? '#c9c2b4' : paint), own, shade: part.shade ?? null, texture, shine, mirror, glow, facets, speck: part.speckle || part.stones ? speckles.length : 0, glass: part.glass, art: part.art, lit: part.lit ? color(part.lit) : null };
    const move = placer(at, turn);
    const make = (change) => {
      const from = mesh.corners.length;
      makers[kindOf(part)](part, (rows, joined) => mesh.sheet(rows.map((row) => change(row.map(move))), { ...style, ...joined }));
      if (style.lit !== null) mesh.bulbs.push([from, mesh.corners.length, style.lit]);
    };
    make((row) => row);
    if (part.thin) {
      const along = lengthwise(part);
      mesh.thread(along.map(move), along.map(([, , , thick]) => thick), style);
    }
    if (part.mirrored) make((row) => row.map(([east, up, north]) => [-east, up, north]).reverse());
  }
  return { ...mesh.finished({ within: size }), speckles, ...(simpler && { fewer: withFewerParts(parts, size) }) };
}

/** Where a lamp shines from, as spots of light: its middle, or both ends if it goes all the way across. "at" is a share of the size, "half" is metres. */
function bulbsOf(corners, places, size, paint) {
  const [east, up, north] = [0, 1, 2].map((k) => corners.map((i) => places[i * 3 + k])).map((all) => [Math.min(...all), Math.max(...all)]);
  const [wide, tall] = [(east[1] - east[0]) * size[0], (up[1] - up[0]) * size[1]];
  const half = Math.min(wide, tall) / 2;
  const ends = [east[0] + half / size[0], east[1] - half / size[0]];
  const ahead = north[0] + north[1] < 0 ? -1 : 1;
  return (wide > tall * 3 ? ends : [(east[0] + east[1]) / 2]).map((x) => ({ at: [x, (up[0] + up[1]) / 2, north[ahead < 0 ? 0 : 1]], half, ahead, paint }));
}

/** For each distance in AFAR a solid of only the parts that are wide enough to see from there. */
function withFewerParts(parts, size) {
  const widths = parts.map((part) => widthOf(part, size));
  return AFAR.map((metres) => {
    const kept = parts.filter((_, i) => widths[i] >= metres);
    return { metres, solid: solidFrom({ parts: (kept.length ? kept : parts).map((part) => straightened(part, metres * STRAIGHT)), size }) };
  });
}

/** A part with fewer points: a sheet without the rows and columns that its neighbours show just as well, give or take so many metres, and a ball with fewer sides. */
function straightened(part, off) {
  if (part.skin) {
    const rows = needed(part.skin, off).map((i) => part.skin[i]);
    const columns = needed(rows[0].map((_, j) => rows.map((row) => row[j])), off);
    return { ...part, skin: rows.map((row) => columns.map((j) => row[j])) };
  }
  if (part.ball) {
    const { round = 14, steps = 9 } = part;
    const sides = Math.ceil(Math.PI / Math.acos(Math.max(0, 1 - (2 * off) / Math.max(...part.ball))));
    return { ...part, round: Math.min(round, Math.max(6, sides)), steps: Math.min(steps, Math.max(3, Math.ceil(sides / 2))) };
  }
  return part;
}

/** Which of some lines of points are needed, by number: every one between two of them lies between those two as well, give or take `off`. */
function needed(lines, off) {
  const kept = [0];
  for (let i = 2; i < lines.length; i++) {
    const from = lines[kept.at(-1)];
    const between = lines.slice(kept.at(-1) + 1, i);
    if (!between.every((line) => line.every((point, k) => awayFrom(point, from[k], lines[i][k]) <= off))) kept.push(i - 1);
  }
  return [...kept, lines.length - 1];
}

/** How far a point is from the straight line between two others. */
function awayFrom(point, from, to) {
  const way = to.map((value, k) => value - from[k]);
  const long = way.reduce((sum, value) => sum + value * value, 0);
  const share = long && Math.min(1, Math.max(0, way.reduce((sum, value, k) => sum + value * (point[k] - from[k]), 0) / long));
  return Math.hypot(...way.map((value, k) => from[k] + share * value - point[k]));
}

/** The second longest of a part's three sides, in metres. Something thin stays a line as long as it is a few pixels long. */
function widthOf(part, size) {
  const { places } = solidFrom({ parts: [{ ...part, mirrored: false }], size });
  const sides = size.map((metres, k) => {
    const along = places.filter((_, i) => i % 3 === k);
    return (Math.max(...along) - Math.min(...along)) * metres;
  }).sort((a, b) => a - b);
  return part.thin ? sides[2] / 4 : sides[1];
}

/** The solid to draw where a pixel is so many metres wide. */
export const fromAfar = (solid, metres) => solid.fewer?.findLast((copy) => metres >= copy.metres)?.solid ?? solid;

/** The middle of a tube from end to end: [east, up, north, thickness, twist]. */
const alongTube = ({ tube, steps = 4, closed = false }) => curve(tube.map((point) => [...point, 0].slice(0, 5)), steps, closed);

/** The same for anything that can be thin: through a block it runs the longest way. */
function lengthwise(part) {
  if (part.tube) return alongTube(part);
  const [width, height, depth] = part.block;
  const [thick, , longest] = [...part.block].sort((a, b) => a - b);
  const end = (way) => [longest === width ? (way * width) / 2 : 0, longest === height ? (height * (way + 1)) / 2 : height / 2, longest === depth ? (way * depth) / 2 : 0, thick];
  return [end(-1), end(1)];
}

const painted = new WeakMap(); // by solid, its copies in other colors

/** A solid with its "own" parts in the color of the thing that has it. All else is shared, so many of them take hardly any room. */
export function inItsColor(solid, own) {
  if (!solid?.owned?.length) return solid;
  if (!painted.has(solid)) painted.set(solid, new Map());
  const copies = painted.get(solid);
  if (!copies.has(own)) {
    const paints = solid.paints.slice();
    const shaded = new Map([[null, color(own)]]);
    solid.owned.forEach((face, i) => {
      const shade = solid.shades[i];
      if (!shaded.has(shade)) shaded.set(shade, inShade(own, shade));
      paints[face] = shaded.get(shade);
    });
    const threads = solid.threads.map((thread) => (thread.own ? { ...thread, paint: color(own) } : thread));
    const fewer = solid.fewer?.map((copy) => ({ ...copy, solid: inItsColor(copy.solid, own) }));
    copies.set(own, { ...solid, paints, threads, fewer });
  }
  return copies.get(own);
}

/**
 * How much a lamp that is on glows: twice as many times as it is brighter than
 * its paint can show, and one, so that it is an odd number like the 1 of all
 * else that gives light. The halo round it (halo.js) is made of that. A red
 * lamp has less of it than a white one.
 */
export function dazzling(paint, share = 1) {
  const bright = ((paint & 255) * 0.3 + ((paint >> 8) & 255) * 0.55 + ((paint >> 16) & 255) * 0.15) / 255;
  return 1 + 2 * Math.max(1, Math.round(DAZZLING * bright * share));
}

const alight = new WeakMap(); // by solid, the copy with its lamps on

/** A solid with its lamps on: every part that has a "lit" color shines in it. All else is shared. Its simpler copies have the spots of light of the whole one, also of lamps that they leave out. */
export function litUp(solid, bulbs = solid?.bulbs) {
  if (!bulbs?.length) return solid;
  if (!alight.has(solid)) {
    const [paints, glows] = [solid.paints.slice(), solid.glows.slice()];
    for (const [face, paint] of solid.lamps) [paints[face], glows[face]] = [paint, dazzling(paint)];
    alight.set(solid, { ...solid, paints, glows, shining: bulbs, fewer: solid.fewer?.map((copy) => ({ ...copy, solid: litUp(copy.solid, bulbs) })) });
  }
  return alight.get(solid);
}

/** A color as it looks where a white wall would have the color of the shade. */
function inShade(own, shade) {
  const [paint, light] = [own, shade].map((text) => [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16)));
  return pack(...paint.map((value, i) => Math.round((value * light[i]) / 255)));
}

const makers = {
  ball({ ball: [width, height, depth], round = 14, steps = 9 }, sheet) {
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const up = (i / steps) * Math.PI;
      return circle(round, (width / 2) * Math.sin(up), (depth / 2) * Math.sin(up)).map(([x, z]) => [x, (-Math.cos(up) * height) / 2, z]);
    });
    sheet(rows, { ring: true });
  },

  loft({ loft, round = 16, steps = 3, folds: [count, deep] = [0, 0], bumps = [] }, sheet) {
    const [low, high] = [loft[0][0], loft.at(-1)[0]];
    const slices = curve(loft.map((slice) => [...slice, 0, 0].slice(0, 5)), steps, false);
    const rows = slices.map(([y, width, depth, east, north]) => {
      const share = deep * (1 - (y - low) / (high - low)); // folds of cloth deepen towards the bottom
      return circle(round, 1, 1).map(([x, z], i) => {
        const out = 1 + share * Math.cos((i / round) * Math.PI * 2 * count);
        return pushed([east + (x * Math.max(0, width) * out) / 2, y, north + (z * Math.max(0, depth) * out) / 2], [x, z], bumps);
      });
    });
    const cap = (row) => row.map(() => middleOf(row));
    sheet([cap(rows[0]), ...rows, cap(rows.at(-1))], { ring: true });
  },

  tube(part, sheet) {
    const { round = 8, flat = 1, closed = false } = part;
    const points = alongTube(part);
    const rows = [];
    let side = null;
    points.forEach(([x, y, z, thick, twist], i) => {
      const before = points[closed ? (i + points.length - 1) % points.length : Math.max(0, i - 1)];
      const after = points[closed ? (i + 1) % points.length : Math.min(points.length - 1, i + 1)];
      const along = unit([after[0] - before[0], after[1] - before[1], after[2] - before[2]]);
      // Carry the sideways direction along the tube, so it never twists by itself.
      side ??= Math.abs(along[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const over = side[0] * along[0] + side[1] * along[1] + side[2] * along[2];
      side = unit(side.map((value, k) => value - over * along[k]));
      const up = cross(along, side);
      const angle = toRadians(twist);
      rows.push(
        circle(round, thick / 2, (thick / 2) * flat).map(([a, b]) => {
          const [u, s] = [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)];
          return [x + up[0] * u + side[0] * s, y + up[1] * u + side[1] * s, z + up[2] * u + side[2] * s];
        }),
      );
    });
    if (closed) return sheet(rows, { ring: true, loop: true });
    const cap = (row) => row.map(() => middleOf(row));
    sheet([cap(rows[0]), ...rows, cap(rows.at(-1))], { ring: true });
  },

  block({ block: [width, height, depth], taper = 1 }, sheet) {
    const [w, d] = [width / 2, depth / 2];
    const ring = (y, share) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [x * share, y, z * share]);
    const [low, high] = [ring(0, 1), ring(height, taper)];
    sheet([low.map(() => [0, 0, 0]), low], { ring: true, facets: true });
    sheet([low, high], { ring: true, facets: true });
    sheet([high, high.map(() => [0, height, 0])], { ring: true, facets: true });
  },

  skin({ skin }, sheet) {
    sheet(skin, {});
  },

  // Two round tunnels crossing. Each side is its own sheet, so the edges where they meet stay sharp.
  vault({ vault: [width, height, depth], round = 14, steps = 6 }, sheet) {
    const side = (corner) =>
      Array.from({ length: steps + 1 }, (_, row) =>
        Array.from({ length: round + 1 }, (_, column) => {
          const out = row / steps;
          const across = Math.sin((column / round - 0.5) * Math.PI) * out;
          return corner(across, height * Math.sqrt(1 - across * across), out);
        }),
      );
    const [w, d] = [width / 2, depth / 2];
    sheet(side((across, y, out) => [-across * w, y, out * d]), {});
    sheet(side((across, y, out) => [across * w, y, -out * d]), {});
    sheet(side((across, y, out) => [out * w, y, across * d]), {});
    sheet(side((across, y, out) => [-out * w, y, -across * d]), {});
  },
};

const puffed = new WeakMap(); // solids made from pictures
const CELLS = 44; // along the longer side of a picture
const BLEED = 4; // pixels its colours spread past the outline, so no gap shows at the rim

/** A cut-out picture given thickness: deepest in the middle of each shape, thin at its outline. */
export function puffedUp(picture) {
  if (!puffed.has(picture)) puffed.set(picture, puffUp(picture));
  return puffed.get(picture);
}

function puffUp(picture) {
  const { width, height } = picture;
  const cell = Math.max(width, height) / CELLS;
  const [wide, tall] = [Math.ceil(width / cell), Math.ceil(height / cell)];
  const edge = distanceToEdge(picture);
  const deepest = edge.reduce((most, value) => Math.max(most, value), 1);
  const solidAt = (x, y) => (x < 0 || y < 0 || x >= width ? 0 : edge[Math.min(height - 1, Math.floor(y)) * width + Math.floor(x)]);
  // The grid goes one step past the picture on three sides, down to the ground.
  // Its corners just outside the outline are pulled in to sit on it.
  const spots = Array.from({ length: tall + 2 }, (_, row) =>
    Array.from({ length: wide + 3 }, (_, column) => {
      let [x, y] = [(column - 1) * cell, Math.min(height, (row - 1) * cell)];
      const far = solidAt(x, y);
      if (!far) {
        const near = nearestSolid(edge, picture, x, y, cell * 1.5);
        if (!near) return null;
        [x, y] = near;
      }
      const share = Math.min(1, far / deepest);
      return [x / width - 0.5, 1 - y / height, -0.5 * Math.sqrt(share * (2 - share))];
    }),
  );
  const mesh = new Mesh();
  const style = { paint: CLEAR, shine: 0 };
  const behind = spots.map((row) => row.map((spot) => spot && [spot[0], spot[1], -spot[2]]));
  mesh.sheet(spots.toReversed(), style);
  mesh.sheet(behind, style);
  mesh.sheet([behind.at(-1), spots.at(-1)], style); // what it stands on
  return { ...mesh.finished({ fit: false }), picture: bled(picture) };
}

const shown = new WeakMap(); // solids with a picture on them, by the solid without it

/** A solid from a model file with a picture on the parts that ask for one: seen from the front, as wide and as high as the thing. */
export function withPicture(solid, picture) {
  if (shown.get(solid)?.picture !== picture) {
    const paints = solid.paints.slice();
    for (const face of solid.pictured) paints[face] = CLEAR;
    shown.set(solid, { ...solid, paints, picture });
  }
  return shown.get(solid);
}

const broken = new WeakMap(); // pieces of solids, by how many
const RAW_FACES = 5; // flat faces where a piece came away
const INSIDE = 0.32; // how far a piece goes in towards the middle of what it came from

/** One piece of a solid that broke into `count`: its bit of the outside, and the raw faces where it came away. */
export function brokenUp(solid, { index, count }) {
  if (!broken.has(solid)) broken.set(solid, new Map());
  const known = broken.get(solid);
  if (!known.has(count)) known.set(count, breakUp(solid, count));
  return known.get(count)[index];
}

function breakUp({ size, places, normals, corners, paints, shines, mirrors, glows, specks, glasses, speckles, picture, textures, laid }, count) {
  const spots = middles(count);
  const stone = picture ? averageOf(picture) : null;
  const shares = spots.map(() => []); // which triangles go to each piece: the ones nearest its middle
  for (let face = 0; face < paints.length; face++) {
    const [a, b, c] = [corners[face * 3] * 3, corners[face * 3 + 1] * 3, corners[face * 3 + 2] * 3];
    const [x, y, z] = [(places[a] + places[b] + places[c]) / 3, (places[a + 1] + places[b + 1] + places[c + 1]) / 3, (places[a + 2] + places[b + 2] + places[c + 2]) / 3];
    let [nearest, least] = [0, Infinity];
    for (let i = 0; i < count; i++) {
      const [sx, sy, sz] = spots[i];
      const far = (sx - x) ** 2 + (sy - y) ** 2 + (sz - z) ** 2;
      if (far < least) [nearest, least] = [i, far];
    }
    shares[nearest].push(face);
  }
  // Two triangles beside each other may not share corners, so edges go by where they are.
  const named = new Map();
  const names = Array.from({ length: places.length / 3 }, (_, corner) => {
    const where = [0, 1, 2].map((k) => Math.round(places[corner * 3 + k] * 1e5)).join();
    if (!named.has(where)) named.set(where, named.size);
    return named.get(where);
  });
  const edge = (a, b) => names[a] * named.size + names[b];
  return shares.map((faces, which) => {
    const mesh = new Mesh();
    const added = new Map(); // from corners of the solid to corners of the piece
    const add = (corner) => {
      if (!added.has(corner)) {
        added.set(corner, mesh.places.length / 3);
        if (laid[corner]) mesh.laid[mesh.places.length / 3] = laid[corner];
        for (let k = 0; k < 3; k++) {
          mesh.places.push(places[corner * 3 + k]);
          mesh.normals.push(normals[corner * 3 + k]);
        }
      }
      return added.get(corner);
    };
    const edges = new Map();
    for (const face of faces) {
      const three = [0, 1, 2].map((k) => corners[face * 3 + k]);
      if (new Set(three.map((corner) => names[corner])).size < 3) continue; // flat as a line, as at the ends of a ball
      mesh.face(three.map(add), { paint: paints[face], shine: shines[face], mirror: mirrors[face], glow: glows[face] !== 0, speck: specks[face], glass: glasses[face], texture: textures?.[face] });
      three.forEach((a, k) => {
        const b = three[(k + 1) % 3];
        if (!edges.delete(edge(b, a))) edges.set(edge(a, b), [a, b, paints[face]]);
      });
    }
    const point = (corner) => [0, 1, 2].map((k) => places[corner * 3 + k]);
    const inside = spots[which].map((value, k) => value + ((k === 1 ? 0.5 : 0) - value) * INSIDE);
    // Something broken has a few flat faces, so triangles on the same side of the piece share one slope.
    const toward = unit(spots[which].map((value, k) => value - inside[k]));
    const across = unit(cross(toward, Math.abs(toward[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const over = cross(toward, across);
    const sides = Array.from({ length: RAW_FACES }, () => []);
    for (const [a, b, paint] of edges.values()) {
      const out = point(b).map((value, k) => value - inside[k]);
      const share = (Math.atan2(dot(out, over), dot(out, across)) / Math.PI + 1) / 2;
      sides[Math.floor(share * RAW_FACES) % RAW_FACES].push({ points: [point(b), point(a), inside], paint: paint === CLEAR ? stone : paint });
    }
    const kept = mesh.places.length / 3; // up to here its corners are those of the solid
    for (const side of sides) {
      const slope = unit(side.reduce((sum, { points }) => squareTo(...points).map((value, k) => sum[k] + value), [0, 0, 0]));
      for (const { points, paint } of side) mesh.triangle(points, { paint }, slope);
    }
    return { ...mesh.finished({ fit: false }), size, kept, picture, speckles };
  });
}

/** The colour of a picture as a whole. */
function averageOf({ pixels }) {
  const sum = [0, 0, 0, 0];
  for (const paint of pixels) {
    if (paint === CLEAR) continue;
    for (let k = 0; k < 3; k++) sum[k] += (paint >> (k * 8)) & 255;
    sum[3]++;
  }
  return pack(...sum.slice(0, 3).map((value) => value / Math.max(1, sum[3])));
}

/** The solid pixel closest to a point, if there is one within reach. */
function nearestSolid(edge, { width, height }, x, y, reach) {
  let [best, found] = [reach, null];
  for (let py = Math.max(0, Math.floor(y - reach)); py < Math.min(height, y + reach); py++) {
    for (let px = Math.max(0, Math.floor(x - reach)); px < Math.min(width, x + reach); px++) {
      const far = Math.hypot(px + 0.5 - x, py + 0.5 - y);
      if (edge[py * width + px] && far < best) [best, found] = [far, [px + 0.5, py + 0.5]];
    }
  }
  return found;
}

/** The picture with its outermost colours spread a few pixels into the clear part. */
function bled(picture) {
  const { width, height } = picture;
  let now = picture;
  for (let i = 0; i < BLEED; i++) {
    const next = new Surface(width, height);
    next.pixels.set(now.pixels);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (now.get(x, y) !== CLEAR) continue;
        const beside = [now.get(x - 1, y), now.get(x + 1, y), now.get(x, y - 1), now.get(x, y + 1)];
        next.pixels[y * width + x] = beside.find((paint) => paint !== CLEAR) ?? CLEAR;
      }
    }
    now = next;
  }
  return now;
}

/**
 * For each pixel, roughly how many pixels it is from the nearest clear one. The
 * bottom of the picture is not an edge, because that is what a thing stands on.
 */
function distanceToEdge({ width, height, pixels }) {
  const far = new Float32Array(width * height);
  const at = (x, y) => {
    if (y >= height) return Infinity;
    return x < 0 || y < 0 || x >= width ? 0 : far[y * width + x];
  };
  const pass = (x, y, step) => {
    const i = y * width + x;
    if (pixels[i] === CLEAR) return;
    far[i] = Math.min(far[i] || Infinity, at(x - step, y) + 1, at(x, y - step) + 1, at(x - step, y - step) + 1.4, at(x + step, y - step) + 1.4);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pass(x, y, 1);
  for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) pass(x, y, -1);
  return far;
}

/** Points round an oval, starting at the east and going north. */
const circle = (count, wide, deep) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [Math.cos(angle) * wide, Math.sin(angle) * deep];
  });

/** A smooth line through some points, with this many steps between each two. */
function curve(points, steps, closed) {
  const last = points.length - 1;
  const at = (i) => points[closed ? (i + points.length) % points.length : Math.min(last, Math.max(0, i))];
  const smooth = [];
  for (let i = 0; i < (closed ? points.length : last); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      smooth.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  return closed ? smooth : [...smooth, [...points[last]]];
}

/** Push a point outwards by the bumps near it. Each is [east, up, north, reach, how far], negative for a dent. */
function pushed([x, y, z], [east, north], bumps) {
  let out = 0;
  for (const [bx, by, bz, reach, far] of bumps) out += far * Math.exp(-((x - bx) ** 2 + (y - by) ** 2 + (z - bz) ** 2) / reach ** 2);
  return [x + east * out, y, z + north * out];
}

const middleOf = (row) => [0, 1, 2].map((i) => row.reduce((sum, point) => sum + point[i], 0) / row.length);

/** Turns a point round x, then y, then z (degrees), and moves it. */
function placer([east, up, north], turn) {
  const [[sx, cx], [sy, cy], [sz, cz]] = turn.map((degrees) => [Math.sin(toRadians(degrees)), Math.cos(toRadians(degrees))]);
  return ([x, y, z]) => {
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    [x, z] = [x * cy + z * sy, z * cy - x * sy];
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    return [x + east, y + up, z + north];
  };
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Square to a triangle, longer for bigger ones. */
const squareTo = (a, b, c) => cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
const unit = (vector) => {
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length);
};
