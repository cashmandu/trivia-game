// The valet: young, skinny, out of breath, in a waistcoat and round cap.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.7, 1.7],
  skin: '#c98d62',
  hair: '#3a241a',
  jacket: '#e84122',
  trousers: '#0b2848',
  tie: '#0b0b12',
  shoulders: 0.105,
  waist: 0.07,
  head: [0.058, 0.07],
  brows: -2,
  wear({ layer, back, head, shape, limb, dot }) {
    if (layer !== 'body') return;
    const { y, width: w, height: h } = head;
    shape([[-w * 0.95, y + h * 0.7], [-w * 0.8, y + h * 1.4], [w * 0.8, y + h * 1.4], [w * 0.95, y + h * 0.7]], '#8a081c');
    limb([-w * 0.95, y + h * 0.75], [w * 0.95, y + h * 0.75], 0.007, 0.007, '#ffc532');
    if (!back) for (const up of [0.56, 0.62, 0.68]) dot(0, up, 2, 2, '#ffc532');
  },
});
