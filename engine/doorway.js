// Going through a door in one fluid movement: the hand goes for the handle
// during the last steps, the door gives as the feet arrive, and they walk on
// while it still swings open. The times and places were tuned by eye on the
// doors of one room, and are measured from the door and its handle, so they
// fit any other door as well.

import { moves, withDefaults } from '../moves/index.js';
import { place } from './renderer.js';

const BEFORE = 0.42; // metres from the door to where they stop
const ASIDE = 0.235; // metres they stand nearer to its middle than the handle, so that it swings past them
const LOOKS = [0.165, 0.13]; // metres from the handle to where they look, nearer to the middle and up
const HOLDS = [0.283, 0.5, 0.54]; // where the hand takes a handle: towards the middle, up and to the front, as parts of its size
const TURNS = 40; // degrees a handle is pressed down
const EARLY = 1; // seconds before their feet arrive that the hand sets off
const GOES_ON = 0.4; // seconds from the hand on the handle until they walk on; together with the way of the hand that is as long as EARLY

const DOOR_SOUND = 'shared/sounds/door-open.mp3';

/** What a beat like this can say, and what each has to be, for the checker. */
export const settings = {
  through: { type: 'thing', required: true },
  to: { type: 'place', required: true },
  via: { type: 'places' },
  look: { type: 'place' },
  by: { type: 'thing' },
  handle: { type: 'thing' },
  degrees: { type: 'number' },
  heels: { type: 'flag' },
};

/** The recordings it needs. */
export const doorSounds = (beat) => [DOOR_SOUND, ...moves.walk.recordings(beat)];

/** The beats it is made of, from where they stand now. */
export function throughDoor(beat, stage) {
  const { through, to, via, look, heels } = beat;
  const { outside, seen, hand, arm, handle, degrees } = plan(stage, beat);
  const come = { move: 'walk', to: outside, look: seen, ...(via && { via }), ...(heels && { heels }) };
  const go = { move: 'walk', to, ...(look && { look }), ...(heels && { heels }) };
  const arrives = moves.walk.pace(stage, withDefaults(moves.walk, come));
  return {
    together: [
      come,
      { inOrder: [
        { pause: Math.max(0, arrives - EARLY) },
        { move: 'reach', thing: arm, to: hand, on: handle, pose: 'grip', onward: true },
        { together: [
          { sound: DOOR_SOUND },
          { move: 'unlatch', thing: through, by: arm, handle, degrees, onward: true },
          { inOrder: [{ pause: GOES_ON }, go] },
        ] },
      ] },
    ],
  };
}

/** Where they stop, where they look and where the hand goes, measured from the door and its handle. */
function plan(stage, { through, by, handle: named, degrees = TURNS }) {
  const door = { ...stage.thing(through), open: 0 };
  const things = [...stage.things.values()];
  const handle = named ? stage.thing(named) : things.find(({ mount }) => mount?.by === stage.thing(through));
  if (handle?.mount?.by !== stage.thing(through)) throw new Error(`"${through}" has no handle to take hold of; put one "on" it, or use "open"`);
  const [x, up] = handle.mount.at;
  const front = isInFront(door, stage.camera.at) ? 1 : -1;
  if (front * door.swing < 0) throw new Error(`"${through}" opens towards them from this side, and here they push; give it a "swing" the other way`);
  const side = Math.sign(x) || 1; // where the handle is, seen from the front
  const near = side * front > 0 ? 'right' : 'left';
  const free = ({ shape, looks, name }) => shape === 'arm' && (looks.grip || name === `${near} arm`); // not one that only holds a cup
  const arms = things.filter(free).sort((a, b) => fits(b, near) - fits(a, near));
  const arm = by ?? arms[0]?.name;
  if (!arm) throw new Error(`there is no arm in this room to open "${through}" with; see "Hands and arms" in scenarios/README.md`);
  const [width, height, depth] = handle.size;
  const [east, , north] = place(door, [x - side * ASIDE, 0, -front * BEFORE], stage.camera);
  return {
    arm,
    handle: handle.name,
    degrees: degrees * side,
    outside: [east, north],
    seen: place(door, [x - side * LOOKS[0], up + height / 2 + LOOKS[1], 0], stage.camera),
    hand: [-side * width * HOLDS[0], height * HOLDS[1], -front * depth * HOLDS[2]],
  };
}

/** How well an arm suits a handle that is nearest to their right or left hand. */
const fits = ({ hand, name }, near) => 2 * (hand === near) + (name === `${hand} arm`);

/** Is someone on the side of a door that its front looks to? */
function isInFront(door, [x, , z]) {
  const [ax, , az] = place(door, [0, 0, 0]);
  const [bx, , bz] = place(door, [0, 0, -1]);
  return (x - ax) * (bx - ax) + (z - az) * (bz - az) >= 0;
}
