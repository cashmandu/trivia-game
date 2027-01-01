// Finds mistakes in a scenario. First it reads the files; if they make sense,
// it plays every route from start to finish without a screen.
//
// Returns { errors, todo }: errors break the game, todo is work still to do.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { allBeats, artPaths, drawnArt, isFile, modelArt, modelPaths, resolvePath, soundNames, surfacesOf } from '../engine/assets.js';
import { autoplay, exits, freeAnswers, neverWhole, routes, routeThrough, tours } from '../engine/autoplay.js';
import { beatType, beatTypes, beatsInside, heartsIn } from '../engine/beats.js';
import { FEED, SCREEN } from '../engine/config.js';
import { missingLetters } from '../engine/font.js';
import { Game } from '../engine/game.js';
import { HEART_BEATS } from '../engine/hearts.js';
import { lettersMissing } from '../engine/lettering.js';
import { HANDS } from '../engine/arms.js';
import { AIMS } from '../engine/lighting.js';
import { FLIPPED, LOOKS, VIEWS, lookOf, otherPictures } from '../engine/looks.js';
import { problemsWithStones } from '../engine/masonry.js';
import { problemsWithEndless } from '../engine/endless.js';
import { problemsWithMixes } from '../engine/mixes.js';
import { blanksIn, everyFilling } from '../engine/pools.js';
import { problemsWith } from '../engine/solids.js';
import { ownerOf } from '../engine/stage.js';
import { problemsWithTake } from '../engine/takes.js';
import { settings as doorway } from '../engine/doorway.js';
import { problemsWithTunnel } from '../engine/tunnel.js';
import { LARGEST_PAGE, SIDE_SIZE } from '../interface/draw.js';
import { FACE_PICTURES } from '../interface/portrait.js';
import { questionTypes, typeOf } from '../interface/question-types/index.js';
import { itemKinds } from '../interface/desk-items/index.js';
import { fitsChoice, restartLabel } from '../interface/restart.js';
import { fitsButton } from '../interface/start-screen.js';
import { VEHICLE_PARTS } from '../moves/drive.js';
import { moves } from '../moves/index.js';
import { sounds } from '../shared/sounds/index.js';
import { watchMovement } from './check-movement.js';
import { ROOT } from './scenario-files.js';

const SIDES = ['front', 'back', 'left', 'right', 'top', 'bottom'];
const RESULTS = ['success', 'failure', 'unfinished'];
const NOT_SETTINGS = ['move', 'note'];
const MOST_HEARTS = 5; // more would not fit under the name

export async function checkScenario(name, { scenario, rooms }) {
  const errors = [];
  const todo = [];

  checkBasics(scenario, rooms, errors);
  if (errors.length === 0) countHearts(scenario, errors);
  if (errors.length === 0) checkScenes(scenario, rooms, errors, todo);
  if (errors.length === 0 && scenario.hearts) checkHearts(scenario, errors, todo);
  const art = await checkFiles(name, scenario, rooms, errors, todo);
  if (errors.length === 0) playEveryRoute(scenario, rooms, art, errors);
  if (errors.length === 0) playOtherEntries(scenario, rooms, art, errors);
  return { errors, todo };
}

function checkBasics(scenario, rooms, errors) {
  for (const key of ['title', 'player', 'onFeed', 'people', 'start', 'scenes']) {
    if (!scenario[key]) errors.push(`scenario.json has no "${key}"`);
  }
  if (errors.length) return;
  for (const key of ['player', 'onFeed']) {
    if (!scenario.people[scenario[key]]) errors.push(`"${key}" is "${scenario[key]}", who is not in "people"`);
  }
  for (const [id, person] of Object.entries(scenario.people)) {
    if (!person.name || !person.color) errors.push(`${id} in "people" needs a name and a color`);
    for (const [face, value] of Object.entries(person.faces ?? {})) {
      if (!FACE_PICTURES.includes(face)) errors.push(`${id} in "people" has unknown face "${face}"; use ${FACE_PICTURES.join(', ')}`);
      if (typeof lookOf(value)?.art !== 'string') errors.push(`${id} in "people": the face "${face}" needs an art file`);
    }
  }
  for (const key of ['title', 'about']) {
    const text = scenario[key] ?? '';
    const missing = missingLetters(text);
    if (missing.length) errors.push(`the lettering has no ${quoted(missing)} in the "${key}" "${text}"`);
    if (!fitsButton(text)) errors.push(`the "${key}" is too long for its button on the start screen: "${text}"`);
  }
  checkPools(scenario, errors);
  if (!scenario.scenes[scenario.start]) errors.push(`"start" is "${scenario.start}", which is not a scene`);
  const sides = new Map();
  for (const [id, item] of Object.entries(scenario.desk?.items ?? {})) {
    if (!itemKinds[item.kind]) errors.push(`desk item "${id}" has unknown kind "${item.kind}"; use ${list(itemKinds)}`);
    if (!['left', 'right'].includes(item.side)) errors.push(`desk item "${id}" needs "side": "left" or "right"`);
    if (item.aside !== undefined && !(Number.isInteger(item.aside) && item.aside >= 0)) errors.push(`desk item "${id}" needs "aside" to be a whole number of pixels, 0 or more`);
    const kinds = [...(sides.get(item.side) ?? []), item.kind];
    if (kinds.length > 1 && kinds.some((kind) => kind !== 'letter')) {
      errors.push(`"${id}" shares the ${item.side} side of the desk; only letters can share a side`);
    }
    sides.set(item.side, kinds);
    const allowed = itemKinds[item.kind]?.looks ?? [];
    for (const [look, value] of Object.entries(item.looks ?? {})) {
      if (!allowed.includes(look)) errors.push(`desk item "${id}" has unknown look "${look}"; use ${allowed.join(', ')}`);
      if (typeof lookOf(value)?.art !== 'string') errors.push(`desk item "${id}": the look "${look}" needs an art file`);
    }
  }
  for (const [roomName, room] of Object.entries(rooms)) {
    for (const { art, repeat } of surfacesOf(room)) {
      if (repeat === undefined) continue;
      const where = `a floor, ceiling or wall in room "${roomName}"`;
      const sizes = Array.isArray(repeat) && repeat.length === 2 && repeat.every((metres) => metres > 0);
      if (!sizes) errors.push(`${where} needs "repeat" to be [width, height] in metres`);
      if (!art) errors.push(`${where} has "repeat" but no "art" to repeat`);
    }
    for (const { with: other } of [...surfacesOf(room), ...(room.puddles ?? [])]) {
      if (other !== undefined && !room.things?.[other]) errors.push(`a floor, ceiling, wall or puddle in room "${roomName}" is there with "${other}", which is not in the room`);
    }
    for (const { thick, facing } of room.walls ?? []) {
      if (thick === undefined) continue;
      if (!(thick > 0)) errors.push(`a wall in room "${roomName}" needs "thick" to be more than 0 metres`);
      if (!facing) errors.push(`a thick wall in room "${roomName}" needs "facing", the way its front looks`);
    }
    for (const { stones, art } of [...(room.floors ?? []), ...(room.walls ?? [])]) {
      if (stones === undefined) continue;
      problemsWithStones(stones).forEach((text) => errors.push(`a floor or wall in room "${roomName}" ${text}`));
      if (art) errors.push(`a floor or wall in room "${roomName}" has both "stones" and "art"; use one of them`);
    }
    if (![undefined, true, false].includes(room.cinematic)) errors.push(`"cinematic" in room "${roomName}" needs to be true or false`);
    const other = Object.keys(rooms).find((name) => rooms[name].cinematic === true);
    if (room.cinematic === undefined && other) errors.push(`room "${roomName}" has no "cinematic", but room "${other}" does, so the light would change from one to the next; give it true, or false if that is meant to be`);
    for (const { text, font, on } of room.signs ?? []) {
      if (on && !room.things?.[on]) errors.push(`the sign "${text}" in room "${roomName}" is on "${on}", which is not in the room`);
      const missing = (font === undefined ? missingLetters : lettersMissing)(text ?? '');
      if (![undefined, 'ornate', 'either'].includes(font)) errors.push(`the sign "${text}" in room "${roomName}" has unknown font "${font}"; use "ornate", "either" or leave it out`);
      if (missing.length) errors.push(`the lettering has no ${quoted(missing)} in the sign "${text}" in room "${roomName}"`);
    }
    for (const { area, color, clear = 1 } of room.water ?? []) {
      if (area?.length !== 4 || !color || !(clear > 0)) errors.push(`the "water" in room "${roomName}" needs an "area", a "color" and "clear" above 0 metres`);
    }
    for (const { at, size } of room.puddles ?? []) {
      if (at?.length !== 2 || !(size?.length === 2 && size.every((metres) => metres > 0))) errors.push(`a puddle in room "${roomName}" needs an "at" of 2 numbers and a "size" of 2 more than 0`);
    }
    for (const { area, count, colors } of room.litter ?? []) {
      if (area?.length !== 4 || !(count > 0) || !colors?.length) errors.push(`the "litter" in room "${roomName}" needs an "area" of 4 numbers, a "count" and a list of "colors"`);
    }
    if (room.tunnel) {
      problemsWithTunnel(room.tunnel).forEach((text) => errors.push(`the "tunnel" in room "${roomName}" ${text}`));
      const { toward } = room.tunnel;
      if (typeof toward === 'string' && !room.things?.[toward] && !room.spots?.[toward]) errors.push(`the "tunnel" in room "${roomName}" goes toward "${toward}", which is not in the room`);
    }
    for (const [shoalName, { model, count, size, area, depths }] of Object.entries(room.shoals ?? {})) {
      const right = typeof model === 'string' && count > 0 && size?.length === 3 && area?.length === 4 && depths?.length === 2;
      if (!right) errors.push(`shoal "${shoalName}" in room "${roomName}" needs a "model", a "count", a "size" of 3 numbers, an "area" of 4 and "depths" of 2`);
    }
    for (const [takeName, take] of Object.entries(room.takes ?? {})) {
      errors.push(...problemsWithTake(take, room.things ?? {}).map((text) => `the take "${takeName}" in room "${roomName}" ${text}`));
    }
    errors.push(...problemsWithMixes(room).map((text) => `${text} (room "${roomName}")`));
    errors.push(...problemsWithEndless(room).map((text) => `${text} (room "${roomName}")`));
    for (const [thingName, thing] of Object.entries(room.things ?? {})) {
      const where = `thing "${thingName}" in room "${roomName}"`;
      if (thing.like !== undefined) errors.push(`${where} is like "${thing.like}", which there isn't; name something as "room/thing", or a thing in the same room`);
      const sizes = ['box', 'model'].includes(thing.shape) || thing.model ? 3 : 2;
      if (!Array.isArray(thing.at)) errors.push(`${where} has no "at"`);
      if (thing.size?.length !== sizes) errors.push(`${where} needs a "size" of ${sizes} numbers`);
      if (thing.shape && !['card', 'panel', 'box', 'model', 'arm', 'mirror'].includes(thing.shape)) errors.push(`${where} has unknown shape "${thing.shape}"`);
      for (const key of ['round', 'wide']) if (thing[key] !== undefined && thing.shape !== 'mirror') errors.push(`${where} has "${key}", which only a mirror can have`);
      if (thing.wide !== undefined && !(thing.wide >= 1)) errors.push(`${where} needs "wide" to be 1 or more: how many times more than a flat mirror it shows`);
      checkLooks(thing.looks ?? {}, where, errors, thing.shape === 'arm' ? HANDS : LOOKS);
      if (thing.shape === 'arm') {
        if (!['left', 'right'].includes(thing.hand)) errors.push(`${where} is an arm, so it needs "hand": "left" or "right"`);
        for (const [look, value] of Object.entries(thing.looks ?? {})) if (value?.holds && value.holds.length !== 2) errors.push(`${where}: "holds" in the look "${look}" needs to be [right, up] in metres from the wrist`);
        for (const [look, value] of Object.entries(thing.looks ?? {})) if (value?.ahead !== undefined && !(Math.abs(value.ahead) < 90)) errors.push(`${where}: "ahead" in the look "${look}" needs to be degrees, below 90`);
      }
      if (thing.strip && !(thing.strip.frames > 0 && thing.strip.size?.length === 2 && typeof thing.strip.art === 'string')) errors.push(`${where} needs its "strip" to have "art", "frames" and a "size" in metres`);
      if (thing.shapes && !thing.model) errors.push(`${where} has "shapes", so it needs a "model" they are changes of`);
      if (thing.blink !== undefined && typeof lookOf(thing.blink)?.art !== 'string') errors.push(`${where} needs "blink" to be an art file`);
      if (thing.light) {
        const known = ['reach', 'color', 'strength', 'aim', 'spread', 'up', 'bounce', 'shadows', 'within', 'evenly'];
        for (const key of Object.keys(thing.light)) {
          if (!known.includes(key)) errors.push(`${where} has a "light" with an unknown setting "${key}"; use ${known.join(', ')}`);
        }
        if (!(thing.light.reach > 0)) errors.push(`${where} has a "light" that needs a "reach" in metres`);
        const { aim, shadows, within, evenly } = thing.light;
        if (evenly !== undefined) {
          if (!aim) errors.push(`${where} has a "light" that shines "evenly", so it needs an "aim"`);
          for (const name of [evenly].flat()) if (!room.things[name]) errors.push(`${where} lights "${name}" evenly, which is not in the room; name a thing, or a list of them`);
        }
        if (within !== undefined && within?.length !== 4) errors.push(`${where} has a "light" that needs "within" to be [west, south, east, north] in metres`);
        if (shadows && !aim) errors.push(`${where} has a "light" with "shadows", so it needs an "aim"`);
        if (typeof aim === 'string' && !AIMS.includes(aim) && !room.things[aim] && !room.spots?.[aim]) errors.push(`${where} aims its light at "${aim}", which is not in the room; use a place, a thing, a spot, or ${AIMS.join(', ')}`);
      }
      if (thing.on !== undefined && !room.things[thing.on]) errors.push(`${where} is on "${thing.on}", which is not in the room`);
      if (thing.on !== undefined && isOnItself(room.things, thingName)) errors.push(`${where} is on something that is on it`);
      if (thing.with !== undefined && !room.things[thing.with]) errors.push(`${where} is there with "${thing.with}", which is not in the room`);
      for (const pose of [thing.during ?? []].flat()) if (!lookOf(room.things[thing.with]?.looks?.[pose])) errors.push(`${where} is there "during" the pose "${pose}", so it needs to be "with" someone who has that in "looks"`);
      if (room.things[thing.with]?.with !== undefined) errors.push(`${where} is there with "${thing.with}", which comes and goes with something itself; name that instead`);
      if (thing.part !== undefined && !VEHICLE_PARTS.includes(thing.part)) errors.push(`${where} has unknown part "${thing.part}"; use ${VEHICLE_PARTS.join(', ')}`);
      for (const key of ['part', 'upright']) if (thing[key] !== undefined && !thing.on) errors.push(`${where} has "${key}", so it needs to be "on" something`);
      if (thing.fastest !== undefined && !(thing.part === 'needle' && thing.fastest > 0)) errors.push(`${where} has "fastest", so it needs to be a "needle", and that a speed in kilometres an hour`);
      if (thing.gears !== undefined && !(thing.part === 'needle' && thing.gears.length && thing.gears.every?.((top, i) => top > (thing.gears[i - 1] ?? 0)))) errors.push(`${where} has "gears", so it needs to be a "needle", and those a list of speeds in kilometres an hour that go up`);
      if (thing.hinge !== undefined && !['left', 'back'].includes(thing.hinge)) errors.push(`${where} needs "hinge" to be "left", for a door, or "back", for a lid`);
      if (['springs', 'dangles', 'slips'].filter((key) => thing[key]).length > 1) errors.push(`${where} can only have one of "springs", "dangles" and "slips"`);
      if (thing.springs !== undefined && typeof thing.springs !== 'boolean') errors.push(`${where} needs "springs" to be true or false`);
      if (thing.dangles !== undefined && typeof thing.dangles !== 'boolean' && !(thing.dangles > 0 && thing.dangles <= 1)) errors.push(`${where} needs "dangles" to be true, or from 0 to 1 for how stiffly it hangs`);
      if (thing.slips !== undefined && !(thing.slips?.length === 2 && thing.slips.every((metres) => metres >= 0))) errors.push(`${where} needs "slips" to be [to each side, to the front and back] in metres`);
      const swings = thing.dangles && thing.hangs && (thing.shape ?? 'card') === 'card'; // a flat picture that hangs from its top
      if ((thing.springs || thing.dangles || thing.slips) && !swings && !['model', 'box'].includes(thing.shape)) errors.push(`${where} has some give in it, so it needs to be a "model" or a "box", or, if it "dangles", a flat picture that "hangs"`);
      if (thing.strip?.inside !== undefined && (thing.shape !== 'arm' || typeof thing.strip.inside !== 'string')) errors.push(`${where} has an "inside" in its "strip", so it needs to be an arm, and that an art file`);
      if (thing.swing !== undefined && typeof thing.swing !== 'number') errors.push(`${where} needs "swing" in degrees`);
      if (thing.gathers !== undefined && (!['left', 'right'].includes(thing.gathers) || thing.shape !== 'panel' || !thing.model)) errors.push(`${where} "gathers" to "left" or "right", as a panel with a model`);
      if (thing.drifts !== undefined && !(Array.isArray(thing.drifts) && thing.drifts.length === 2 && thing.drifts.every((value) => value > 0))) errors.push(`${where} needs "drifts" to be [degrees, seconds]`);
      if (thing.cloth && !(thing.shape === 'model' && thing.cloth.folds >= 0 && thing.size?.length === 3)) errors.push(`${where} is cloth, so it needs "shape": "model", a "size" with a depth, and "folds" in metres`);
      if (thing.catches !== undefined && !(thing.catches === true || (thing.catches > 0 && thing.catches <= thing.size?.[1]))) errors.push(`${where} needs "catches" to be true, or how high its flat part is, in metres`);
      if (thing.catches && !['model', 'box'].includes(thing.shape)) errors.push(`${where} "catches" loose pieces, so it needs to be a "model" or a "box"`);
      if (thing.covers && !(thing.covers.length === 2 && thing.covers.every((metres) => metres > 0))) errors.push(`${where} needs "covers" to be [width, depth] in metres, or false for no shadow`);
      if (thing.inside !== undefined) checkInside(thing.inside, where, errors);
      if (thing.model && !['model', 'panel'].includes(thing.shape)) errors.push(`${where} has a "model", so it needs "shape": "model", or "panel" for a door`);
      if (thing.shape === 'model' && !thing.model && !thing.art && !thing.rope && !thing.cloth) errors.push(`${where} needs a "model" file, or "art" to puff up into one`);
      if (thing.views) {
        for (const [view, path] of Object.entries(thing.views)) {
          if (!VIEWS[view]) errors.push(`${where} has unknown view "${view}"; use ${list(VIEWS)}`);
          const { art, looks = {}, blink, left } = lookOf(path) ?? {};
          if (typeof art !== 'string') errors.push(`${where}: the view "${view}" needs an art file`);
          if (left !== undefined && typeof left !== 'string') errors.push(`${where}: the view "${view}" needs "left" to be an art file`);
          if (blink !== undefined && typeof lookOf(blink)?.art !== 'string') errors.push(`${where}: the view "${view}" needs "blink" to be an art file`);
          checkLooks(looks, `${where}, seen from the view "${view}"`, errors);
        }
        if ((thing.shape ?? 'card') !== 'card') errors.push(`${where} has "views", which only a card can have`);
        if (thing.facing === undefined) errors.push(`${where} has "views", so it needs a "facing"`);
      } else if (thing.facing === 'camera') errors.push(`${where} is "facing" the camera, which needs "views" to turn with`);
      for (const { view, steps } of thing.gestures ?? []) {
        if (view !== 'front' && !thing.views?.[view]) errors.push(`${where} has a gesture for the view "${view}", which it does not have`);
        const right = Array.isArray(steps) && steps.length && steps.every(([path, seconds]) => typeof path === 'string' && seconds > 0);
        if (!right) errors.push(`${where} has a gesture that needs "steps", each an art file and its seconds`);
      }
      for (const { from, to, art, frames = 4 } of thing.changes ?? []) {
        if (![from, to, art].every((path) => typeof path === 'string') || !(frames > 0)) errors.push(`${where} has one of "changes" that needs "from", "to" and "art", each an art file`);
        const known = [thing, ...otherPictures({ ...thing, changes: [] })].map((look) => look?.art);
        for (const path of [from, to]) if (!known.includes(path)) errors.push(`${where} has one of "changes" with ${path}, which it never shows`);
      }
      if (thing.crisp !== undefined && typeof thing.crisp !== 'boolean') errors.push(`${where} needs "crisp" to be true or false`);
      if (thing.crisp && (thing.shape ?? 'card') !== 'card') errors.push(`${where} is "crisp", which only a card can be`);
      if (thing.stride !== undefined && !(thing.stride > 0)) errors.push(`${where} needs "stride" in metres`);
      if (thing.pace !== undefined && !([thing.pace].flat().length <= 2 && [thing.pace].flat().every((speed) => speed > 0))) errors.push(`${where} needs "pace" in metres a second, for walking, or for walking and hurrying: [1.2, 3.4]`);
      if (thing.eyes && !thing.eyes.every((eye) => eye?.length === 3)) errors.push(`${where} needs "eyes" to be a list of [x, y, how many pixels]`);
      if (![undefined, true, false, 'seated'].includes(thing.idle)) errors.push(`${where} needs "idle" to be true or "seated"`);
      if (thing.settles !== undefined && !(thing.settles >= 0 && thing.idle === true)) errors.push(`${where} needs "settles" in seconds, and "idle": true`);
      if (thing.gestures && !thing.idle) errors.push(`${where} has "gestures", so it needs "idle": true`);
      if (thing.sides && thing.shape !== 'box') errors.push(`${where} has "sides", which only a box can have`);
      for (const [side, value] of Object.entries(thing.sides ?? {})) {
        if (!SIDES.includes(side)) errors.push(`${where} has unknown side "${side}"; use ${SIDES.join(', ')}`);
        if (typeof lookOf(value)?.art !== 'string') errors.push(`${where}: the side "${side}" needs an art file`);
      }
      if (room.spots?.[thingName]) errors.push(`${where} has the same name as a spot`);
    }
  }
}

function checkPools({ pools = {}, title, about, people, desk }, errors) {
  for (const [name, entries] of Object.entries(pools)) {
    if (!Array.isArray(entries) || !entries.length) {
      errors.push(`the pool "${name}" has no entries; it needs a list of at least one`);
      continue;
    }
    entries.forEach((entry, i) => {
      const where = `entry ${i + 1} in the pool "${name}"`;
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return errors.push(`${where} should look like { "text": "…" }`);
      for (const [key, words] of Object.entries(entry)) {
        if (typeof words !== 'string' || !words.trim()) {
          errors.push(`${where} needs "${key}" to be words`);
          continue;
        }
        const missing = key === 'voice' ? [] : missingLetters(words);
        if (missing.length) errors.push(`the lettering has no ${quoted(missing)} in "${words}", ${where}`);
        if (blanksIn(words).length) errors.push(`${where} has braces in "${key}"; only the words in scenes can use a pool`);
      }
    });
  }
  for (const { blank } of blanksIn({ title, about, people, desk })) errors.push(`${blank} is not in a scene; only the words in scenes can use a pool`);
}

/** Does this {pool.key} name something that every entry has? A voice can still be missing. */
function checkBlank({ pool, key, blank }, pools, problem) {
  const entries = pools[pool];
  if (!pool) return problem(`${blank} should name a pool and what to take from it, such as {greeting.text}`);
  if (!entries) return problem(`there is no pool "${pool}" for ${blank}${Object.keys(pools).length ? `; the pools are ${list(pools)}` : ''}`);
  if (key === 'voice') return;
  const without = entries.flatMap((entry, i) => (key in entry ? [] : [i + 1]));
  if (without.length === entries.length) {
    const known = [...new Set(entries.flatMap(Object.keys))];
    problem(`the pool "${pool}" has no "${key}" for ${blank}; it has ${known.join(', ')}`);
  } else if (without.length) problem(`${blank} needs "${key}" in every entry of the pool "${pool}"; it is missing in ${without.join(', ')}`);
}

/** Is what is "inside" a thing given as the renderer needs it? */
function checkInside({ outline, letsIn = 0 }, where, errors) {
  const right = Array.isArray(outline) && outline.length > 1 && outline.every((row) => row?.length === 4 && row.every(Number.isFinite) && row[1] > 0 && row[2] < row[3]);
  if (!right) errors.push(`${where} needs "inside" to have an "outline" of two or more [height, half as wide as it is there, front, back] in metres`);
  else if (outline.some(([height], i) => i && height <= outline[i - 1][0])) errors.push(`${where} needs the "outline" of its "inside" from the bottom up`);
  if (!(letsIn >= 0 && letsIn <= 1)) errors.push(`${where} needs "letsIn" to be from 0 for no light to 1 for all of it`);
}

function checkLooks(looks, where, errors, known = LOOKS) {
  for (const [look, value] of Object.entries(looks)) {
    if (!known.includes(look)) errors.push(`${where} has unknown look "${look}"; use ${known.join(', ')}`);
    if (typeof lookOf(value)?.art !== 'string') errors.push(`${where}: the look "${look}" needs an art file`);
    if (value?.talk && (['walk', 'approach', 'cross', 'depart', 'leave', 'talk'].includes(look) || typeof lookOf(value.talk).art !== 'string')) errors.push(`${where}: the "talk" in the look "${look}" needs an art file, and only a pose can have one`);
    if (value?.left !== undefined && (!FLIPPED.includes(look) || typeof value.left !== 'string')) errors.push(`${where}: the "left" in the look "${look}" needs an art file, and only ${FLIPPED.join(', ')} can have one`);
    if (value?.steps !== undefined && !(value.steps > 0 && value.frames > 1)) errors.push(`${where}: the look "${look}" needs "steps" above 0, and more than one of "frames"`);
    for (const { frames = 1, order } of [value, value?.talk].filter((one) => one?.order !== undefined)) {
      const right = Array.isArray(order) && order.length && order.every((n) => Number.isInteger(n) && n >= 0 && n < frames);
      if (!right) errors.push(`${where}: the look "${look}" has an "order" that must list its "frames", counting from 0`);
    }
  }
}

/** Does following what a thing is on, and what that is on, lead back to it? */
function isOnItself(things, name) {
  const seen = new Set();
  for (let next = name; next !== undefined && things[next]; next = things[next].on) {
    if (seen.has(next)) return true;
    seen.add(next);
  }
  return false;
}

function checkScenes(scenario, rooms, errors, todo) {
  const reached = routes(scenario);
  const inRoom = roomsByScene(scenario, reached);
  const { pools = {} } = scenario;

  for (const [id, scene] of Object.entries(scenario.scenes)) {
    const problem = (text) => errors.push(`scene "${id}": ${text}`);
    const words = (text) => {
      const missing = missingLetters(text ?? '');
      if (missing.length) problem(`the lettering has no ${quoted(missing)} in "${text}"`);
    };
    if (!reached.has(id)) problem('nothing leads here');
    for (const blank of blanksIn(scene)) checkBlank(blank, pools, problem);
    if (scene.chapter && !fitsChoice(restartLabel({ id: 'checkpoint' }, scene.chapter))) problem(`the "chapter" is too long for its button: "${scene.chapter}"`);
    if (scene.chapter) words(scene.chapter);
    if (scene.room && !rooms[scene.room]) problem(`there is no room "${scene.room}" in stage.json`);

    const room = rooms[inRoom.get(id)];
    if (scene.spot && room && !room.spots?.[scene.spot]) problem(`there is no spot "${scene.spot}"`);
    const context = { scenario, rooms, room, problem, words };
    for (const beat of scene.beats ?? []) checkBeat(beat, context);
    if ((scene.beats ?? []).flatMap(beatsInside).some(hasSpared)) problem('"spared" cannot be inside another beat');

    const { question } = scene;
    const ways = [question, scene.result, scene.next].filter(Boolean).length;
    if (ways !== 1) problem('needs exactly one of "question", "result" or "next"');
    if (question) checkQuestion(scene, context);
    for (const { next, label } of exits(scene)) {
      if (!scenario.scenes[next]) problem(`${label ? `"${label}"` : '"next"'} leads to "${next}", which does not exist`);
    }
    if (scene.result) {
      if (!RESULTS.includes(scene.result)) problem(`"result" must be one of ${RESULTS.join(', ')}`);
      if (scene.result === 'failure' && !scenario.scenes[scene.explainFrom]?.question) {
        problem('a failure needs "explainFrom" naming the scene that asked the question');
      }
      if (scene.result === 'unfinished') todo.push(`the story stops at "${id}"`);
      (scene.report ?? []).forEach(words);
    }
  }
  for (const { pool, key } of blanksIn(scenario.scenes)) {
    const silent = key === 'voice' ? (pools[pool] ?? []).filter(({ voice }) => !voice).length : 0;
    if (silent) todo.push(`${silent} ${silent === 1 ? 'phrase' : 'phrases'} in the pool "${pool}" ${silent === 1 ? 'has' : 'have'} no voice yet`);
  }
}

/** Without hearts nothing may ask for them. */
function countHearts({ hearts, scenes }, errors) {
  const needsThem = Object.values(scenes).some(({ beats = [] }) => beats.some((beat) => hasSpared(beat) || heartsIn(beat).length));
  if (hearts === undefined && needsThem) errors.push('a scene has a "heart" or "spared" beat, but scenario.json does not say how many "hearts" there are');
  if (hearts !== undefined && !(Number.isInteger(hearts) && hearts >= 1 && hearts <= MOST_HEARTS)) errors.push(`"hearts" should be a whole number from 1 to ${MOST_HEARTS}`);
}

/** Do hearts break where they should, and does anybody who loses the last one see how it ends? */
function checkHearts(scenario, errors, todo) {
  const { scenes, start } = scenario;
  for (const { scene, label } of freeAnswers(scenario)) errors.push(`scene "${scene}": "${label}" is wrong but takes no heart; put { "heart": "lose" } at the moment it hurts`);
  const early = neverWhole(scenario);
  if (early.length) todo.push(`too few questions come before ${quoted(early)} to lose the other hearts, so only somebody who begins with fewer sees the end`);
  let id = start;
  const seen = new Set();
  while (scenes[id] && !scenes[id].question && !scenes[id].chapter && !seen.has(id)) {
    seen.add(id);
    id = scenes[id].next;
  }
  if (!scenes[id]?.chapter) errors.push('with "hearts", a scene before the first question needs a "chapter", where the player starts again after losing them all');
}

function checkQuestion(scene, { problem, words, ...context }) {
  const { question } = scene;
  const type = questionTypes[typeOf(question)];
  if (!type) return problem(`unknown question type "${question.type}"; use ${list(questionTypes)}`);
  const found = everyFilling(question, context.scenario.pools).flatMap((filled) => type.problems(filled));
  new Set(found).forEach((text) => problem(`the question ${text}`));
  if (!question.prompt) problem('the question has no "prompt"');
  if (!scene.explanation) problem('needs an "explanation", the punchline after a wrong answer');
  [question.prompt, scene.explanation, ...question.options.flatMap((o) => [o.label, o.reply])].forEach(words);
  if (question.timer) {
    if (!(question.timer.seconds > 0)) problem('the timer needs "seconds"');
    if (!question.timer.next) problem('the timer needs a "next" scene for when time runs out');
    if (type.allAnswers(question).some(({ next }) => next === question.timer.next)) {
      problem('running out of time needs its own scene');
    }
    for (const beat of question.timer.waiting ?? []) checkBeat(beat, { problem, words, ...context });
  }
}

function checkBeat(beat, context) {
  const { scenario, problem, words } = context;
  const type = beatType(beat);
  const items = scenario.desk?.items ?? {};
  switch (type) {
    case undefined:
      return problem(`does not understand ${JSON.stringify(beat)}; a beat uses one of ${list(beatTypes)}`);
    case 'line':
      if (!scenario.people[beat.speaker]) problem(`"${beat.speaker}" speaks but is not in "people"`);
      return words(beat.line);
    case 'text':
      if (!Array.isArray(beat.text)) return problem('"text" must be a list of lines');
      return beat.text.forEach(words);
    case 'together':
    case 'inOrder':
      return beat[type].forEach((inner) => checkBeat(inner, context));
    case 'background':
      if (!isBeats(beat.background) || !isBeats(beat.until)) return problem('"background" and "until" must both be lists of beats');
      if (beat.background.some(isMoreThanChat)) problem('people in the "background" are cut off at any moment, so they can only use lines, pauses, and the moves pose and face');
      return beatsInside(beat).forEach((inner) => checkBeat(inner, context));
    case 'desk': {
      const item = items[beat.item];
      if (!item) return problem(`there is no "${beat.item}" on the desk`);
      const { commands } = itemKinds[item.kind];
      if (!commands[beat.desk]) problem(`a ${item.kind} cannot "${beat.desk}"; it can ${list(commands)}`);
      return;
    }
    case 'waitFor': {
      const [name, event] = beat.waitFor.split('.');
      if (!items[name]) return problem(`waits for "${name}", which is not on the desk`);
      const { events } = itemKinds[items[name].kind];
      if (!events.includes(event)) problem(`waits for "${beat.waitFor}"; a ${items[name].kind} only has ${events.join(', ')}`);
      return;
    }
    case 'sound':
      if (![undefined, true, false].includes(beat.loops)) problem(`"loops" should be true from now on, or false for no longer, not ${JSON.stringify(beat.loops)}`);
      return;
    case 'heart':
      if (!(beat.heart in HEART_BEATS)) problem(`a heart cannot "${beat.heart}"; it can ${list(HEART_BEATS)}`);
      return;
    case 'move':
      return checkMove(beat, context);
    case 'through':
      return checkSettings(beat, 'through', doorway, context);
  }
}

const hasSpared = (beat) => Boolean(beat.spared) || beatsInside(beat).some(hasSpared);

const isBeats = (beats) => Array.isArray(beats) && beats.length > 0;

/** Would it look wrong to break this off half way? */
const isMoreThanChat = (beat) => {
  const type = beatType(beat);
  if (['together', 'inOrder'].includes(type)) return beat[type].some(isMoreThanChat);
  return !['line', 'pause'].includes(type) && !['pose', 'face'].includes(beat.move);
};

function checkMove(beat, { rooms, room, problem }) {
  const move = moves[beat.move];
  if (!move) return problem(`there is no move "${beat.move}"; the moves are ${list(moves)}`);
  checkSettings(beat, beat.move, move.settings, { rooms, room, problem });
}

/** Does something that happens have all the settings it needs, and no others? */
function checkSettings(beat, name, settings, { rooms, room, problem }) {
  if (!room) return problem(`uses the move "${name}" before any scene has set a "room"`);
  const say = (text) => problem(`${name}: ${text}`);
  for (const key of Object.keys(beat)) {
    if (!settings[key] && !NOT_SETTINGS.includes(key)) say(`has no setting "${key}"; it has ${list(settings)}`);
  }
  const people = new Map(Object.entries(room.things ?? {}));
  const isPlace = (value) =>
    Array.isArray(value)
      ? [2, 3].includes(value.length) && value.every((n) => typeof n === 'number')
      : value === 'camera' || Boolean(room.spots?.[value] || room.things?.[value] || ownerOf(value, people));
  const tests = {
    thing: (value) => Boolean(room.things?.[value]) || `there is no thing "${value}" in this room`,
    shoal: (value) => Boolean(room.shoals?.[value]) || `there is no shoal "${value}" in this room`,
    take: (value) => Boolean(room.takes?.[value]) || `there is no take "${value}" in this room`,
    part: (value) => Boolean(room.takes?.[beat.take]?.marks?.[value]) || `the take "${beat.take}" has no mark "${value}"`,
    room: (value) => Boolean(rooms[value]?.tunnel) || `there is no room "${value}" with a "tunnel"`,
    place: (value) => isPlace(value) || `there is no spot or thing "${value}" in this room`,
    places: (value) => (Array.isArray(value) && value.every(isPlace)) || `${JSON.stringify(value)} is not a list of places`,
    point: (value) => (Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === 'number')) || `${JSON.stringify(value)} should be 3 numbers`,
    flag: (value) => typeof value === 'boolean' || `${JSON.stringify(value)} should be true or false`,
    number: (value) => typeof value === 'number' || `${JSON.stringify(value)} should be a number`,
    seconds: (value) => (typeof value === 'number' && value >= 0) || `${JSON.stringify(value)} should be a number of seconds`,
    color: (value) => /^#[0-9a-f]{6}$/i.test(value) || `"${value}" should look like #aabbcc`,
    art: (value) => (typeof value === 'string' && isFile(value)) || `${JSON.stringify(value)} should be an art file`,
    recording: (value) => (typeof value === 'string' && isFile(value)) || `${JSON.stringify(value)} should be a sound file`,
    choice: (value, spec) => spec.choices.includes(value) || `"${value}" should be one of ${spec.choices.join(', ')}`,
  };
  for (const [key, spec] of Object.entries(settings)) {
    if (beat[key] === undefined) {
      if (spec.required) say(`needs "${key}"`);
      continue;
    }
    const result = tests[spec.type](beat[key], spec);
    if (result !== true) say(result);
  }
}

/** A scene without a "room" carries on in the one before it. */
function roomsByScene(scenario, reached) {
  const found = new Map();
  const visit = (id, before) => {
    const scene = scenario.scenes[id];
    if (!scene || found.has(id)) return;
    const room = scene.room ?? before;
    found.set(id, room);
    for (const { next } of exits(scene)) visit(next, room);
  };
  if (reached.size) visit(scenario.start, undefined);
  return found;
}

async function checkFiles(name, scenario, rooms, errors, todo) {
  const art = new Map();
  const onDisk = (path) => join(ROOT, resolvePath(name, path));
  for (const { path } of artPaths(scenario, rooms)) {
    if (!existsSync(onDisk(path))) errors.push(`the art file ${path} does not exist`);
    else if (path.endsWith('.js')) {
      try {
        const drawn = drawnArt(await import(pathToFileURL(onDisk(path)).href));
        drawn.frame(0);
        art.set(path, drawn);
      } catch (error) {
        errors.push(`the art file ${path} does not draw: ${error.message}`);
      }
    }
  }
  for (const path of modelPaths(rooms)) {
    if (!existsSync(onDisk(path))) {
      errors.push(`the model file ${path} does not exist`);
      continue;
    }
    try {
      const file = JSON.parse(readFileSync(onDisk(path), 'utf8'));
      const problems = problemsWith(file);
      errors.push(...problems.map((problem) => `the model file ${path} ${problem}`));
      if (!problems.length) art.set(path, modelArt(file));
    } catch (error) {
      errors.push(`the model file ${path} is not valid JSON: ${error.message}`);
    }
  }
  // A picture of another height would be squashed to fit the thing. Its width may
  // differ, for a long step or an arm held out: the middle stays where it is.
  for (const thing of Object.values(rooms).flatMap((room) => Object.values(room.things ?? {}))) {
    const usual = imageSize(onDisk, thing);
    for (const look of otherPictures({ ...thing, limb: undefined })) { // a bare arm is longer than the hand on it
      const size = imageSize(onDisk, look);
      const fits = usual && size && (isFlat(thing) ? size[1] === usual[1] : String(size) === String(usual));
      if (usual && size && !fits) {
        errors.push(`${look.art} is ${size.join(' x ')} pixels a frame but ${thing.art} is ${usual.join(' x ')}; ${isFlat(thing) ? 'they must be as tall' : 'they must match'}`);
      }
    }
  }
  // These are copied pixel for pixel, so they must be the right size.
  const { desk = {} } = scenario;
  const fits = (picture, test, wanted) => {
    const size = imageSize(onDisk, picture);
    if (size && !test(...size)) errors.push(`${picture.art} is ${size.join(' x ')} pixels a frame; it must be ${wanted}`);
  };
  const exactly = (picture, { width, height }) =>
    fits(picture, (w, h) => w === width && h === height, `${width} x ${height}`);
  const within = (picture, { width, height }) =>
    fits(picture, (w, h) => w <= width && h <= height, `at most ${width} x ${height}`);
  exactly(desk, SCREEN);
  for (const beat of allBeats(scenario)) if (beat.move === 'cover') exactly(beat, FEED);
  for (const monitor of Object.values(desk.monitors ?? {})) exactly(monitor, SIDE_SIZE);
  for (const { kind, looks = {} } of Object.values(desk.items ?? {})) {
    for (const [look, value] of Object.entries(looks)) {
      within(lookOf(value), look === 'open' ? LARGEST_PAGE : itemKinds[kind]?.size ?? SCREEN);
    }
  }
  for (const sound of soundNames(scenario)) {
    if (isFile(sound) ? !existsSync(onDisk(sound)) : !sounds[sound]) errors.push(`there is no sound "${sound}"`);
  }

  const boxes = Object.values(rooms).flatMap((room) =>
    Object.entries(room.things ?? {}).filter(([, thing]) => !thing.art && !thing.sides && !thing.model && !thing.strip && !thing.rope && !thing.cloth).map(([thing]) => thing),
  );
  if (boxes.length) todo.push(`${boxes.length} things have no art yet: ${boxes.join(', ')}`);
  for (const [id, item] of Object.entries(scenario.desk?.items ?? {})) {
    if (item.pictureOf && !item.art) todo.push(`the ${id} still needs its picture: ${item.pictureOf}`);
  }
  const count = (pattern) => JSON.stringify(scenario.scenes).match(pattern)?.length ?? 0;
  const spoken = count(/"(line|reply)":/g);
  const silent = spoken - count(/"voice":/g);
  if (silent > 0) todo.push(`${silent} of ${spoken} spoken lines have no voice yet`);
  return art;
}

/** Width and height of one frame of a PNG, or null if this is not one. */
/** People and pictures: they are drawn as wide as their picture asks for. */
const isFlat = ({ shape = 'card' }) => shape === 'card';

function imageSize(onDisk, { art, frames = 1 }) {
  if (!art?.endsWith('.png') || !existsSync(onDisk(art))) return null;
  const file = readFileSync(onDisk(art));
  return [file.readUInt32BE(16) / frames, file.readUInt32BE(20)];
}

/** Every way to an ending, and to the scenes that are on none of those. With the first entry of every pool: playOtherEntries() tries the rest. */
function playEveryRoute(scenario, rooms, art, errors) {
  for (const [id, answers] of tours(scenario)) {
    const movement = watchMovement((text) => errors.includes(text) || errors.push(text));
    let there = false;
    const onScene = ({ sceneId }) => (there ||= sceneId === id);
    const game = new Game({ scenario, rooms, art, onMove: (move) => movement.starts(game, move), onScene, pick: () => 0 });
    let frame = 0;
    try {
      // Drawing every frame is slow; a couple a second still catches mistakes.
      autoplay(game, answers, ({ player }) => there && ['question', 'ending'].includes(player.phase), () => {
        movement.frame(game);
        if (frame++ % 6 === 0) game.draw();
      });
      game.draw();
    } catch (error) {
      errors.push(`playing through to "${id}": ${error.message}`);
    }
  }
}

/** Each entry after the first, on the shortest route through the first scene that needs its pool. */
function playOtherEntries(scenario, rooms, art, errors) {
  const { scenes, pools = {} } = scenario;
  const reached = [...routes(scenario).keys()];
  for (const [name, entries] of Object.entries(pools)) {
    const scene = reached.find((id) => blanksIn(scenes[id]).some(({ pool }) => pool === name));
    const answers = routeThrough(scenario, scene);
    if (!answers) continue;
    for (let entry = 1; entry < entries.length; entry++) {
      const game = new Game({ scenario, rooms, art, pick: (pool) => (pool === name ? entry : 0) });
      let asked = null;
      try {
        autoplay(game, answers, ({ player }) => player.phase === 'ending', ({ player }) => {
          if (player.question && player.question !== asked) game.draw();
          asked = player.question;
        });
        game.draw();
      } catch (error) {
        errors.push(`playing with entry ${entry + 1} of the pool "${name}": ${error.message}`);
      }
    }
  }
}

const list = (object) => Object.keys(object).join(', ');
const quoted = (letters) => letters.map((letter) => `"${letter}"`).join(', ');
