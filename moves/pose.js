export const POSES = ['stand', 'raise', 'palm', 'point', 'reach', 'grip', 'surrender'];

export default {
  name: 'pose',
  about: 'Someone changes what their arms are doing and stays that way. Shows the picture of that name in "looks"; without art, the stand-in box says it. Pictures in between, if there are any, are spread over the seconds.',
  settings: {
    thing: { type: 'thing', required: true },
    pose: { type: 'choice', choices: POSES, required: true, about: '"stand" puts their arms back down' },
    seconds: { type: 'seconds', default: 0.3 },
  },
  start(stage, { thing: name, pose, seconds }) {
    const thing = stage.thing(name);
    if ((thing.piece ?? null) !== null) [thing.piece, thing.size] = [null, thing.usual]; // no longer a picture from a take
    thing.poseFrom = thing.pose;
    thing.pose = pose;
    thing.hurried = seconds; // for the pictures between the two poses
    stage.repose(thing);
    return (t) => {
      thing.poseAmount = t;
    };
  },
};
