import { spanOf, showTake } from '../engine/takes.js';

export default {
  name: 'act',
  about: 'Several things play a rehearsed scene together, picture by picture: a struggle, a dance, a trick.',
  settings: {
    take: { type: 'take', required: true, about: 'one of the "takes" of the room' },
    part: { type: 'part', about: 'one of the "marks" of the take; leave out to play all of it' },
    seconds: { type: 'seconds', about: 'leave out for the pace it was rehearsed at' },
  },
  pace(stage, { take: name, part }) {
    const { take, first, last } = partOf(stage, name, part);
    return (last - first + 1) / take.framesPerSecond;
  },
  start(stage, { take: name, part }) {
    const { take, first, last } = partOf(stage, name, part);
    // A hair more than t, because adding up twelfths of a second falls just short.
    return (t) => showTake(stage, take, Math.min(last, first + Math.floor(t * (last - first + 1) + 1e-6)));
  },
};

function partOf(stage, name, part) {
  const take = stage.room.takes?.[name];
  if (!take) throw new Error(`There is no take called "${name}" in ${stage.roomName}`);
  return { take, ...spanOf(take, part) };
}
