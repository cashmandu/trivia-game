// Drawing the feed takes longer than one picture is on the screen. So a few
// painters take turns, each on a processor core of its own, and every picture
// is shown the same short time after its moment. That keeps movement even. What
// they draw is the smooth picture of smooth.js. It is too much work for the page.

import { FEED } from './config.js';
import { Surface } from './surface.js';

const CREW = 3;
const BEHIND = 2; // pictures between asking for one and showing it, so each may take that long
const MOST_BEHIND = 3; // on a slow computer, or one that is saving its battery
const PATIENCE = 3; // late pictures before it goes over to that

export class Painters {
  /**
   * Browser only. The job is the rooms of a scenario, what fetchArt() found
   * for them and the opening() to practise on. Null if painters cannot work here; the game then draws the feed
   * itself, without the smoothing.
   */
  static async hire(job, { crew: size = CREW, behind } = {}) {
    for (let tries = 0; tries < 2; tries++) {
      const crew = [];
      try {
        for (let i = 0; i < size; i++) crew.push(new Worker(new URL('./painter.js', import.meta.url), { type: 'module' }));
        await Promise.all(crew.map((painter) => ready(painter, job)));
        return new Painters(crew, behind);
      } catch (error) {
        console.warn(`The painters did not come: ${error.message}`);
        for (const painter of crew) painter.terminate();
      }
    }
    return null;
  }

  constructor(crew, behind = BEHIND) {
    this.behind = behind;
    this.late = 0; // how many pictures were not there in time
    this.crew = crew;
    this.free = [...crew];
    this.surface = new Surface(FEED.width, FEED.height);
    this.turn = 0; // how many pictures were asked for
    this.finished = new Map(); // pictures waiting to be shown, by turn
    this.working = true;
    for (const painter of crew) painter.onmessage = ({ data }) => this.receive(painter, data);
    this.clear();
  }

  /** Ask for a picture of the stage as it is now, and get the one that is due. If everyone is busy, this one is left out. */
  draw(stage, options) {
    this.turn++;
    this.free.shift()?.postMessage({ turn: this.turn, state: stage.state, roomName: stage.roomName, options });
    const now = this.turn - this.behind;
    if (now > this.cleared && !this.finished.has(now) && ++this.late === PATIENCE) this.behind = Math.max(this.behind, MOST_BEHIND);
    const due = [...this.finished.keys()].filter((turn) => turn <= this.turn - this.behind);
    if (due.length) {
      this.shown = Math.max(...due);
      this.surface.pixels = this.finished.get(this.shown);
    }
    for (const turn of due) this.finished.delete(turn);
    return this.surface;
  }

  receive(painter, { turn, pixels, failed }) {
    if (failed) {
      console.warn(`Drawing without painters: ${failed}`);
      this.working = false;
      return;
    }
    this.free.push(painter);
    if (turn > this.shown) this.finished.set(turn, pixels); // or a newer one is on the screen already, and the view would hop back
  }

  /** Start again from black, without the pictures that are still being drawn. */
  clear() {
    this.cleared = this.turn;
    this.shown = this.turn; // the last picture that was shown
    this.finished.clear();
    this.surface.fill('#000000');
  }

  /** Let everyone go. */
  dismiss() {
    this.working = false;
    for (const painter of this.crew) painter.terminate();
  }
}

/** Get a painter to load what it needs. */
function ready(painter, job) {
  return new Promise((resolve, reject) => {
    painter.onmessage = ({ data }) => (data.ready ? resolve() : reject(new Error(data.failed)));
    painter.onerror = (event) => reject(new Error(event.message || 'they could not start'));
    painter.postMessage({ hire: job });
  });
}
