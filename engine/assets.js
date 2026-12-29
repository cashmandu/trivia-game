// Finds a scenario's art and sound. Art is either an image file or a small
// JavaScript file that draws pixels; both end up as Surfaces.

import { Surface, CLEAR, pack } from './surface.js';
import { solidFrom } from './solids.js';
import { beatType, beatsInside, recordingsOf } from './beats.js';
import { lookOf, otherPictures } from './looks.js';
import { kindsIn } from './mixes.js';
import { blanksIn, everyFilling } from './pools.js';
import { itemKinds } from '../interface/desk-items/index.js';

const SOLID = 128; // image pixels fainter than this become clear
const AT_ONCE = 16; // files being fetched
const PAUSES = [0.2, 0.5, 1, 2, 4]; // seconds before each new try to fetch one

/** A room's floors, ceilings and walls. */
export const surfacesOf = ({ floors = [], ceilings = [], walls = [] }) => [...floors, ...ceilings, ...walls];

/** Every art path a scenario mentions, without repeats. */
export function artPaths(scenario, rooms) {
  const { desk = {} } = scenario;
  const things = Object.values(rooms).flatMap((room) => [...Object.values(room.things ?? {}), ...kindsIn(room)]);
  const items = Object.values(desk.items ?? {});
  const withArt = [
    ...things,
    ...things.flatMap(({ strip }) => (strip ? [strip, ...(strip.inside ? [{ ...strip, art: strip.inside }] : [])] : [])),
    ...Object.values(rooms).flatMap(surfacesOf),
    ...Object.values(rooms).map(({ tunnel }) => tunnel?.end ?? {}),
    ...items,
    ...[...things, ...items].flatMap((one) => [...otherPictures(one), ...Object.values(one.sides ?? {}).map(lookOf)]),
    ...allBeats(scenario).filter((beat) => beat.move),
    desk,
    ...Object.values(desk.monitors ?? {}),
    ...Object.values(scenario.people).flatMap(({ faces }) => Object.values(faces ?? {}).map(lookOf)),
  ];
  const paths = [
    ...withArt.map(({ art, frames, order, framesPerSecond, steps, rows }) => ({ path: art, frames, order, framesPerSecond, steps, rows })),
    ...Object.values(scenario.people).map((person) => ({ path: person.portrait })),
  ].filter(({ path }) => path);
  return [...new Map(paths.map((entry) => [entry.path, entry])).values()];
}

/** Every beat in a scenario, including those inside others. */
export function allBeats(scenario) {
  const inside = (beats = []) => beats.flatMap((beat) => [beat, ...inside(beatsInside(beat))]);
  return Object.values(scenario.scenes ?? {}).flatMap(({ beats, question }) => [
    ...inside(beats),
    ...inside(question?.timer?.waiting),
  ]);
}

/** Every voice and sound a scenario plays, with those of its pools and of the things on its desk. */
export function soundNames(scenario) {
  const { pools = {} } = scenario;
  const names = new Set(Object.values(pools).flat().map((entry) => entry?.voice).filter((voice) => typeof voice === 'string'));
  const addVoice = (voice) => {
    for (const name of everyFilling(voice, pools)) if (name && !blanksIn(name).length) names.add(name);
  };
  for (const beat of allBeats(scenario)) {
    addVoice(beat.voice);
    if (beatType(beat) === 'sound') names.add(beat.sound);
    for (const name of recordingsOf(beat)) names.add(name);
  }
  for (const { question } of Object.values(scenario.scenes)) {
    for (const option of question?.options ?? []) addVoice(option.voice);
  }
  for (const { kind } of Object.values(scenario.desk?.items ?? {})) {
    for (const sound of itemKinds[kind]?.sounds ?? []) names.add(sound);
  }
  return [...names];
}

export const isFile = (name) => /\.\w+$/.test(name);

/** "shared/..." means the shared folder; anything else, the scenario's own. */
export const resolvePath = (scenarioName, path) =>
  path.startsWith('shared/') ? path : `scenarios/${scenarioName}/${path}`;

/** Wrap an art file's draw() so it hands out finished Surfaces. */
export function drawnArt({ size, draw }) {
  const frame = (time = 0, thing = null) => {
    const surface = new Surface(...size);
    draw(surface, { time, thing });
    return surface;
  };
  return { frame, piece: () => frame() };
}

/** An image, or a strip of equal frames side by side, in one or more rows. With steps, it goes on as whoever it shows walks. */
export function imageArt(whole, { frames = 1, order, framesPerSecond = 6, steps, rows = 1 }) {
  const columns = Math.ceil(frames / rows);
  const [width, height] = [whole.width / columns, whole.height / rows];
  const cut = Array.from({ length: frames }, (_, i) => {
    const surface = new Surface(width, height);
    surface.copy(whole, -(i % columns) * width, -Math.floor(i / columns) * height);
    return surface;
  });
  const turns = order ? order.map((n) => cut[n]) : cut; // a picture that shows more than once is kept once
  return {
    frame: (time = 0, thing = null) => turns[Math.floor(steps ? ((thing?.steps ?? 0) / steps) * turns.length : (thing?.clock ?? time) * framesPerSecond + 1e-6) % turns.length],
    piece: (n) => cut[n % frames],
  };
}

/** The 3D shapes a scenario uses, each a model file. */
export const modelPaths = (rooms) => [
  ...new Set(
    Object.values(rooms)
      .flatMap((room) => [...Object.values(room.things ?? {}), ...Object.values(room.shoals ?? {}), ...kindsIn(room)])
      .flatMap(({ model, shapes = [] }) => [model, ...shapes])
      .filter(Boolean),
  ),
];

/** A model file, read and ready to draw. It is kept with the art, under its path. */
export const modelArt = (file) => ({ solid: solidFrom(file) });

/**
 * Browser only: fetch every picture and model. What comes back can be handed to
 * a painter, so that nobody has to fetch it again. artFrom() makes it art. root
 * is the address of the game folder.
 */
export async function fetchArt(scenarioName, scenario, rooms, root) {
  const files = new Map();
  const address = (path) => new URL(resolvePath(scenarioName, path), root).href;
  const wanted = [...artPaths(scenario, rooms), ...modelPaths(rooms).map((path) => ({ path, model: true }))];
  await fetchEach(wanted, async (entry) => {
    const { path, model } = entry;
    if (model) files.set(path, { model: await fetched(address(path), 'json') });
    else if (path.endsWith('.js')) files.set(path, { code: address(path) });
    else files.set(path, { entry, image: await imageIn(await fetched(address(path), 'blob')) });
  });
  return files;
}

/** Everything fetchArt() found, ready to draw. */
export async function artFrom(files) {
  const art = new Map();
  for (const [path, { model, code, entry, image }] of files) {
    try {
      if (model) art.set(path, modelArt(model));
      else if (code) art.set(path, drawnArt(await import(code)));
      else art.set(path, imageArt(Object.assign(new Surface(0, 0), image), entry));
    } catch (error) {
      missing(path, error);
    }
  }
  return art;
}

/** Browser only: fetch every sound that is a file. */
export async function fetchSounds(scenarioName, scenario, root) {
  const audio = new Map();
  const wanted = soundNames(scenario).filter(isFile).map((path) => ({ path }));
  await fetchEach(wanted, async ({ path }) => {
    audio.set(path, await fetched(new URL(resolvePath(scenarioName, path), root), 'arrayBuffer'));
  });
  return audio;
}

const missing = (path, error) => console.warn(`Using a stand-in for ${path}: ${error.message}`);

/**
 * Do this for every file, a number of them at a time. A browser asked for
 * thousands at once refuses some. A file that does not exist gets a stand-in.
 * One that cannot be reached stops everything: better no game than half of one.
 */
async function fetchEach(wanted, work) {
  const left = [...wanted];
  const next = async () => {
    while (left.length) {
      const entry = left.shift();
      try {
        await work(entry);
      } catch (error) {
        if (error.unreachable) throw error;
        missing(entry.path, error);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, next));
}

/** What is in one file, read with "json", "blob" or "arrayBuffer". Keeps trying for a while if it does not get through. */
export async function fetched(url, how, pauses = PAUSES) {
  for (const pause of [...pauses, null]) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response[how]();
      if (response.status < 500) return Promise.reject(new Error(`the server said ${response.status}`));
    } catch (error) {
      if (error instanceof SyntaxError) throw error; // it came, but it is not JSON
    }
    if (pause !== null) await new Promise((go) => setTimeout(go, pause * 1000));
  }
  throw Object.assign(new Error(`Could not load ${url}, and tried ${pauses.length + 1} times`), { unreachable: true });
}

/** The width, height and pixels of an image file. */
async function imageIn(blob) {
  const image = await createImageBitmap(blob);
  const { width, height } = image;
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const pixels = new Uint32Array(width * height);
  for (let i = 0; i < pixels.length; i++) {
    pixels[i] = data[i * 4 + 3] < SOLID ? CLEAR : pack(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  }
  return { width, height, pixels };
}
