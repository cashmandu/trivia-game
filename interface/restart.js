// The choice after a wrong answer: back to the checkpoint, or to the beginning.
// In a mission with hearts the checkpoint is where the last chapter began.

import { SCREEN } from '../engine/config.js';
import { textWidth } from '../engine/font.js';
import { inside } from './question-types/multiple-choice.js';

const [WIDTH, HEIGHT, GAP] = [160, 15, 8];
const WORDS = 17; // where they start, after the key
const LEFT = (SCREEN.width - WIDTH * 2 - GAP) / 2;

const choices = [
  { id: 'checkpoint', key: '1', label: 'Restart from checkpoint' },
  { id: 'beginning', key: '2', label: 'Restart from beginning' },
].map((choice, i) => ({ ...choice, x: LEFT + i * (WIDTH + GAP), y: 246, width: WIDTH, height: HEIGHT }));

/** The choice under a point: "checkpoint", "beginning" or undefined. */
export const restartChoiceAt = (point) => choices.find((area) => inside(point, area))?.id;

/** The choice for a key press. */
export const restartChoiceFor = (key) => choices.find((choice) => choice.key === key)?.id;

/** What it says on a choice. */
export const restartLabel = ({ id, label }, chapter) => (id === 'checkpoint' && chapter ? `Back to ${chapter}` : label);

/** Do these words fit on a choice? */
export const fitsChoice = (words) => textWidth(words) <= WIDTH - WORDS * 2;

export function drawRestartChoices(surface, { colors, pointer, chapter }) {
  for (const area of choices) {
    const { key, x, y, width, height } = area;
    const hot = inside(pointer, area);
    surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
    surface.text(key, x + 5, y + 4, hot ? colors.ink : colors.accent);
    surface.text(restartLabel(area, chapter), x + WORDS, y + 4, hot ? colors.ink : colors.paper);
  }
}
