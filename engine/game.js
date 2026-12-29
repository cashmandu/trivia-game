// One running game: the story, the room, the desk and the picture of it all.
// The page, the previewer and the checker all use this same object.

import { FEED, SCREEN } from './config.js';
import { Surface } from './surface.js';
import { Renderer } from './renderer.js';
import { Stage } from './stage.js';
import { Player } from './player.js';
import { silence } from './sound.js';
import { Desk } from '../interface/desk.js';
import { drawScreen, itemArea, roomFor } from '../interface/draw.js';
import { restartChoiceAt, restartChoiceFor } from '../interface/restart.js';
import { themeFor } from '../interface/theme.js';
import { inside } from '../interface/question-types/multiple-choice.js';
import { questionTypes, typeOf } from '../interface/question-types/index.js';

export class Game {
  constructor({ scenario, rooms, art = new Map(), sound = silence, painters = null, onAnswer, onMove, onScene, pick }) {
    this.scenario = scenario;
    this.art = art;
    this.colors = themeFor(scenario);
    this.desk = new Desk(scenario.desk, sound);
    this.stage = new Stage(rooms, pick);
    this.player = new Player({ scenario, stage: this.stage, desk: this.desk, sound, onAnswer, onMove, onScene, pick });
    this.painters = painters; // they draw the feed, and smoothly, where there are any
    this.renderer = new Renderer(FEED.width, FEED.height);
    this.surface = new Surface(SCREEN.width, SCREEN.height);
    this.time = 0; // keeps going when the story freezes, for blinking lights
    this.pointer = null;
    this.standIns = true;
  }

  update(seconds) {
    this.time += seconds;
    if (!['black', 'ending'].includes(this.player.phase)) this.desk.update(seconds);
    this.player.update(seconds);
    this.player.hearts.update(seconds);
    this.stage.settle();
  }

  draw() {
    this.feeding = false;
    drawScreen(this.surface, this);
    if (!this.feeding) this.painters?.clear(); // or the feed would come back with an old picture
    return this.surface;
  }

  feed() {
    this.feeding = true;
    if (this.painters?.working) return this.painters.draw(this.stage, { standIns: this.standIns });
    return this.renderer.draw(this.stage, this.art, { standIns: this.standIns });
  }

  /** Is there something to click under the pointer? */
  get pointing() {
    const { player, desk, pointer } = this;
    if (!pointer) return false;
    if (player.phase === 'ending') return !player.ending.canRetry || Boolean(restartChoiceAt(pointer));
    if (player.show.card || player.phase === 'black') return false;
    if (this.answerAt(pointer)) return true;
    return Boolean(desk.reading) || desk.items.some((item) => desk.canUse(item) && inside(pointer, itemArea(item)));
  }

  answerAt(point) {
    const { question } = this.player;
    return question && questionTypes[typeOf(question)].click(question, point, roomFor(this.desk));
  }

  /** After a wrong answer the player picks where to restart. Otherwise anything restarts. */
  restart(choice) {
    const { player } = this;
    if (!player.ending.canRetry || choice === 'beginning') player.start();
    else if (choice === 'checkpoint') player.tryAgain();
  }

  /** Go to a checkpoint that another game of this scenario has been to, with so many hearts left, if it has any. See checkpoints.js. */
  startFrom(checkpoint, left = checkpoint.hearts.left) {
    this.painters?.clear();
    this.player.startFromCheckpoint({ ...checkpoint, hearts: { ...checkpoint.hearts, left: Math.min(left, checkpoint.hearts.left) } });
  }

  click(point) {
    const { player, desk } = this;
    if (player.phase === 'ending') return this.restart(restartChoiceAt(point));
    if (player.show.card || player.phase === 'black') return;
    const answer = this.answerAt(point);
    if (answer) return player.answer(answer);
    if (desk.reading) return desk.use(desk.reading);
    const item = desk.items.find((one) => desk.canUse(one) && inside(point, itemArea(one)));
    if (item) desk.use(item);
  }

  /** Everything also works from the keyboard. */
  key(key) {
    const { player, desk } = this;
    const { question } = player;
    if (question) {
      const answer = questionTypes[typeOf(question)].key(question, key);
      if (answer) return player.answer(answer);
    }
    if (player.phase === 'ending' && player.ending.canRetry) return this.restart(restartChoiceFor(key));
    if (key !== ' ' && key !== 'Enter') return;
    if (player.phase === 'ending') return this.restart();
    if (player.show.card || player.phase === 'black') return;
    const item = desk.reading ?? desk.items.find((one) => desk.canUse(one));
    if (item) desk.use(item);
  }
}
