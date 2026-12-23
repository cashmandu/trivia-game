// The Curator: a tall black column with a crimson collar, dark glasses and a
// crescent signet on the hand that poses.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.7, 1.9],
  skin: '#e8cdb4',
  hair: '#eae1c6',
  hairStyle: 'slick',
  jacket: '#14121c',
  gown: true,
  gloves: '#0b0b12',
  shoulders: 0.115,
  waist: 0.062,
  head: [0.046, 0.076],
  brows: 1,
  wear({ layer, back, head, chest, hand, shape, oval, limb }) {
    const { x, y, width: w, height: h } = head;
    if (layer === 'body') {
      shape([[-0.02, chest.y - 0.03], [-0.085, chest.y + 0.075], [-0.085, chest.y - 0.02]], '#e84122');
      shape([[0.02, chest.y - 0.03], [0.085, chest.y + 0.075], [0.085, chest.y - 0.02]], '#8a081c');
      shape([[-0.06, chest.y], [0.06, chest.y], [0, chest.y - 0.09]], '#8a081c');
      if (back) return;
      limb([x - w * 0.85, y + 0.003], [x + w * 0.85, y + 0.003], 0.012, 0.012, '#0b0b12');
      limb([x - w * 0.6, y + 0.008], [x - w * 0.3, y + 0.008], 0.003, 0.003, '#fff1cc');
      return;
    }
    oval(hand[0], hand[1], 0.012, 0.012, '#ffc532');
    oval(hand[0] + 0.006, hand[1] + 0.004, 0.008, 0.008, '#0b0b12');
  },
});
