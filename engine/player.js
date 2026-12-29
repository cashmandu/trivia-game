// Plays a scenario: runs each scene's beats, asks its question, follows the
// answer and handles endings. It knows nothing about any particular story.

import { hasLine, sequence, startBeat } from './beats.js';
import { Hearts } from './hearts.js';
import { Pools } from './pools.js';
import { questionTypes, typeOf } from '../interface/question-types/index.js';

const SECONDS_OF_BLACK = 1.2;

export class Player {
  /**
   * Optional, for tools that want to listen: onAnswer(question, answer),
   * onMove({ beat, seconds, usual }) as each move starts, and onScene(player)
   * when a scene is set up and nothing has happened in it yet. pick(name,
   * entries) chooses from a pool instead of chance, by returning an index.
   */
  constructor({ scenario, stage, desk, sound, onAnswer = () => {}, onMove = () => {}, onScene = () => {}, pick }) {
    this.scenario = scenario;
    this.stage = stage;
    this.desk = desk;
    this.sound = sound;
    this.onAnswer = onAnswer;
    this.onMove = onMove;
    this.onScene = onScene;
    this.pools = new Pools(scenario.pools, pick);
    this.hearts = new Hearts(scenario.hearts);
    this.start();
  }

  /** Begin again from the briefing with a clean room and desk. */
  start() {
    this.stage.reset();
    this.desk.reset();
    this.pools.reset();
    this.hearts.reset();
    this.clear();
    this.checkpoint = null;
    this.chapter = null; // the last scene with a "chapter": its name, and how everything stood as it began
    this.goTo(this.scenario.start);
  }

  /**
   * Go back to the last words before the latest question, or to any other
   * snapshot() of this scenario. One can say where to go "back" to after an
   * ending, if that is not the snapshot itself.
   */
  startFromCheckpoint(checkpoint = this.checkpoint) {
    const { sceneId, beat, stage, desk, picked, hearts, chapter, loops } = checkpoint;
    this.checkpoint = checkpoint.back ?? checkpoint;
    this.clear();
    this.stage.restore(stage);
    this.desk.restore(desk);
    this.pools.restore(picked);
    this.hearts.restore(hearts);
    this.chapter = chapter;
    for (const name of loops ?? []) this.sound.loop(name);
    this.loops = new Set(loops);
    this.playBeats(sceneId, beat);
    // As it goes on by itself, so that nobody can tell:
    this.play(0);
    this.stage.settle();
  }

  /** Go back to the beginning of the chapter with all hearts, or without chapters to the last question. */
  tryAgain() {
    const { chapter, hearts } = this;
    if (!hearts.count || !chapter) return this.startFromCheckpoint();
    hearts.reset();
    this.startFromCheckpoint({ ...chapter.start, hearts: hearts.snapshot(), chapter });
  }

  clear() {
    this.sound.stopAll();
    this.loops = new Set(); // recordings that go on and on, such as an engine
    this.show = { subtitle: null, behind: null, card: null };
    this.question = null;
    this.timeLeft = null;
    this.ending = null;
    this.lastWords = null; // where a checkpoint would go if a question came next
    this.spared = null; // the scene to go on in, once a "spared" beat has said so
  }

  /** Everything needed to carry on from a beat of the current scene. */
  snapshot(beat) {
    const { sceneId, stage, desk, pools, hearts, chapter, loops } = this;
    return { sceneId, beat, stage: stage.snapshot(), desk: desk.snapshot(), picked: pools.snapshot(), hearts: hearts.snapshot(), chapter, loops: [...loops] };
  }

  get world() {
    const { stage, desk, sound, loops, show, onMove, pools, hearts } = this;
    const leaveFor = (sceneId) => (this.spared = sceneId);
    return { stage, desk, sound, loops, show, onMove, hearts, leaveFor, people: this.scenario.people, fill: (words) => pools.fill(words) };
  }

  goTo(sceneId) {
    const scene = this.scenario.scenes[sceneId];
    if (!scene) throw new Error(`There is no scene called "${sceneId}"`);
    if (scene.room) this.stage.enter(scene.room);
    if (scene.spot) this.stage.standAt(scene.spot);
    this.playBeats(sceneId);
    if (scene.chapter) this.chapter = { name: scene.chapter, start: this.snapshot(0) };
    this.onScene(this);
  }

  playBeats(sceneId, from = 0) {
    this.sceneId = sceneId;
    this.scene = this.scenario.scenes[sceneId];
    const beats = this.scene.beats ?? [];
    this.phase = 'beats';
    this.step = sequence(beats, this.world, {
      from,
      onBeat: (index) => {
        if (hasLine(beats[index])) this.lastWords = this.snapshot(index);
      },
    });
  }

  /** Go on with the beats of this scene, or of the one that a "spared" beat leads to. Returns true when they are over. */
  play(seconds) {
    const over = this.step(seconds);
    if (!this.spared) return over;
    const sceneId = this.spared;
    this.spared = null;
    this.goTo(sceneId);
    return this.play(0);
  }

  /** Move the story on by a slice of time. Called once per drawn frame. */
  update(seconds) {
    if (this.phase === 'question') return this.updateQuestion(seconds);
    if (this.phase === 'ending') return;
    this.stage.update(seconds);
    if (!this.play(seconds)) return;

    if (this.phase === 'reply') this.moveOn(this.destination);
    else if (this.phase === 'black') this.phase = 'ending';
    else if (this.scene.question) this.ask(this.scene.question);
    else if (this.scene.result) this.end(this.scene.result);
    else this.moveOn(this.scene.next);
  }

  /** Go to a scene, with what it sets up at once already there in its first picture. */
  moveOn(sceneId) {
    this.goTo(sceneId);
    this.play(0);
  }

  ask(question) {
    // With nothing said since the last question, go back to the question itself.
    this.checkpoint = this.lastWords ?? this.snapshot(this.scene.beats?.length ?? 0);
    this.lastWords = null;
    this.hearts.ask();
    this.phase = 'question';
    this.question = this.pools.fill(question);
    this.timeLeft = question.timer ? question.timer.seconds : null;
    this.waiting = null;
  }

  updateQuestion(seconds) {
    const { timer } = this.question;
    if (!timer) return; // untimed questions freeze the room
    this.stage.update(seconds);
    if (timer.waiting?.length) {
      this.waiting ??= sequence(timer.waiting, this.world);
      if (this.waiting(seconds)) this.waiting = null; // loop
    }
    this.timeLeft = Math.max(0, this.timeLeft - seconds);
    if (this.timeLeft < 1e-6) {
      this.question = null;
      this.goTo(timer.next);
    }
  }

  /** The player committed. Only the first answer counts. */
  answer(answer) {
    if (this.phase !== 'question') return;
    const { question } = this;
    const outcome = questionTypes[typeOf(question)].resolve(question, answer);
    if (!outcome) return;
    this.onAnswer(question, answer);
    this.question = null;
    this.destination = outcome.next;
    this.phase = 'reply';
    // Right or wrong, the reply is delivered exactly the same way.
    this.step = startBeat({ speaker: this.scenario.player, line: outcome.reply, voice: outcome.voice }, this.world);
  }

  end(result) {
    const { question, explanation } = this.scenario.scenes[this.scene.explainFrom] ?? {};
    const asked = this.pools.fill(question);
    this.ending = {
      result,
      canRetry: result === 'failure' && this.checkpoint !== null,
      chapter: this.hearts.count && this.chapter ? this.chapter.name : null, // where trying again goes back to
      lines: this.pools.fill(this.scene.report ?? []),
      ...(asked && {
        prompt: asked.prompt,
        correct: questionTypes[typeOf(asked)].correctAnswer(asked),
        explanation: this.pools.fill(explanation),
      }),
    };
    this.show.subtitle = null;
    this.show.behind = null;
    this.sound.stopAll();
    this.phase = 'black';
    this.step = startBeat({ pause: SECONDS_OF_BLACK }, this.world);
  }
}
