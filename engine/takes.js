// Rehearsed scenes. A "take" says, picture by picture, where a few things are
// and which picture or shape each one shows, so that people, animals and props
// that touch each other fit together exactly. The "act" move plays one.

import { grasps, holdAt } from './arms.js';

const SETTINGS = ['at', 'picture', 'pose', 'yaw', 'roll', 'tip', 'twist', 'shape', 'line', 'shown'];

/** The files with the takes of some rooms. */
export const takePaths = (rooms) => [...new Set(Object.values(rooms).flatMap(({ takes = {} }) => Object.values(takes)))];

/** The same rooms with what is in those files in place of their names. read(path) gives it. */
export function withTakes(rooms, read) {
  const filled = ([name, room]) => [name, room.takes ? { ...room, takes: Object.fromEntries(Object.entries(room.takes).map(([take, path]) => [take, read(path)])) } : room];
  return Object.fromEntries(Object.entries(rooms).map(filled));
}

/** The first and last picture of a part of a take, counted from 0. A part is named in its "marks"; leave it out for all of it. */
export function spanOf({ count, marks = {} }, part) {
  const [first, last] = part === undefined ? [0, count - 1] : marks[part];
  return { first, last };
}

/** Put everything in a take where it is in one of its pictures. */
export function showTake(stage, { things }, picture) {
  for (const [name, tracks] of Object.entries(things)) {
    const thing = stage.thing(name);
    const { from = 0 } = tracks;
    const at = (track) => track[Math.min(track.length - 1, Math.max(0, picture - from))];
    const arm = thing.shape === 'arm';
    if (tracks.at) thing.at = [...at(tracks.at)];
    if (tracks.at && arm) holdAt(thing, thing.at);
    if (tracks.pose) grasps(thing, ...at(tracks.pose));
    if (tracks.picture) thing.piece = at(tracks.picture);
    if (tracks.picture && !arm) thing.size = thing.piece === null ? thing.usual : thing.strip.size;
    if (tracks.roll && arm) thing.turn = at(tracks.roll);
    if (tracks.shape) thing.shaped = at(tracks.shape);
    if (tracks.line) thing.line = at(tracks.line);
    if (tracks.shown) thing.visible = at(tracks.shown) === 1;
    for (const turn of ['roll', 'tip', 'twist']) if (tracks[turn]) thing[turn] = at(tracks[turn]);
    if (tracks.yaw) [thing.yaw, thing.flat] = [at(tracks.yaw), true]; // flat pictures stay in the plane they act in
  }
}

/** What is wrong with a take, as a list of sentences. */
export function problemsWithTake(take, things) {
  const { framesPerSecond, count, marks = {}, things: acting } = take ?? {};
  if (!(framesPerSecond > 0) || !(count > 0) || !acting) return ['needs "framesPerSecond", "count" and "things"'];
  return [
    ...Object.entries(marks).filter(([, [first, last]]) => !(first >= 0 && last >= first && last < count)).map(([mark]) => `has a mark "${mark}" that is not within its ${count} pictures`),
    ...Object.entries(acting).flatMap(([name, tracks]) => {
      if (!things[name]) return [`moves "${name}", which is not in the room`];
      const unknown = Object.keys(tracks).filter((key) => key !== 'from' && !SETTINGS.includes(key));
      const { strip, shapes = [], shape, looks = {} } = things[name];
      return [
        ...unknown.map((key) => `gives "${name}" an unknown "${key}"; use ${SETTINGS.join(', ')}`),
        ...(tracks.picture?.some((n) => n !== null && !(n >= 0 && n < (strip?.frames ?? 0))) ? [`shows a picture of "${name}" that its "strip" does not have`] : []),
        ...(tracks.pose && shape !== 'arm' ? [`gives "${name}" a "pose", which only arms have`] : []),
        ...(shape === 'arm' && tracks.pose?.some(([pose, closed]) => (pose !== 'open' && !looks[pose]) || !(closed >= 0 && closed <= 1)) ? [`gives "${name}" a "pose" that is not one of its "looks" with a number from 0 to 1`] : []),
        ...(tracks.shape?.some((shares) => shares.length !== shapes.length) ? [`needs one number in "shape" for each of the "shapes" of "${name}"`] : []),
      ];
    }),
  ];
}
