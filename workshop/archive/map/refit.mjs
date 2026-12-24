// node refit.mjs <repo folder>: reads the gala as committed there and writes the new map over it.
import { execFileSync } from 'child_process'; import { writeFileSync, existsSync } from 'fs';
import { formatStage } from './format.mjs'; import { museum, museumScenes } from './museum.mjs';
const repo = process.argv[2] ?? 'WORK/gala-map/base'; const rev = process.argv[3] ?? 'HEAD';
const show = (f) => execFileSync('git', ['-C', repo, 'show', `${rev}:scenarios/gala/${f}`], { encoding: 'utf8', maxBuffer: 1e8 });
const say = (s) => console.log('NOTE', s);
const stage = JSON.parse(show('stage.json')); let text = show('scenario.json');
stage.rooms.museum = museum(stage.rooms.museum, say); text = museumScenes(text, say);
if (existsSync(new URL('./auction.mjs', import.meta.url))) { const a = await import('./auction.mjs'); stage.rooms.auction = a.auction(stage.rooms.auction, say); text = a.auctionScenes(text, say); }
JSON.parse(text);
writeFileSync(`${repo}/scenarios/gala/stage.json`, formatStage(stage)); writeFileSync(`${repo}/scenarios/gala/scenario.json`, text);
console.log('written', Object.keys(stage.rooms.museum.things).length, 'museum things');
