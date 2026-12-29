import { between, gravity, settle } from './ease.js';

const EYES_WHEN_LYING = 0.3; // metres above the ground
const BLOW = 0.15; // part of the time in which a blow throws the head back
const PUSHED = 0.3; // how much of the fall a blow gives them at once; the rest is their weight

export default {
  name: 'tumble',
  about: 'The person on the feed goes head over heels and ends up lying down: stairs, trips, being knocked over.',
  settings: {
    to: { type: 'place', about: 'where they land; on the spot if left out' },
    turns: { type: 'number', default: 1, about: 'full somersaults; 0 just knocks them down, negative goes backwards' },
    facing: { type: 'number', default: 30, about: 'where they end up looking, in degrees above level' },
    headBack: { type: 'number', about: 'degrees a blow throws their head back at once; the body then goes over stiffly, like a tree. For a shot or a punch from the front, with "turns": 0' },
    seconds: { type: 'seconds', default: 1.5 },
  },
  start(stage, { to, turns, facing, headBack }) {
    const { camera } = stage;
    const from = [...camera.at];
    const pitch = camera.pitch;
    const [x, ground, z] = to ? stage.place(to) : from;
    const lying = ground + EYES_WHEN_LYING - camera.eyeHeight;
    if (headBack) {
      const back = headBack / (facing - pitch); // the part of the whole turn that the neck makes
      return (t) => {
        const over = between(gravity(t), t, PUSHED);
        const angle = (over * Math.PI) / 2; // the body turns about the heels
        camera.at = [between(from[0], x, Math.sin(angle)), between(lying, from[1], Math.cos(angle)), between(from[2], z, Math.sin(angle))];
        camera.pitch = between(pitch, facing, between(over, 1, back * settle(Math.min(1, t / BLOW))));
        if (t >= 1) stage.hitGround();
      };
    }
    return (t) => {
      camera.at = [between(from[0], x, settle(t)), between(from[1], lying, gravity(t)), between(from[2], z, settle(t))];
      camera.pitch = t < 1 ? between(pitch, facing - Math.round(turns) * 360, settle(t)) : facing;
      if (t >= 1) stage.hitGround();
    };
  },
};
