// Phrases picked at random, such as a greeting in one of ten languages. A
// scenario lists them under "pools", and its words name a pool and a key in
// braces: "{greeting.text}". Whatever is picked stays for the rest of the run.

const BLANK = /\{([^{}]*)\}/g;

/**
 * Fill in every {pool.key} in a text, or in all texts of a list or an object.
 * find(pool, key, blank) gives the words, or undefined to leave it as it is.
 */
function fillIn(words, find) {
  if (typeof words === 'string') {
    return words.replace(BLANK, (blank, inside) => {
      const dot = inside.lastIndexOf('.');
      return find(inside.slice(0, Math.max(0, dot)), inside.slice(dot + 1), blank) ?? blank;
    });
  }
  if (Array.isArray(words)) return words.map((one) => fillIn(one, find));
  if (words === null || typeof words !== 'object') return words;
  return Object.fromEntries(Object.entries(words).map(([key, one]) => [key, fillIn(one, find)]));
}

/** Every { pool, key, blank } that some words mention, without repeats. */
export function blanksIn(words) {
  const found = new Map();
  fillIn(words, (pool, key, blank) => void found.set(blank, { pool, key, blank }));
  return [...found.values()];
}

/** These words before anything is picked, with dots in the gaps. */
export const leaveBlank = (words) => fillIn(words, () => '…');

/** These words with every entry of the pools they mention, one version for each. */
export function everyFilling(words, pools = {}) {
  const names = new Set(blanksIn(words).map(({ pool }) => pool).filter((name) => Array.isArray(pools[name])));
  let picks = [{}];
  for (const name of names) picks = picks.flatMap((picked) => pools[name].map((entry) => ({ ...picked, [name]: entry })));
  return picks.map((picked) => fillIn(words, (pool, key) => picked[pool] && (picked[pool][key] ?? '')));
}

export class Pools {
  /**
   * pick(name, entries) returns the index of the entry to use. Leave it out for
   * a random one that is never the same twice in a row.
   */
  constructor(pools, pick) {
    this.pools = pools;
    this.last = new Map(); // the index picked most recently, kept when the game starts again
    this.pick = pick ?? ((name, entries) => anyBut(this.last.get(name), entries.length));
    this.reset();
  }

  /** Forget what was picked, for a new run. */
  reset() {
    this.picked = new Map();
  }

  /** What was picked so far, to go back to with restore(). */
  snapshot() {
    return new Map(this.picked);
  }

  restore(snapshot) {
    this.picked = new Map(snapshot);
  }

  /** The entry this run uses, picked now if nothing needed it before. */
  entry(name) {
    const entries = this.pools[name];
    if (!this.picked.has(name)) {
      const index = this.pick(name, entries);
      if (!entries[index]) throw new Error(`Picked number ${index} from the pool "${name}", which has ${entries.length} entries`);
      this.picked.set(name, index);
      this.last.set(name, index);
    }
    return entries[this.picked.get(name)];
  }

  /** The same words with every {pool.key} filled in. A key an entry does not have is left empty. */
  fill(words) {
    if (!this.pools) return words;
    return fillIn(words, (pool, key) => this.pools[pool] && (this.entry(pool)[key] ?? ''));
  }
}

/** A random index, but not this one if there is any other. */
function anyBut(last, length) {
  const others = Array.from({ length }, (_, index) => index).filter((index) => index !== last || length === 1);
  return others[Math.floor(Math.random() * others.length)];
}
