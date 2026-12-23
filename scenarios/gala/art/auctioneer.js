// The auctioneer: large, bald, delighted with himself, gavel in hand.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.9, 1.85],
  skin: '#d9906c',
  hair: '#eae1c6',
  hairStyle: 'bald',
  jacket: '#07505b',
  trousers: '#0b0b12',
  tie: '#ffc532',
  shoulders: 0.15,
  waist: 0.12,
  belly: 0.035,
  head: [0.066, 0.07],
  brows: -1,
  moustache: '#eae1c6',
  wear({ layer, hand: [x, y], limb }) {
    if (layer !== 'front') return;
    limb([x, y - 0.02], [x + 0.01, y + 0.07], 0.007, 0.007, '#815f46');
    limb([x - 0.03, y + 0.075], [x + 0.05, y + 0.075], 0.018, 0.018, '#5c3b26');
  },
});
