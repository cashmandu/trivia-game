// Draws the whole 480 x 270 screen: room, monitors, feed, desk items, and the
// panels on top. Reads the game's state and never changes it.

import { FEED, SCREEN } from '../engine/config.js';
import { lookOf } from '../engine/looks.js';
import { mix } from '../engine/surface.js';
import { LINE_HEIGHT, textWidth, wrapText } from '../engine/font.js';
import { itemKinds } from './desk-items/index.js';
import { inside, leftOf } from './question-types/multiple-choice.js';
import { drawHearts } from './hearts.js';
import { faceOf } from './portrait.js';
import { questionTypes, typeOf } from './question-types/index.js';
import { drawRestartChoices } from './restart.js';

const DESK_TOP = 210;
const SLOTS = { left: 40, right: 440 }; // the middle of the item on each side
const EDGE = 2; // room at the sides of the screen for the outline of a wide item
const SIDE_MONITORS = { left: { x: 6, y: 44 }, right: { x: 410, y: 44 } };
export const SIDE_SIZE = { width: 64, height: 96 };
export const LARGEST_PAGE = { width: 300, height: 176 }; // something held up to read

/**
 * Where an item is on the screen. Its picture for some state may end on a row of its own.
 * `aside` in the scenario moves it so many pixels nearer to its side of the screen, and past
 * the edge if need be, so that something wide doesn't stand in front of the feed.
 */
export function itemArea(item) {
  const { size, bottom: usual = 258, pictureBottoms = {} } = itemKinds[item.def.kind];
  const { side, aside = 0 } = item.def;
  const bottom = (item.def.looks?.[item.state] && pictureBottoms[item.state]) || usual;
  const { width, height } = size;
  const x = Math.min(Math.max(SLOTS[side] - width / 2, EDGE), SCREEN.width - EDGE - width);
  return { x: side === 'left' ? x - aside : x + aside, y: bottom - height, width, height };
}

/**
 * The part of the screen a question and the subtitles can use: from the end of
 * the thing on the left of the desk to the start of the one on the right.
 */
export function roomFor(desk) {
  const { width, height } = SCREEN;
  const gap = EDGE * 2; // an outline round the thing, and one round the box
  const room = { width, height, from: gap, to: width - gap };
  for (const item of desk.items.filter((one) => desk.isOut(one))) {
    const area = itemArea(item);
    if (item.def.side === 'left') room.from = area.x + area.width + gap;
    else room.to = area.x - gap;
  }
  return room;
}

export function drawScreen(surface, game) {
  const { player, colors, scenario, desk, art, time, pointer } = game;
  const context = { colors, time, pointer, room: roomFor(desk) };
  surface.fill('#000000');

  if (player.phase === 'black') return;
  if (player.phase === 'ending') return drawEnding(surface, player.ending, context);
  if (player.show.card) return drawCard(surface, player.show.card, context);

  drawRoom(surface, scenario, art, context);
  surface.copy(game.feed(), FEED.x, FEED.y);
  drawBadge(surface, game, context);
  for (const item of desk.items) {
    if (!desk.isOut(item)) continue;
    const area = itemArea(item);
    const kind = itemKinds[item.def.kind];
    const picture = itemPicture(item, kind.look?.(item) ?? item.state, game) ?? itemPicture(item, kind.firstState, game);
    if (picture) standOn(surface, picture, area);
    else kind.draw(surface, item, area, context);
    kind.drawCue(surface, item, area, context);
    if (desk.canUse(item) && inside(pointer, area)) {
      surface.frame(area.x - 2, area.y - 2, area.width + 4, area.height + 4, colors.accent);
    }
  }
  if (player.show.behind) drawChatter(surface, player.show.behind, scenario, context);
  if (desk.reading) {
    const { reading } = desk;
    const pictures = { art: art.get(reading.def.art)?.frame(time), page: itemPicture(reading, 'open', game) };
    itemKinds[reading.def.kind].drawOpen(surface, reading, pictures, context);
  }
  if (player.question) drawQuestion(surface, player, context);
  else if (player.show.subtitle) drawSubtitle(surface, player.show.subtitle, scenario, context);
}

/** What an item looks like in some state, if it has a picture for it. */
function itemPicture({ def }, state, { art, time }) {
  const look = def.looks?.[state];
  return look && art.get(lookOf(look).art)?.frame(time);
}

/** In the middle of its place on the desk, resting on the bottom edge. */
function standOn(surface, picture, { x, y, width, height }) {
  surface.copy(picture, x + Math.round((width - picture.width) / 2), y + height - picture.height);
}

/** The wall, desk and monitors, then what is on the side monitors. */
export function drawRoom(surface, scenario, art, { colors, time }) {
  const backdrop = art.get(scenario.desk?.art)?.frame(time);
  if (backdrop) surface.copy(backdrop, 0, 0);
  else drawPlainRoom(surface, colors);
  const { width, height } = SIDE_SIZE;
  for (const [side, { x, y }] of Object.entries(SIDE_MONITORS)) {
    surface.rect(x, y, width, height, colors.panel);
    const monitor = scenario.desk?.monitors?.[side];
    if (!monitor) continue;
    const picture = art.get(monitor.art)?.frame(time);
    if (picture) surface.copy(picture, x, y);
    surface.rect(x, y, width, 11, colors.panelLight);
    surface.text(monitor.title, x + 3, y + 2, colors.accent);
    let row = y + 16;
    for (const line of (monitor.lines ?? []).flatMap((text) => wrapText(text, width - 6))) {
      if (picture) surface.rect(x + 1, row - 2, textWidth(line) + 4, LINE_HEIGHT, colors.ink);
      surface.text(line, x + 3, row, colors.paper);
      row += LINE_HEIGHT;
    }
  }
}

function drawPlainRoom(surface, colors) {
  surface.rect(0, 0, SCREEN.width, DESK_TOP, colors.wall);
  surface.rect(0, DESK_TOP, SCREEN.width, 2, colors.deskEdge);
  surface.rect(0, DESK_TOP + 2, SCREEN.width, SCREEN.height, colors.desk);
  const bezel = 5;
  surface.rect(FEED.x - bezel - 1, FEED.y - bezel - 1, FEED.width + bezel * 2 + 2, FEED.height + bezel * 2 + 2, colors.ink);
  surface.rect(FEED.x - bezel, FEED.y - bezel, FEED.width + bezel * 2, FEED.height + bezel * 2, colors.metal);
  surface.rect(FEED.x, FEED.y, FEED.width, FEED.height, colors.ink);
  const { width, height } = SIDE_SIZE;
  for (const { x, y } of Object.values(SIDE_MONITORS)) {
    surface.rect(x - 4, y - 4, width + 8, height + 8, colors.ink);
    surface.rect(x - 3, y - 3, width + 6, height + 6, colors.metal);
    surface.rect(x + width / 2 - 5, y + height + 4, 10, DESK_TOP - y - height - 4, colors.ink);
  }
}

/** Portrait, name, hearts and LIVE light in the corners of the feed. */
function drawBadge(surface, { scenario, art, player }, { colors, time }) {
  const person = scenario.people[scenario.onFeed];
  const [x, y] = [FEED.x + 6, FEED.y + 6];
  surface.rect(x - 1, y - 1, 28, 28, colors.ink);
  surface.rect(x, y, 26, 26, person.color);
  const talking = [player.show.subtitle, player.show.behind].some((words) => words?.speaker === scenario.onFeed);
  const face = faceOf(person, { talking, face: player.stage.face, time });
  const portrait = (art.get(lookOf(face)?.art) ?? art.get(person.portrait))?.frame(time);
  if (portrait) surface.copy(portrait, x, y);
  else surface.textCentered(person.name[0], x + 13, y + 9, colors.ink);
  surface.rect(x + 28, y - 1, textWidth(person.name) + 6, 12, colors.ink);
  surface.text(person.name, x + 31, y + 1, colors.paper);
  drawHearts(surface, x + 28, y + 11, { hearts: player.hearts, hurried: Boolean(player.question?.timer), time, colors });
  const right = FEED.x + FEED.width - 38;
  surface.rect(right, y - 1, 32, 12, colors.ink);
  if (Math.floor(time) % 2 === 0) surface.rect(right + 3, y + 3, 4, 4, colors.red);
  surface.text('LIVE', right + 9, y + 1, colors.paper);
}

function drawSubtitle(surface, { speaker, line }, scenario, { colors, room }) {
  const person = scenario.people[speaker];
  const rows = wrapText(line, 262);
  const width = Math.max(textWidth(person.name), ...rows.map(textWidth)) + 14;
  const height = rows.length * LINE_HEIGHT + 17;
  const x = leftOf(width, room);
  const y = SCREEN.height - height - 6;
  const middle = x + width / 2;
  surface.rect(x, y, width, height, colors.ink);
  surface.textCentered(person.name, middle, y + 4, person.color);
  rows.forEach((row, i) => surface.textCentered(row, middle, y + 15 + i * LINE_HEIGHT, colors.paper));
}

/** What people say in the background: small and dim, along the bottom of the feed. */
function drawChatter(surface, { speaker, line }, scenario, { colors, room }) {
  const { name, color } = scenario.people[speaker];
  const free = { ...room, from: Math.max(room.from, FEED.x + 4), to: Math.min(room.to, FEED.x + FEED.width - 4) };
  const rows = wrapText(`${name}: ${line}`, free.to - free.from - 10);
  const height = rows.length * LINE_HEIGHT + 4;
  const width = Math.max(...rows.map(textWidth)) + 10;
  const x = leftOf(width, free);
  const y = FEED.y + FEED.height - height - 4;
  surface.rect(x, y, width, height, colors.ink);
  rows.forEach((row, i) => surface.text(row, x + 5, y + 3 + i * LINE_HEIGHT, mix(colors.ink, colors.paper, 0.6)));
  surface.text(`${name}:`, x + 5, y + 3, mix(colors.ink, color, 0.75));
}

function drawQuestion(surface, player, context) {
  const { question, timeLeft } = player;
  const { colors } = context;
  const type = questionTypes[typeOf(question)];
  const box = type.layout(question, context.room);
  surface.rect(box.x - 2, box.y - 2, box.width + 4, box.height + 4, colors.ink);
  surface.rect(box.x - 1, box.y - 1, box.width + 2, box.height + 2, colors.accent);
  surface.rect(box.x, box.y, box.width, box.height, colors.panel);
  type.draw(surface, question, context);
  if (question.timer) {
    const urgent = timeLeft <= 3 ? colors.red : colors.amber;
    const number = String(Math.ceil(timeLeft));
    surface.text(number, box.x + box.width - 6 - textWidth(number), box.y + 6, urgent);
    const full = box.width - 12;
    const y = box.y + 6 + box.prompt.length * LINE_HEIGHT;
    surface.rect(box.x + 6, y, full, 3, colors.ink);
    surface.rect(box.x + 6, y, Math.ceil((full * timeLeft) / question.timer.seconds), 3, urgent);
  }
}

/** Silent text on black, each line fading in through a few solid shades. */
function drawCard(surface, { lines, elapsed, perLine }, { colors }) {
  const rows = lines.flatMap((line, i) => wrapText(line, 360).map((text) => ({ text, start: i * perLine })));
  const top = Math.round((SCREEN.height - rows.length * 16) / 2);
  rows.forEach(({ text, start }, i) => {
    const shown = Math.min(1, Math.max(0, (elapsed - start) / 0.8));
    const shade = Math.floor(shown * 5) / 5;
    if (shade > 0) surface.textCentered(text, SCREEN.width / 2, top + i * 16, mix('#000000', colors.paper, shade));
  });
}

function drawEnding(surface, ending, context) {
  const { colors, time } = context;
  const middle = SCREEN.width / 2;
  const rows = [];
  const add = (text, paint, gap = 14) => {
    for (const row of wrapText(text, 380)) rows.push({ text: row, paint, gap });
  };
  if (ending.prompt) {
    add(ending.prompt, '#aa9885', 18);
    add(ending.correct, colors.amber, 26);
    add(ending.explanation, colors.paper);
  }
  for (const line of ending.lines) add(line, colors.paper);
  let y = Math.round((SCREEN.height - rows.reduce((sum, row) => sum + row.gap, 0)) / 2);
  for (const { text, paint, gap } of rows) {
    surface.textCentered(text, middle, y, paint);
    y += gap;
  }
  if (ending.canRetry) return drawRestartChoices(surface, { ...context, chapter: ending.chapter });
  if (Math.floor(time * 1.5) % 2 === 0) surface.textCentered('Click to go again', middle, 246, colors.accent);
}
