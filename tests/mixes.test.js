import test from 'node:test';
import assert from 'node:assert/strict';
import { artPaths, modelPaths } from '../engine/assets.js';
import { autoplay } from '../engine/autoplay.js';
import { finished } from '../engine/finish.js';
import { Game } from '../engine/game.js';
import { asDealt, deal, dealAgain, deckOf, problemsWithMixes } from '../engine/mixes.js';
import { Stage } from '../engine/stage.js';

const atEnding = ({ player }) => player.phase === 'ending';

const kinds = [
  { model: 'cart.json', size: [1, 1, 2], colors: ['#aa0000', '#00aa00', '#0000aa', '#aaaa00', '#00aaaa'] },
  { model: 'sled.json', size: [1, 1, 3] },
  { gone: true },
  { model: 'tub.json', size: [2, 1, 1], colors: ['#aa0000', '#00aa00', '#0000aa', '#aaaa00', '#00aaaa'] },
];
const place = (east) => ({ shape: 'model', mix: 'carts', at: [east, 5], facing: 'south' });
const room = {
  spots: { here: { at: [0, 0] } },
  mixes: { carts: { off: [0.5, 0.2, 4], kinds } },
  things: { ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`cart ${i + 1}`, place(i * 4)])), post: { size: [1, 1], at: [0, 9] } },
};

/** The same chances every time, from a number to begin with. */
function dice(seed) {
  let now = seed;
  return (_, entries) => {
    now = (now * 1103515245 + 12345) % 2147483648;
    return Math.floor((now / 2147483648) * entries.length);
  };
}

test('nothing in a mix comes again before everything has been, nor twice in a row, and colors that follow each other differ', () => {
  for (let seed = 1; seed < 60; seed++) {
    const hand = Object.values(deal(room, dice(seed)));
    assert.equal(hand.length, 12);
    for (let i = 0; i < 12; i += 4) assert.deepEqual(hand.slice(i, i + 4).map(({ kind }) => kind).sort(), [0, 1, 2, 3]);
    for (let i = 1; i < 12; i++) assert.notEqual(hand[i].kind, hand[i - 1].kind);
    const colors = hand.map(({ color }) => color).filter(Boolean);
    colors.forEach((color, i) => assert.ok(!colors.slice(Math.max(0, i - 3), i).includes(color)));
  }
});

test('a thing stands off its place along the way it faces, aside and turned, each by its own share', () => {
  const thing = { mix: 'carts', at: [10, 0.5, 5] };
  const moved = (facing, off) => asDealt({ ...thing, facing }, room, { kind: 1, color: null, off });
  const near = (at, right) => at.forEach((value, i) => assert.ok(Math.abs(value - right[i]) < 1e-9, `${at} is not ${right}`));
  near(moved('north', [0, 0, 0]).at, [10, 0.5, 5]);
  near(moved('north', [1, 0, 0]).at, [10, 0.5, 5.5]);
  near(moved('north', [0, 1, 0]).at, [9.8, 0.5, 5]);
  near(moved('west', [-1, 0.5, 0]).at, [10.5, 0.5, 4.9]);
  assert.equal(moved('north', [0, 0, -0.5]).facing - moved('north', [0, 0, 0]).facing, -2);
  assert.equal(moved('north', [0, 0, 0]).model, 'sled.json');
});

test('an empty place has nothing to see, and what is in no mix stays as it is', () => {
  const stage = new Stage({ room }, () => 0);
  stage.enter('room');
  assert.equal(stage.things.get('cart 1').model, 'cart.json');
  assert.deepEqual(stage.things.get('cart 1').at.filter((_, i) => i !== 1), [0, 5], 'the first choice stands right on its place');
  assert.equal(stage.things.get('cart 3').visible, false);
  assert.equal(stage.things.get('post').visible, true);
});

test('coming back to a room, or to a checkpoint, finds the same things, and a new game others', () => {
  const rooms = { room, yard: { spots: { here: { at: [0, 0] } } } };
  const stage = new Stage(rooms, dice(3));
  const look = () => [...stage.things.values()].map(({ model, color, at }) => [model, color, ...at]);
  stage.enter('room');
  const first = look();
  const snapshot = stage.snapshot();
  stage.enter('yard');
  stage.enter('room');
  assert.deepEqual(look(), first);
  stage.reset();
  stage.enter('room');
  const second = look();
  assert.notDeepEqual(second, first);
  stage.restore(snapshot);
  assert.deepEqual(look(), first);
  stage.enter('room');
  assert.deepEqual(look(), first, 'a checkpoint also brings back what was dealt');
});

test('whoever draws the picture gets what was dealt', () => {
  const stage = new Stage({ room }, dice(8));
  stage.enter('room');
  const copy = new Stage({ room });
  copy.receive(structuredClone({ state: stage.state, roomName: stage.roomName }));
  assert.deepEqual([...copy.things.values()].map(({ model }) => model), [...stage.things.values()].map(({ model }) => model));
});

test('the game deals with its own dice, and again from the beginning', () => {
  const say = { speaker: 'pip', line: 'Hello.' };
  const option = (id) => ({ id, label: id, reply: id, next: 'end' });
  const scenes = {
    one: { room: 'room', spot: 'here', beats: [say], question: { prompt: 'Well?', correct: 'A', options: [option('A'), option('B')] } },
    end: { beats: [{ move: 'cover', with: 'dark' }], result: 'failure', explainFrom: 'one' },
  };
  const scenario = { title: 'T', player: 'pip', onFeed: 'pip', people: { pip: { name: 'Pip', color: '#ffffff' } }, desk: {}, start: 'one', scenes };
  const game = new Game({ scenario, rooms: { room }, pick: dice(5) });
  const dealt = () => JSON.stringify(game.stage.dealt.room);
  autoplay(game, [], ({ player }) => player.phase === 'question');
  const first = dealt();
  autoplay(game, ['B'], atEnding);
  game.key('1'); // restart from the checkpoint
  game.update(1 / 12);
  assert.equal(dealt(), first);
  autoplay(game, ['B'], atEnding);
  game.key('2'); // restart from the beginning
  game.update(1 / 12);
  assert.notEqual(dealt(), first);
});

test('a kind with several cards comes that much more often, and the cards are no setting of the thing', () => {
  const many = { ...room, mixes: { carts: { kinds: [{ ...kinds[0], cards: 3 }, kinds[1], kinds[3], { ...kinds[3], model: 'bath.json' }] } } };
  for (let seed = 1; seed < 30; seed++) {
    const hand = Object.values(deal(many, dice(seed))).map(({ kind }) => kind);
    for (let i = 0; i < 12; i += 6) assert.deepEqual(hand.slice(i, i + 6).sort(), [0, 0, 0, 1, 2, 3]);
  }
  assert.ok(!('cards' in asDealt(many.things['cart 1'], many, { kind: 0, color: null, off: [0, 0, 0] })));
});

test('what comes round again is dealt anew from plain data, the same in the same game, and nothing comes twice in a short while', () => {
  const wide = { mixes: { carts: { kinds: [...kinds, ...kinds.slice(0, 2).map((kind, i) => ({ ...kind, model: `new ${i}.json` }))] } } };
  const row = () => {
    const deck = deckOf(deal(room, dice(4)));
    return Array.from({ length: 60 }, () => dealAgain(wide, 'carts', deck));
  };
  assert.deepEqual(row(), row());
  const dealt = row();
  for (let i = 2; i < 60; i++) assert.ok(!dealt.slice(i - 2, i).some(({ kind }) => kind === dealt[i].kind), 'none of the last two of six kinds');
  assert.deepEqual([...new Set(dealt.map(({ kind }) => kind))].sort(), [0, 1, 2, 3, 4, 5]);
  const colors = dealt.map(({ color }) => color).filter(Boolean);
  colors.forEach((color, i) => assert.ok(!colors.slice(Math.max(0, i - 3), i).includes(color)));
});

test('every model of a mix is loaded, and a room that is only read has something in each place', () => {
  assert.deepEqual(modelPaths({ room }), ['cart.json', 'sled.json', 'tub.json']);
  assert.deepEqual(artPaths({ people: {}, scenes: {} }, { room: { ...room, mixes: { carts: { kinds: [{ art: 'cart.png' }] } } } }).map(({ path }) => path), ['cart.png']);
  const { things } = finished({ rooms: { room }, plain: true }, { scenes: {} }).room;
  assert.equal(things['cart 7'].model, 'cart.json');
  assert.deepEqual(things['cart 7'].size, [1, 1, 2]);
});

test('mistakes in a mix are named', () => {
  assert.deepEqual(problemsWithMixes(room), []);
  assert.deepEqual(problemsWithMixes({}), []);
  const wrong = (mix, things = room.things) => problemsWithMixes({ things, mixes: { carts: mix } }).join('; ');
  assert.match(wrong({}), /needs "kinds"/);
  assert.match(wrong({ kinds, off: [1] }), /needs "off"/);
  assert.match(wrong({ kinds, often: 2 }), /unknown setting "often"/);
  assert.match(wrong({ kinds: [{ colors: [] }] }), /"colors" of its kind 1/);
  assert.match(wrong({ kinds: [{ at: [0, 0] }] }), /has a place in its kind 1/);
  assert.match(wrong({ kinds: [{ cards: 0 }] }), /"cards" of its kind 1/);
  assert.match(wrong({ kinds }, {}), /has no things/);
  assert.match(problemsWithMixes({ things: { cart: { mix: 'boats' } } }).join(), /of the mix "boats"/);
});
