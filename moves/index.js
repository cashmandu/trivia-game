// Every move a scenario can name. To add one: write moves/<name>.js, list it
// here, and it works in every scenario, the checker and the previewer.

import appear from './appear.js';
import burst from './burst.js';
import cover from './cover.js';
import fall from './fall.js';
import hide from './hide.js';
import look from './look.js';
import open from './open.js';
import shut from './shut.js';
import sink from './sink.js';
import slide from './slide.js';
import spin from './spin.js';
import swing from './swing.js';
import throwMove from './throw.js';
import topple from './topple.js';
import walk from './walk.js';

const all = [appear, burst, cover, fall, hide, look, open, shut, sink, slide, spin, swing, throwMove, topple, walk];

export const moves = Object.fromEntries(all.map((move) => [move.name, move]));

/** Fill in the settings a beat left out. */
export function withDefaults(move, beat) {
  const settings = {};
  for (const [key, spec] of Object.entries(move.settings)) settings[key] = beat[key] ?? spec.default;
  return settings;
}
