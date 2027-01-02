import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { FEED, SCREEN } from '../engine/config.js';
import { Desk } from '../interface/desk.js';
import { itemKinds } from '../interface/desk-items/index.js';
import { itemArea, roomFor } from '../interface/draw.js';
import multipleChoice from '../interface/question-types/multiple-choice.js';
import { silence } from '../engine/sound.js';
import { checkScenario } from '../tools/check-scenario.js';
import { readScenario } from '../tools/scenario-files.js';
import { readPng } from '../workshop/tools/game.mjs';

const letter = { kind: 'letter', side: 'right', text: 'Hello' };
const out = (desk) => desk.items.filter((item) => desk.isOut(item)).map(({ name }) => name);
const deskWithTwoLetters = () => new Desk({ items: { note: letter, page: letter, phone: { kind: 'phone', side: 'left' } } }, silence);

test('a letter takes the place of the one before it on the same side', () => {
  const desk = deskWithTwoLetters();
  assert.deepEqual(out(desk), ['note', 'phone']);
  desk.command('deliver', 'note');
  desk.command('deliver', 'page');
  assert.deepEqual(out(desk), ['page', 'phone']);
  assert.equal(desk.canUse(desk.item('note')), false);
  assert.equal(desk.canUse(desk.item('page')), true);
});

test('a checkpoint and a restart both put the right letter back', () => {
  const desk = deskWithTwoLetters();
  desk.command('deliver', 'note');
  const checkpoint = desk.snapshot();
  desk.command('deliver', 'page');
  desk.restore(checkpoint);
  assert.deepEqual(out(desk), ['note', 'phone']);
  desk.command('deliver', 'page');
  desk.reset();
  assert.deepEqual(out(desk), ['note', 'phone']);
});

test('a letter being read can still be put down after a new one arrives', () => {
  const desk = deskWithTwoLetters();
  desk.command('deliver', 'note');
  desk.use(desk.item('note'));
  desk.command('deliver', 'page');
  desk.use(desk.reading);
  assert.equal(desk.reading, null);
  assert.ok(desk.happened.has('note.closed'));
});

/** A phone that has just started to ring, and what it does to the sound. */
function ringingPhone() {
  const heard = [];
  const sound = { ...silence, play: (name, volume) => heard.push({ name, volume }), stop: (name) => heard.push({ stopped: name }) };
  const desk = new Desk({ items: { phone: { kind: 'phone', side: 'left' } } }, sound);
  desk.command('ring', 'phone');
  return { desk, heard, phone: desk.item('phone') };
}

test('a phone shakes while its bell sounds and lies still between rings', () => {
  const { desk, heard, phone } = ringingPhone();
  const changes = [];
  let last = null;
  for (let frame = 0; frame < 12 * 11.5; frame++) {
    const look = itemKinds.phone.look(phone);
    if (look !== last) changes.push([look, Math.round((frame / 12) * 10) / 10]);
    last = look;
    desk.update(1 / 12);
  }
  assert.deepEqual(changes, [
    ['ringing', 0], ['resting', 1.8], ['ringing', 2.9], ['resting', 4.8],
    ['ringing', 5.8], ['resting', 7.6], ['ringing', 8.7], ['resting', 10.5],
  ]);
  assert.equal(heard.length, 2, 'one recording holds two rings');
  assert.ok(desk.canUse(phone), 'it can be answered between rings too');
});

test('a phone rings more quietly than it was recorded, and stops when answered', () => {
  const { desk, heard, phone } = ringingPhone();
  const [{ name, volume }] = heard;
  assert.ok(volume > 0 && volume < 1);
  desk.use(phone);
  assert.deepEqual(heard[1], { stopped: name });
  for (let frame = 0; frame < 120; frame++) desk.update(1 / 12);
  assert.equal(heard.filter((one) => one.name === name).length, 1);
  assert.equal(itemKinds.phone.look(phone), 'answered');
});

test('the checker lets letters share a side, but not a phone', async () => {
  const sharing = async (items) => {
    const { scenario, rooms } = readScenario('_template');
    scenario.desk = { ...scenario.desk, items: { ...scenario.desk?.items, ...items } };
    const { errors } = await checkScenario('_template', { scenario, rooms });
    return errors.filter((error) => error.includes('share'));
  };
  const side = 'left';
  assert.deepEqual(await sharing({ one: { ...letter, side }, two: { ...letter, side } }), []);
  assert.equal((await sharing({ one: { ...letter, side }, two: { kind: 'phone', side } })).length, 1);
});

test('everything on the desk stays on the screen and beside the question', () => {
  const options = ['A', 'B', 'C', 'D'].map((id) => ({ id, label: id }));
  const outline = 2; // drawn around an item under the pointer, and around the question
  for (const [left, right] of [['phone', 'letter'], ['letter', 'phone'], ['letter', 'letter'], ['phone'], ['letter']]) {
    const items = { one: { kind: left, side: 'left' }, ...(right && { two: { kind: right, side: 'right' } }) };
    const desk = new Desk({ items }, silence);
    const panel = multipleChoice.layout({ prompt: 'Which?', options }, roomFor(desk));
    const name = `${left} and ${right}`;
    const [one, two] = desk.items.map(itemArea);
    assert.ok(one.x >= outline && one.x + one.width + outline <= panel.x - outline, name);
    assert.ok(one.y + one.height + outline <= SCREEN.height, name);
    assert.ok(panel.x + panel.width + outline <= SCREEN.width, name);
    if (!two) continue;
    assert.ok(two.x - outline >= panel.x + panel.width + outline, name);
    assert.ok(two.x + two.width <= SCREEN.width - outline, name);
  }
});

test('a question is in the middle unless something big is on the desk, and is clicked where it is drawn', () => {
  const options = ['A', 'B'].map((id) => ({ id, label: id }));
  const place = (items) => {
    const room = roomFor(new Desk({ items }, silence));
    const { x, width, options: areas } = multipleChoice.layout({ prompt: 'Which?', options }, room);
    const click = multipleChoice.click({ prompt: 'Which?', options }, areas[1], room);
    return { middle: x + width / 2, click };
  };
  assert.deepEqual(place({}), { middle: SCREEN.width / 2, click: 'B' });
  assert.deepEqual(place({ note: { ...letter, side: 'left' }, page: letter }), { middle: SCREEN.width / 2, click: 'B' });
  const beside = place({ phone: { kind: 'phone', side: 'left' }, page: letter });
  assert.ok(beside.middle > SCREEN.width / 2);
  assert.equal(beside.click, 'B');
});

const longLabels = ['Welcome in, madam.', 'Good evening, madam. What is your name?', 'How are you tonight, madam?', 'Watch your step, madam.'];
const asking = (labels) => ({
  prompt: 'What does “Noswaith dda, madam. Beth yw eich enw chi?” mean?',
  correct: 'A',
  options: labels.map((label, i) => ({ id: 'ABCD'[i], label, reply: label, next: `${i}` })),
});

test('short answers stand two by two, and one long answer puts them all below each other', () => {
  const room = roomFor(new Desk({}, silence));
  const areas = (labels) => multipleChoice.layout(asking(labels), room).options.map(({ x, y, width }) => [x, y, width]);
  assert.deepEqual(areas(['Lot 46', 'Lot 54', 'Lot 64', 'Lot 44']), [[108, 232, 130], [242, 232, 130], [108, 247, 130], [242, 247, 130]]);
  assert.deepEqual(areas(longLabels), [[108, 202, 264], [108, 217, 264], [108, 232, 264], [108, 247, 264]]);
});

test('long answers fit between a phone and a letter, and can be clicked and typed', () => {
  const desk = new Desk({ items: { phone: { kind: 'phone', side: 'left' }, page: letter } }, silence);
  const room = roomFor(desk);
  const question = asking(longLabels);
  assert.deepEqual(multipleChoice.problems(question), []);
  const panel = multipleChoice.layout(question, room);
  assert.ok(panel.x >= room.from && panel.x + panel.width <= room.to && panel.y + panel.height <= SCREEN.height);
  panel.options.forEach((area, i) => {
    assert.ok(area.y + area.height <= panel.y + panel.height);
    assert.equal(multipleChoice.click(question, { x: area.x + area.width - 1, y: area.y + area.height - 1 }, room), 'ABCD'[i]);
    assert.equal(multipleChoice.key(question, String(i + 1)), 'ABCD'[i]);
  });
  assert.equal(multipleChoice.click(question, { x: panel.x + 1, y: panel.y + 1 }, room), undefined);
});

test('an answer too long for one line takes a second, and its button grows with it', () => {
  const room = roomFor(new Desk({}, silence));
  const question = asking([`${longLabels[1]} Or is it a secret?`, 'Yes', 'No']);
  assert.deepEqual(multipleChoice.problems(question), []);
  const [first, second, third] = multipleChoice.layout(question, room).options;
  assert.equal(first.lines.length, 2);
  assert.ok(first.height > second.height && first.y + first.height < second.y && second.y + second.height < third.y);
  assert.equal(multipleChoice.click(question, { x: first.x + 1, y: first.y + first.height - 1 }, room), 'A');
});

test('an answer too long for two lines is refused', () => {
  const [problem] = multipleChoice.problems(asking(['Yes', longLabels.join(' ')]));
  assert.match(problem, /option B is too long for its button: "Welcome/);
});

test('the picture of a phone off the hook reaches the edge of the screen, for its cord', () => {
  const looks = { resting: 'phone.png', ringing: 'ringing.png', answered: 'off.png' };
  const bottom = (state, def) => {
    const { y, height } = itemArea({ state, def: { kind: 'phone', side: 'left', ...def } });
    return y + height;
  };
  assert.equal(bottom('answered', { looks }), SCREEN.height);
  assert.equal(bottom('resting', { looks }), bottom('ringing', { looks }));
  assert.equal(bottom('answered', {}), bottom('resting', {}), 'without a picture it stays where it stands');
});

test('"aside" moves a thing nearer to its side of the screen, and the question gets the room', async () => {
  const phone = (side, more) => itemArea({ state: 'resting', def: { kind: 'phone', side, ...more } });
  assert.equal(phone('left', { aside: 12 }).x, phone('left').x - 12);
  assert.equal(phone('right', { aside: 12 }).x, phone('right').x + 12);
  const room = (more) => roomFor(new Desk({ items: { phone: { kind: 'phone', side: 'left', ...more } } }, silence));
  assert.equal(room({ aside: 12 }).from, room().from - 12);
});

test('the phone on the desk of Lot 13 stands beside the picture, not in front of its corner', () => {
  const { phone } = readScenario('lot-13').scenario.desk.items;
  for (const [state, look] of Object.entries(phone.looks)) {
    const { art, frames = 1 } = typeof look === 'string' ? { art: look } : look;
    const { width, height, rgba } = readPng(fileURLToPath(new URL(`../scenarios/lot-13/${art}`, import.meta.url)));
    const area = itemArea({ state, def: phone });
    let covered = 0;
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const [x, y] = [area.x + (column % (width / frames)), area.y + area.height - height + row];
        if (rgba[(row * width + column) * 4 + 3] >= 128 && x >= FEED.x && y < FEED.y + FEED.height) covered++;
      }
    }
    assert.equal(covered, 0, state);
  }
});
