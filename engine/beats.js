// The things a scene can do, one at a time. A beat is one object in a scene's
// "beats" list, recognised by the key it uses. Each starter returns a function
// that is given the seconds since the last frame and returns true when done.

import { moves, withDefaults } from '../moves/index.js';

const WORDS_PER_SECOND = 2.9;
const PAUSE_AFTER_LINE = 0.25;

export const beatTypes = {
  // { "speaker": "carter", "line": "Which room do I take?", "voice": "audio/x.mp3" }
  line(beat, { stage, sound, show }) {
    const spoken = beat.voice && sound.lengthOf(beat.voice);
    const length = spoken || Math.max(1.1, beat.line.split(/\s+/).length / WORDS_PER_SECOND);
    if (beat.voice) sound.play(beat.voice);
    show.subtitle = { speaker: beat.speaker, line: beat.line };
    stage.talk(beat.speaker, true);
    return countdown(length + PAUSE_AFTER_LINE, () => {
      show.subtitle = null;
      stage.talk(beat.speaker, false);
    });
  },

  // { "move": "fall", "thing": "piano", "onto": "camera" }
  move(beat, { stage, onMove }) {
    const move = moves[beat.move];
    if (!move) throw new Error(`There is no move called "${beat.move}"`);
    const settings = withDefaults(move, beat);
    const usual = move.pace?.(stage, settings); // seconds, for moves people make
    settings.seconds ??= usual;
    onMove?.({ beat, seconds: settings.seconds, usual });
    const step = move.start(stage, settings);
    let elapsed = 0;
    if (settings.seconds > 0) step(0);
    return (seconds) => {
      elapsed += seconds;
      step(settings.seconds > 0 ? Math.min(1, elapsed / settings.seconds) : 1);
      return elapsed >= settings.seconds - 1e-6;
    };
  },

  // { "together": [ ...beats ] } runs them at once and ends with the last one.
  together(beat, world) {
    const running = beat.together.map((inner) => startBeat(inner, world));
    const done = running.map(() => false);
    return (seconds) => {
      running.forEach((step, i) => {
        if (!done[i]) done[i] = step(seconds);
      });
      return done.every(Boolean);
    };
  },

  // { "inOrder": [ ...beats ] } is for a sequence inside a "together".
  inOrder: (beat, world) => sequence(beat.inOrder, world),

  // { "text": ["Barcelona, 23:47."] } fades lines in, one by one, on black.
  text(beat, { show }) {
    const lines = beat.text;
    const perLine = beat.secondsPerLine ?? 2.2;
    show.card = { lines, elapsed: 0, perLine };
    const step = countdown(lines.length * perLine + 1.2, () => (show.card = null));
    return (seconds) => {
      show.card.elapsed += seconds;
      return step(seconds);
    };
  },

  // { "desk": "ring", "item": "phone" }
  desk(beat, { desk }) {
    desk.command(beat.desk, beat.item);
    return () => true;
  },

  // { "waitFor": "phone.answered" } remembers it if it already happened.
  waitFor: (beat, { desk }) => () => desk.happened.has(beat.waitFor),

  // { "sound": "thud" }
  sound(beat, { sound }) {
    sound.play(beat.sound);
    return () => true;
  },

  // { "pause": 0.5 }
  pause: (beat) => countdown(beat.pause),
};

/** Which kind of beat this is, or undefined. */
export const beatType = (beat) => Object.keys(beatTypes).find((type) => type in beat);

export function startBeat(beat, world) {
  const type = beatType(beat);
  if (!type) throw new Error(`Not a beat this game knows: ${JSON.stringify(beat)}`);
  return beatTypes[type](beat, world);
}

/** Does anyone speak during this beat? */
export const hasLine = (beat) => 'line' in beat || (beat.together ?? beat.inOrder ?? []).some(hasLine);

/**
 * Run beats one after another. `from` skips to a later beat, and
 * onBeat(index) is called just before each one starts.
 */
export function sequence(beats, world, { from = 0, onBeat = () => {} } = {}) {
  let index = from;
  let step = null;
  return (seconds) => {
    while (index < beats.length) {
      if (!step) {
        onBeat(index);
        step = startBeat(beats[index], world);
      }
      if (!step(seconds)) return false;
      step = null;
      index++;
      // Instant beats share a frame; anything that took time ends the frame.
      seconds = 0;
    }
    return true;
  };
}

function countdown(length, whenDone = () => {}) {
  let left = length;
  return (seconds) => {
    left -= seconds;
    if (left > 1e-6) return false;
    whenDone();
    return true;
  };
}
