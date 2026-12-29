// The menu of all checkpoints of a mission: under its button on the start
// screen, and over the game while that stands still. Each question has a line,
// with the scenes that follow it, or on the other page, with what comes of
// each wrong answer. At the top the player also picks with how many hearts to
// start, in a mission that has them.

import { checkpointsOf, mistakesOf } from '../engine/checkpoints.js';
import { SCREEN } from '../engine/config.js';
import { LINE_HEIGHT, textWidth, wrapText } from '../engine/font.js';
import { leaveBlank } from '../engine/pools.js';
import { APART, drawHeart } from './hearts.js';
import { inside } from './question-types/multiple-choice.js';

const PANEL = { x: 5, y: 5, width: SCREEN.width - 10, height: SCREEN.height - 10 };
const [LEFT, RIGHT] = [PANEL.x + 7, PANEL.x + PANEL.width - 7];
const [TOP, BOTTOM] = [30, 238]; // the lines of checkpoints go between these
const QUESTION = 144; // how wide a question is
const NUMBER = 14; // where its words start, after its number
const [PADDING, GAP] = [5, 3];
const [PITCH, LEAST] = [20, 11]; // from one line to the next, and how high a button is at least
const HEADER = { y: PANEL.y + 5, height: 14 };
const APART_FROM = 10; // between two groups of buttons at the top
const HEART_WIDTH = 7;

const sentence = (words) => words[0].toUpperCase() + words.slice(1);

/** As much of some words as fits, with dots for the rest. */
function shorten(words, width) {
  if (textWidth(words) <= width) return words;
  let kept = words;
  while (kept && textWidth(`${kept}…`) > width) kept = kept.slice(0, -1);
  return `${kept.trimEnd()}…`;
}

/** What it says on a button, and the longer words at the bottom while it is chosen. The right answer never shows. */
function wordsFor({ scene, kind, part, prompt, next, label: answer }, checkpoints) {
  const asked = (number) => checkpoints.find((one) => one.kind === 'question' && one.part === number);
  const question = (number) => `question ${number}: ${leaveBlank(asked(number).prompt)}`;
  if (kind === 'mistake') return { label: sentence(next), about: `${answer ? `The answer “${leaveBlank(answer)}” to` : 'No answer in time to'} ${question(part)}` };
  if (kind === 'question') return { label: leaveBlank(prompt), about: `The last words before ${question(part)}` };
  if (kind === 'answer') return { label: 'Right answer', about: `What a right answer leads to, after ${question(part)}` };
  return { label: sentence(scene), about: asked(part + 1) ? `On the way to ${question(part + 1)}` : 'After the last question' };
}

/** The questions, each with the wrong answers to it, in the order of the story. */
export const questionsWith = (mistakes, checkpoints) =>
  checkpoints.filter(({ kind }) => kind === 'question').flatMap((question) => [question, ...mistakes.filter(({ scene }) => scene === question.scene)]);

/** What the menu has to know about a mission. */
export const menuFor = (scenario) => ({
  checkpoints: checkpointsOf(scenario),
  mistakes: mistakesOf(scenario),
  hearts: scenario.hearts,
  who: scenario.people?.[scenario.onFeed]?.name,
});

/** A button for each checkpoint, in the order of the story. The lines get lower when there are many. */
export function checkpointButtons(checkpoints) {
  const furthest = RIGHT - PADDING * 2 - LEFT - QUESTION - GAP;
  let [line, x] = [-1, LEFT];
  const buttons = checkpoints.map((checkpoint, i) => {
    const words = wordsFor(checkpoint, checkpoints);
    if (i === 0 || checkpoint.kind === 'question') {
      line++;
      x = LEFT + QUESTION + GAP;
      const label = checkpoint.kind !== 'question' ? 'From the beginning' : shorten(words.label, QUESTION - NUMBER - PADDING);
      return { ...words, checkpoint, line, label, x: LEFT, width: QUESTION, number: checkpoint.part || null };
    }
    const label = shorten(words.label, furthest);
    const width = textWidth(label) + PADDING * 2;
    if (x + width > RIGHT) {
      line++;
      x = LEFT + QUESTION + GAP;
    }
    x += width + GAP;
    return { ...words, checkpoint, line, label, x: x - width - GAP, width };
  });
  const pitch = Math.max(LEAST + 1, Math.min(PITCH, Math.floor((BOTTOM - TOP) / (line + 1))));
  const height = Math.max(LEAST, pitch - GAP);
  return buttons.map((button) => ({ ...button, y: TOP + button.line * pitch, height }));
}

export class CheckpointMenu {
  /**
   * leave is what it says on the button that closes the menu, and leaving what
   * that does. here is the id of the checkpoint the player has come from, if they are playing.
   * Without mistakes there is one page only. hearts is how many the mission
   * has, and who the name of the person who loses them. settings are what the
   * player picked at the top, { mistakes, hearts }, and stay for the next menu.
   */
  constructor({ title, checkpoints, mistakes = [], hearts = 0, who = 'Somebody', leave, leaving, here = null, settings = {} }) {
    Object.assign(this, { title, checkpoints, mistakes, most: hearts, who, leave, leaving, here, settings });
    this.layOut();
    this.chosen = this.buttons.find(({ leaves }) => leaves);
  }

  /** With how many hearts to start: all of them for a scene and one for a death, unless the player picked something else. */
  get hearts() {
    return Math.min(this.settings.hearts ?? (this.onMistakes ? 1 : this.most), this.most);
  }

  /** Is it open on the page of wrong answers? */
  get onMistakes() {
    return Boolean(this.settings.mistakes && this.mistakes.length);
  }

  layOut() {
    const { checkpoints, mistakes, onMistakes } = this;
    this.top = this.header();
    const onPage = checkpointButtons(onMistakes ? questionsWith(mistakes, checkpoints) : checkpoints);
    this.buttons = [...this.top, ...onPage.map((button) => (button.checkpoint.kind === 'mistake' ? { ...button, ...this.fateOf(button) } : button))];
  }

  /** The buttons at the top, from left to right: the two pages, the hearts, and the way out. */
  header() {
    const { mistakes, most, who, leave, leaving, onMistakes, hearts } = this;
    const words = (label) => ({ label, width: textWidth(label) + PADDING * 2 });
    const pages = mistakes.length
      ? [
          { ...words('Scenes'), about: 'Every scene on the way through, and every question', on: !onMistakes, set: { mistakes: false } },
          { ...words('Deaths'), about: `What comes of every wrong answer. Where it is red, ${who} dies`, on: onMistakes, set: { mistakes: true } },
        ]
      : [];
    const amounts = most > 1 ? [most, 1] : [];
    const counts = amounts.map((count) => ({
      count,
      width: count * APART - (APART - HEART_WIDTH) + PADDING * 2,
      about: count === 1 ? 'Start with 1 heart, so that a wrong answer kills' : `Start with all ${count} hearts`,
      on: count === hearts,
      set: { hearts: count },
    }));
    const groups = [pages, counts, [{ ...words(leave), about: leaving, leaves: true, line: -1 }]].filter((group) => group.length);
    let x = RIGHT + APART_FROM;
    for (const group of groups.toReversed()) {
      x -= APART_FROM - GAP;
      for (const button of group.toReversed()) {
        x -= button.width + GAP;
        Object.assign(button, { x, ...HEADER });
      }
    }
    return groups.flat();
  }

  /** What comes of a wrong answer with as many hearts as are picked, in words, and whether it is a death. */
  fateOf({ about, checkpoint }) {
    const { who, most, hearts } = this;
    const { dies, fewest } = checkpoint.fates[Math.max(1, hearts) - 1];
    const gone = most && !fewest ? `No death here yet, so ${who} goes on without a heart.` : `${who} gets away${fewest < hearts ? ' and loses a heart' : ''}.`;
    return { deadly: dies, about: `${dies ? `${who} dies.` : gone} ${about}` };
  }

  at(point) {
    return this.buttons.find((area) => inside(point, area));
  }

  /** The pointer moved. Is there something to click under it? */
  point(point) {
    const button = this.at(point);
    if (button) this.chosen = button;
    return Boolean(button);
  }

  /** What the player picked: { leave: true } or { checkpoint, hearts }, or nothing if the menu stays open. */
  click(point) {
    return this.pick(this.at(point));
  }

  key(key) {
    if (key === 'Escape') return { leave: true };
    if (key === 'Enter' || key === ' ') return this.pick(this.chosen);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[key];
    if (step) this.chosen = this.buttons[this.buttons.indexOf(this.chosen) + step] ?? this.chosen;
    const lines = { ArrowDown: 1, ArrowUp: -1 }[key];
    if (lines) this.chosen = this.nextLine(lines) ?? this.chosen;
    return undefined;
  }

  pick(button) {
    if (!button) return undefined;
    if (button.checkpoint) return { checkpoint: button.checkpoint, hearts: this.hearts };
    if (button.leaves) return { leave: true };
    Object.assign(this.settings, button.set);
    const index = this.buttons.indexOf(button);
    this.layOut();
    this.chosen = this.buttons[index];
    return undefined;
  }

  /** The button above or below the chosen one. From the top it goes to where the player is. */
  nextLine(step) {
    const { chosen, buttons, here } = this;
    if (!chosen.checkpoint && step > 0) return buttons.find(({ checkpoint }) => checkpoint?.id === here) ?? buttons.find(({ checkpoint }) => checkpoint);
    const middle = ({ x, width }) => x + width / 2;
    const away = (button) => Math.abs(middle(button) - middle(chosen));
    return buttons.filter(({ line }) => line === chosen.line + step).sort((a, b) => away(a) - away(b))[0];
  }

  /** note takes the place of the words about the chosen button. */
  draw(surface, { colors, note }) {
    const { x, y, width, height } = PANEL;
    surface.rect(x - 2, y - 2, width + 4, height + 4, colors.ink);
    surface.rect(x - 1, y - 1, width + 2, height + 2, colors.accent);
    surface.rect(x, y, width, height, colors.panel);
    surface.text(shorten(this.title, this.top[0].x - LEFT - PADDING), LEFT, y + 8, colors.paper);
    for (const button of this.buttons) this.drawButton(surface, button, colors);
    const about = note ?? `${this.chosen.checkpoint && this.chosen.checkpoint.id === this.here ? 'You are here. ' : ''}${this.chosen.about}`;
    wrapText(about, RIGHT - LEFT)
      .slice(0, 2)
      .forEach((row, i) => surface.text(row, LEFT, BOTTOM + 5 + i * LINE_HEIGHT, note ? colors.amber : colors.paper));
    return surface;
  }

  drawButton(surface, button, colors) {
    const { label, number, count, checkpoint, on, deadly, x, y, width, height } = button;
    const hot = button === this.chosen;
    const row = y + Math.floor((height - 7) / 2);
    const words = number ? NUMBER : PADDING;
    surface.rect(x, y, width, height, hot ? colors.accent : on ? colors.paper : colors.panelLight);
    for (let i = 0; i < count; i++) drawHeart(surface, [x + PADDING + i * APART, row + 1]);
    if (count) return;
    if (checkpoint && checkpoint.id === this.here) surface.frame(x - 1, y - 1, width + 2, height + 2, colors.amber);
    if (number) surface.text(String(number), x + PADDING, row, hot ? colors.ink : colors.accent);
    const plain = deadly ? colors.red : checkpoint?.kind === 'answer' ? colors.accent : colors.paper;
    surface.text(label, x + words, row, hot || on ? colors.ink : plain);
  }
}

/** The button that opens the menu, in a corner of the screen while the game runs. */
const OPENER = { label: 'Menu', x: SCREEN.width - 39, y: 6, width: 33, height: 13 };

export const opensMenu = (point) => inside(point, OPENER);

export function drawMenuOpener(surface, { colors, pointer }) {
  const { label, x, y, width, height } = OPENER;
  const hot = opensMenu(pointer);
  surface.rect(x - 1, y - 1, width + 2, height + 2, colors.ink);
  surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
  surface.text(label, x + PADDING, y + 3, hot ? colors.ink : colors.paper);
}
