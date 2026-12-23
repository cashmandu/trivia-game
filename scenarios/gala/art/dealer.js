// The dealer: thin, stooped into his collar, with a brass loupe. The "raise"
// pose puts the loupe to his eye.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.7, 1.8],
  skin: '#d8b08e',
  hair: '#6d6a68',
  hairStyle: 'slick',
  jacket: '#2a2430',
  trousers: '#17141c',
  shirt: '#aa9885',
  tie: '#07505b',
  shoulders: 0.1,
  waist: 0.066,
  head: [0.05, 0.078],
  brows: 1,
  moustache: '#4a4644',
  wear({ layer, hand, pose, oval, limb }) {
    if (layer !== 'front') return;
    const [x, y] = hand;
    const lens = pose === 'raise' ? [x - 0.05, y + 0.045] : [x + 0.004, y - 0.055];
    limb(hand, lens, 0.007, 0.007, '#815f46');
    oval(...lens, 0.03, 0.03, '#bb7b44');
    oval(...lens, 0.021, 0.021, '#9fe0d8');
    oval(lens[0] - 0.007, lens[1] + 0.008, 0.007, 0.007, '#fff1cc');
  },
});
