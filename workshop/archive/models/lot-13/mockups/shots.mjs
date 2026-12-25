// node shots.mjs <game folder> <out folder> shots.json   — pictures of a scene at a second, from any place
import { readFileSync } from 'node:fs'; import { writeFileSync, mkdirSync } from 'node:fs';
import { open, playScene, writePng } from '../../../../tools/game.mjs';
const [folder, out, list, only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const shots = JSON.parse(readFileSync(list)).filter((s) => !only || only.split(',').includes(s.name)); const world = await open('lot-13', folder); const art = await world.loadArt(); const { FEED } = world.config;
for (const scene of new Set(shots.map((s) => s.scene))) {
  const mine = shots.filter((s) => s.scene === scene); const last = Math.max(...mine.map((s) => s.time));
  try { playScene(world, scene, { art, eachFrame(game, n) {
    const t = n / 12; if (t > last + 0.05) throw new Error('enough');
    for (const s of mine) { if (Math.round(s.time * 12) !== n) continue;
      const cam = game.stage.camera; const kept = { at: [...cam.at], yaw: cam.yaw, pitch: cam.pitch, lean: cam.lean, bob: cam.bob, eyeHeight: cam.eyeHeight, carried: cam.carried };
      if (s.eye) { cam.at = [s.eye[0], s.eye[1] - cam.eyeHeight, s.eye[2]]; cam.bob = 0; cam.lean = 0; if (s.look) Object.assign(cam, cam.anglesTo(s.look)); else { cam.yaw = s.yaw ?? 0; cam.pitch = s.pitch ?? 0; } }
      const hidden = []; for (const id of s.hide ?? []) for (const [k, th] of game.stage.things) if (k.startsWith(id)) { hidden.push([th, th.hidden]); th.hidden = true; }
      const t0 = performance.now(); let px, width, height;
      if (s.size) { const r = new world.SmoothRenderer(...s.size); const res = r.draw(game.stage, art, { standIns: false }); const sf = res?.pixels ? res : r.over.surface; [px, width, height] = [sf.pixels, sf.width, sf.height]; }
      else { const { pixels, width: w } = game.draw(); [width, height] = [FEED.width, FEED.height]; px = new Uint32Array(width * height); for (let y = 0; y < height; y++) px.set(pixels.subarray((y + FEED.y) * w + FEED.x, (y + FEED.y) * w + FEED.x + width), y * width); }
      for (const [th, h] of hidden) th.hidden = h; Object.assign(cam, kept);
      writeFileSync(`${out}/${s.name}.png`, writePng({ width, height, rgba: new Uint8Array(new Uint32Array(px).buffer) })); console.log(s.name, `${(performance.now() - t0).toFixed(0)} ms`);
    } } }); } catch (e) { if (e.message !== 'enough') throw e; }
}
