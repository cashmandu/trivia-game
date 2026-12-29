export const FACES = ['calm', 'worried', 'shocked', 'angry'];

export default {
  name: 'face',
  about: 'The person on the feed changes their expression, in the small portrait in the corner. It lasts until the next one, or until they enter another room. Shows the picture of that name in their "faces".',
  settings: {
    face: { type: 'choice', choices: FACES, required: true, about: '"calm" is their everyday portrait' },
    seconds: { type: 'seconds', default: 0 },
  },
  start(stage, { face }) {
    return () => {
      stage.face = face;
    };
  },
};
