// The checkpoints of a mission: the places it can be started from, and the
// wrong answers whose disasters can be seen at once. They are worked out from
// its scenes, so nobody keeps a list. Whoever adds, moves or renames a scene
// changes them too.

import { hasLine } from './beats.js';
import { Game } from './game.js';
import { Hearts } from './hearts.js';
import { LONGEST_RUN, TIMEOUT, autoplay, comesOf, exits, playItself, stuck, waysOutOf } from './autoplay.js';
import { FRAMES_PER_SECOND } from './config.js';

const ofScene = (id) => `scene ${id}`;
const ofQuestion = (id) => `question ${id}`;
const ofMistake = (id, answer) => `mistake ${id} ${answer === TIMEOUT ? 'too late' : answer}`;

/** Where a scene leads. A question with a mistake in it leads nowhere. */
function exitsOf(scene) {
  try {
    return exits(scene);
  } catch {
    return [];
  }
}

/**
 * Every checkpoint in the order of the story, if all questions are answered
 * right: the start of each scene, and the last words before each question.
 * part is how many questions have been asked by then. kind is "scene",
 * "question", with its prompt, or "answer", for the scene right after one.
 */
export function checkpointsOf({ start, scenes = {} }) {
  const found = [];
  const seen = new Set();
  let part = 0;
  for (let id = start, kind = 'scene'; scenes[id] && !seen.has(id); ) {
    seen.add(id);
    const { beats = [], question } = scenes[id];
    // With no words before the last ones, the scene and its question begin at the same moment.
    const same = question && found.length > 0 && beats.findLastIndex(hasLine) === 0;
    if (!same) found.push({ id: ofScene(id), scene: id, kind, part });
    if (question) found.push({ id: ofQuestion(id), scene: id, kind: 'question', part: ++part, prompt: question.prompt });
    kind = question ? 'answer' : 'scene';
    id = exitsOf(scenes[id]).find(({ answer }) => answer === question?.correct)?.next;
  }
  return found;
}

/**
 * Every wrong answer on the right way through, and letting the time run out:
 * label is the answer, or null for no answer, next the scene it leads to, and
 * part the number of the question. fates tells what comes of it with 1 heart
 * left, 2 hearts and so on: whether they die, and the fewest hearts on the way.
 */
export function mistakesOf(scenario) {
  const { scenes, hearts: most = 0 } = scenario;
  const found = [];
  let hearts = new Hearts(most);
  let passed;
  for (const { scene, kind, part } of checkpointsOf(scenario)) {
    const { question } = scenes[scene];
    const wrong = question ? exitsOf(scenes[scene]).filter(({ answer }) => answer !== undefined && answer !== question.correct) : [];
    if (question && !wrong.length) break; // it has a mistake in it
    if (scene !== passed) ({ hearts } = waysOutOf(scenes[scene], hearts));
    passed = scene;
    if (kind !== 'question') continue;
    const stakes = Array.from({ length: Math.max(1, most) }, (_, i) => Object.assign(hearts.copy(), { left: most && i + 1 }));
    for (const { answer, label, next } of wrong) {
      const fates = stakes.map((left) => comesOf(scenario, next, left));
      found.push({ id: ofMistake(scene, answer), kind: 'mistake', scene, part, answer, label: answer === TIMEOUT ? null : label, next, fates });
    }
  }
  return found;
}

/** The id of the last checkpoint on the way to each scene. For all that comes of a wrong answer, that is the question. */
export function lastCheckpoints({ scenes }, checkpoints) {
  const last = new Map(checkpoints.map(({ id, scene }) => [scene, id]).reverse()); // the first of two in one scene
  const follow = (scene, id) => {
    if (!scenes[scene] || last.has(scene)) return;
    last.set(scene, id);
    for (const { next } of exitsOf(scenes[scene])) follow(next, id);
  };
  for (const { id, scene, kind } of checkpoints) {
    if (kind === 'question') for (const { next } of exitsOf(scenes[scene])) follow(next, id);
  }
  return last;
}

/**
 * Finds out how everything stands at each checkpoint. It plays the mission in
 * a game of its own, without sound or picture and with the right answers, a
 * little at a time. So a checkpoint is just what a player who got there has.
 */
export class Checkpoints {
  constructor(loaded) {
    this.loaded = loaded;
    this.list = checkpointsOf(loaded.scenario);
    this.mistakes = mistakesOf(loaded.scenario);
    this.last = lastCheckpoints(loaded.scenario, this.list);
    this.reached = new Map(); // snapshots by id
    this.disasters = new Map(); // and those of the mistakes that were asked for
    this.failed = null; // why it cannot get any further, if a scene is broken
    this.frames = 0; // since it reached the last one
  }

  /** Play on for about so many milliseconds, unless all of them are known. */
  work(milliseconds) {
    const until = performance.now() + milliseconds;
    try {
      while (!this.failed && this.reached.size < this.list.length && performance.now() < until) this.step();
    } catch (error) {
      this.failed = error;
    }
  }

  step() {
    this.play ??= this.begin();
    this.play();
    const { player } = this.game;
    if (player.phase === 'question') this.reach(ofQuestion(player.sceneId), player.checkpoint);
    if (++this.frames > LONGEST_RUN * FRAMES_PER_SECOND) throw stuck(this.game);
  }

  begin() {
    const { scenario, rooms, pick } = this.loaded;
    const onScene = (player) => this.reach(ofScene(player.sceneId), player.snapshot(0));
    this.game = new Game({ scenario, rooms, pick, onScene });
    const asked = this.list.filter(({ kind }) => kind === 'question');
    return playItself(this.game, asked.map(({ scene }) => scenario.scenes[scene].question.correct));
  }

  reach(id, snapshot) {
    if (this.reached.has(id) || !this.list.some((one) => one.id === id)) return;
    this.reached.set(id, snapshot);
    this.frames = 0;
  }

  /**
   * How everything stands at the checkpoint with this id, or as the disaster of
   * that mistake begins. Nothing while it is not known yet, and an error if the
   * game cannot get there.
   */
  at(id) {
    const mistake = this.mistakes.find((one) => one.id === id);
    const known = this.reached.get(mistake ? ofQuestion(mistake.scene) : id);
    if (!known && this.failed) throw this.failed;
    if (!known || !mistake) return known;
    if (!this.disasters.has(id)) this.disasters.set(id, this.after(mistake, known));
    return this.disasters.get(id);
  }

  /** Play from the last words before a question, give a wrong answer, and stop at the first picture of what it leads to. */
  after({ answer }, question) {
    const { scenario, rooms, pick } = this.loaded;
    let there = null;
    const game = new Game({ scenario, rooms, pick, onScene: (player) => (there ??= player.snapshot(0)) });
    there = null; // that was the beginning of the mission
    game.startFrom(question);
    autoplay(game, [answer], () => there);
    return { ...there, back: game.player.checkpoint };
  }

  /** The id of the checkpoint that a player has come from. */
  before({ sceneId, phase }) {
    const asked = ofQuestion(sceneId);
    const answering = phase === 'question' || phase === 'reply';
    return answering && this.list.some(({ id }) => id === asked) ? asked : this.last.get(sceneId);
  }
}
