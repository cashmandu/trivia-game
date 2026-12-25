// node bed.mjs <game folder> <scene> : how fast the bed is pushed and how high it is, 50 times a second, for bed.py
import { readFileSync } from 'node:fs';
const [,, game, which] = process.argv; const push = (await import(`${game}/moves/push.js`)).default;
const read = (f) => JSON.parse(readFileSync(`${game}/scenarios/lot-13/${f}.json`)); const story = read('scenario'), stageFile = read('stage');
const all = []; const find = (o) => { if (Array.isArray(o)) o.forEach(find); else if (o && typeof o === 'object') { if (o.move === 'push') all.push(o); Object.values(o).forEach(find); } }; find(story.scenes[which]);
const beat = all[0]; const things = stageFile.rooms[which === 'sold' ? 'auction' : 'cloakroom'].things; const bed = things['tanning bed']; const from = bed.at;
const thing = { at: from.length === 2 ? [from[0], 0, from[1]] : [...from], yaw: which === 'sold' ? 90 : 0, size: bed.size, roll: 0, tip: 0, mount: null }, man = { at: [0, 0, 0], pace: things.buyer.pace };
const stage = { thing: (n) => (n === beat.by ? man : thing), place: (p) => (p.length === 2 ? [p[0], 0, p[1]] : p), camera: { at: [0, 1.6, 0], yaw: 0, pitch: 0 } };
const s = { via: [], ...beat }; s.seconds ??= push.pace(stage, s); const step = push.start(stage, s); const rows = []; let last = null;
for (let i = 0; i <= s.seconds * 50; i++) { step(Math.min(1, i / 50 / s.seconds)); rows.push([last ? Math.hypot(...thing.at.map((v, k) => v - last[k])) * 50 : 0, thing.at[1], thing.at[0], thing.at[2]]); last = [...thing.at]; }
console.log(JSON.stringify(rows));
