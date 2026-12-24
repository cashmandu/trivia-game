export default {
  name: 'swarm',
  about: 'A shoal of fish closes in on something and circles it. With "bite" they dart in one after another, bite, shake and veer off. It goes on until the scene ends.',
  settings: {
    shoal: { type: 'shoal', required: true, about: 'a name from the "shoals" of the room' },
    around: { type: 'place', required: true, about: 'what they are after, such as "camera"; they follow it' },
    bite: { type: 'flag', about: 'true once they attack' },
    seconds: { type: 'seconds', default: 0, about: 'time to wait before the next beat' },
  },
  start(stage, { shoal, around, bite = false }) {
    stage.swarms[shoal] = { around, bite };
    return () => {};
  },
};
