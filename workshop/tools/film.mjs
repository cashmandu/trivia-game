// Films a scene without a browser, as the game shows it. Gives a
// video, or a sheet of pictures side by side to look at one by one.
//
//   node workshop/tools/film.mjs <scenario> <scene> bust.mp4
//   node workshop/tools/film.mjs <scenario> <scene> bust.png --from 26 --to 31 --every 3
//
// --from, --to   seconds of the scene (all of it if left out)
// --every        for a sheet: one picture out of so many (6 if left out, two a second)
// --feed         only the picture on the big screen, without the desk
// --waiting      if the scene ends in a question: how many seconds of thinking to film too, 0 if left out
// --names        writes on boxes without art what they are, as the browser does
// --larger       every pixel so many times as large (3 for a video, 1 for a sheet)
// --game         the folder of another version of the game
//
// A video needs ffmpeg on the computer. A sheet needs nothing.

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { open, options, playScene, writePng } from './game.mjs';

const { words: [name, scene, out], from = 0, to = Infinity, every = 6, waiting = 0, feed, names, larger, game: folder } = options(process.argv.slice(2), ['feed', 'names']);
if (!/\.(png|mp4)$/.test(out ?? '')) throw new Error('Usage: node workshop/tools/film.mjs <scenario> <scene> <file.mp4 or file.png>');
const world = await open(name, folder);
const { FEED, SCREEN, FRAMES_PER_SECOND } = world.config;
const video = out.endsWith('.mp4');
const area = feed ? FEED : { x: 0, y: 0, ...SCREEN };
const scale = Number(larger ?? (video ? 3 : 1));

const ffmpeg = video && spawn('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${area.width}x${area.height}`, '-r', FRAMES_PER_SECOND, '-i', '-',
  '-vf', `scale=iw*${scale}:ih*${scale}:flags=neighbor`, '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', out,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const pictures = [];
playScene(world, scene, {
  art: await world.loadArt(),
  names,
  waiting: Number(waiting),
  eachFrame(game, n) {
    const time = n / FRAMES_PER_SECOND;
    if (time < Number(from) || time > Number(to) || (!video && n % Number(every))) return;
    const { pixels, width } = game.draw();
    const cut = new Uint32Array(area.width * area.height);
    for (let y = 0; y < area.height; y++) {
      const start = (y + area.y) * width + area.x;
      cut.set(pixels.subarray(start, start + area.width), y * area.width);
    }
    const bytes = Buffer.from(cut.buffer);
    if (video) ffmpeg.stdin.write(bytes);
    else pictures.push(cut);
  },
});

if (video) {
  ffmpeg.stdin.end();
  await new Promise((done) => ffmpeg.on('close', done));
} else {
  if (!pictures.length) throw new Error('The scene is over before that');
  const across = Math.ceil(Math.sqrt(pictures.length));
  const down = Math.ceil(pictures.length / across);
  const [w, h] = [area.width * scale, area.height * scale];
  const GAP = 4;
  const sheet = { width: across * (w + GAP) - GAP, height: down * (h + GAP) - GAP };
  const all = new Uint32Array(sheet.width * sheet.height).fill(0xffffffff);
  pictures.forEach((picture, i) => {
    const [left, top] = [(i % across) * (w + GAP), Math.floor(i / across) * (h + GAP)];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        all[(top + y) * sheet.width + left + x] = picture[Math.floor(y / scale) * area.width + Math.floor(x / scale)];
      }
    }
  });
  writeFileSync(out, writePng({ ...sheet, rgba: new Uint8Array(all.buffer) }));
}
console.log(`${out} is ready`);
