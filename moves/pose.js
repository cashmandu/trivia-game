export const POSES = ['stand', 'raise', 'palm', 'point', 'reach', 'grip', 'surrender'];

export default {
  name: 'pose',
  about: 'Someone changes what their arms are doing and stays that way. Works on people made with shared/art/person.js and hands made with shared/art/hands.js.',
  settings: {
    thing: { type: 'thing', required: true },
    pose: { type: 'choice', choices: POSES, required: true, about: '"stand" puts their arms back down' },
    seconds: { type: 'seconds', default: 0.3 },
  },
  start(stage, { thing: name, pose }) {
    const thing = stage.thing(name);
    thing.poseFrom = thing.pose;
    thing.pose = pose;
    return (t) => {
      thing.poseAmount = t;
    };
  },
};
