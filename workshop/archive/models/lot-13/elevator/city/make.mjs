// Makes everything outside the elevator's glass: node make.mjs. Writes the models, and prints the things that go into the room `elevator` in
// stage.json. There `city` starts 11 m higher and slides down to the place printed here. The lobby has the same things at the start of the ride.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Block, GROUND } from './lib.mjs'; import { houses, lightOn } from './street.mjs'; import { far, ground, landmarks, near, sky } from './city.mjs';
const out = fileURLToPath(new URL('../../../../../../scenarios/lot-13', import.meta.url));
/** Beams of the glass shaft, close behind the cab, how high above the museum's lowest floor. The first three bring a soft light that goes down through the cab. The last has none, because the cab must look as it does upstairs when she arrives. */
export const BEAMS = [3, 5.75, 8.5, 11.25];
function beam() {
  const b = new Block('elevator-shaft-beam'); const [z0, z1, h] = [1.02, 1.16, 0.1]; const long = 1.75;
  const face = (y0, y1, color, z = z0) => b.quad([-long, y0, z], [long, y0, z], [long, y1, z], [-long, y1, z], color);
  face(0, 0.022, '#6e5732'); face(0.022, 0.078, '#a98a52'); face(0.078, h, '#d9b978'); b.quad([-long, h, z0], [long, h, z0], [long, h, z1], [-long, h, z1], '#c2a263').quad([-long, 0, z1], [long, 0, z1], [long, 0, z0], [-long, 0, z0], '#4d3c22');
  return b;
}
const things = {}; let [bytes, faces] = [0, 0];
const put = (name, block, how) => {
  const { file, model, thing } = block.done(how); const json = `{\n  "about": ${JSON.stringify(model.about)},\n  "size": ${JSON.stringify(model.size)},\n  "parts": [\n    ${model.parts.map((p) => JSON.stringify(p)).join(',\n    ')}\n  ]\n}\n`;
  writeFileSync(`${out}/${file}`, json); bytes += json.length; console.log(file, model.parts.length, 'parts', (json.length / 1024).toFixed(0), 'KB', JSON.stringify(thing.size), JSON.stringify(thing.at)); things[name] = thing; return thing;
};
const anchor = put('city', ground(lightOn)); delete anchor.on; // everything else is on this one, and it slides
const middle = anchor.at; const [west, east] = houses(); const bar = put('shaft beam 1', beam(), { label: 'Beam' }); delete things['shaft beam 1'];
BEAMS.forEach((up, i) => { things[`shaft beam ${i + 1}`] = { ...bar, at: [bar.at[0], GROUND + up, bar.at[2]], ...(i < 3 && { light: { reach: 3.6, strength: 0.9, color: '#ffe9c4', aim: `shaft light ${i + 1}`, spread: 58, bounce: 0 } }) }; if (i < 3) things[`shaft light ${i + 1}`] = { label: 'Where the light goes', shape: 'box', size: [0.05, 0.05, 0.05], on: 'city', at: [0, GROUND + up, -3], color: '#000000', hidden: true }; });
put('house west', west); put('house east', east); put('near roofs', near()); put('landmarks', landmarks()); put('far roofs', far()); put('night sky', sky(), { still: true, label: 'Sky' });
// A part's place is measured from the middle of what it is on.
for (const thing of Object.values(things)) if (thing.on) thing.at = thing.at.map((v, k) => Math.round((v - middle[k]) * 1000) / 1000);
console.log(`{\n${Object.entries(things).map(([name, thing]) => `  ${JSON.stringify(name)}: ${JSON.stringify(thing)}`).join(',\n')}\n}\n`);
console.log('all', (bytes / 1024).toFixed(0), 'KB');
