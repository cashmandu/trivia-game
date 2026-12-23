// A guest in a vermilion gown. Only ever seen from afar.

import { person } from '../../../shared/art/person.js';

export const { size, draw } = person({
  metres: [0.6, 1.65],
  detail: 45,
  skin: '#e0b48c',
  hair: '#4a3428',
  hairStyle: 'bun',
  jacket: '#e84122',
  gown: true,
  shoulders: 0.09,
  waist: 0.06,
});
