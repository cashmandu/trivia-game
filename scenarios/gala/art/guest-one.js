// A guest in a navy tuxedo, wide in the shoulder. Only ever seen from afar.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.6, 1.75],
  detail: 45,
  skin: '#8a5a3c',
  hair: '#1a1410',
  jacket: '#0b2848',
  tie: '#0b0b12',
  shoulders: 0.115,
  belly: 0.02,
});
