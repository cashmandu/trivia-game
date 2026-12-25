// The checkpoints of a mission: the places it can be started from. They are
// worked out from its scenes, so nobody keeps a list. Whoever adds, moves or
// renames a scene changes them too.

import { hasLine } from './beats.js';
import { Game } from './game.js';
import { LONGEST_RUN, exits, playItself, stuck } from './autoplay.js';
import { FRAMES_PER_SECOND } from './config.js';

const ofScene = (id) => `scene ${id}`;
const ofQuestion = (id) => `question ${id}`;

/** Where a scene leads. A question with a mistake in it leads nowhere. */
function waysOutOf(scene) {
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
    id = waysOutOf(scenes[id]).find(({ answer }) => answer === question?.correct)?.next;
  }
  return found;
}

/** The id of the last checkpoint on the way to each scene. For all that comes of a wrong answer, that is the question. */
export function lastCheckpoints({ scenes }, checkpoints) {
  const last = new Map(checkpoints.map(({ id, scene }) => [scene, id]).reverse()); // the first of two in one scene
  const follow = (scene, id) => {
    if (!scenes[scene] || last.has(scene)) return;
    last.set(scene, id);
    for (const { next } of waysOutOf(scenes[scene])) follow(next, id);
  };
  for (const { id, scene, kind } of checkpoints) {
    if (kind === 'question') for (const { next } of waysOutOf(scenes[scene])) follow(next, id);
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
    this.last = lastCheckpoints(loaded.scenario, this.list);
    this.reached = new Map(); // snapshots by id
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

  /** The id of the checkpoint that a player has come from. */
  before({ sceneId, phase }) {
    const asked = ofQuestion(sceneId);
    const answering = phase === 'question' || phase === 'reply';
    return answering && this.list.some(({ id }) => id === asked) ? asked : this.last.get(sceneId);
  }
}
