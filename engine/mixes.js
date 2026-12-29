// Things that are different in every game, such as the cars along a street. A
// room lists under "mixes" what they can be, and each of the things names its
// mix. They are dealt like cards: none comes again before all have been, and
// what was dealt stays for the rest of the game. It is plain data, so it comes
// back with a checkpoint and reaches whoever draws the picture.
//
// On an endless street a thing gets a new card whenever it goes from behind
// somebody to the far end in front of them, so no stretch of it comes twice.

import { scatter } from './lens.js';
import { facingDegrees } from './renderer.js';

const OFF = [0, 1, -1, 0.5, -0.5]; // of how far a thing may stand from its place; the first is right on it
const LATELY = 3; // things in a row that have different colors, if there are enough

/** A deck of numbers of kinds. A kind has one card in it, or as many as it says. */
const fullDeck = (kinds) => kinds.flatMap(({ cards = 1 }, i) => Array(cards).fill(i));
const without = (cards, kind) => cards.toSpliced(cards.indexOf(kind), 1);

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
    if (!left.get(name)?.length) left.set(name, fullDeck(kinds));
    const cards = left.get(name);
    const others = cards.filter((i) => i !== before.get(name));
    const kind = choose(name, others.length ? others : cards);
    left.set(name, without(cards, kind));
    before.set(name, kind);
    const { colors: all = [] } = kinds[kind];
    const fresh = all.filter((color) => !colors.slice(-LATELY).includes(color));
    const color = all.length ? choose(`${name}, color`, fresh.length ? fresh : all) : null;
    if (color) colors.push(color);
    hand[thing] = { kind, color, off: [0, 1, 2].map(() => choose(`${name}, off`, OFF)) };
  }
  return hand;
}

/**
 * The next card for a thing that comes round again, taken off a deck of its
 * mix. The deck is plain data, and what comes next follows from it and not from
 * chance: the game is running, and the same game has to look the same again.
 * None of the last third of all kinds comes again so soon, nor do the last few colors.
 */
export function dealAgain({ mixes }, name, deck) {
  const { kinds } = mixes[name];
  const chosen = (entries) => entries[Math.floor(scatter(deck.seed + deck.drawn++, 5) * entries.length)];
  const fresh = (cards) => cards.filter((i) => !deck.lately.includes(i));
  let cards = fresh(deck.left);
  if (!cards.length) {
    deck.left = fullDeck(kinds);
    cards = fresh(deck.left);
  }
  const kind = chosen(cards);
  deck.left = without(deck.left, kind);
  deck.lately = [...deck.lately, kind].slice(-Math.floor(kinds.length / 3) || kinds.length);
  const { colors: all = [] } = kinds[kind];
  const others = all.filter((color) => !deck.colors.includes(color));
  const color = all.length ? chosen(others.length ? others : all) : null;
  if (color) deck.colors = [...deck.colors, color].slice(-LATELY);
  return { kind, color, off: [0, 1, 2].map(() => chosen(OFF)) };
}

/** A deck to deal from while the game runs, for a mix of which some cards lie on the table. Its order follows from those. */
export function deckOf(hand) {
  const cards = Object.values(hand);
  return { seed: cards.reduce((sum, { kind, off }, i) => sum + (i + 1) * (kind + 1 + off[0]), cards.length), drawn: 0, left: [], lately: cards.slice(-1).map(({ kind }) => kind), colors: [] };
}

/** What a thing in a room is in this game: its own settings, and those of the kind it was dealt. */
export function asDealt(thing, { mixes }, hand) {
  if (!hand) return thing;
  const { kinds, off: most = [0, 0, 0] } = mixes[thing.mix];
  const { colors, cards, gone = false, ...kind } = kinds[hand.kind];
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
    for (const [i, { colors, cards, gone, at }] of (kinds ?? []).entries()) {
      if (colors !== undefined && !(Array.isArray(colors) && colors.length)) say(`needs "colors" of its kind ${i + 1} to be a list`);
      if (cards !== undefined && !(Number.isInteger(cards) && cards > 0)) say(`needs "cards" of its kind ${i + 1} to be how many of it there are in the deck`);
      if (gone !== undefined && gone !== true) say(`can only have "gone": true in its kind ${i + 1}`);
      if (at) say(`has a place in its kind ${i + 1}; that belongs to the things`);
    }
    if (!Object.values(things).some(({ mix }) => mix === name)) say('has no things: give some "mix"');
  }
  for (const [thing, { mix }] of Object.entries(things)) if (mix !== undefined && !mixes[mix]) problems.push(`the thing "${thing}" is of the mix "${mix}", which is not under "mixes"`);
  return problems;
}
