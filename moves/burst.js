export default {
  name: 'burst',
  about: 'Pieces explode out from a point: rubble, splinters, sparks, gore.',
  settings: {
    at: { type: 'place', required: true },
    color: { type: 'color', default: '#aa9885' },
    count: { type: 'number', default: 40 },
    speed: { type: 'number', default: 4, about: 'metres per second' },
    size: { type: 'number', default: 0.08, about: 'size of a typical piece, in metres' },
    seconds: { type: 'seconds', default: 0.6, about: 'time to wait before the next beat' },
  },
  start(stage, { at, color, count, speed, size }) {
    stage.burst({ at: stage.place(at), color, count, speed, size });
    return () => {};
  },
};
