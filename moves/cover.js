import { LENS_STYLES } from '../engine/lens.js';
import { between } from './ease.js';

export default {
  name: 'cover',
  about: 'Something happens to the lens itself: darkness closing in, water rising, blood, cracks.',
  settings: {
    with: { type: 'choice', choices: LENS_STYLES, required: true },
    art: { type: 'art', about: 'a picture of it, 320 x 180, clear where you can still see out' },
    frames: { type: 'number', default: 1, about: 'for an animation, equal frames side by side' },
    framesPerSecond: { type: 'number', default: 6 },
    amount: { type: 'number', default: 1, about: '0 clears it, 1 covers it' },
    seconds: { type: 'seconds', default: 0.5 },
  },
  start(stage, { with: style, amount, art }) {
    const from = stage.lens[style];
    if (art) stage.lens.pictures[style] = art;
    else if (from === 0) delete stage.lens.pictures[style];
    return (t) => {
      stage.lens[style] = between(from, amount, t);
    };
  },
};
