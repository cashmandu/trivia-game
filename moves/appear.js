export default {
  name: 'appear',
  about: 'A hidden thing is suddenly there.',
  settings: { thing: { type: 'thing', required: true }, seconds: { type: 'seconds', default: 0 } },
  start(stage, { thing }) {
    stage.thing(thing).visible = true;
    return () => {};
  },
};
