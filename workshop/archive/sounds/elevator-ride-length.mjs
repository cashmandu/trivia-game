// How long the scene in the elevator lasts, and when in it the cab moves: from its first slide to the end of its last one, in seconds.
//   node elevator-ride-length.mjs <game folder>        for elevator.py: --ride <length> --hum <moves>
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const [folder, scene = 'going up'] = process.argv.slice(2);
const { open, playScene } = await import(pathToFileURL(join(folder, 'workshop/tools/game.mjs')));
const world = await open('lot-13', folder); const FPS = world.config.FRAMES_PER_SECOND;
let n = 0; const slides = [];
const frames = playScene(world, scene, { onMove: ({ beat, seconds }) => { if (beat.move === 'slide' && !/door/.test(beat.thing) && seconds > 1) slides.push([beat.thing, n / FPS, seconds]); }, eachFrame: () => n++ });
console.log(JSON.stringify({ length: +(frames / FPS).toFixed(3), slides }));
