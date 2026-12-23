import { between, gravity, settle } from './ease.js';

const EYES_WHEN_LYING = 0.3; // metres above the ground

export default {
  name: 'tumble',
  about: 'The person on the feed goes head over heels and ends up lying down: stairs, trips, being knocked over.',
  settings: {
    to: { type: 'place', about: 'where they land; on the spot if left out' },
    turns: { type: 'number', default: 1, about: 'full somersaults; 0 just knocks them down, negative goes backwards' },
    facing: { type: 'number', default: 30, about: 'where they end up looking, in degrees above level' },
    seconds: { type: 'seconds', default: 1.5 },
  },
  start(stage, { to, turns, facing }) {
    const { camera } = stage;
    const from = [...camera.at];
    const pitch = camera.pitch;
    const [x, ground, z] = to ? stage.place(to) : from;
    const lying = ground + EYES_WHEN_LYING - camera.eyeHeight;
    return (t) => {
      camera.at = [between(from[0], x, settle(t)), between(from[1], lying, gravity(t)), between(from[2], z, settle(t))];
      camera.pitch = t < 1 ? between(pitch, facing - Math.round(turns) * 360, settle(t)) : facing;
    };
  },
};
