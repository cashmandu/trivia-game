export default {
  name: 'bag',
  about: 'Somebody behind the person on the feed pulls a thin plastic bag down over their head. They see the room through it, and it moves with their breath, until it is "off" or they are in another room.',
  settings: {
    art: { type: 'art', about: 'two pictures side by side of the left fist of whoever pulls, coming in from the left: all of it, and only the fingers and thumb, which are in front of the plastic. The right fist is its mirror image' },
    frames: { type: 'number', default: 2 },
    off: { type: 'flag', about: 'true to take it away at once, while it is dark' },
    seconds: { type: 'seconds', default: 2 },
  },
  start(stage, { art, off }) {
    if (off) {
      stage.lens.bag = null;
      return () => {};
    }
    const bag = { share: 0, since: null, art };
    stage.lens.bag = bag;
    return (t) => {
      bag.share = t;
      if (t >= 1) bag.since ??= stage.time;
    };
  },
};
