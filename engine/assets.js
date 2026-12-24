// Finds a scenario's art and sound. Art is either an image file or a small
// JavaScript file that draws pixels; both end up as Surfaces.

import { Surface, CLEAR, pack } from './surface.js';
import { solidFrom } from './solids.js';
import { beatType } from './beats.js';
import { lookOf, otherPictures } from './looks.js';
import { itemKinds } from '../interface/desk-items/index.js';

const SOLID = 128; // image pixels fainter than this become clear

/** A room's floors, ceilings and walls. */
export const surfacesOf = ({ floors = [], ceilings = [], walls = [] }) => [...floors, ...ceilings, ...walls];

/** Every art path a scenario mentions, without repeats. */
export function artPaths(scenario, rooms) {
  const { desk = {} } = scenario;
  const things = Object.values(rooms).flatMap((room) => Object.values(room.things ?? {}));
  const items = Object.values(desk.items ?? {});
  const withArt = [
    ...things,
    ...Object.values(rooms).flatMap(surfacesOf),
    ...items,
    ...[...things, ...items].flatMap((one) => [...otherPictures(one), ...Object.values(one.sides ?? {}).map(lookOf)]),
    ...allBeats(scenario).filter((beat) => beat.move),
    desk,
    ...Object.values(desk.monitors ?? {}),
    ...Object.values(scenario.people).flatMap(({ faces }) => Object.values(faces ?? {}).map(lookOf)),
  ];
  const paths = [
    ...withArt.map(({ art, frames, framesPerSecond, steps }) => ({ path: art, frames, framesPerSecond, steps })),
    ...Object.values(scenario.people).map((person) => ({ path: person.portrait })),
  ].filter(({ path }) => path);
  return [...new Map(paths.map((entry) => [entry.path, entry])).values()];
}

/** Every beat in a scenario, including those inside others. */
export function allBeats(scenario) {
  const inside = (beats = []) => beats.flatMap((beat) => [beat, ...inside(beat.together), ...inside(beat.inOrder)]);
  return Object.values(scenario.scenes ?? {}).flatMap(({ beats, question }) => [
    ...inside(beats),
    ...inside(question?.timer?.waiting),
  ]);
}

/** Every voice and sound a scenario plays, with those of the things on its desk. */
export function soundNames(scenario) {
  const names = new Set();
  for (const beat of allBeats(scenario)) {
    if (beat.voice) names.add(beat.voice);
    if (beatType(beat) === 'sound') names.add(beat.sound);
  }
  for (const { question } of Object.values(scenario.scenes)) {
    for (const option of question?.options ?? []) if (option.voice) names.add(option.voice);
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

/** An image, or a strip of equal frames side by side. With steps, it goes on as whoever it shows walks. */
export function imageArt(whole, { frames = 1, framesPerSecond = 6, steps }) {
  const width = whole.width / frames;
  const cut = Array.from({ length: frames }, (_, i) => {
    const surface = new Surface(width, whole.height);
    surface.copy(whole, -i * width, 0);
    return surface;
  });
  return {
    frame: (time = 0, thing = null) => cut[Math.floor(steps ? ((thing?.steps ?? 0) / steps) * frames : time * framesPerSecond) % frames],
    piece: (n) => cut[n % frames],
  };
}

/** The 3D shapes a scenario uses, each a model file. */
export const modelPaths = (rooms) => [
  ...new Set(
    Object.values(rooms)
      .flatMap(({ things = {}, shoals = {} }) => [...Object.values(things), ...Object.values(shoals)])
      .map(({ model }) => model)
      .filter(Boolean),
  ),
];

/** A model file, read and ready to draw. It is kept with the art, under its path. */
export const modelArt = (file) => ({ solid: solidFrom(file) });

/** Browser only: load everything. root is the address of the game folder. */
export async function loadAssets(scenarioName, scenario, rooms, root) {
  const art = new Map();
  const audio = new Map();
  const address = (path) => new URL(resolvePath(scenarioName, path), root).href;
  const missing = (path, error) => console.warn(`Using a stand-in for ${path}: ${error.message}`);
  await Promise.all([
    ...artPaths(scenario, rooms).map(async (entry) => {
      try {
        const loaded = entry.path.endsWith('.js')
          ? drawnArt(await import(address(entry.path)))
          : imageArt(await loadImage(address(entry.path)), entry);
        art.set(entry.path, loaded);
      } catch (error) {
        missing(entry.path, error);
      }
    }),
    ...modelPaths(rooms).map(async (path) => {
      try {
        const response = await fetch(address(path));
        if (!response.ok) throw new Error(`the server said ${response.status}`);
        art.set(path, modelArt(await response.json()));
      } catch (error) {
        missing(path, error);
      }
    }),
    ...soundNames(scenario).filter(isFile).map(async (path) => {
      try {
        const response = await fetch(address(path));
        if (!response.ok) throw new Error(`the server said ${response.status}`);
        audio.set(path, await response.arrayBuffer());
      } catch (error) {
        missing(path, error);
      }
    }),
  ]);
  return { art, audio };
}

async function loadImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  const surface = new Surface(width, height);
  for (let i = 0; i < surface.pixels.length; i++) {
    surface.pixels[i] = data[i * 4 + 3] < SOLID ? CLEAR : pack(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  }
  return surface;
}
