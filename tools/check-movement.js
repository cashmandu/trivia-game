// Watches a scenario being played and says where a movement breaks the rules in
// moves/README.md: too fast, jerky, or two at once pulling the same thing about.
// It also says when a sum went wrong and there is no telling where the view is:
// drawing such a picture takes half a minute, and the game stands still.

import { turnBetween } from '../engine/camera.js';
import { FRAMES_PER_SECOND } from '../engine/config.js';
import { FASTEST_TURN, SHARPEST_CHANGE } from '../moves/pace.js';

const KNOCKED = ['tumble', 'keel']; // these may be as sudden as they like
const TURNS_VIEW = ['walk', 'look', 'duck', 'rise', ...KNOCKED];
const TRAVELS = ['slide', 'charge', 'circle', 'drive', 'drop', 'fall', 'flutter', 'launch', 'push', 'ricochet', 'roll', 'swallow', 'throw', 'tilt'];
const WEIGHT = ['drop', 'topple']; // the usual time is what a real one takes, and a shorter one is no mistake
const LEEWAY = 0.1; // seconds quicker than usual that nobody notices
const AN_ARM_AWAY = 3; // seconds, more than a hand ever needs: whatever takes longer is out of reach

/** Things only a person or an animal has; crates and curtains may glide at any speed. */
const isSomeone = ({ looks, views, idle }) => Boolean(looks.walk || looks.cross || looks.leave || views || idle);

export function watchMovement(problem) {
  const busy = new Map(); // what is being moved, and by which move until when
  let before = null; // where the view pointed a frame ago, and how fast it was turning
  let lost = false; // nobody can say where the view is; it is said once, since all that follows comes from that

  /** A move begins. Its usual time is known for moves people make. */
  function starts(game, { beat, seconds, usual }) {
    if (!game) return; // the very first beats, before there is anything to see
    const { stage, player } = game;
    const say = (text) => problem(`scene "${player.sceneId}": ${text}`);
    const what = describe(beat);

    const moved = TURNS_VIEW.includes(beat.move) || (beat.move === 'push' && !beat.by) ? 'the view' : TRAVELS.includes(beat.move) ? `"${beat.thing}"` : null;
    if (moved) {
      const other = busy.get(moved);
      if (other && other.scene === player.sceneId && other.until > stage.time + 0.01) {
        say(`${other.what} is not finished when ${what} starts, and both move ${moved}; play one after the other`);
      }
      busy.set(moved, { what, beat, scene: player.sceneId, until: stage.time + seconds });
    }

    if (beat.move === 'reach' && !beat.seconds && seconds > AN_ARM_AWAY) say(`${what} would take ${seconds.toFixed(1)} seconds, because the hand is that far from where it goes; stand closer first, or bring it "away" before they go on`);
    if (seconds === 0 || usual === undefined || seconds >= usual - LEEWAY) return;
    if (beat.move === 'slide' && !isSomeone(stage.thing(beat.thing))) return;
    if (WEIGHT.includes(beat.move)) return;
    if (moved === 'the view') busy.get(moved).told = true;
    const advice = beat.hurry ? 'even in a hurry' : 'or add "hurry": true if they really would';
    say(`${what} takes ${seconds} seconds, which is too fast; leave out "seconds" for the usual ${usual.toFixed(1)}, ${advice}`);
  }

  /** Once a frame: does the view whip round or jerk, whatever the reason? */
  function frame({ stage, player }) {
    const { yaw, pitch, lean, body = yaw, eye } = stage.camera;
    const turning = busy.get('the view');
    if (lost) return;
    lost = ![yaw, pitch, lean, body, ...eye].every(Number.isFinite);
    if (lost) {
      problem(`scene "${player.sceneId}": the view is not a number any more, so the game stands still${turning ? `. The last move that turned it is ${turning.what}` : ''}`);
      return;
    }
    const now = { yaw, pitch, time: stage.time, scene: player.sceneId, speed: 0 };
    // A new scene may put them somewhere else at once, which is a cut and not a movement.
    const passed = before?.scene === player.sceneId ? stage.time - before.time : 0;
    if (passed > 0) now.speed = Math.hypot(turnBetween(0, yaw - before.yaw, 1), pitch - before.pitch) / passed;
    // One frame longer than the move, to see it stop.
    const inMove = turning?.scene === player.sceneId && stage.time <= turning.until + 2 / FRAMES_PER_SECOND;
    if (passed > 0 && inMove && !turning.told && !KNOCKED.includes(turning.beat.move)) {
      const { hurry } = turning.beat;
      const tooFast = now.speed > FASTEST_TURN * (hurry ? 2 : 1);
      const jerks = Math.abs(now.speed - before.speed) > SHARPEST_CHANGE * (hurry ? 4 : 1);
      if (tooFast || jerks) problem(`scene "${player.sceneId}": ${turning.what} ${tooFast ? 'turns the view too fast at one point' : 'jerks the view'}; look at something further away or that moves less, or walk a gentler bend`);
    }
    before = now;
  }

  return { starts, frame };
}

function describe({ move, thing, to, at }) {
  const place = to ?? at;
  const where = place === undefined ? '' : ` ${move === 'look' ? 'at' : 'to'} ${Array.isArray(place) ? `[${place.join(', ')}]` : `"${place}"`}`;
  return `the ${move}${thing ? ` of "${thing}"` : ''}${where}`;
}
