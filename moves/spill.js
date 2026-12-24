import { smooth } from './ease.js';

export default {
  name: 'spill',
  about: 'Something spreads through water as a cloud: blood, ink, oil. It only shows in the "water" of a room.',
  settings: {
    at: { type: 'place', required: true },
    color: { type: 'color', default: '#8a0a14' },
    metres: { type: 'number', default: 2, about: 'how far it spreads each way' },
    amount: { type: 'number', default: 1, about: 'how thick it gets, 0 to 1' },
    seconds: { type: 'seconds', default: 3 },
  },
  start(stage, { at, color, metres, amount }) {
    const spill = { at: stage.place(at), color, reach: 0, amount: 0 };
    stage.spills.push(spill);
    return (t) => {
      spill.reach = metres * Math.sqrt(t); // fast at first, then slower and slower
      spill.amount = amount * smooth(Math.min(1, t * 3));
    };
  },
};
