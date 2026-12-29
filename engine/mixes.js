// Things that are different in every game, such as the cars along a street. A
// room lists under "mixes" what they can be, and each of the things names its
// mix. They are dealt like cards: none comes again before all have been, and
// what was dealt stays for the rest of the game. It is plain data, so it comes
// back with a checkpoint and reaches whoever draws the picture.

import { facingDegrees } from './renderer.js';

const OFF = [0, 1, -1, 0.5, -0.5]; // of how far a thing may stand from its place; the first is right on it
const LATELY = 3; // things in a row that have different colors, if there are enough

const anyOf = (name, entries) => Math.floor(Math.random() * entries.length);

/** Decide what every thing in a room is that belongs to a mix: its number in the mix, its color and how far off it stands. pick(name, entries) gives the number of an entry, and leaves it to chance if left out. */
export function deal({ things = {}, mixes = {} }, pick = anyOf) {
  const left = new Map(); // by mix, what has not been dealt yet
  const before = new Map(); // by mix, the last one that was
  const colors = [];
  const choose = (name, entries) => entries[pick(name, entries)];
  const hand = {};
  for (const [thing, { mix: name }] of Object.entries(things)) {
    if (name === undefined) continue;
    const { kinds } = mixes[name];
    if (!left.get(name)?.length) left.set(name, kinds.map((_, i) => i));
    const cards = left.get(name);
    const others = cards.filter((i) => i !== before.get(name));
    const kind = choose(name, others.length ? others : cards);
    left.set(name, cards.filter((i) => i !== kind));
    before.set(name, kind);
    const { colors: all = [] } = kinds[kind];
    const fresh = all.filter((color) => !colors.slice(-LATELY).includes(color));
    const color = all.length ? choose(`${name}, color`, fresh.length ? fresh : all) : null;
    if (color) colors.push(color);
    hand[thing] = { kind, color, off: [0, 1, 2].map(() => choose(`${name}, off`, OFF)) };
  }
  return hand;
}

/** What a thing in a room is in this game: its own settings, and those of the kind it was dealt. */
export function asDealt(thing, { mixes }, hand) {
  if (!hand) return thing;
  const { kinds, off: most = [0, 0, 0] } = mixes[thing.mix];
  const { colors, gone = false, ...kind } = kinds[hand.kind];
  const facing = facingDegrees(thing.facing);
  const [along, aside, turned] = hand.off.map((share, i) => share * most[i]);
  const [s, c] = [Math.sin((facing * Math.PI) / 180), Math.cos((facing * Math.PI) / 180)];
  const at = [...thing.at];
  at[0] -= s * along - c * aside;
  at[at.length - 1] -= c * along + s * aside;
  return { ...thing, ...kind, at, facing: facing + turned, ...(hand.color && { color: hand.color }), ...(gone && { hidden: true }) };
}

/** Every kind of thing that the mixes of a room can bring. */
export const kindsIn = ({ mixes = {} }) => Object.values(mixes).flatMap(({ kinds = [] }) => kinds);

/** What is wrong with the mixes of a room, as a list of sentences. */
export function problemsWithMixes({ things = {}, mixes = {} }) {
  const problems = [];
  for (const [name, { kinds, off, ...more }] of Object.entries(mixes)) {
    const say = (text) => problems.push(`the mix "${name}" ${text}`);
    if (!Array.isArray(kinds) || !kinds.length) say('needs "kinds", a list of what its things can be');
    if (off !== undefined && !(Array.isArray(off) && off.length === 3 && off.every((most) => most >= 0))) say('needs "off" to be [metres along, metres aside, degrees]');
    for (const key of Object.keys(more)) say(`has an unknown setting "${key}"; use kinds, off`);
    for (const [i, { colors, gone, at }] of (kinds ?? []).entries()) {
      if (colors !== undefined && !(Array.isArray(colors) && colors.length)) say(`needs "colors" of its kind ${i + 1} to be a list`);
      if (gone !== undefined && gone !== true) say(`can only have "gone": true in its kind ${i + 1}`);
      if (at) say(`has a place in its kind ${i + 1}; that belongs to the things`);
    }
    if (!Object.values(things).some(({ mix }) => mix === name)) say('has no things: give some "mix"');
  }
  for (const [thing, { mix }] of Object.entries(things)) if (mix !== undefined && !mixes[mix]) problems.push(`the thing "${thing}" is of the mix "${mix}", which is not under "mixes"`);
  return problems;
}
