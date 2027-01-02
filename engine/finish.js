// The fine-tuning that a new scene gets by itself. It fills in what stage.json
// leaves out, with what turned out right in the scenes before, so that nobody
// has to find it again. Whatever stage.json does say always wins. So when you
// have tuned something by hand and it would be right in any scene, put it here.
//
// A mission from before this has "plain": true in its stage.json, and stays
// exactly as it was.

import { allBeats } from './assets.js';
import { beatType } from './beats.js';
import { lookOf } from './looks.js';

const ROOM = { soles: true, cinematic: true, lifelike: true }; // dark patches under feet, the light of a film, and a view from a body with weight and breath
const STEPS = 2; // a second, for somebody who walks: what a real person takes
const RUNNING_STEPS = 3; // and for somebody who runs
const WALKS = ['walk', 'approach', 'cross', 'depart', 'leave']; // the looks that are strips of someone walking
const STEPS_SHOWN = 2; // in each of those strips
const SETTLES = 2; // seconds somebody stands before they glance aside, after they walked, spoke or posed
const SPEAKING = 6; // pictures a second for somebody who talks
const POINTS = 18; // degrees a pointing hand tips away from the viewer; much more shortens the finger, until it looks stubby
const ITS_OWN = ['at', 'hidden', 'on', 'with']; // what something never takes over from the one it is "like"

// Shut, half open and open, in an order that looks like talking. Somebody with
// a fourth picture shuts their eyes in it, and with only two there is no half open.
const TALKING = [0, 1, 2, 1, 2, 0, 1, 2, 2, 1, 2, 0];
const MOUTHS = {
  2: [0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0],
  3: TALKING,
  4: [...TALKING, 1, 2, 1, 2, 2, 3, ...TALKING.slice(0, 6)],
};

/** The rooms of a stage.json, with everything filled in. */
export function finished({ rooms = {}, plain = false }, scenario) {
  const alike = mapped(rooms, (room, name) => (room.things ? { ...room, things: mapped(withLikes(room.things, name, rooms), (thing) => ofMix(thing, room)) } : room));
  if (plain) return alike;
  const speakers = speakersIn(scenario);
  return mapped(alike, (room) => ({ ...ROOM, ...room, ...(room.things && { things: mapped(room.things, (thing, name) => tuned(thing, speakers.has(name))) }) }));
}

/** Something in a mix is one of its kinds until the game deals, so that whoever checks the room finds all it needs. */
function ofMix(thing, { mixes }) {
  const { colors, cards, ...kind } = mixes?.[thing.mix]?.kinds?.find(({ gone }) => !gone) ?? {};
  return { ...kind, ...thing };
}

/** Whoever says something in a scene, apart from the player and the person on the feed, whom nobody sees. */
function speakersIn(scenario) {
  const speakers = new Set(allBeats(scenario).filter((beat) => beatType(beat) === 'line').map(({ speaker }) => speaker));
  for (const unseen of [scenario.player, scenario.onFeed]) speakers.delete(unseen);
  return speakers;
}

function tuned(thing, speaks) {
  const { shape = 'card', looks = {}, views, stride, art, strip } = thing;
  if (shape === 'arm') return { bows: true, steady: true, ...thing, ...(looks.point && { looks: { ...looks, point: { ahead: POINTS, ...lookOf(looks.point) } } }) };
  if (shape !== 'card') return thing.floats === true ? { ...thing, floats: 'flat' } : thing;
  if (!(views || looks.talk)) return speaks && (art || strip) ? { crisp: true, ...thing } : thing; // a thing, or somebody in a single picture
  const walks = stride && WALKS.some((look) => looks[look]);
  return {
    idle: true,
    ...((thing.idle ?? true) === true && { settles: SETTLES }),
    ...(speaks && { crisp: true }),
    ...(walks && { pace: [hundredths(stride * STEPS), hundredths((lookOf(looks.run)?.stride ?? stride) * RUNNING_STEPS)] }),
    ...thing,
    ...(thing.looks && { looks: moving(looks) }),
    ...(views && { views: mapped(views, (view) => (view?.looks ? { ...view, looks: moving(view.looks) } : view)) }),
  };
}

/** Somebody's looks, with the order of their mouths and the steps of their walks. */
const moving = (looks) =>
  mapped(looks, (look, name) => {
    if (name === 'talk') return talking(look);
    if (look?.talk) return { ...look, talk: talking(look.talk) };
    if (WALKS.includes(name) && look?.frames > 1 && !look.framesPerSecond) return { steps: STEPS_SHOWN, ...look };
    return look;
  });

function talking(look) {
  const order = MOUTHS[look?.frames];
  return order ? { framesPerSecond: SPEAKING, order, ...look } : look;
}

/**
 * Things that are "like" another one, such as "lobby/valet" or, in the same
 * room, "valet": everything it has, and all that is on it, such as the handle of
 * a door. What is on it is renamed along: "west door" gets a "west door handle".
 */
function withLikes(things, roomName, rooms) {
  const all = { ...things };
  for (const [name, thing] of Object.entries(things)) {
    if (thing.like === undefined) continue;
    const found = modelOf(thing.like, roomName, rooms);
    if (!found) continue; // the checker says so
    const { like, ...own } = thing;
    all[name] = { ...without(found.thing, ITS_OWN), ...own };
    const renamed = new Map([[found.name, name]]);
    const parts = partsOf(found.name, rooms[found.room].things);
    for (const part of parts) renamed.set(part, part.startsWith(`${found.name} `) ? name + part.slice(found.name.length) : part);
    for (const part of parts) {
      const copy = renamed.get(part);
      const { thing: same } = modelOf(part, found.room, rooms) ?? {};
      if (same && !things[copy]) all[copy] = { ...same, on: renamed.get(same.on) };
    }
  }
  return all;
}

/** What something is like, whatever that is like in turn, or null if there is no such thing. */
function modelOf(like, roomName, rooms, seen = []) {
  const [room, name] = like.includes('/') ? like.split('/') : [roomName, like];
  const thing = rooms[room]?.things?.[name];
  const key = `${room}/${name}`;
  if (!thing || seen.includes(key)) return null;
  if (thing.like === undefined) return { room, name, thing };
  const further = modelOf(thing.like, room, rooms, [...seen, key]);
  return further && { ...further, thing: { ...further.thing, ...without(thing, ['like']) } };
}

/** Everything that is on something, and on that in turn. */
function partsOf(name, things) {
  const on = Object.keys(things).filter((part) => things[part].on === name);
  return on.flatMap((part) => [part, ...partsOf(part, things)]);
}

const mapped = (object, change) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value, key)]));
const without = (object, keys) => Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));
const hundredths = (value) => Math.round(value * 100) / 100;
