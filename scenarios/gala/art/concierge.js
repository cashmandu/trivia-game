// The concierge: long, stiff and buttoned up in crimson.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.7, 1.8],
  skin: '#e0b48c',
  hair: '#aa9885',
  hairStyle: 'slick',
  jacket: '#8a081c',
  trousers: '#0b0b12',
  gloves: '#fff1cc',
  tie: '#0b0b12',
  shoulders: 0.11,
  waist: 0.07,
  head: [0.047, 0.078],
  brows: -1,
  wear({ layer, back, dot, chest }) {
    if (layer !== 'body' || back) return;
    for (const down of [0.06, 0.11, 0.16, 0.21]) {
      for (const side of [-0.055, 0.055]) dot(side, chest.y - down, 2, 2, '#ffc532');
    }
  },
});
