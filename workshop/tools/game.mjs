// Runs the real game without a browser, for the other tools in this folder.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

const HERE = fileURLToPath(new URL('../..', import.meta.url));

/** Splits "--name value" and "--name" from the plain words of a command. */
export function options(words, switches = []) {
  const found = { words: [] };
  for (let i = 0; i < words.length; i++) {
    const name = words[i].startsWith('--') ? words[i].slice(2) : null;
    if (name === null) found.words.push(words[i]);
    else found[name] = switches.includes(name) ? true : words[++i];
  }
  return found;
}

/**
 * The game in a folder, with one of its scenarios. Leave the folder out for
 * the game these tools are in; give one to look at another version.
 */
export async function open(name, folder = HERE) {
  const root = resolve(folder);
  const part = (file) => import(pathToFileURL(join(root, file)));
  const [{ Game }, { Stage }, { SmoothRenderer }, config, { Surface, CLEAR, pack }, assets, { autoplay, routes, TIMEOUT }, looks, { project }, files] =
    await Promise.all([
      part('engine/game.js'), part('engine/stage.js'), part('engine/smooth.js'), part('engine/config.js'), part('engine/surface.js'),
      part('engine/assets.js'), part('engine/autoplay.js'), part('engine/looks.js'), part('engine/camera.js'), part('tools/scenario-files.js'),
    ]);
  const place = (path) => join(root, path.startsWith('shared/') ? path : join('scenarios', name, path));
  const read = () => files.readScenario(name);
  const { scenario, rooms } = read();

  const surfaceOf = (file) => {
    const { width, height, rgba } = readPng(file);
    const surface = new Surface(width, height);
    for (let i = 0; i < surface.pixels.length; i++) {
      surface.pixels[i] = rgba[i * 4 + 3] < 128 ? CLEAR : pack(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    }
    return surface;
  };

  /** Every picture and model, as the browser would have loaded them. */
  const loadArt = async () => {
    const art = new Map();
    for (const entry of assets.artPaths(scenario, rooms)) {
      const file = place(entry.path);
      if (!existsSync(file)) continue;
      if (/\.js$/.test(file)) art.set(entry.path, assets.drawnArt(await import(pathToFileURL(file))));
      else art.set(entry.path, assets.imageArt(surfaceOf(file), entry));
    }
    for (const path of assets.modelPaths(rooms)) {
      if (existsSync(place(path))) art.set(path, assets.modelArt(JSON.parse(readFileSync(place(path), 'utf8'))));
    }
    return art;
  };

  /** A new game from the start. Anything picked at random is always the first one, so that every run is the same. */
  const newGame = (more = {}) => new Game({ ...read(), pick: () => 0, ...more });

  /** Draw the feed smoothed, as the painters do: on a stage of its own that gets a copy of everything. */
  const smoothed = (game, art, names = false) => {
    const painter = new SmoothRenderer(config.FEED.width, config.FEED.height);
    const copy = new Stage(rooms);
    game.standIns = names;
    game.renderer.draw = (stage, _, how) => {
      copy.receive(structuredClone({ state: stage.state, roomName: stage.roomName }));
      return painter.draw(copy, art, how);
    };
    return game;
  };

  const answersTo = (scene) => {
    const answers = routes(scenario).get(scene);
    if (!answers) throw new Error(`No route leads to a scene called "${scene}". The scenes are: ${Object.keys(scenario.scenes).join(', ')}`);
    return answers;
  };

  return { root, scenario, rooms, config, looks, project, routes, autoplay, TIMEOUT, SmoothRenderer, place, loadArt, newGame, smoothed, answersTo };
}

/**
 * Plays one scene, getting there quietly. eachFrame(game, n) comes after every
 * picture of it. If the scene ends in a question, "waiting" is how many
 * seconds the player thinks about it. "names" writes on stand-in boxes what they are.
 */
export function playScene({ autoplay, newGame, answersTo, smoothed, config }, scene, { art, sound, onMove, eachFrame, waiting = 0, names }) {
  const game = newGame({ ...(art && { art }), ...(sound && { sound }), onMove: (move) => game.player.sceneId === scene && onMove?.(move, game) });
  if (art) smoothed(game, art, names);
  let n = 0;
  let there = false;
  const over = ({ player }) => there && (player.sceneId !== scene || Boolean(player.question) || player.phase === 'ending');
  autoplay(game, answersTo(scene), over, () => {
    if (game.player.sceneId !== scene) return;
    there = true;
    eachFrame(game, n++);
  });
  if (game.player.question) {
    for (let i = 0; i < waiting * config.FRAMES_PER_SECOND; i++) {
      game.update(1 / config.FRAMES_PER_SECOND);
      if (game.player.sceneId !== scene) break;
      eachFrame(game, n++);
    }
  }
  return n;
}

/**
 * Plays every scene from its beginning to its end, in as few runs as it takes:
 * first the ways to the endings, which go through most of them, and then the
 * way to each scene they leave out. A scene that somebody with a heart to
 * spare leaves early waits for the run that shows all of it.
 * eachFrame(game, scene, seconds, run) comes after every picture of a scene
 * that no run before showed, with the seconds since it began. `run` is an
 * object to remember things in during that run. It has the game, the number of
 * the picture, and moment(), for what a move or a sound happens in:
 * { scene, seconds }, or null in a scene that nobody looks at. "only" is a list
 * of scenes, if not all of them are wanted. settings(run) gives what each new
 * game gets. Returns the names of the scenes it played.
 */
export function playEveryScene({ scenario, routes, autoplay, newGame, config }, { only, settings = () => ({}), eachFrame }) {
  const whole = new Set();
  const isEnding = (id) => Boolean(scenario.scenes[id].result);
  const isCutShort = (scene, { hearts }) => Boolean(hearts?.toSpare && scenario.scenes[scene].beats?.some((beat) => beat.spared));
  for (const [id, answers] of [...routes(scenario)].sort(([a], [b]) => isEnding(b) - isEnding(a))) {
    if (whole.has(id) || (only && !only.includes(id))) continue;
    const now = new Set();
    let [reached, last, seconds] = [false, null, 0];
    const isWatched = (scene) => !whole.has(scene) && (!only || only.includes(scene)) && (!reached || isEnding(id) || scene === id) && !isCutShort(scene, run.game.player);
    const run = {
      picture: 0,
      moment() {
        const { sceneId: scene } = run.game.player;
        return isWatched(scene) ? { scene, seconds: scene === last ? seconds : 0 } : null;
      },
    };
    const game = newGame(settings(run));
    run.game = game;
    const isOver = ({ player }) => player.phase === 'ending' || (reached && !isEnding(id) && (player.sceneId !== id || Boolean(player.question)));
    autoplay(game, answers, isOver, () => {
      const { sceneId: scene } = game.player;
      run.picture += 1;
      if (reached && !isEnding(id) && scene !== id) return; // only its first picture: the run is over
      if (scene !== last) [last, seconds] = [scene, 0];
      seconds += 1 / config.FRAMES_PER_SECOND;
      reached ||= scene === id;
      if (!isCutShort(scene, game.player)) now.add(scene);
      if (isWatched(scene)) eachFrame(game, scene, seconds, run);
    });
    for (const scene of now) whole.add(scene);
  }
  return only ?? [...whole];
}

/** Any PNG with 8 bits a channel or a palette, not interlaced. */
export function readPng(file) {
  const data = readFileSync(file);
  const packed = [];
  let [palette, clear, width, height, depth, type] = [null, []];
  for (let i = 8; i < data.length; ) {
    const size = data.readUInt32BE(i);
    const name = data.toString('latin1', i + 4, i + 8);
    const body = data.subarray(i + 8, i + 8 + size);
    if (name === 'IHDR') {
      [width, height, depth, type] = [body.readUInt32BE(0), body.readUInt32BE(4), body[8], body[9]];
      if ((depth !== 8 && type !== 3) || body[12]) throw new Error(`${file} is a kind of PNG these tools cannot read`);
    }
    if (name === 'PLTE') palette = body;
    if (name === 'tRNS') clear = body;
    if (name === 'IDAT') packed.push(body);
    i += size + 12;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  const raw = inflateSync(Buffer.concat(packed));
  const line = Math.ceil((width * channels * depth) / 8);
  const rgba = new Uint8Array(width * height * 4);
  let above = Buffer.alloc(line);
  for (let y = 0; y < height; y++) {
    const start = y * (line + 1);
    const row = Buffer.from(raw.subarray(start + 1, start + 1 + line));
    for (let x = 0; x < line; x++) {
      const a = x >= channels ? row[x - channels] : 0;
      const b = above[x];
      const c = x >= channels ? above[x - channels] : 0;
      const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      row[x] = (row[x] + [0, a, b, (a + b) >> 1, paeth][raw[start]]) & 255;
    }
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (type === 3) {
        const n = depth === 8 ? row[x] : (row[(x * depth) >> 3] >> (8 - depth - ((x * depth) % 8))) & ((1 << depth) - 1);
        rgba.set([palette[n * 3], palette[n * 3 + 1], palette[n * 3 + 2], clear[n] ?? 255], at);
      } else {
        const k = x * channels;
        const grey = channels < 3;
        rgba.set([row[k], row[grey ? k : k + 1], row[grey ? k : k + 2], channels % 2 ? 255 : row[k + channels - 1]], at);
      }
    }
    above = row;
  }
  return { width, height, rgba };
}

export function writePng({ width, height, rgba }) {
  const chunk = (name, body) => {
    const named = Buffer.concat([Buffer.from(name, 'latin1'), body]);
    const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    size.writeUInt32BE(body.length);
    sum.writeUInt32BE(crc(named));
    return Buffer.concat([size, named, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (bytes) => (bytes.reduce((sum, byte) => TABLE[(sum ^ byte) & 255] ^ (sum >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
