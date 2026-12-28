// The hearts of the person on the feed, for a mission that has them. A wrong
// answer costs one, and whoever loses the last one dies. A mission without
// "hearts" has none to lose, so there every disaster is the end.

/** What a "heart" beat can do, with the sound of it. */
export const HEART_BEATS = { lose: 'shared/sounds/heart-breaks.mp3', win: 'shared/sounds/heart-comes-back.mp3', all: null };

const CHANGING = 1.6; // seconds until a heart has fallen off the feed, or is full again

export class Hearts {
  constructor(most = 0) {
    this.most = most;
    this.reset();
  }

  reset() {
    this.restore({ left: this.most, struck: false, all: false, announced: false });
  }

  /** Are there any in this mission? */
  get count() {
    return this.most > 0;
  }

  /** Is one left after what this wrong answer costs, whether that is lost already or still to come? */
  get toSpare() {
    return this.struck ? this.left > 0 : !this.all && this.left > 1;
  }

  /**
   * Lose or win one, or put all of them at stake in the next question. No
   * question costs more than that. Returns whether there are more or fewer now.
   */
  change(how) {
    const { left, most, all, struck } = this;
    if (how === 'lose' && struck) return false;
    if (how === 'all') Object.assign(this, { all: true, announced: true });
    if (how === 'win') this.left = Math.min(most, left + 1);
    if (how === 'lose') Object.assign(this, { left: all ? 0 : Math.max(0, left - 1), struck: true });
    for (let heart = Math.min(left, this.left); heart < Math.max(left, this.left); heart++) this.changes.push({ heart, won: how === 'win', seconds: 0 });
    return this.left !== left;
  }

  /** A question is asked. All of them are at stake in one question only: the first one after that was said. */
  ask() {
    if (!this.announced) this.all = false;
    Object.assign(this, { announced: false, struck: false });
  }

  /** The changes that still show move on by a slice of time. */
  update(seconds) {
    if (!this.changes.length) return;
    for (const change of this.changes) change.seconds += seconds;
    this.changes = this.changes.filter((change) => change.seconds < CHANGING);
  }

  snapshot() {
    const { left, struck, all, announced } = this;
    return { left, struck, all, announced };
  }

  restore(snapshot) {
    Object.assign(this, snapshot, { changes: [] });
  }

  copy() {
    const hearts = new Hearts(this.most);
    hearts.restore(this.snapshot());
    return hearts;
  }
}
