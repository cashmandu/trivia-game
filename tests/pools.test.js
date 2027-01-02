import test from 'node:test';
import assert from 'node:assert/strict';
import { soundNames } from '../engine/assets.js';
import { autoplay } from '../engine/autoplay.js';
import { missingLetters } from '../engine/font.js';
import { Game } from '../engine/game.js';
import { Player } from '../engine/player.js';
import { everyFilling } from '../engine/pools.js';
import { silence } from '../engine/sound.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario } from '../tools/scenario-files.js';

const atQuestion = ({ player }) => player.phase === 'question';
const atEnding = ({ player }) => player.phase === 'ending';

const greeting = [
  { language: 'Welsh', text: 'Noswaith dda. Beth yw eich enw chi?', voice: 'audio/welsh.mp3' },
  { language: 'Basque', text: 'Gabon. Nola duzu izena?' },
  { language: 'Icelandic', text: 'Gott kvöld. Hvað heitir þú?', voice: 'audio/icelandic.mp3' },
];
const door = [{ colour: 'red' }, { colour: 'green' }];

/** Two people at a door: one names it, then the other greets in some language. */
function files() {
  const say = (line, voice) => ({ speaker: 'pip', line, voice });
  const failure = { beats: [{ move: 'cover', with: 'dark' }], result: 'failure', explainFrom: 'one' };
  const scenes = {
    one: {
      room: 'room',
      spot: 'here',
      beats: [say('The {door.colour} door.'), { text: ['{door.colour}'] }, say('{greeting.text}', '{greeting.voice}')],
      question: {
        prompt: 'What does “{greeting.text}” mean?',
        correct: 'A',
        options: [
          { id: 'A', label: 'It is {greeting.language}', reply: 'In {greeting.language}.', voice: '{greeting.voice}', next: 'good' },
          { id: 'B', label: 'No idea', reply: 'No.', next: 'bad' },
        ],
      },
      explanation: 'That was {greeting.language}, at the {door.colour} door.',
    },
    good: { result: 'success', report: ['He spoke {greeting.language}.'] },
    bad: failure,
  };
  const scenario = {
    title: 'T', player: 'pip', onFeed: 'pip', people: { pip: { name: 'Pip', color: '#ffffff' } }, start: 'one', scenes,
    pools: structuredClone({ greeting, door }),
  };
  return { scenario, rooms: { room: { spots: { here: { at: [0, 0] } }, things: { cart: { size: [1, 1], at: [0, 5] } } } } };
}

/** What a run says and shows until it ends. */
function play(game, answer) {
  const lines = [];
  const note = ({ player }) => {
    const line = player.show.subtitle?.line ?? player.show.card?.lines.join();
    if (line && line !== lines.at(-1)) lines.push(line);
  };
  autoplay(game, [], atQuestion, note);
  const { question } = game.player;
  autoplay(game, [answer], atEnding, note);
  return { lines, question, ending: game.player.ending };
}

test('everything in a run uses the entry that was picked', () => {
  const heard = [];
  const sound = { ...silence, play: (name) => heard.push(name) };
  const pick = (name) => (name === 'greeting' ? 2 : 1);
  const { lines, question, ending } = play(new Game({ ...files(), sound, pick }), 'A');
  assert.deepEqual(lines, ['The green door.', 'green', greeting[2].text, 'In Icelandic.']);
  assert.equal(question.prompt, `What does “${greeting[2].text}” mean?`);
  assert.equal(question.options[0].label, 'It is Icelandic');
  assert.deepEqual(heard, ['audio/icelandic.mp3', 'audio/icelandic.mp3']);
  assert.deepEqual(ending.lines, ['He spoke Icelandic.']);
});

test('the ending explains with the entry the player was asked about', () => {
  const { ending } = play(new Game({ ...files(), pick: () => 0 }), 'B');
  assert.equal(ending.prompt, `What does “${greeting[0].text}” mean?`);
  assert.equal(ending.correct, 'It is Welsh');
  assert.equal(ending.explanation, 'That was Welsh, at the red door.');
});

test('a phrase without a voice is only shown', () => {
  const heard = [];
  const game = new Game({ ...files(), sound: { ...silence, play: (name) => heard.push(name) }, pick: () => 1 });
  assert.ok(play(game, 'A').lines.includes(greeting[1].text));
  assert.deepEqual(heard, []);
});

test('an outside pick is asked once a run, by name and with the entries', () => {
  const asked = [];
  const game = new Game({ ...files(), pick: (name, entries) => asked.push([name, entries.length]) && 0 });
  play(game, 'B');
  assert.deepEqual(asked, [['door', 2], ['greeting', 3]]);
  game.key('2'); // restart from the beginning
  play(game, 'B');
  assert.equal(asked.length, 4);
});

test('a pick that is not in the pool says so', () => {
  assert.throws(() => autoplay(new Game({ ...files(), pick: () => 7 }), [], atQuestion), /number 7 from the pool "door"/);
});

test('by chance the same entry never comes twice in a row, and every one comes round', () => {
  const game = new Game(files());
  const seen = { greeting: [], door: [] };
  for (let i = 0; i < 60; i++) {
    for (const [name, list] of Object.entries(seen)) list.push(game.player.pools.entry(name));
    game.player.start();
  }
  for (const [name, list] of Object.entries(seen)) {
    assert.ok(list.every((entry, i) => entry !== list[i - 1]), name);
    assert.equal(new Set(list).size, files().scenario.pools[name].length, name);
  }
});

test('a pool with one entry always gives that one', () => {
  const { scenario, rooms } = files();
  scenario.pools.door.length = 1;
  const game = new Game({ scenario, rooms });
  for (let i = 0; i < 3; i++) {
    assert.equal(play(game, 'B').lines[0], 'The red door.');
    game.key('2');
  }
});

test('back at a checkpoint, what was picked before it stays and the rest is picked again', () => {
  const game = new Game(files());
  let before = play(game, 'B');
  const [doorLine] = before.lines;
  for (let i = 0; i < 5; i++) {
    game.key('1'); // restart from the checkpoint
    const retry = play(game, 'B');
    assert.equal(retry.lines.length, 2, 'only the greeting and the reply are heard again');
    assert.notEqual(retry.lines[0], before.lines.at(-2));
    assert.ok(retry.question.prompt.includes(retry.lines[0]));
    assert.equal(retry.ending.prompt, retry.question.prompt);
    assert.ok(doorLine.includes(retry.ending.explanation.match(/(\w+) door/)[1]), 'the same door');
    before = retry;
  }
});

test('the voice of every entry is loaded, and nothing else', () => {
  const { scenario } = files();
  scenario.scenes.bad.beats.unshift({ speaker: 'pip', line: 'Red.', voice: 'audio/{door.colour}.mp3' });
  assert.deepEqual(soundNames(scenario).sort(), ['audio/green.mp3', 'audio/icelandic.mp3', 'audio/red.mp3', 'audio/welsh.mp3']);
});

test('words can be had with every entry filled in', () => {
  const pools = files().scenario.pools;
  assert.deepEqual(everyFilling({ line: '{door.colour}!' }, pools), [{ line: 'red!' }, { line: 'green!' }]);
  assert.equal(everyFilling('{door.colour} {greeting.language}', pools).length, 6);
  assert.deepEqual(everyFilling('Nothing to fill in.', pools), ['Nothing to fill in.']);
});

test('the lettering can write many languages', () => {
  const phrases = ['Hvað heitir þú? Ðað er Þór’s', "X'jismek?", 'Tere õhtust', 'smørrebrød, æble, straße, Łódź, đak, ħamsa', 'āēīōū šžč ĀĒĪŌŪ ŠŽČ'];
  assert.deepEqual(phrases.flatMap(missingLetters), []);
});

/** What the checker says about these files after a change. No voices, as there are no recordings. */
async function checked(change = () => {}) {
  const { scenario, rooms } = files();
  for (const entry of scenario.pools.greeting) delete entry.voice;
  change(scenario);
  const { errors, todo } = await checkScenario('_template', { scenario, rooms });
  return { errors: errors.join('\n'), todo: todo.join('\n') };
}

test('the checker plays a scenario with pools, and counts the phrases with no voice', async () => {
  const { errors, todo } = await checked();
  assert.equal(errors, '');
  assert.match(todo, /3 phrases in the pool "greeting" have no voice yet/);
  assert.doesNotMatch(todo, /"door"/);
});

test('the checker plays every entry, without playing every route again for each', async (t) => {
  const played = [];
  const { start } = Player.prototype;
  t.mock.method(Player.prototype, 'start', function () {
    played.push(this);
    return start.call(this);
  });
  await checked();
  const picked = (name) => played.map(({ pools }) => pools.picked.get(name));
  assert.deepEqual(picked('greeting'), [0, 0, 1, 2, 0]);
  assert.deepEqual(picked('door'), [0, 0, 0, 0, 1]);
});

const mistakes = {
  'an unknown pool': [({ scenes }) => (scenes.bad.beats[0] = { speaker: 'pip', line: '{greetin.text}' }), /scene "bad": there is no pool "greetin" for \{greetin.text\}; the pools are greeting, door/],
  'a pool when there are none': [(scenario) => delete scenario.pools, /there is no pool "door" for \{door.colour\}$/m],
  'an unknown key': [({ scenes }) => (scenes.good.report = ['{greeting.langauge}']), /scene "good": the pool "greeting" has no "langauge" for \{greeting.langauge\}; it has language, text/],
  'a key that some entries lack': [({ pools }) => delete pools.greeting[1].language, /needs "language" in every entry of the pool "greeting"; it is missing in 2/],
  'braces without a key': [({ scenes }) => (scenes.good.report = ['{greeting}']), /\{greeting\} should name a pool and what to take from it/],
  'an empty pool': [({ pools }) => (pools.door = []), /the pool "door" has no entries/],
  'an entry that is only a text': [({ pools }) => (pools.door[1] = 'green'), /entry 2 in the pool "door" should look like/],
  'an entry with nothing in it': [({ pools }) => (pools.door[1].colour = ''), /entry 2 in the pool "door" needs "colour" to be words/],
  'an entry with a letter the font lacks': [({ pools }) => (pools.greeting[1].text = 'Hi ☃'), /no "☃" in "Hi ☃", entry 2 in the pool "greeting"/],
  'a recording that does not exist': [({ pools }) => (pools.greeting[1].voice = 'audio/x.mp3'), /no sound "audio\/x.mp3"/],
  'a label that is too long with one of the entries': [
    ({ pools }) => (pools.greeting[1].language = 'the language of a very small village far away in the mountains, where nobody has ever been to a gala or seen a concierge'),
    /option A is too long for its button: "It is the language/,
  ],
  'a pool used outside the scenes': [(scenario) => (scenario.title = '{door.colour}'), /only the words in scenes can use a pool/],
};
for (const [name, [change, expected]] of Object.entries(mistakes)) {
  test(`the checker catches ${name}`, async () => assert.match((await checked(change)).errors, expected));
}
