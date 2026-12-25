// Plays a scenario by itself. The checker uses it to try every route and the
// previewer uses it to jump to a scene with everything already in place.

import { FRAMES_PER_SECOND } from './config.js';
import { questionTypes, typeOf } from '../interface/question-types/index.js';

export const TIMEOUT = Symbol('let the timer run out');
export const LONGEST_RUN = 600; // seconds of story before we call it stuck
const FRAME = 1 / FRAMES_PER_SECOND;

/** Every scene a scene can lead to, with the answer that leads there. */
export function exits(scene) {
  const { question } = scene;
  if (!question) return scene.next ? [{ next: scene.next }] : [];
  const answers = questionTypes[typeOf(question)].allAnswers(question);
  return question.timer ? [...answers, { answer: TIMEOUT, label: 'time runs out', next: question.timer.next }] : answers;
}

/** The answers that lead from the start to each scene that can be reached. */
export function routes(scenario) {
  const found = new Map([[scenario.start, []]]);
  const queue = [scenario.start];
  while (queue.length) {
    const id = queue.shift();
    const scene = scenario.scenes[id];
    if (!scene) continue;
    for (const { answer, next } of exits(scene)) {
      if (found.has(next)) continue;
      found.set(next, answer === undefined ? found.get(id) : [...found.get(id), answer]);
      queue.push(next);
    }
  }
  return found;
}

/**
 * A game that plays itself, one frame for each call: it gives these answers in
 * order and uses anything on the desk the story is waiting for.
 */
export function playItself(game, answers) {
  const left = [...answers];
  return () => {
    const { player, desk } = game;
    if (!player.question) game.lastAsked = null; // the same one can come round again
    else if (player.question !== game.lastAsked) {
      game.lastAsked = player.question;
      const answer = left.shift();
      if (answer === undefined) throw new Error(`stopped at a question nobody answered in "${player.sceneId}"`);
      if (answer !== TIMEOUT) player.answer(answer);
    }
    const item = desk.reading ?? desk.items.find((one) => desk.canUse(one) && !desk.happened.has(`${one.name}.closed`));
    if (item) desk.use(item);
    game.update(FRAME);
  };
}

/** Let the game play itself, with these answers, until `until(game)` is true. */
export function autoplay(game, answers, until, eachFrame = () => {}) {
  const next = playItself(game, answers);
  for (let time = 0; time < LONGEST_RUN; time += FRAME) {
    if (until(game)) return time;
    next();
    eachFrame(game);
  }
  throw stuck(game);
}

export const stuck = (game) => new Error(`got stuck in "${game.player.sceneId}"; is it waiting for something that never happens?`);

/** How the stage stands in the first few pictures of a new game, every so many, for painters to practise on. */
export function opening(game, count = 6, apart = 3) {
  const pictures = [];
  let shown = 0;
  try {
    autoplay(game, [], () => pictures.length === count, ({ stage }) => {
      if (stage.roomName && shown++ % apart === 0) pictures.push(structuredClone({ state: stage.state, roomName: stage.roomName }));
    });
  } catch {
    // It asks or stops before that. Then these are all there are.
  }
  return pictures;
}
