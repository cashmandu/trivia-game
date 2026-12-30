import test from 'node:test';
import assert from 'node:assert/strict';
import { FINE, dazzled } from '../engine/lifelike.js';
import { Stage } from '../engine/stage.js';
import { moves, withDefaults } from '../moves/index.js';

const CAR = { shape: 'model', model: 'car', size: [2, 1.8, 4.8], at: [0, 0], facing: 'north', springs: true };
const stageWith = ({ things = {}, ...room } = {}) => {
  const stage = new Stage({ room: { lifelike: true, sky: '#808080', ambient: '#808080', spots: { here: { at: [0, 0], look: [0, 1.6, 30] } }, things, ...room } });
  stage.enter('room');
  stage.standAt('here');
  return stage;
};
/** Play a beat, or nothing, and then some more seconds, and note what their body adds in every picture. */
function play(stage, beat, after = 0, scene = stage) {
  let [step, seconds] = [() => {}, 0];
  if (beat) {
    const settings = withDefaults(moves[beat.move], beat);
    settings.seconds ??= moves[beat.move].pace(stage, settings);
    [step, seconds] = [moves[beat.move].start(stage, settings), settings.seconds];
  }
  const felt = [];
  for (let i = 0; i <= Math.ceil((seconds + after) * 12); i++) {
    if (i / 12 <= seconds + 1 / 12) step(seconds ? Math.min(1, i / 12 / seconds) : 1);
    scene.settle();
    felt.push(structuredClone(stage.camera.felt));
    scene.update(1 / 12);
  }
  return felt;
}
const least = (felt, of) => Math.min(...felt.map(of));
const most = (felt, of) => Math.max(...felt.map(of));

test('a room that is not lifelike adds nothing', () => {
  const stage = stageWith({ lifelike: false });
  assert.ok(play(stage, { move: 'walk', to: [0, 9] }, 1).every((felt) => felt === null));
  stage.startle([0, 1, 9], 1);
  stage.hitGround();
  stage.settle();
  assert.deepEqual([stage.camera.view(320, 180).eye[1].toFixed(6), stage.camera.felt], ['1.600000', null]);
});

test('the view sinks and nods as they stop, and is quite still after that', () => {
  const felt = play(stageWith(), { move: 'walk', to: [0, 9] }, 2);
  assert.ok(least(felt, ({ at }) => at[1]) < -0.01, 'down');
  assert.ok(least(felt, ({ at }) => at[1]) > -0.06, 'but not far');
  assert.ok(least(felt, ({ pitch }) => pitch) < -0.5, 'and forward');
  assert.deepEqual([felt.at(-1).at, felt.at(-1).lean, felt.at(-1).pitch], [[0, 0, 0], 0, 0]);
});

test('in a car they lean into the bends, and nothing bounces: not the road, not the brakes and not their breath', () => {
  const drive = (way) => {
    const stage = stageWith({ things: { car: { ...CAR } } });
    stage.carry('camera', 'car');
    return play(stage, { move: 'drive', thing: 'car', ...way }, 2);
  };
  for (const { at, pitch, lean, shift } of drive({ to: [0, 60] })) assert.ok([...at, pitch, lean, shift].every((value) => Math.abs(value) < 1e-9));
  const right = drive({ to: [30, 40], via: [[0, 25]] });
  assert.ok(most(right, ({ lean }) => lean) > 0.3 && most(right, ({ lean }) => lean) < 4);
  const leans = right.map(({ lean }) => lean);
  assert.ok(Math.min(...leans.slice(leans.indexOf(Math.max(...leans)))) >= 0, 'over and back, without swinging past');
  assert.ok(right.every(({ at, pitch }) => at[1] === 0 && pitch === 0), 'and never up or down');
});

test('a bang nearby is a short jolt, one far away is none, and twenty at once are one', () => {
  const after = (bang) => {
    const stage = stageWith();
    play(stage);
    bang(stage);
    return play(stage, null, 1);
  };
  const shaken = (felt) => most(felt, ({ shaken: [up, aside] }) => Math.hypot(up, aside));
  const near = after((stage) => stage.startle([1, 1.6, 0], 1));
  assert.ok(shaken(near) > 0.5 && shaken(near) < 3);
  assert.deepEqual(near.at(-1).shaken, [0, 0]);
  assert.equal(shaken(after((stage) => stage.startle([20, 1.6, 0], 1))), 0);
  const many = after((stage) => Array.from({ length: 20 }, () => stage.startle([1, 1.6, 0], 1)));
  assert.equal(shaken(many).toFixed(3), shaken(near).toFixed(3));
  assert.equal(shaken(after((stage) => stage.startle([1, 1.6, 0], 1, { jolts: 0 }))), 0, 'and what is light gives none');
});

test('a calm breath only moves the picture a little, and they are out of breath once they ran', () => {
  const stage = stageWith();
  const calm = play(stage, null, 8);
  assert.ok(most(calm, ({ shift }) => shift) > 0.05 && most(calm, ({ shift }) => Math.abs(shift)) <= FINE);
  assert.ok(calm.every(({ pitch, at }) => pitch === 0 && at[1] === 0), 'so nothing has to be drawn again');
  const ran = play(stage, { move: 'walk', to: [0, 25], hurry: true }, 3);
  assert.ok(ran.at(-1).effort > 0.3);
  assert.ok(most(ran.slice(-24), ({ pitch }) => Math.abs(pitch)) > 0.05);
  assert.equal(play(stage, null, 45).at(-1).effort, 0, 'and calm again after a while');
});

test('they hold their breath on the ground, until they get up', () => {
  const stage = stageWith();
  const down = play(stage, { move: 'tumble' }, 4);
  assert.equal(down.at(-1).shift, 0);
  const up = play(stage, { move: 'rise' }, 4);
  assert.ok(most(up, ({ shift }) => shift) > 0.05);
});

test('coming out of the dark into the light is dazzling for a moment', () => {
  const sun = { size: [0.1, 0.1], at: [0, 2, 36], light: { color: '#ffffff', reach: 25 } };
  const stage = stageWith({ things: { sun }, ambient: '#202020', sky: '#000000', ceilings: [{ area: [-20, -20, 20, 60], height: 4, color: '#ffffff' }] });
  play(stage, null, 2);
  const felt = play(stage, { move: 'walk', to: [0, 36], seconds: 4 }, 0);
  assert.ok(most(felt, ({ glare }) => glare) > 1.2, `${most(felt, ({ glare }) => glare)}`);
  assert.ok(play(stage, null, 8).at(-1).glare === 1, 'and then the eyes are used to it');
});

test('a glare is brighter, and leaves black black and white white', () => {
  const picture = { pixels: Uint32Array.from([0xff000000, 0xffffffff, 0xff406080]) };
  dazzled(picture, 1.8);
  assert.deepEqual([...picture.pixels.slice(0, 2)], [0xff000000, 0xffffffff]);
  assert.ok((picture.pixels[2] & 255) > 0x80);
});

test('what they feel is plain data, and a cut leaves only their breath and their eyes', () => {
  const stage = stageWith();
  play(stage, { move: 'walk', to: [0, 25], hurry: true });
  const { felt } = stage.camera;
  assert.deepEqual(structuredClone(felt), felt);
  stage.standAt('here');
  assert.deepEqual([stage.camera.felt.at, stage.camera.felt.lean, stage.camera.felt.effort > 0], [[0, 0, 0], 0, true]);
});

test('an airbag knocks their head back as it opens, and a balloon does not', () => {
  const blown = (settings) => play(stageWith({ things: { bag: { shape: 'box', size: [0.6, 0.6, 0.4], at: [0, 1.2, 0.6] } } }), { move: 'swell', thing: 'bag', from: 0.1, times: 1.1, seconds: 0.2, ...settings }, 1);
  const shaken = (felt) => most(felt, ({ shaken: [up, aside] }) => Math.hypot(up, aside));
  assert.ok(shaken(blown({ hits: true })) > 0.5);
  assert.equal(shaken(blown({})), 0);
});
