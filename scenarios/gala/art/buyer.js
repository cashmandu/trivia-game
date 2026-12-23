// The buyer: white jacket, red carnation, far too much jaw. The brass case is
// a separate thing, so the "carry" move can put it in his hand.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.8, 1.85],
  skin: '#e6b893',
  hair: '#d8b45a',
  hairStyle: 'slick',
  jacket: '#f2ecdc',
  trousers: '#0b0b12',
  shirt: '#aa9885',
  tie: '#0b0b12',
  shoulders: 0.15,
  waist: 0.09,
  head: [0.062, 0.074],
  brows: 1,
  wear({ layer, back, chest, oval, limb }) {
    if (layer !== 'body' || back) return;
    limb([-0.075, chest.y - 0.07], [-0.072, chest.y - 0.11], 0.005, 0.004, '#3f8f4f');
    oval(-0.075, chest.y - 0.062, 0.022, 0.02, '#8a081c');
    oval(-0.078, chest.y - 0.057, 0.014, 0.012, '#e84122');
  },
});
