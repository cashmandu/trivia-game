import { POSES } from './pose.js';
import { between, smooth } from './ease.js';

export default {
  name: 'hold',
  about: 'A thing comes up in front of the lens and stays fixed to the view: the hands of the person on the feed, a map, binoculars.',
  settings: {
    thing: { type: 'thing', required: true },
    pose: { type: 'choice', choices: POSES, about: 'what hands are doing as they come up, as in "pose"' },
    amount: { type: 'number', default: 1, about: '1 is fully up, 0 lowers it out of sight' },
    seconds: { type: 'seconds', default: 0.4 },
  },
  start(stage, { thing: name, pose, amount }) {
    const thing = stage.thing(name);
    const from = thing.held;
    if (pose) Object.assign(thing, { pose, poseFrom: pose, poseAmount: 1 });
    thing.visible = true;
    return (t) => {
      thing.held = between(from ?? 0, amount, smooth(t));
      if (t >= 1 && amount === 0) thing.visible = false;
    };
  },
};
