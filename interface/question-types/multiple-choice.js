// Two to four options in a grid.

import { textWidth, wrapText, LINE_HEIGHT } from '../../engine/font.js';

const WIDTH = 276; // as much as fits between a phone and a letter
const ROW = 15;
const PADDING = 6;
const BOTTOM_GAP = 4;

/** room is where the box can go; see roomFor() in ../draw.js. */
function layout(question, room) {
  const prompt = wrapText(question.prompt, WIDTH - PADDING * 2 - (question.timer ? 24 : 0));
  const timerHeight = question.timer ? 5 : 0;
  const top = PADDING + prompt.length * LINE_HEIGHT + 2 + timerHeight;
  const rows = Math.ceil(question.options.length / 2);
  const height = top + rows * ROW + PADDING - 2;
  const x = leftOf(WIDTH, room);
  const y = room.height - height - BOTTOM_GAP;
  const cell = (WIDTH - PADDING * 2 - 4) / 2;
  const options = question.options.map((option, i) => ({
    option,
    x: x + PADDING + (i % 2) * (cell + 4),
    y: y + top + Math.floor(i / 2) * ROW,
    width: cell,
    height: ROW - 2,
  }));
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
    const room = (WIDTH - PADDING * 2 - 4) / 2 - 18;
    for (const option of options) {
      for (const key of ['id', 'label', 'reply', 'next']) {
        if (!option[key]) found.push(`option ${option.id ?? '?'} has no "${key}"`);
      }
      if (option.label && textWidth(option.label) > room) found.push(`option ${option.id} is too long for its button`);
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
    for (const { option, x, y, width, height } of box.options) {
      const hot = inside(pointer, { x, y, width, height });
      surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
      surface.text(option.id, x + 4, y + 3, hot ? colors.ink : colors.accent);
      surface.text(option.label, x + 14, y + 3, hot ? colors.ink : colors.paper);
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
