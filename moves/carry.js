export default {
  name: 'carry',
  about: 'A thing goes wherever something else goes, until it is let go: a case in a hand, a load on a truck, a driver in a car.',
  settings: {
    thing: { type: 'thing', about: 'leave out to carry the person on the feed' },
    by: { type: 'place', about: 'the thing that carries it, or "camera"; leave out to let go' },
    seconds: { type: 'seconds', default: 0 },
  },
  start(stage, { thing, by }) {
    stage.carry(thing ?? 'camera', by);
    return () => {};
  },
};
