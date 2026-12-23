// The police captain: square, navy, peaked cap and a badge.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.8, 1.8],
  skin: '#a8714c',
  hair: '#1a1410',
  jacket: '#0b2848',
  shirt: '#16406a',
  gloves: null,
  shoulders: 0.145,
  waist: 0.1,
  head: [0.062, 0.068],
  brows: 1,
  moustache: '#1a1410',
  wear({ layer, back, head, chest, shape, oval, dot }) {
    if (layer !== 'body') return;
    const { y, width: w, height: h } = head;
    shape([[-w * 1.35, y + h * 0.95], [-w * 1.1, y + h * 1.32], [w * 1.1, y + h * 1.32], [w * 1.35, y + h * 0.95], [w, y + h * 0.5], [-w, y + h * 0.5]], '#16406a');
    if (back) return;
    shape([[-w * 1.1, y + h * 0.55], [w * 1.1, y + h * 0.55], [w * 0.8, y + h * 0.32], [-w * 0.8, y + h * 0.32]], '#0b0b12');
    oval(0, y + h * 0.88, 0.014, 0.014, '#ffc532');
    oval(-0.075, chest.y - 0.08, 0.018, 0.022, '#ffc532');
    dot(-0.075, chest.y - 0.07, 2, 2, '#815f46');
  },
});
