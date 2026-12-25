// node unused.mjs <repo>: files of Lot 13 that nothing uses any more
import fs from 'node:fs'; import path from 'node:path';
const L = `${process.argv[2]}/scenarios/lot-13/`;
let text = fs.readFileSync(`${L}scenario.json`, 'utf8') + fs.readFileSync(`${L}stage.json`, 'utf8');
for (const f of fs.readdirSync(`${L}models`)) if (text.includes(`models/${f}`)) text += fs.readFileSync(`${L}models/${f}`, 'utf8');
for (const d of ['art', 'audio', 'models', 'takes']) for (const f of fs.readdirSync(`${L}${d}`)) if (!text.includes(`${d}/${f}`) && f !== 'README.md') console.log(`${d}/${f}`);
