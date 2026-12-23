export default {
  name: 'hide',
  about: 'A thing is suddenly gone.',
  settings: { thing: { type: 'thing', required: true }, seconds: { type: 'seconds', default: 0 } },
  start(stage, { thing }) {
    stage.thing(thing).visible = false;
    return () => {};
  },
};
