// A tunnel to fly through, for a room that has one in place of a sky. Its wall
// is fluted, with thin ribs in between, and painted in rings, such as night,
// dawn, day and dusk, that rush past. At its far end is a disc of light, or a
// picture of where it leads. Every pixel gets one solid colour, worked out from
// where on the wall it looks.

import { turnedToView } from './camera.js';
import { between } from '../moves/ease.js';
import { shrunk } from './shrink.js';
import { color, mix, pack } from './surface.js';

export const TUNNEL_DEFAULTS = {
  colors: ['#0a1030', '#0e1740', '#1b1f55', '#4a2a63', '#b0506a', '#ef9a78', '#ffd9a0', '#fbeec4', '#ffe0a0', '#f5a84e', '#c65a3c', '#5c2a56', '#1a1d50'],
  length: 18, // metres until the colours start again
  ribs: 24, // how many go round
  rib: '#e2b04a', // their colour
  twist: 1.6, // degrees the ribs turn for each metre
  bend: 1, // metres it snakes to either side
  speed: 12, // metres a second
  end: { size: 0, colors: ['#fff6dc'], art: null },
  light: 0, // how much of the light of the rings falls on what is in the room
};

const WIDE = 3; // metres from the middle to the wall
const STEPS = 3; // steps from one colour to the next
const TONES = 12; // across a flute, from one rib to the next
const HAZE = 9; // steps from the plain wall to the colour of the end
const HAZY = 70; // metres; further off than this there is only haze
const SCALLOP = 1.7; // metres a ring reaches further along the middle of a flute than at its ribs
const FINE = 45; // metres; further off there are no ribs and seams, which would only be a sparkle
const RIB = 0.028; // how much of a flute a rib takes up close by
const OVER = 1.02; // an end of size 1 reaches just past the corners of the picture
const SEAM = 0.35; // metres; the thin ring where the colours start again
const SNAKING = 0.09; // radians the bends go on for each metre
const STEEPEST = 1.6; // how steeply one looks at the wall at the edge of the picture
const BENDS = 512; // places the bends are worked out for
const FASTEST = 1 / 3; // of the length between two pictures; any faster and the rings seem to go backward
const FASTEST_TURN = 1 / 3; // of a flute between two pictures, for the same reason
const PICTURES = 12; // a second
const DARK = 70; // out of 255; rings with less red than this have stars
const STAR_EVERY = 1.2; // metres along a flute
const STARS = 0.55; // of the places for one that have a star
const STARS_UNTIL = 40; // metres; further off they would only be a sparkle
const LONGEST_STREAK = 1; // metres; stars smear with speed
const SUN = 1.05; // metres from the middle of a sun or moon to its edge
const SHADE = [0.72, 0.58, 0.6]; // what is left of red, green and blue on the dark side of a flute: shadows are warm
const LONG = 1.35; // how much longer they are than wide, because the wall is seen at a slant

/** The settings of a room's tunnel, with what was left out. */
export const tunnelOf = (room) => room?.tunnel && { ...TUNNEL_DEFAULTS, ...room.tunnel, end: { ...TUNNEL_DEFAULTS.end, ...room.tunnel.end } };

/** How a flight begins. It is a plain object, so that it can be copied along with the stage. */
export function enterTunnel(roomName, room) {
  const { speed, twist, end } = tunnelOf(room);
  return { room: roomName, gone: 0, turned: 0, speed, twist, end: end.size };
}

export function flyThrough(flight, { length, ribs }, seconds) {
  const most = seconds * PICTURES;
  const way = Math.min(flight.speed * seconds, length * FASTEST * most);
  const turn = (FASTEST_TURN * most * 360) / ribs;
  flight.gone += way;
  flight.turned += Math.max(-turn, Math.min(turn, flight.twist * way));
}

/** What the rings light things with: the colour of the ones around the camera. */
export function lightOfTunnel(flight, tunnel, ambient = '#000000') {
  const count = tunnel.colors.length;
  const at = (((flight.gone / tunnel.length) % 1) + 1) % 1 * count;
  const now = Math.floor(at);
  const ring = mix(tunnel.colors[now], tunnel.colors[(now + 1) % count], at - now);
  return mix(ambient, ring, tunnel.light);
}

/** What is wrong with a room's "tunnel", in words. */
export function problemsWithTunnel(tunnel) {
  const isColor = (value) => /^#[0-9a-f]{6}$/i.test(value);
  const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
  const known = [...Object.keys(TUNNEL_DEFAULTS), 'toward', 'sun', 'moon', 'stars'];
  const { colors, length, ribs, rib, twist, bend, speed, end, light } = { ...TUNNEL_DEFAULTS, ...tunnel, end: { ...TUNNEL_DEFAULTS.end, ...tunnel.end } };
  const problems = Object.keys(tunnel.end ?? {}).filter((key) => !(key in TUNNEL_DEFAULTS.end)).map((key) => `has an unknown setting "${key}" in its "end"; use ${Object.keys(TUNNEL_DEFAULTS.end).join(', ')}`);
  problems.push(...Object.keys(tunnel).filter((key) => !known.includes(key)).map((key) => `has an unknown setting "${key}"; use ${known.join(', ')}`));
  if (!Array.isArray(colors) || colors.length < 2 || !colors.every(isColor)) problems.push('needs "colors" to be 2 or more colours such as #aabbcc');
  for (const [key, value] of Object.entries({ rib, sun: tunnel.sun, moon: tunnel.moon, stars: tunnel.stars })) if (value !== undefined && !isColor(value)) problems.push(`needs "${key}" to be a colour such as #aabbcc`);
  if (!(length > 0)) problems.push('needs a "length" above 0 metres');
  if (!Number.isInteger(ribs) || ribs < 3) problems.push('needs "ribs" to be a whole number, 3 or more');
  for (const [key, value] of Object.entries({ twist, bend, speed })) if (!isNumber(value)) problems.push(`needs "${key}" to be a number`);
  if (!(light >= 0 && light <= 1)) problems.push('needs "light" to be from 0 to 1');
  if (!(end.size >= 0) || !Array.isArray(end.colors) || !end.colors.length || !end.colors.every(isColor)) problems.push('needs an "end" with a "size" from 0 to 1 and a list of "colors", from the top down');
  if (end.art !== null && typeof end.art !== 'string') problems.push('needs the "art" of its "end" to be a picture file');
  return problems;
}

const channelsOf = (paint) => [0, 8, 16].map((shift) => (color(paint) >> shift) & 255);

/** The paint for every ring, tone and step of haze, worked out once for each tunnel. */
class Wall {
  constructor({ colors, rib, end }) {
    this.rings = colors.length * STEPS;
    this.paints = new Uint32Array(this.rings * (TONES + 1) * (HAZE + 1));
    this.starry = new Uint8Array(this.rings);
    this.seams = new Uint32Array(HAZE + 1); // the rib colour lit up, for the seams
    const far = channelsOf(end.colors[Math.floor(end.colors.length / 2)]);
    const gold = channelsOf(rib);
    const light = colors.map((paint) => channelsOf(paint).reduce((sum, value) => sum + value, 0));
    this.noon = (light.indexOf(Math.max(...light)) + 0.5) / colors.length;
    this.midnight = (light.indexOf(Math.min(...light)) + 0.5) / colors.length;
    for (let ring = 0; ring < this.rings; ring++) {
      const which = Math.floor(ring / STEPS);
      const paint = channelsOf(mix(colors[which], colors[(which + 1) % colors.length], (ring % STEPS) / STEPS));
      this.starry[ring] = paint[0] < DARK ? 1 : 0;
      for (let tone = 0; tone <= TONES; tone++) {
        const lit = toned(paint, tone, gold);
        for (let haze = 0; haze <= HAZE; haze++) {
          const share = haze / (HAZE + 1);
          this.paints[(ring * (TONES + 1) + tone) * (HAZE + 1) + haze] = pack(...lit.map((value, i) => Math.round(between(value, far[i], share))));
        }
      }
    }
    for (let haze = 0; haze <= HAZE; haze++) this.seams[haze] = pack(...gold.map((value, i) => Math.round(between(Math.min(255, value * 1.12 + 18), far[i], haze / (HAZE + 1)))));
  }
}

/** A flute is hollow: dark on the side of one rib, light on the side of the other. */
function toned(paint, tone, gold) {
  if (tone === 0) return gold.map((value) => value * 0.45); // the shaded side of a rib
  if (tone === TONES) return gold.map((value, i) => Math.min(255, value * 0.8 + paint[i] * 0.3)); // and its bright side
  const across = (tone - 1) / (TONES - 2); // 0 to 1
  const strength = 0.62 * across * across;
  return paint.map((value, i) => Math.min(255, value * (SHADE[i] + strength) + 14 * across));
}

const walls = new WeakMap();
const wallOf = (room) => {
  if (!walls.has(room.tunnel)) walls.set(room.tunnel, new Wall(tunnelOf(room)));
  return walls.get(room.tunnel);
};

/** The same "random" number from 0 to 1 every time for two whole numbers. */
function chance(a, b) {
  let mixed = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

const slopesX = new Float64Array(BENDS + 1);
const slopesY = new Float64Array(BENDS + 1);

/** How far round a point is from the right, in whole turns, -0.5 to 0.5. Quicker than Math.atan2, and never more than 0.00001 off. */
function turnsTo(up, right) {
  const [x, y] = [Math.abs(right), Math.abs(up)];
  const less = x > y ? y / x : x / (y || 1e-9);
  const square = less * less;
  let turns = less * (0.1591336 + square * (-0.0525688 + square * (0.0286703 + square * (-0.0135494 + square * 0.003316))));
  if (y > x) turns = 0.25 - turns;
  if (right < 0) turns = 0.5 - turns;
  return up < 0 ? -turns : turns;
}

/**
 * How tall the picture at the end looks, next to how tall it is when it fills
 * the view, for how much of the view's height the end takes up. Far off it is a
 * small picture that comes nearer. By the time the end is as high as the view,
 * the picture has come to rest, and the end only opens up around it.
 */
const arriving = (share) => (share < 1 ? share * (1.5 - 0.5 * share * share) : 1);

/** What a way to the right and up from the middle of the end shows of the picture there. */
function pictureAt(whole, disc, { centerX, centerY, focal }) {
  const fills = Math.max(2 * centerY, (2 * centerX * whole.height) / whole.width); // pixels
  const tall = fills * arriving((disc * focal) / centerY);
  const { width, height, pixels } = shrunk(whole, tall);
  const scale = (focal * height) / tall;
  const kept = (at, size) => Math.max(0, Math.min(size - 1, Math.floor(at)));
  return (right, up) => pixels[kept(height / 2 - up * scale, height) * width + kept(width / 2 + right * scale, width)];
}

/**
 * Paints the tunnel over the pixels where nothing stands, or over those in
 * `only`. Without a `toward`, which is a way in the room, the end is straight
 * ahead, at `middle` in the picture. `art` has the picture at its end, if it has one.
 */
export function drawTunnel({ surface, depth, view }, room, flight, { toward = null, middle = [view.centerX, view.centerY], only = null, art = null } = {}) {
  const tunnel = tunnelOf(room);
  const { paints, rings, starry, seams, noon, midnight } = wallOf(room);
  const { length, ribs, bend, end } = tunnel;
  const [sun, moon] = [tunnel.sun, tunnel.moon].map((paint) => paint && [color(paint), mix(paint, tunnel.rib, 0.5), mix(paint, tunnel.rib, 0.9)]);
  const star = tunnel.stars ? color(tunnel.stars) : 0;
  const { width, height, pixels } = surface;
  const { focal } = view;
  const { gone } = flight;
  const [middleX, middleY] = middle;

  // The way to the right, up and along the tunnel, as the camera sees them.
  const [[rx, ry, rz], [ux, uy, uz], [ax, ay, az]] = toward ? axesOf(toward, view) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const straight = az > 0.9999999 && rx > 0.9999999;

  // Where the middle of the tunnel is, over how far off that is: by how steeply one looks at the wall there.
  const phase = gone * SNAKING;
  for (let i = 0; i <= BENDS; i++) {
    const steep = Math.max((i / BENDS) * STEEPEST, 1e-4) / WIDE;
    const far = SNAKING / steep;
    slopesX[i] = bend * (Math.sin(phase + far) - Math.sin(phase)) * steep;
    slopesY[i] = bend * 0.7 * (Math.sin(1.3 * (phase + far) + 1) - Math.sin(1.3 * phase + 1)) * steep;
  }

  const disc = (flight.end * Math.hypot(view.centerX, view.centerY) * OVER) / focal;
  const sky = Uint32Array.from(end.colors, color);
  const picture = disc > 0 && art?.get(end.art)?.frame();
  const seen = picture && pictureAt(picture, disc, view);
  const streak = Math.min(LONGEST_STREAK, 0.12 + flight.speed * 0.035) / 2;
  const turnPerMetre = (flight.twist * ribs) / 360;
  const turned = (flight.turned * ribs) / 360;
  const flute = (2 * Math.PI * WIDE) / ribs; // metres
  const orbs = (SUN * LONG) / length;
  const seam = SEAM / length;

  for (let y = 0; y < height; y++) {
    let last = 0; // how steeply the pixel before this one looks at the wall; 0 if there is none
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (only ? only[index] === 0 : depth[index] !== 0) {
        last = 0;
        continue;
      }
      let right = (x + 0.5 - middleX) / focal;
      let up = (middleY - y - 0.5) / focal;
      let back = false;
      if (!straight) {
        const along = right * ax + up * ay + az;
        const by = 1 / Math.max(1e-6, Math.abs(along));
        const across = (right * rx + up * ry + rz) * by;
        up = (right * ux + up * uy + uz) * by;
        right = across;
        back = along < 0;
      }
      const plain = Math.sqrt(right * right + up * up);
      if (!back && plain < disc) {
        pixels[index] = seen ? seen(right, up) : sky[Math.min(sky.length - 1, Math.floor(((1 - up / disc) / 2) * sky.length))];
        last = 0;
        continue;
      }
      let steep = plain;
      if (!back) {
        // The wall is off to one side by the bend there, and where that is hangs
        // on the bend. So guess, and guess again from the answer. The pixel
        // before this one is a good guess to begin with.
        const fromX = right;
        const fromY = up;
        if (last > 0) steep = last;
        for (let i = last > 0 ? 1 : 3; i > 0; i--) {
          const at = Math.min(BENDS - 1, (steep * BENDS) / STEEPEST);
          const under = at | 0;
          const rest = at - under;
          right = fromX - slopesX[under] - (slopesX[under + 1] - slopesX[under]) * rest;
          up = fromY - slopesY[under] - (slopesY[under + 1] - slopesY[under]) * rest;
          steep = Math.sqrt(right * right + up * up);
        }
        last = steep;
      }
      const far = WIDE / Math.max(steep, 0.01) * (back ? -1 : 1);
      const about = turnsTo(up, right);
      const round = about * ribs + turnPerMetre * far + turned;
      const which = Math.floor(round);
      const share = round - which; // 0 to 1 across the flute

      // The far end glows and lights up the wall around it.
      const glow = (disc / plain) * (disc / plain) * 0.95;
      const haze = Math.min(HAZE, (Math.max(back ? 0 : glow, Math.abs(far) / HAZY) * (HAZE + 1)) | 0);

      const petal = share * 2 - 1;
      const wave = gone + far + SCALLOP * petal * petal;
      const part = wave / length - Math.floor(wave / length);
      const fine = Math.abs(far) < FINE; // near enough to see how it is made
      const rib = fine ? Math.min(0.16, RIB * Math.max(1, Math.abs(far) * 0.35)) : 0; // far ones stay wide enough to see
      const tone = share < rib * 0.45 ? 0 : share > 1 - rib ? TONES : 1 + ((share * (TONES - 1)) | 0);
      const ring = Math.min(rings - 1, (part * rings) | 0);
      let paint = fine && part < seam && tone !== 0 ? seams[haze] : paints[(ring * (TONES + 1) + tone) * (HAZE + 1) + haze];

      if (star && starry[ring] && tone > 0 && tone < TONES && Math.abs(far) < STARS_UNTIL) {
        const row = Math.floor(wave / STAR_EVERY);
        const lot = chance((((which % ribs) + ribs) % ribs), row);
        if (lot < STARS) {
          const size = 0.012 + 0.03 * chance(row, which) + Math.abs(far) * 0.0016;
          const across = Math.abs(share - 0.2 - (lot / STARS) * 0.6) * flute;
          const along = Math.abs(wave - (row + 0.5) * STAR_EVERY);
          if (across < size && along < Math.max(size, streak * (1 - across / size))) paint = star;
        }
      }
      const day = (gone + far) / length; // suns and moons lie over the flutes
      if (sun !== undefined && Math.abs(nearest(day - noon)) < orbs) paint = orb(paint, sun, about, day - noon, length, false);
      if (moon !== undefined && Math.abs(nearest(day - midnight)) < orbs) paint = orb(paint, moon, about, day - midnight, length, true);
      pixels[index] = paint;
    }
  }
}

/** A sun or moon on the wall: one for each round of the colours, each somewhere else. A moon is a crescent. */
function orb(under, [core, halo, rim], about, day, length, crescent) {
  const number = Math.round(day);
  const across = nearest(about - chance(number, crescent ? 11 : 3)) * 2 * Math.PI * WIDE;
  const along = ((day - number) * length) / LONG;
  const out = Math.sqrt(across * across + along * along) / SUN;
  if (out >= 1) return under;
  if (crescent) return (across - SUN * 0.42) ** 2 + (along - SUN * 0.2) ** 2 < (SUN * 0.82) ** 2 ? under : core;
  return out < 0.74 ? core : out < 0.88 ? halo : rim;
}

const nearest = (value) => value - Math.round(value);

function axesOf([east, high, north], view) {
  const flat = Math.hypot(east, north) || 1e-6;
  const long = Math.hypot(flat, high);
  const [x, y, z] = [east / long, high / long, north / long];
  const [rightX, rightZ] = [north / flat, -east / flat];
  return [[rightX, 0, rightZ], [y * rightZ, z * rightX - x * rightZ, -y * rightX], [x, y, z]].map((axis) => turnedToView(view, ...axis));
}
