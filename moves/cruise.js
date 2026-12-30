import { toDegrees } from '../engine/camera.js';
import { needleAt, partsOf, sideOf } from './drive.js';

export default {
  name: 'cruise',
  about: 'A vehicle keeps driving straight on at a steady speed while other things happen, until the next "drive". Along the "endless" part of a room it never gets to the end.',
  settings: {
    thing: { type: 'thing', required: true },
    speed: { type: 'number', default: 25, about: 'how fast it goes, in kilometres an hour, as in the "drive" before and after it' },
    ahead: { type: 'number', about: 'metres of the endless part that are always left in front of it: as many as anyone can see something of. Leave it out for somebody who just drives off' },
    engine: { type: 'recording', about: 'a recording that loops while it is driving, until a "drive" with the same one brakes' },
    seconds: { type: 'seconds', default: 0 },
  },
  recordings: ({ engine }) => (engine ? [engine] : []),
  sounds: (stage, { engine }) => (engine ? [[0, engine, true]] : []),
  start(stage, { thing: name, speed, ahead }) {
    if (ahead !== undefined && !stage.room.endless) throw new Error(`"${name}" cannot cruise with so much "ahead"; the room has no "endless" part`);
    const vehicle = stage.thing(name);
    vehicle.cruises = { speed: speed / 3.6, ahead: ahead ?? null, gone: 0 };
    vehicle.lampsOn = true;
    for (const part of partsOf(stage, vehicle)) {
      if (part.part === 'needle') part.roll = needleAt(part, speed);
      if (part.part === 'wheel' || part.part === 'front wheel') part.spin = sideOf(part) * toDegrees(vehicle.cruises.speed / (part.size[1] / 2));
    }
    return () => {};
  },
};
