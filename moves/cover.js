import { LENS_STYLES } from '../engine/lens.js';
import { between } from './ease.js';

export default {
  name: 'cover',
  about: 'Something happens to the lens itself: darkness closing in, water rising, blood, cracks.',
  settings: {
    with: { type: 'choice', choices: LENS_STYLES, required: true },
    amount: { type: 'number', default: 1, about: '0 clears it, 1 covers it' },
    seconds: { type: 'seconds', default: 0.5 },
  },
  start(stage, { with: style, amount }) {
    const from = stage.lens[style];
    return (t) => {
      stage.lens[style] = between(from, amount, t);
    };
  },
};
