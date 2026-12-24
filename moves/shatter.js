export default {
  name: 'shatter',
  about: 'A thing breaks into pieces of itself, which fly off, bounce and lie where they land. A model breaks best.',
  settings: {
    thing: { type: 'thing', required: true },
    from: { type: 'place', about: 'where it was struck, such as "camera"; pieces fly away from there. Its middle if left out' },
    count: { type: 'number', default: 24, about: 'how many pieces; 1 lets it come loose in one piece, such as a plank' },
    speed: { type: 'number', default: 2, about: 'metres per second' },
    seconds: { type: 'seconds', default: 0.6, about: 'time to wait before the next beat' },
  },
  start(stage, { thing, from, count, speed }) {
    stage.shatter(thing, { from: from && stage.place(from), count: Math.max(1, Math.round(count)), speed });
    return () => {};
  },
};
