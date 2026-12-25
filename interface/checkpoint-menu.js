// The menu of all checkpoints of a mission: under its button on the start
// screen, and over the game while that stands still. Each question has a line,
// with the scenes that follow it.

import { SCREEN } from '../engine/config.js';
import { LINE_HEIGHT, textWidth, wrapText } from '../engine/font.js';
import { leaveBlank } from '../engine/pools.js';
import { inside } from './question-types/multiple-choice.js';

const PANEL = { x: 5, y: 5, width: SCREEN.width - 10, height: SCREEN.height - 10 };
const [LEFT, RIGHT] = [PANEL.x + 7, PANEL.x + PANEL.width - 7];
const [TOP, BOTTOM] = [30, 238]; // the lines of checkpoints go between these
const QUESTION = 144; // how wide a question is
const NUMBER = 14; // where its words start, after its number
const [PADDING, GAP] = [5, 3];
const [PITCH, LEAST] = [20, 11]; // from one line to the next, and how high a button is at least

const sentence = (words) => words[0].toUpperCase() + words.slice(1);

/** As much of some words as fits, with dots for the rest. */
function shorten(words, width) {
  if (textWidth(words) <= width) return words;
  let kept = words;
  while (kept && textWidth(`${kept}…`) > width) kept = kept.slice(0, -1);
  return `${kept.trimEnd()}…`;
}

/** What it says on a button, and the longer words at the bottom while it is chosen. The right answer never shows. */
function wordsFor({ scene, kind, part, prompt }, checkpoints) {
  const asked = (number) => checkpoints.find((one) => one.kind === 'question' && one.part === number);
  const question = (number) => `question ${number}: ${leaveBlank(asked(number).prompt)}`;
  if (kind === 'question') return { label: leaveBlank(prompt), about: `The last words before ${question(part)}` };
  if (kind === 'answer') return { label: 'Right answer', about: `What a right answer leads to, after ${question(part)}` };
  return { label: sentence(scene), about: asked(part + 1) ? `On the way to ${question(part + 1)}` : 'After the last question' };
}

/** A button for each checkpoint, in the order of the story. The lines get lower when there are many. */
export function checkpointButtons(checkpoints) {
  const furthest = RIGHT - PADDING * 2 - LEFT - QUESTION - GAP;
  let [line, x] = [-1, LEFT];
  const buttons = checkpoints.map((checkpoint, i) => {
    const words = wordsFor(checkpoint, checkpoints);
    if (i === 0 || checkpoint.kind === 'question') {
      line++;
      x = LEFT + QUESTION + GAP;
      const label = i === 0 ? 'From the beginning' : shorten(words.label, QUESTION - NUMBER - PADDING);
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
   */
  constructor({ title, checkpoints, leave, leaving, here = null }) {
    this.title = title;
    this.here = here;
    const width = textWidth(leave) + PADDING * 2;
    this.buttons = [{ label: leave, about: leaving, line: -1, x: RIGHT - width, y: PANEL.y + 5, width, height: 14 }, ...checkpointButtons(checkpoints)];
    this.chosen = this.buttons[0];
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

  /** What the player picked: { leave: true } or { checkpoint }, or nothing. */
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
    return button && (button.checkpoint ? { checkpoint: button.checkpoint } : { leave: true });
  }

  /** The button above or below the chosen one. From the top it goes to where the player is. */
  nextLine(step) {
    const { chosen, buttons, here } = this;
    if (!chosen.checkpoint && step > 0) return buttons.find(({ checkpoint }) => checkpoint?.id === here) ?? buttons[1];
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
    surface.text(this.title, LEFT, y + 8, colors.paper);
    for (const button of this.buttons) this.drawButton(surface, button, colors);
    const about = note ?? `${this.chosen.checkpoint && this.chosen.checkpoint.id === this.here ? 'You are here. ' : ''}${this.chosen.about}`;
    wrapText(about, RIGHT - LEFT)
      .slice(0, 2)
      .forEach((row, i) => surface.text(row, LEFT, BOTTOM + 5 + i * LINE_HEIGHT, note ? colors.amber : colors.paper));
    return surface;
  }

  drawButton(surface, button, colors) {
    const { label, number, checkpoint, x, y, width, height } = button;
    const hot = button === this.chosen;
    const row = y + Math.floor((height - 7) / 2);
    const words = number ? NUMBER : PADDING;
    surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
    if (checkpoint && checkpoint.id === this.here) surface.frame(x - 1, y - 1, width + 2, height + 2, colors.amber);
    if (number) surface.text(String(number), x + PADDING, row, hot ? colors.ink : colors.accent);
    surface.text(label, x + words, row, hot ? colors.ink : checkpoint?.kind === 'answer' ? colors.accent : colors.paper);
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
