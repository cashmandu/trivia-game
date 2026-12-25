export default {
  name: 'hang',
  about: 'A car or another thing with "springs" is picked up. From then on it swings from a chain as it is moved, instead of leaning on its wheels.',
  settings: {
    thing: { type: 'thing', required: true },
    chain: { type: 'number', default: 5, about: 'metres of chain above it: the longer, the slower it swings; 0 puts it back on its wheels' },
    seconds: { type: 'seconds', default: 0 },
  },
  start(stage, { thing: name, chain }) {
    const { ride } = stage.thing(name);
    if (!ride) throw new Error(`"${name}" needs "springs" in stage.json to hang from a chain`);
    ride.hangs = chain;
    return () => {};
  },
};
