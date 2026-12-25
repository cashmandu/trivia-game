import { startGesture } from '../engine/idle.js';

export default {
  name: 'gesture',
  about: 'Someone makes one of their own gestures now, such as a sip or a laugh, instead of when they feel like it. Only from the side its pictures show; seen from elsewhere they keep still. It goes on by itself, so nothing waits for it.',
  settings: {
    thing: { type: 'thing', required: true },
    which: { type: 'number', default: 1, about: 'which of their "gestures" in "stage.json", counted from 1' },
    seconds: { type: 'seconds', default: 0 },
  },
  start(stage, { thing: name, which }) {
    startGesture(stage, stage.thing(name), which - 1);
    return () => {};
  },
};
