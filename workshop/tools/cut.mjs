// Takes the background away from pictures, so that only the people stay.
//
//   node workshop/tools/cut.mjs <folder for the results> <picture> [picture ...]
//
// It needs a package that the game itself does not use (760 MB). Install it
// outside the game's folder and say where:
//
//   mkdir ../cutter && cd ../cutter && npm init -y && npm install @imgly/background-removal-node@1.4.5
//   CUTTER=../cutter node workshop/tools/cut.mjs ...

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [folder, ...pictures] = process.argv.slice(2);
if (!pictures.length) throw new Error('Usage: node workshop/tools/cut.mjs <folder for the results> <picture> [picture ...]');
const { resolve: find } = createRequire(join(resolve(process.env.CUTTER ?? '../cutter'), 'index.js'));
const tool = find('@imgly/background-removal-node');
const { removeBackground } = await import(pathToFileURL(tool));
const publicPath = `${pathToFileURL(dirname(tool))}/`; // where it keeps its own files

mkdirSync(folder, { recursive: true });
for (const picture of pictures) {
  const type = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg' }[picture.split('.').pop().toLowerCase()];
  const cut = await removeBackground(new Blob([readFileSync(picture)], { type }), { publicPath, model: 'medium', output: { format: 'image/png' } });
  const out = join(folder, basename(picture).replace(/\.\w+$/, '.png'));
  writeFileSync(out, Buffer.from(await cut.arrayBuffer()));
  console.log(out);
}
