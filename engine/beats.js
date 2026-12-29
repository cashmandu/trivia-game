// The things a scene can do, one at a time. A beat is one object in a scene's
// "beats" list, recognised by the key it uses. Each starter returns a function
// that is given the seconds since the last frame and returns true when done.

import { moves, withDefaults } from '../moves/index.js';
import { doorSounds, throughDoor } from './doorway.js';
import { HEART_BEATS } from './hearts.js';

const WORDS_PER_SECOND = 2.9;
const PAUSE_AFTER_LINE = 0.25;
const BEHIND_VOLUME = 0.35; // from 0 to 1, for people chatting in the background

export const beatTypes = {
  // { "speaker": "carter", "line": "Which room do I take?", "voice": "audio/x.mp3" }
  line(beat, { stage, sound, show, behind, people, fill }) {
    const { speaker, line, voice } = fill(beat);
    const spoken = voice && sound.lengthOf(voice);
    const length = spoken || Math.max(1.1, line.split(/\s+/).length / WORDS_PER_SECOND);
    if (voice) sound.play(voice, behind ? BEHIND_VOLUME : 1);
    const place = behind ? 'behind' : 'subtitle';
    show[place] = { speaker, line, voice };
    stage.talk(speaker, true, { line, seconds: length, onFeed: Boolean(people?.[speaker]?.portrait) });
    return countdown(length + PAUSE_AFTER_LINE, () => {
      show[place] = null;
      stage.talk(speaker, false);
    });
  },

  // { "move": "fall", "thing": "piano", "onto": "camera" }
  move(beat, world) {
    const { stage, onMove } = world;
    const move = moves[beat.move];
    if (!move) throw new Error(`There is no move called "${beat.move}"`);
    const settings = withDefaults(move, beat);
    const usual = move.pace?.(stage, settings); // seconds, for moves people make
    settings.seconds ??= usual;
    onMove?.({ beat, seconds: settings.seconds, usual });
    const sounds = [...(move.sounds?.(stage, settings) ?? [])]; // each with the second it starts, and whether it loops
    const step = move.start(stage, settings);
    let elapsed = 0;
    if (settings.seconds > 0) step(0);
    return (seconds) => {
      elapsed += seconds;
      while (sounds.length && sounds[0][0] <= elapsed) hear(world, ...sounds.shift().slice(1));
      step(settings.seconds > 0 ? Math.min(1, elapsed / settings.seconds) : 1, Math.max(0, elapsed - settings.seconds));
      return elapsed >= settings.seconds - 1e-6;
    };
  },

  // { "through": "west door", "to": "inside" } walks up to a door, opens it by hand and walks on.
  through: (beat, world) => startBeat(throughDoor(beat, world.stage), world),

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

  // { "background": [ ...beats ], "until": [ ...beats ] } lets people chat on
  // quietly while something else goes on, and cuts them off when that is over.
  background(beat, world) {
    const { stage, sound, show } = world;
    const chat = sequence(beat.background, { ...world, behind: true });
    const main = sequence(beat.until, world);
    let chatting = true;
    return (seconds) => {
      const over = main(seconds);
      if (!over && chatting) chatting = !chat(seconds);
      if (over && show.behind) {
        stage.talk(show.behind.speaker, false);
        if (show.behind.voice) sound.stop(show.behind.voice);
        show.behind = null;
      }
      return over;
    };
  },

  // { "text": ["Barcelona, 23:47."] } fades lines in, one by one, on black.
  text(beat, { show, fill }) {
    const lines = fill(beat.text);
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

  // { "sound": "thud" }, or { "sound": "audio/rain.mp3", "loops": true } until "loops" is false
  sound(beat, world) {
    hear(world, beat.sound, beat.loops);
    return () => true;
  },

  // { "heart": "lose" } breaks a heart at this very moment, "win" gives one back,
  // and "all" puts all of them at stake in the next question.
  heart(beat, { hearts, sound }) {
    if (hearts.change(beat.heart)) sound.play(HEART_BEATS[beat.heart]);
    return () => true;
  },

  // { "spared": "nose to nose" } goes on in that scene if a heart will be left.
  // For the last one this scene plays on, to its end. Not inside other beats.
  spared(beat, { hearts, leaveFor }) {
    if (!hearts.toSpare) return () => true;
    leaveFor(beat.spared);
    return () => false;
  },

  // { "pause": 0.5 }
  pause: (beat) => countdown(beat.pause),
};

/** Play a recording once, over and over from now on (loops is true), or no longer (it is false). */
function hear({ sound, loops: going }, name, loops) {
  if (loops === undefined) return sound.play(name);
  if (loops === going.has(name)) return;
  going[loops ? 'add' : 'delete'](name);
  sound[loops ? 'loop' : 'fade'](name);
}

/** Which kind of beat this is, or undefined. */
export const beatType = (beat) => Object.keys(beatTypes).find((type) => type in beat);

export function startBeat(beat, world) {
  const type = beatType(beat);
  if (!type) throw new Error(`Not a beat this game knows: ${JSON.stringify(beat)}`);
  return beatTypes[type](beat, world);
}

/** The recordings a beat plays by itself, besides those it names. */
export function recordingsOf(beat) {
  const type = beatType(beat);
  if (type === 'through') return doorSounds(beat);
  if (type === 'heart') return [HEART_BEATS[beat.heart]].filter(Boolean);
  return moves[beat.move]?.recordings?.(beat) ?? [];
}

/** The beats inside this one, if it is the kind that has any. */
export const beatsInside = ({ together = [], inOrder = [], background = [], until = [] }) => [...together, ...inOrder, ...background, ...until];

/** Everything the "heart" beats in this one do, in order. */
export const heartsIn = (beat) => (beat.heart ? [beat.heart] : beatsInside(beat).flatMap(heartsIn));

/** Does anyone speak during this beat? */
export const hasLine = (beat) => 'line' in beat || beatsInside(beat).some(hasLine);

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
