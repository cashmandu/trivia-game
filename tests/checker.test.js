import test from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { watchMovement } from '../tools/check-movement.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario, scenarioNames } from '../tools/scenario-files.js';

/** Break a copy of the template and return what the checker says. */
async function errorsAfter(change) {
  const files = structuredClone(readScenario('_template'));
  change(files.scenario, files.rooms);
  return (await checkScenario('_template', files)).errors.join('\n');
}

for (const name of scenarioNames({ hidden: true })) {
  test(`${name} has no errors`, async () => {
    assert.deepEqual((await checkScenario(name, readScenario(name))).errors, []);
  });
}

const mistakes = {
  'an inside from the top down': [
    (_, rooms) => (Object.values(Object.values(rooms)[0].things)[0].inside = { outline: [[1, 0.5, -1, 1], [0, 0.5, -1, 1]] }),
    /needs the "outline" of its "inside" from the bottom up/,
  ],
  'an inside that lets in more light than there is': [
    (_, rooms) => (Object.values(Object.values(rooms)[0].things)[0].inside = { outline: [[0, 0.5, -1, 1], [1, 0.5, -1, 1]], letsIn: 2 }),
    /needs "letsIn" to be from 0/,
  ],
  'a flat picture that swings about its middle': [
    (_, rooms) => (Object.values(rooms)[0].things.keys = { size: [0.1, 0.1], at: [0, 1, 0], dangles: true }),
    /thing "keys" .* a flat picture that "hangs"/,
  ],
  'the inside of a purse nobody holds': [
    (_, rooms) => (Object.values(rooms)[0].things.purse = { size: [0.1, 0.1], at: [0, 1, 0], strip: { art: 'purse.png', inside: 'inside.png', frames: 2, size: [0.2, 0.1] } }),
    /thing "purse" .* needs to be an arm/,
  ],
  'an answer that leads nowhere': [
    ({ scenes }) => (scenes.gate.question.options[0].next = 'dragon'),
    /leads to "dragon", which does not exist/,
  ],
  'a sign with a letter the ornate font lacks': [
    (_, rooms) => (Object.values(rooms)[0].signs = [{ text: 'EXIT ©', font: 'ornate' }]),
    /no "©" in the sign "EXIT ©"/,
  ],
  'gears that go down': [(_, rooms) => Object.assign(Object.values(Object.values(rooms)[0].things)[0], { part: 'needle', gears: [20, 10] }), /has "gears", so it needs to be a "needle"/],
  'a dial on something that is no needle': [(_, rooms) => (Object.values(Object.values(rooms)[0].things)[0].fastest = 60), /has "fastest", so it needs to be a "needle"/],
  'a scene nothing leads to': [({ scenes }) => (scenes.lost = { beats: [], result: 'success' }), /"lost": nothing leads here/],
  'a correct answer that is not an option': [({ scenes }) => (scenes.gate.question.correct = 'Z'), /"correct" is "Z"/],
  'two options sharing one disaster': [
    ({ scenes }) => (scenes.gate.question.options[1].next = 'portcullis'),
    /sends two options to the same scene/,
  ],
  'a door gone through to nowhere': [({ scenes }) => (scenes.inside.beats[0] = { through: 'gate' }), /through: needs "to"/],
  'a door that is not there': [({ scenes }) => (scenes.inside.beats[0] = { through: 'barn door', to: 'courtyard' }), /there is no thing "barn door"/],
  'a door without a handle': [({ scenes }) => (scenes.inside.beats[0] = { through: 'gate', to: 'courtyard' }), /has no handle to take hold of/],
  'a thing like one that is not there': [(_, rooms) => (rooms.gatehouse.things.twin = { like: 'hall/knight', at: [0, 0], size: [1, 2] }), /"twin" in room "gatehouse" is like "hall\/knight", which there isn't/],
  'the face of nobody': [({ scenes }) => (scenes.portcullis.beats[1].at = "baker's face"), /"baker's face"/],
  'an unknown move': [({ scenes }) => (scenes.shield.beats[1].move = 'fling'), /no move "fling"/],
  'a misspelled setting': [({ scenes }) => (scenes.shield.beats[1].turnz = 2), /has no setting "turnz"/],
  'a move on a missing thing': [({ scenes }) => (scenes.shield.beats[1].thing = 'spoon'), /no thing "spoon"/],
  'a speaker nobody introduced': [({ scenes }) => (scenes.shield.beats[0].speaker = 'bob'), /"bob" speaks/],
  'a crate with the corners of a mirror': [
    (_, rooms) => (Object.values(rooms)[0].things.crate = { size: [1, 1], at: [0, 0], round: true }),
    /thing "crate" .* has "round", which only a mirror can have/,
  ],
  'a wheel on a car that is not there': [
    (_, rooms) => (Object.values(rooms)[0].things.wheel = { size: [1, 1], at: [0, 0], on: 'cart' }),
    /"wheel" in room "\w+" is on "cart", which is not in the room/,
  ],
  'two things on each other': [
    (_, rooms) =>
      Object.assign(Object.values(rooms)[0].things, {
        hen: { size: [1, 1], at: [0, 0], on: 'egg' },
        egg: { size: [1, 1], at: [0, 0], on: 'hen' },
      }),
    /"hen" in room "\w+" is on something that is on it/,
  ],
  'the light of a film in only one room': [
    (_, rooms) => ((rooms.gatehouse.cinematic = true), (rooms.cellar = structuredClone(rooms.gatehouse)), delete rooms.cellar.cinematic),
    /room "cellar" has no "cinematic", but room "gatehouse" does/,
  ],
  'a wall of stones without a size': [(_, rooms) => (rooms.gatehouse.walls[0].stones = { colors: ['#808080'] }), /"stones" that need a "size"/],
  'a thick wall with no front': [(_, rooms) => delete rooms.gatehouse.walls[0].facing, /needs "facing"/],
  'an action written as prose': [({ scenes }) => scenes.shield.beats.push({ action: 'A piano drops.' }), /does not understand/],
  'waiting for a letter that never arrives': [
    ({ scenes }) => scenes.gate.beats.splice(1, 1),
    /got stuck in "gate"/,
  ],
  'a missing punchline': [({ scenes }) => delete scenes.gate.explanation, /needs an "explanation"/],
  'a letter the font cannot draw': [({ scenes }) => (scenes.shield.beats[0].line = 'Catch ☃'), /no "☃"/],
  'a walk that is too fast': [({ scenes }) => (scenes.inside.beats[1].seconds = 0.5), /walk to "courtyard" takes 0.5 seconds, which is too fast/],
  'someone turning too fast': [({ scenes }) => scenes.inside.beats.push({ move: 'look', at: 'road', seconds: 0.3 }), /look at "road" takes 0.3 seconds/],
  'a hurry that is neither true nor false': [({ scenes }) => (scenes.inside.beats[1].hurry = 'yes'), /should be true or false/],
  'two moves turning the view at once': [
    ({ scenes }) => (scenes.inside.beats[1] = { together: [scenes.inside.beats[1], { move: 'look', at: 'road' }] }),
    /both move the view/,
  ],
  'a view that stops dead': [
    ({ scenes }) =>
      scenes.inside.beats.push({ together: [
        { move: 'slide', thing: 'knight', to: [60, 60], seconds: 2 },
        { move: 'look', at: 'knight', seconds: 1 },
      ] }),
    /(jerks the view|too fast)/,
  ],
  'a repeat without two sizes': [(_, rooms) => Object.assign(rooms.gatehouse.floors[0], { art: 'art/x.png', repeat: 2 }), /"repeat" to be/],
  'a desk look that does not exist': [
    ({ desk }) => (Object.values(desk.items)[0].looks = { exploded: 'art/x.png' }),
    /unknown look "exploded"/,
  ],
  'a side a box does not have': [
    (_, rooms) => Object.assign(rooms.gatehouse.things.knight, { shape: 'box', size: [1, 1, 1], sides: { inside: 'art/x.png' } }),
    /unknown side "inside"/,
  ],
  'a light with no reach': [(_, rooms) => (rooms.gatehouse.things.knight.light = {}), /needs a "reach"/],
  'a light aimed sideways': [
    (_, rooms) => (rooms.gatehouse.things.knight.light = { reach: 3, aim: 'sideways' }),
    /aims its light at "sideways".*or down, up, front/,
  ],
  'a light aimed at nothing': [
    (_, rooms) => (rooms.gatehouse.things.knight.light = { reach: 3, aim: 'moon' }),
    /aims its light at "moon"/,
  ],
  'sides on something flat': [(_, rooms) => (rooms.gatehouse.things.knight.sides = {}), /only a box can have/],
  'missing art in a beat': [
    ({ scenes }) => scenes.shield.beats.push({ move: 'cover', with: 'cracks', art: 'art/cracks.png' }),
    /cracks.png does not exist/,
  ],
  'a model with no shape to show': [(_, rooms) => Object.assign(rooms.gatehouse.things.knight, { shape: 'model', size: [1, 1, 1] }), /needs a "model" file/],
  'a missing model file': [
    (_, rooms) => Object.assign(rooms.gatehouse.things.knight, { shape: 'model', size: [1, 1, 1], model: 'models/x.json' }),
    /models\/x.json does not exist/,
  ],
  'someone turning with the camera without pictures for it': [(_, rooms) => (rooms.gatehouse.things.knight.facing = 'camera'), /needs "views" to turn with/],
  'a crisp thing that is no picture of someone': [(_, rooms) => Object.assign(rooms.gatehouse.things.knight, { shape: 'box', size: [1, 1, 1], crisp: true }), /only a card can be/],
  'a view with no way to face': [(_, rooms) => (rooms.gatehouse.things.knight.views = { side: 'art/x.png' }), /needs a "facing"/],
  'a gesture for a side that is not there': [
    (_, rooms) => Object.assign(rooms.gatehouse.things.knight, { idle: true, gestures: [{ view: 'side', steps: [['art/x.png', 1]] }] }),
    /gesture for the view "side"/,
  ],
  'a gesture with no steps': [
    (_, rooms) => Object.assign(rooms.gatehouse.things.knight, { idle: true, gestures: [{ view: 'front' }] }),
    /needs "steps"/,
  ],
  'a walk in the background': [
    ({ scenes }) => (scenes.inside.beats[1] = { background: [{ move: 'look', at: 'road' }], until: [{ pause: 1 }] }),
    /people in the "background" are cut off/,
  ],
  'a thing with one that is not there': [(_, rooms) => (rooms.gatehouse.things.knight.with = 'dragon'), /is there with "dragon", which is not in the room/],
  'a floor with a thing that is not there': [(_, rooms) => (rooms.gatehouse.floors[0].with = 'dragon'), /floor, ceiling, wall or puddle in room "gatehouse" is there with "dragon"/],
  'a chain of things that come and go': [
    (_, { gatehouse: { things } }) => ((things.squire = { ...things.knight, with: 'knight' }), (things.page = { ...things.knight, with: 'squire' })),
    /comes and goes with something itself; name that instead/,
  ],
  'light within half an area': [
    (_, rooms) => (rooms.gatehouse.things.knight.light = { reach: 5, within: [0, 1] }),
    /needs "within" to be \[west, south, east, north\]/,
  ],
  'a painting to light that is not there': [
    (_, rooms) => (rooms.gatehouse.things.knight.light = { reach: 5, aim: 'down', evenly: 'dragon' }),
    /lights "dragon" evenly, which is not in the room/,
  ],
  'an even light aimed at nothing': [(_, rooms) => (rooms.gatehouse.things.knight.light = { reach: 5, evenly: 'knight' }), /shines "evenly", so it needs an "aim"/],
  'an unknown view': [(_, rooms) => (rooms.gatehouse.things.knight.views = { top: 'art/x.png' }), /unknown view "top"/],
  'missing art on a wall': [(_, rooms) => (rooms.gatehouse.floors[0].art = 'art/stone.png'), /stone.png does not exist/],
  'missing art': [(_, rooms) => (rooms.gatehouse.things.knight.art = 'art/knight.png'), /knight.png does not exist/],
};

for (const [name, [change, expected]] of Object.entries(mistakes)) {
  test(`the checker catches ${name}`, async () => assert.match(await errorsAfter(change), expected));
}

test('the checker catches a desk picture of the wrong size', async () => {
  const file = fileURLToPath(new URL('../scenarios/_template/wrong-size.png', import.meta.url));
  const header = Buffer.alloc(24);
  header.writeUInt32BE(100, 16);
  header.writeUInt32BE(50, 20);
  writeFileSync(file, header);
  try {
    assert.match(await errorsAfter(({ desk }) => (desk.art = 'wrong-size.png')), /100 x 50 pixels a frame; it must be 480 x 270/);
  } finally {
    rmSync(file);
  }
});

test('the checker catches a pose of another height, but lets it be wider', async () => {
  const files = [[100, 50], [140, 50], [100, 60]].map(([width, height], i) => {
    const header = Buffer.alloc(24);
    header.writeUInt32BE(width, 16);
    header.writeUInt32BE(height, 20);
    const name = `pose-${i}.png`;
    writeFileSync(fileURLToPath(new URL(`../scenarios/_template/${name}`, import.meta.url)), header);
    return name;
  });
  const [usual, wide, tall] = files;
  const posing = (art) => (_, rooms) => Object.assign(rooms.gatehouse.things.knight, { art: usual, looks: { raise: art } });
  try {
    assert.match(await errorsAfter(posing(tall)), /pose-2.png is 100 x 60 pixels a frame but pose-0.png is 100 x 50; they must be as tall/);
    assert.doesNotMatch(await errorsAfter(posing(wide)), /pose-1/);
  } finally {
    for (const name of files) rmSync(fileURLToPath(new URL(`../scenarios/_template/${name}`, import.meta.url)));
  }
});

test('somebody\'s face is a place to look at', async () => {
  assert.equal(await errorsAfter(({ scenes }) => (scenes.portcullis.beats[1].at = "knight's face")), '');
});

test('a view that is not a number any more is found, and the move that did it is named', () => {
  const problems = [];
  const watch = watchMovement((text) => problems.push(text));
  const camera = { yaw: 0, pitch: 0, lean: 0, eye: [0, 1.6, 0] };
  const game = { stage: { time: 0, camera, room: {} }, player: { sceneId: 'gate' } };
  watch.starts(game, { beat: { move: 'look', at: 'road' }, seconds: 1, usual: 1 });
  watch.frame(game);
  assert.deepEqual(problems, []);
  camera.yaw = NaN;
  watch.frame(game);
  assert.match(problems.join(), /scene "gate": the view is not a number.*the look at "road"/);
});

test('a hand that would crawl to something far away is found', () => {
  const problems = [];
  const watch = watchMovement((text) => problems.push(text));
  const game = { stage: { time: 0, camera: {}, room: {} }, player: { sceneId: 'gate' } };
  const reach = (seconds, more) => watch.starts(game, { beat: { move: 'reach', thing: 'right arm', ...more }, seconds, usual: seconds });
  reach(0.8);
  reach(32, { seconds: 32 }); // as asked for
  assert.deepEqual(problems, []);
  reach(32);
  assert.match(problems.join(), /the reach of "right arm" would take 32.0 seconds/);
});
