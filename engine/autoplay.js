// Plays a scenario by itself. The checker uses it to try every route and the
// previewer uses it to jump to a scene with everything already in place.

import { heartsIn } from './beats.js';
import { FRAMES_PER_SECOND } from './config.js';
import { Hearts } from './hearts.js';
import { questionTypes, typeOf } from '../interface/question-types/index.js';

export const TIMEOUT = Symbol('let the timer run out');
export const LONGEST_RUN = 900; // seconds of story before we call it stuck
const FRAME = 1 / FRAMES_PER_SECOND;

/** Stands before the answers of somebody who doesn't begin with all hearts, as the page "Deaths" of the start screen allows. */
const beginWith = (left) => ({ left });

/** Every scene a scene can lead to, with the answer that leads there, and last the ones for whoever has a heart to spare. */
export function exits(scene) {
  const spared = (scene.beats ?? []).filter((beat) => beat.spared).map((beat) => ({ next: beat.spared, label: 'spared' }));
  return [...waysAtTheEnd(scene), ...spared];
}

function waysAtTheEnd({ question, next }) {
  if (!question) return next ? [{ next }] : [];
  const answers = questionTypes[typeOf(question)].allAnswers(question);
  return question.timer ? [...answers, { answer: TIMEOUT, label: 'time runs out', next: question.timer.next }] : answers;
}

/** Where a scene leads for somebody who has so many hearts as it begins, how many they have by then, and whether that is before its end. */
export function waysOutOf(scene, before) {
  const hearts = before.copy();
  for (const beat of scene.beats ?? []) {
    if (beat.spared && hearts.toSpare) return { ways: [{ next: beat.spared }], hearts, early: true };
    for (const change of heartsIn(beat)) hearts.change(change);
  }
  if (scene.question) hearts.ask();
  return { ways: waysAtTheEnd(scene), hearts, early: false };
}

/**
 * Every scene that can be reached, with the answers and the scenes that lead
 * there, and which of them somebody who begins with all hearts can see to the
 * end. With `through`, also the answers to the first ending that has that
 * scene on the way. Whatever is still missing then is looked for with fewer and
 * fewer hearts to begin with.
 */
function explore(scenario, through) {
  const all = { found: new Map(), whole: new Set(), seen: new Set() };
  follow(scenario, through, all, []);
  const whole = new Set(all.whole);
  for (let left = scenario.hearts - 1; left > 0 && all.whole.size < all.found.size; left--) follow(scenario, through, all, [beginWith(left)]);
  return { ...all, whole };
}

/** Follow every way from the start, and remember in `all` what is new. */
function follow(scenario, through, all, start) {
  const { found, whole, seen } = all;
  const queue = [{ id: scenario.start, answers: start, before: [], hearts: Object.assign(new Hearts(scenario.hearts), ...start) }];
  while (queue.length) {
    const { id, answers, before, hearts } = queue.shift();
    const passed = id === through || before.includes(through);
    const state = JSON.stringify([id, hearts.snapshot(), passed]);
    if (seen.has(state)) continue;
    seen.add(state);
    const scene = scenario.scenes[id];
    const after = scene ? waysOutOf(scene, hearts) : { ways: [] };
    if (!found.has(id) || (!after.early && !whole.has(id))) found.set(id, { answers, before });
    if (!after.early) whole.add(id);
    if (scene?.result && passed && !after.early) all.onward ??= answers;
    for (const { answer, next } of after.ways) {
      queue.push({ id: next, answers: answer === undefined ? answers : [...answers, answer], before: [...before, id], hearts: after.hearts });
    }
  }
}

/**
 * The answers that lead from the start to each scene that can be reached. If
 * a scene goes on elsewhere for whoever has a heart to spare, they lose enough
 * hearts on the way for all of it to play. Where too few questions come before
 * it for that, they begin with fewer.
 */
export const routes = (scenario) => new Map([...explore(scenario).found].map(([id, { answers }]) => [id, answers]));

/** Enough of those to see every scene: the ones to an ending, and then the ones to whatever is on the way to none of those. */
export function tours(scenario) {
  const all = [...explore(scenario).found].map(([id, way]) => ({ id, ...way }));
  const isEnding = ({ id }) => Boolean(scenario.scenes[id]?.result);
  const endings = all.filter(isEnding);
  const shown = new Set(endings.flatMap(({ id, before }) => [...before, id]));
  const others = all.reverse().filter(({ id, before }) => {
    if (shown.has(id)) return false;
    for (const scene of [...before, id]) shown.add(scene);
    return true;
  });
  return [...endings, ...others].map(({ id, answers }) => [id, answers]);
}

/** The answers that lead through this scene to an ending, if any do. */
export const routeThrough = (scenario, scene) => explore(scenario, scene).onward;

/** The scenes that nobody who begins with all hearts sees to the end, because there are too few questions before them to lose that many. */
export function neverWhole(scenario) {
  const { found, whole } = explore(scenario);
  return [...found.keys()].filter((id) => !whole.has(id));
}

/**
 * What comes of going to a scene with so many hearts, up to the next question:
 * whether they die, and the fewest hearts they have on the way.
 */
export function comesOf({ scenes }, id, hearts) {
  let fewest = hearts.left;
  for (const seen = new Set(); scenes[id] && !seen.has(id); ) {
    seen.add(id);
    const { question, result } = scenes[id];
    if (question) break;
    const after = waysOutOf(scenes[id], hearts);
    fewest = Math.min(fewest, after.hearts.left);
    if (result && !after.early) return { dies: result === 'failure', fewest };
    hearts = after.hearts;
    id = after.ways[0]?.next;
  }
  return { dies: false, fewest };
}

/** The wrong answers that cost nobody a heart before the next question, as { scene, label }. */
export function freeAnswers(scenario) {
  const { scenes } = scenario;
  const costs = (id) => comesOf(scenario, id, new Hearts(scenario.hearts)).fewest < scenario.hearts;
  return Object.entries(scenes).flatMap(([scene, { question }]) =>
    question ? waysAtTheEnd({ question }).filter(({ answer, next }) => answer !== question.correct && !costs(next)).map(({ label }) => ({ scene, label })) : [],
  );
}

/**
 * A game that plays itself, one frame for each call: it gives these answers in
 * order and uses anything on the desk the story is waiting for.
 */
export function playItself(game, answers) {
  const left = [...answers];
  if (left[0]?.left) game.player.hearts.left = left.shift().left;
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
