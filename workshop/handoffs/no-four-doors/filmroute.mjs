// node filmroute.mjs out.mp4 "answers;scene,scene" ["answers;scenes" ...]  Films only the named scenes of each run, one after the other, with the desk.
import { spawn } from 'node:child_process';
const { open } = await import('../../tools/game.mjs');
const world = await open('lot-13');
const { SCREEN, FRAMES_PER_SECOND } = world.config;
const [out, ...runs] = process.argv.slice(2);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SCREEN.width}x${SCREEN.height}`, '-r', FRAMES_PER_SECOND, '-i', '-', '-vf', 'scale=iw*2:ih*2:flags=neighbor', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const art = await world.loadArt();
for (const run of runs) {
  const [answers, list] = run.split(';'); const scenes = list.split(',');
  const game = world.smoothed(world.newGame({ art }), art, true);
  let seen = false;
  let used = 0;
  let last = null;
  world.autoplay(game, [...answers], (g) => { if (g.player.question && g.player.sceneId !== last) { last = g.player.sceneId; used++; } return (seen && !scenes.includes(g.player.sceneId)) || g.player.phase === 'ending' || used > answers.length; }, () => {
    if (!scenes.includes(game.player.sceneId)) return;
    seen = true;
    const { pixels } = game.draw(); ff.stdin.write(Buffer.from(new Uint32Array(pixels).buffer));
  });
  const { pixels } = game.draw(); for (let i = 0; i < 6; i++) ff.stdin.write(Buffer.from(new Uint32Array(pixels).buffer));
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
