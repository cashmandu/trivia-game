// The light of many lamps on one spot. Every picture asks this a hundred
// thousand times, so what is known about the lamps and about the walls in their
// way is laid out beforehand as numbers side by side, which are the quickest to
// read. It gives exactly what reachingSpot() in lighting.js does.

import { CLOTH, THROUGH, FROM_THE_SIDE, OFF_A_SOLID, OFF_THE_WALL, gleam, past, smooth } from './lighting.js';
import { onArea } from './picture-light.js';

const LAMP = 21; // numbers for each lamp
const WALL = 18; // and for each wall that one lamp has in its way
const NOWHERE = [];
export const MOST_EDGED = 48; // lamps with something in their way that are kept apart

export class LampTable {
  constructor() {
    this.lampNumbers = new Float64Array(LAMP * 64);
    this.wallNumbers = new Float64Array(WALL * 1024);
    this.lamps = []; // the ones chosen for the part of the picture being worked on: first those whose light falls evenly on it,
    this.even = 0; // which are this many, and then those with something in the way for some of it
    this.edged = 0; // which are this many
    this.gets = new Float64Array(1024); // how much of the light of each gets here, which is not all of it inside a car
    this.dimmed = []; // the ones for which that differs from spot to spot: their place in the list, and what they are outside of
    this.insides = []; // of cars and the like
    this.views = []; // what each of them sees, if something throws a shadow there
    this.rows = new Int32Array(1024); // where the numbers of each begin
    this.first = new Int32Array(1025); // and its walls, in the next list
    this.walls = new Int32Array(4096); // where the numbers of each wall begin
    this.spot = new Float64Array(7); // what to light: where it is, which way it faces, and how polished it is
    this.sum = new Float64Array(6); // the light on it, and what shines off it
    this.real = false; // whether any lamp is a strip, or gets weaker as real light does
  }

  /** Once for each picture: note everything about its lamps. */
  lay(lamps) {
    let count = 0;
    for (const lamp of lamps) count += lamp.walls.length;
    if (this.lampNumbers.length < lamps.length * LAMP) this.lampNumbers = new Float64Array(lamps.length * LAMP * 2);
    if (this.wallNumbers.length < count * WALL) this.wallNumbers = new Float64Array(count * WALL * 2);
    if (this.rows.length < lamps.length) [this.rows, this.first, this.gets] = [new Int32Array(lamps.length * 2), new Int32Array(lamps.length * 2 + 1), new Float64Array(lamps.length * 2)];
    if (this.walls.length < count) this.walls = new Int32Array(count * 2);
    const { lampNumbers, wallNumbers } = this;
    let row = 0;
    let at = 0;
    this.real = lamps.some((lamp) => lamp.strip || lamp.full);
    this.insides = [...new Set(lamps.flatMap(({ outside }) => outside.map(({ inside }) => inside)))];
    for (const lamp of lamps) {
      lamp.row = row;
      lampNumbers[row] = lamp.x;
      lampNumbers[row + 1] = lamp.y;
      lampNumbers[row + 2] = lamp.z;
      lampNumbers[row + 3] = lamp.reach * lamp.reach;
      lampNumbers[row + 20] = lamp.shows * lamp.shows;
      lampNumbers[row + 4] = lamp.tint[0];
      lampNumbers[row + 5] = lamp.tint[1];
      lampNumbers[row + 6] = lamp.tint[2];
      lampNumbers[row + 7] = lamp.bounce;
      lampNumbers[row + 8] = lamp.area ? 3 : lamp.toward ? (lamp.soft ? 2 : 1) : 0;
      lampNumbers[row + 9] = lamp.towardX;
      lampNumbers[row + 10] = lamp.towardY;
      lampNumbers[row + 11] = lamp.towardZ;
      lampNumbers[row + 12] = lamp.outer;
      lampNumbers[row + 13] = 1 / (lamp.inner - lamp.outer);
      lampNumbers[row + 14] = lamp.full;
      lampNumbers[row + 15] = lamp.level;
      for (let k = 0; k < 3; k++) lampNumbers[row + 16 + k] = lamp.strip ? lamp.strip[k] : 0;
      lampNumbers[row + 19] = lamp.long * lamp.long;
      row += LAMP;
      for (const wall of lamp.walls) {
        wall.row = at;
        wallNumbers[at] = wall.toX;
        wallNumbers[at + 1] = wall.toZ;
        wallNumbers[at + 2] = wall.off;
        wallNumbers[at + 3] = wall.on;
        wallNumbers[at + 4] = wall.lamp;
        wallNumbers[at + 5] = wall.east;
        wallNumbers[at + 6] = wall.north;
        wallNumbers[at + 7] = wall.ofLamp;
        wallNumbers[at + 8] = wall.along;
        wallNumbers[at + 9] = wall.start;
        wallNumbers[at + 10] = wall.end;
        wallNumbers[at + 11] = wall.bottom;
        wallNumbers[at + 12] = wall.top;
        wallNumbers[at + 13] = wall.lampY;
        wallNumbers[at + 14] = wall.softStart;
        wallNumbers[at + 15] = wall.softEnd;
        wallNumbers[at + 16] = wall.softBottom;
        wallNumbers[at + 17] = wall.softTop;
        at += WALL;
      }
    }
  }

  /** Choose the lamps for a part of the room, from corner low to corner high. near has { lamp, walls } for those that can reach it. */
  choose(near, low, high) {
    const { lamps, views, rows, first, walls, gets, dimmed } = this;
    const open = []; // whether each has nothing in its way
    const inCar = this.insides.some((inside) => inside.holds(low, high) !== 'none');
    dimmed.length = 0;
    let edged = 0;
    for (const { lamp, walls: inTheWay } of near) {
      const outside = inCar ? lamp.outside.filter(({ inside }) => inside.holds(low, high) !== 'none') : NOWHERE;
      const partly = outside.some(({ inside }) => inside.holds(low, high) === 'some');
      const share = outside.reduce((sum, { letsIn }) => sum * letsIn, 1); // of its light, if all of this is inside a car
      if (share === 0 && !partly) continue;
      const view = lamp.view && !lamp.view.isClear(low, high) ? lamp.view : null;
      const apart = (inTheWay.length > 0 || view !== null) && edged < MOST_EDGED;
      if (apart) edged++;
      open.push({ lamp, inTheWay, view, apart, share, outside: partly ? outside : null });
    }
    let count = 0;
    let at = 0;
    for (const apart of [false, true]) {
      for (const one of open) {
        if (one.apart !== apart) continue;
        lamps[count] = one.lamp;
        views[count] = one.view;
        rows[count] = one.lamp.row;
        gets[count] = one.share;
        if (one.outside) dimmed.push({ place: count, outside: one.outside });
        first[count++] = at;
        for (const wall of one.inTheWay) walls[at++] = wall.row;
      }
    }
    first[count] = at;
    this.edged = edged;
    this.even = count - edged;
  }

  /** How much of the light of each lamp gets to this.spot, where that is or may be inside a car? */
  dim() {
    for (const inside of this.insides) inside.look(this.spot);
    for (const { place, outside } of this.dimmed) {
      let left = 1;
      for (const { inside, letsIn } of outside) left *= 1 - (1 - letsIn) * inside.dark;
      this.gets[place] = left;
    }
  }

  /**
   * The light that the chosen lamps give this.spot, in this.sum. `upright`,
   * `round` and `self` are as in reaching(). In marks, from place `from` on, it
   * notes for each edged lamp what shows of it there: 1 for all, 0 in a shadow,
   * NaN at the edge of one and -1 behind a wall.
   */
  light(upright, round, self, eye, marks, from) {
    const { spot, sum, lampNumbers: lamp, wallNumbers: wall, lamps, views, rows, first, walls, gets, even, real } = this;
    if (this.dimmed.length > 0) this.dim();
    const x = spot[0];
    const y = spot[1];
    const z = spot[2];
    const nx = spot[3];
    const ny = spot[4];
    const nz = spot[5];
    const polish = spot[6];
    const fromX = x + nx * OFF_THE_WALL;
    const fromZ = z + nz * OFF_THE_WALL;
    const count = even + this.edged;
    let red = 0;
    let green = 0;
    let blue = 0;
    sum[3] = sum[4] = sum[5] = 0;
    each: for (let k = 0; k < count; k++) {
      const mark = k < even ? -1 : from + k - even;
      if (mark >= 0) marks[mark] = 1;
      const row = rows[k];
      let dx = lamp[row] - x;
      let dy = lamp[row + 1] - y;
      let dz = lamp[row + 2] - z;
      if (real && lamp[row + 19] !== 0) {
        const share = Math.max(-1, Math.min(1, -(dx * lamp[row + 16] + dy * lamp[row + 17] + dz * lamp[row + 18]) / lamp[row + 19]));
        dx += lamp[row + 16] * share;
        dy += lamp[row + 17] * share;
        dz += lamp[row + 18] * share;
      }
      const squared = dx * dx + dy * dy + dz * dz;
      if (squared >= lamp[row + 20]) continue; // out of its reach, as most are
      const before = dx * nx + dy * ny + dz * nz;
      if (before <= 0 && !upright && !round) continue; // the lamp is behind this surface
      const bounce = lamp[row + 7];
      const aimed = lamp[row + 8]; // 0 if it shines everywhere, 2 for light off a surface, and 3 for a lamp over a painting
      const evenly = aimed === 3;
      const soft = aimed === 2;
      let along = 0;
      if (aimed !== 0 && !evenly) {
        along = -(dx * lamp[row + 9] + dy * lamp[row + 10] + dz * lamp[row + 11]);
        if (bounce === 0 && lamp[row + 12] >= 0 && (along <= 0 || along * along < lamp[row + 12] * lamp[row + 12] * squared)) continue; // outside its beam
      }
      const near = 1 / (Math.sqrt(squared) || 0.001);
      const facing = before * near; // 1 if the surface faces the lamp
      const wide = upright ? 0.75 : round === CLOTH ? THROUGH + (1 - THROUGH) * (facing > 0 ? facing : 0) : round ? 0.64 + 0.36 * facing : 0.5 + 0.5 * facing; // for light from all around
      let straight = evenly ? onArea(lamps[k].area, dx, dy, dz, 1 / near, facing, upright) : soft ? wide : upright ? FROM_THE_SIDE + (1 - FROM_THE_SIDE) * facing : facing > 0 ? facing : 0;
      if (aimed !== 0 && !evenly) {
        const inside = (along * near - lamp[row + 12]) * lamp[row + 13];
        if (inside < 1) straight *= inside > 0 ? inside * inside * (3 - 2 * inside) : 0; // as smooth()
      }
      const view = views[k];
      if (view !== null && straight > 0) {
        const share = view.shows(spot, OFF_A_SOLID, self);
        straight *= share;
        if (mark >= 0) marks[mark] = share > 0 && share < 1 ? NaN : share;
      }
      if (straight === 0 && bounce === 0) continue;
      const start = first[k];
      let hidden = 0; // how much of a broad lamp is
      for (let i = start; i < first[k + 1]; i++) {
        // As in blocks().
        const at = walls[i];
        const ofPoint = wall[at] * fromX + wall[at + 1] * fromZ + wall[at + 2];
        if (ofPoint >= wall[at + 3]) continue;
        const share = ofPoint / (ofPoint - wall[at + 4]);
        const own = fromX * wall[at + 5] + fromZ * wall[at + 6];
        const where = own + (wall[at + 7] - own) * share - wall[at + 8];
        const up = y + (wall[at + 13] - y) * share;
        if (soft) {
          // As in hides().
          const left = where - wall[at + 9];
          const right = where - wall[at + 10];
          const under = up - wall[at + 11];
          const over = up - wall[at + 12];
          const softStart = wall[at + 14] * share;
          const softEnd = wall[at + 15] * share;
          const softBottom = wall[at + 16] * share;
          const softTop = wall[at + 17] * share;
          if (left <= -softStart || right >= softEnd || under <= -softBottom || over >= softTop) continue;
          if (left < softStart || right > -softEnd || under < softBottom || over > -softTop) {
            hidden += Math.max(0, past(left, softStart) - past(right, softEnd)) * Math.max(0, past(under, softBottom) - past(over, softTop));
            if (hidden < 1) continue;
          }
        } else if (where < wall[at + 9] || where > wall[at + 10] || up < wall[at + 11] || up > wall[at + 12]) continue;
        walls[i] = walls[start]; // ask this one first for the next spot: it is most likely behind the same wall
        walls[start] = at;
        if (mark >= 0) marks[mark] = -1;
        continue each;
      }
      const far = squared / lamp[row + 3];
      const fades = far < 1 ? (1 - far) * (1 - far) : 0;
      let amount = evenly ? straight + fades * bounce * wide : fades * (straight + bounce * wide);
      if (real && lamp[row + 14] !== 0) amount *= lamp[row + 14] / (squared + lamp[row + 15]);
      if (hidden > 0) amount *= 1 - smooth(hidden);
      if (gets[k] !== 1) amount *= gets[k];
      red += lamp[row + 4] * amount;
      green += lamp[row + 5] * amount;
      blue += lamp[row + 6] * amount;
      if (polish === 0 || soft) continue;
      const glint = amount * polish * gleam(lamps[k], spot, eye);
      sum[3] += lamp[row + 4] * glint;
      sum[4] += lamp[row + 5] * glint;
      sum[5] += lamp[row + 6] * glint;
    }
    sum[0] = red;
    sum[1] = green;
    sum[2] = blue;
  }
}
