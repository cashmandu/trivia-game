// Two to four options in a grid, or one below the other if any is long. A very
// long one takes two lines.

import { textWidth, wrapText, LINE_HEIGHT } from '../../engine/font.js';

const WIDTH = 276; // as much as fits between a phone and a letter
const ROW = 15;
const PADDING = 6;
const BOTTOM_GAP = 4;
const GAP = 4; // between two columns
const LETTER = 14; // where a label starts, after the letter of its option
const FULL = WIDTH - PADDING * 2; // how wide an option can be
const HALF = (FULL - GAP) / 2;

const fits = ({ label }, width) => textWidth(label ?? '') <= width - LETTER - 4;
const linesOf = ({ label }) => wrapText(label ?? '', FULL - LETTER - 4); // in a grid every label fits on one

/** room is where the box can go; see roomFor() in ../draw.js. */
function layout(question, room) {
  const prompt = wrapText(question.prompt, WIDTH - PADDING * 2 - (question.timer ? 24 : 0));
  const timerHeight = question.timer ? 5 : 0;
  const top = PADDING + prompt.length * LINE_HEIGHT + 2 + timerHeight;
  const columns = question.options.every((option) => fits(option, HALF)) ? 2 : 1;
  const cell = columns === 2 ? HALF : FULL;
  const x = leftOf(WIDTH, room);
  let down = top;
  const options = question.options.map((option, i) => {
    const lines = linesOf(option);
    const extra = (lines.length - 1) * LINE_HEIGHT;
    const area = { option, lines, x: x + PADDING + (i % columns) * (cell + GAP), y: down, width: cell, height: ROW - 2 + extra };
    if (i % columns === columns - 1 || i === question.options.length - 1) down += ROW + extra;
    return area;
  });
  const height = down + PADDING - 2;
  const y = room.height - height - BOTTOM_GAP;
  for (const area of options) area.y += y;
  return { x, y, width: WIDTH, height, prompt, options };
}

export default {
  /** The option an answer points at, or null if it is not one. */
  resolve(question, id) {
    return question.options.find((option) => option.id === id) ?? null;
  },

  correctAnswer(question) {
    return question.options.find((option) => option.id === question.correct).label;
  },

  /** Every answer worth trying, for the checker and previewer. */
  allAnswers(question) {
    return question.options.map((option) => ({ answer: option.id, label: option.label, next: option.next }));
  },

  /** What is wrong with how a question was written, in plain words. */
  problems(question) {
    const found = [];
    const { options = [], correct } = question;
    if (options.length < 2 || options.length > 4) found.push(`needs 2 to 4 options, has ${options.length}`);
    const ids = options.map((option) => option.id);
    if (new Set(ids).size !== ids.length) found.push('has two options with the same id');
    if (!ids.includes(correct)) found.push(`"correct" is "${correct}", which is not one of its options`);
    for (const option of options) {
      for (const key of ['id', 'label', 'reply', 'next']) {
        if (!option[key]) found.push(`option ${option.id ?? '?'} has no "${key}"`);
      }
      if (linesOf(option).length > 2) found.push(`option ${option.id} is too long for its button: "${option.label}"`);
    }
    const destinations = options.map((option) => option.next);
    if (new Set(destinations).size !== destinations.length) found.push('sends two options to the same scene');
    return found;
  },

  layout,

  draw(surface, question, { colors, pointer, room }) {
    const box = layout(question, room);
    box.prompt.forEach((line, i) =>
      surface.text(line, box.x + PADDING, box.y + PADDING + i * LINE_HEIGHT, colors.paper),
    );
    for (const { option, lines, x, y, width, height } of box.options) {
      const hot = inside(pointer, { x, y, width, height });
      surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
      surface.text(option.id, x + 4, y + 3, hot ? colors.ink : colors.accent);
      lines.forEach((line, i) => surface.text(line, x + LETTER, y + 3 + i * LINE_HEIGHT, hot ? colors.ink : colors.paper));
    }
  },

  /** The answer under the pointer, if any. */
  click(question, pointer, room) {
    return layout(question, room).options.find((area) => inside(pointer, area))?.option.id;
  },

  /** The answer for a key press: its letter, or its position 1 to 4. */
  key(question, key) {
    const { options } = question;
    return (options.find((option) => option.id.toLowerCase() === key.toLowerCase()) ?? options[Number(key) - 1])?.id;
  },
};

/** Where a box of some width starts: in the middle of the screen, or as near to it as there is room. */
export function leftOf(boxWidth, { width, from, to }) {
  return Math.max(from, Math.min(to - boxWidth, Math.round((width - boxWidth) / 2)));
}

export function inside(point, { x, y, width, height }) {
  return Boolean(point) && point.x >= x && point.x < x + width && point.y >= y && point.y < y + height;
}
