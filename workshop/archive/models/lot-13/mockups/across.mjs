// Mockups of the houses across the street from the glass elevator: node across.mjs <game folder> <a|b|c>. Changes only the copy it is given.
// The ride is 25 m high here, as high as the taller museum. What is far away ends where it does today, so the view from the top stays.
// The houses are lit by their own lanterns, shops and windows, like the street she arrived in.
import { readFileSync, writeFileSync } from 'node:fs';
import { Front, GLASS, IRON, Model, PALE, SHADE, STONE, WOOD, dim, masonry, mix, rng } from './kit.mjs';
const [folder, which] = process.argv.slice(2); const lot = `${folder}/scenarios/lot-13`; const stage = JSON.parse(readFileSync(`${lot}/stage.json`)); const story = JSON.parse(readFileSync(`${lot}/scenario.json`));
export const RIDE = 25; const EXTRA = RIDE - 11; const STREET = -12.2 - EXTRA; const NORTH = 9; // where the fronts stand, metres north of her
const { elevator, lobby } = stage.rooms; const E = elevator.things; const r = rng(17);
// What is far away keeps its place at the top of the ride. The ground sinks deeper.
const city = E.city; const sunk = [city.at[0], city.at[1] - 11, city.at[2]];
for (const name of ['near roofs', 'landmarks', 'far roofs']) E[name].at[1] += EXTRA;
{ // the walls behind go on down to the street
  const file = `${lot}/models/elevator-city-near-roofs.json`; const model = JSON.parse(readFileSync(file)); const more = [];
  for (const p of model.parts) if (p.skin?.length === 2 && p.skin[0].every(([, y]) => Math.abs(y) < 0.02)) { const [a, b] = p.skin[0]; const down = ([x, , z]) => [x, -EXTRA, z]; const dark = mix(dim(p.color, 0.45), '#1a2146', 0.5); more.push({ skin: [[down(a), down(b)], [a, b]], color: p.color, ...(Math.abs(b[0] - a[0]) > 3 && { stones: { size: [1.5, 3.4], joint: 0.8, rough: 0, uneven: 0, even: true, colors: [dark, dark, '#e8b060', dark, dark, '#f4cc8a', dark], gap: p.color } }) }); }
  model.parts.push(...more); const lift = (q) => [q[0], q[1] + EXTRA, ...q.slice(2)]; for (const p of model.parts) if (p.skin) p.skin = p.skin.map((row) => row.map(lift)); model.size[1] += EXTRA; writeFileSync(file, JSON.stringify(model)); E['near roofs'].size = model.size; E['near roofs'].at[1] -= EXTRA;
}
const each = (v, tell) => { if (v && typeof v === 'object') { tell(v); Object.values(v).forEach((w) => each(w, tell)); } }; each(story.scenes, (b) => { if (b.move === 'slide' && b.thing === 'city') b.to = [b.to[0], city.at[1] - RIDE, b.to[2]]; });
delete E['house west']; delete E['house east']; for (const id of ['house west', 'house east']) delete lobby.things[id];
/** Puts a thing on the city, given where it is at the top of the ride. In the lobby it stands where the ride starts. */
const onCity = (name, thing) => { const at = thing.at; E[name] = { ...thing, on: 'city', at: at.map((v, k) => Math.round((v - (k === 1 ? city.at[1] - RIDE : city.at[k])) * 1000) / 1000) }; if (!/room for/.test(name)) lobby.things[name] = { ...thing, at: [at[0] - 3.4, at[1] + RIDE, at[2] + 14.88], with: 'city', ...(thing.light?.aim && { light: { ...thing.light, aim: [thing.light.aim[0] - 3.4, thing.light.aim[1] + RIDE, thing.light.aim[2] + 14.88] } }) }; };
let shapes = 0; const add = (model, more) => { const { file, model: made, thing } = model.done(more); writeFileSync(`${lot}/${file}`, JSON.stringify(made)); shapes += made.parts.length; onCity(model.name, { ...thing, label: 'House' }); console.log(model.name, made.parts.length, 'parts', (JSON.stringify(made).length / 1024).toFixed(0), 'KB'); };
let lamps = 0; const lamp = (at, light = {}, shown = null) => { const name = `street light ${++lamps}`; writeFileSync(`${lot}/models/mock-glow.json`, JSON.stringify({ size: [0.36, 0.44, 0.36], parts: [{ loft: [[0, 0.16, 0.16], [0.08, 0.26, 0.26], [0.4, 0.34, 0.34], [0.44, 0.1, 0.1]], color: '#ffe6b4', glow: true, round: 6, steps: 1 }] }));
  const { aim, ...rest } = light; onCity(name, { label: 'Lamp', shape: 'model', size: shown ?? [0.36, 0.44, 0.36], at, color: '#ffd9a0', glow: true, model: 'models/mock-glow.json', covers: false, light: { reach: 8, strength: 0.95, up: 0.2, ...rest } }); };
const F = [0, 5, 8.7, 12.4, 16.1, 19.8, 23.5]; // the floors of the houses, metres above the street
const y = (up) => STREET + up;
const front = (model, more = {}) => new Front(model, { origin: [0, STREET, NORTH], ...more });
/** A lantern on an iron arm. */
const lantern = (m, f, s, up, out = 0.95, light) => { m.rod([f.p(s, up + 0.75, 0), f.p(s, up + 0.75, out)], 0.05, IRON).rod([f.p(s, up + 0.2, 0), f.p(s, up + 0.62, out * 0.8)], 0.035, IRON).rod([f.p(s, up + 0.75, out), f.p(s, up + 0.5, out)], 0.03, IRON); const [a, b, c] = f.p(s, up, out); lamp([a, b, c], light); m.loft([a, b + 0.44, c], [[0, 0.44, 0.44], [0.14, 0.18, 0.18], [0.24, 0.05, 0.05]], { ...IRON, round: 6 }); };
/** What the lamps do not reach, in the light of the moon and the city, like the roofs behind. */
const night = (color, k = 1) => ({ color: dim(mix(color, '#54445c', 0.42), 0.62 * k), glow: true });
/** Tiles that rise from the eave to the ridge. */
const tiles = (m, x0, x1, eave, ridge, z0, z1, colors = ['#b06a4c', '#a86246', '#b87254', '#a25e44', '#9a5a40']) => { m.quad([x0, y(eave), z0], [x1, y(eave), z0], [x1, y(ridge), z1], [x0, y(ridge), z1], { ...night(colors[0]), stones: { size: [0.3, 0.5], joint: 0.05, rough: 0, uneven: 0, colors: colors.map((c) => night(c).color), gap: night('#7d4b38').color } }); };
const chimney = (m, x, z, up, w = 0.8, h = 1.4, color = '#b0946a') => { const f = new Front(m, { origin: [0, STREET, z] }); f.box(x - w / 2, x + w / 2, up, up + h, -0.6, 0, night(color, 1.1), { sides: night(color, 0.8) }); f.box(x - w / 2 - 0.07, x + w / 2 + 0.07, up + h, up + h + 0.12, -0.67, 0.07, night('#d0b586', 1.15)); for (const d of w > 0.7 ? [-0.2, 0.2] : [0]) m.loft([x + d, y(up + h + 0.12), z + 0.3], [[0, 0.22, 0.22], [0.36, 0.17, 0.17]], { ...night('#a5684a', 1.1), round: 6 }); };
const WARM = ['#ffb84f', '#f5a742', '#ffc763', '#f0b46a', '#ffcf86'];
/** Things to see in a room: a lamp, a picture, a shelf, curtains, a plant. */
const furnished = (f, { curtain = null, pick = Math.floor(r() * 5), tone = '#7a3a2c' } = {}) => ({ a, b, floor, tall, near, far, L }) => {
  const g = (color) => ({ color, glow: true }); const mid = (a + b) / 2; const back = far + 0.04; const [lx, ly, lo] = [L[0], L[1], L[2]];
  f.m.rod([f.p(lx, tall, lo), f.p(lx, ly + 0.1, lo)], 0.03, g('#6a4a30')); f.m.loft(f.p(lx, ly - 0.12, lo), [[0, 0.5, 0.5], [0.26, 0.2, 0.2]], g('#fff0c4'));
  if (pick === 0) { f.plate(a + 0.2, mid - 0.1, floor, tall - 0.5, back, { ...g('#6b3f26'), speckle: ['#6b3f26', '#a8442f', '#2f5a5c', '#c8923a', '#d9c49a', '#4a3f6a', '#6b3f26'], grain: [0.09, 0.34, 1] }); for (let k = 1; k < 7; k++) f.plate(a + 0.2, mid - 0.1, floor + k * 0.36, floor + k * 0.36 + 0.05, back + 0.02, g('#4a2b1a')); }
  if (pick === 1 || pick === 3) { f.plate(mid - 0.55, mid + 0.45, floor + 1.35, floor + 2.15, back, g('#8a6a34')); f.plate(mid - 0.48, mid + 0.38, floor + 1.42, floor + 2.08, back + 0.01, { ...g(tone), speckle: [tone, mix(tone, '#e0b060', 0.5), dim(tone, 0.7), '#3f6a72'], grain: 0.18 }); }
  if (pick === 2 || pick === 4) { const s = b - 0.55; f.m.loft(f.p(s, floor, far + 0.5), [[0, 0.3, 0.3], [0.5, 0.42, 0.42]], g('#a8623c')); f.m.ball(f.p(s, floor + 1.15, far + 0.5), [0.9, 1.4, 0.8], { ...g('#4f7a42'), speckle: ['#4f7a42', '#6a9455', '#3c6334'], grain: 0.12 }); }
  if (pick >= 3) f.box(a + 0.3, mid + 0.2, floor, floor + 0.8, far + 0.5, far + 1.2, g(pick === 3 ? '#9a4632' : '#3f6a62'), { top: g(pick === 3 ? '#b85a40' : '#558478'), under: null });
  if (curtain) for (const [s0, s1] of [[a + 0.62, a + 1.0], [b - 1.0, b - 0.62]]) { f.m.skin([[s0, 0], [(s0 + s1) / 2, 0.08], [s1, 0]].map(([s, o]) => f.p(s, floor, near - 0.12 + o)).length ? [[[s0, 0], [(s0 + s1) / 2, 0.08], [s1, 0]].map(([s, o]) => f.p(s, floor, near - 0.12 + o)), [[s0, 0], [(s0 + s1) / 2, 0.08], [s1, 0]].map(([s, o]) => f.p(s, tall, near - 0.12 + o))] : [], { ...g(curtain), stones: { size: [0.1, 9], joint: 0.03, rough: 0, uneven: 0, even: true, colors: [curtain, mix(curtain, '#fff0cc', 0.25)], gap: dim(curtain, 0.72) } }); }
};
/** Someone in a window, from the pictures the game already has. */
let people = 0; const guestsHere = Object.entries(stage.rooms.museum.things).filter(([k, t]) => /guest/.test(k) && t.art && t.size?.[1] > 1.55); const person = (s, up, out, n) => { const [, t] = guestsHere[n % guestsHere.length]; onCity(`person in a window ${++people}`, { label: 'Neighbour', size: t.size, art: t.art, facing: 'camera', color: t.color, glow: true, covers: false, at: [s, y(up), NORTH - out] }); };
(await import(`./across-${which}.mjs`)).default({ stage, E, lobby, STREET, NORTH, F, y, r, add, lamp, front, lantern, tiles, chimney, furnished, person, onCity, WARM, night });
city.at = [...city.at]; void sunk; void GLASS; void STONE; void SHADE; void WOOD; void masonry;
{ // the ground: paving that the lamps light, where the baked one was
  const m = new Model('elevator-street-ground'); m.quad([-24, STREET, 1.4], [24, STREET, 1.4], [24, STREET, 27], [-24, STREET, 27], { color: '#a8916a', shine: 0.25, stones: { size: [0.8, 0.6], joint: 0.03, rough: 0.2, uneven: 0.4, colors: ['#a8916a', '#94805c', '#b89f78', '#9c8762'], gap: '#4a3c28' } }); add(m);
  const file = `${lot}/models/elevator-city-ground.json`; const model = JSON.parse(readFileSync(file)); model.parts = model.parts.filter((p) => !p.stones); writeFileSync(file, JSON.stringify(model));
}
const bar = E['shaft beam 1']; for (let i = 1; i <= 4; i++) { delete E[`shaft beam ${i}`]; delete E[`shaft light ${i}`]; }
[4.2, 8.7, 13.2, 17.7, 22.2].forEach((up, i) => { const name = `shaft beam ${i + 1}`; E[name] = { ...bar, on: 'city', at: [0, up + 1.2 + 0.05, bar.at[2]], light: undefined }; delete E[name].light; if (i < 4) { E[`shaft light ${i + 1}`] = { label: 'Where the light goes', shape: 'box', size: [0.05, 0.05, 0.05], on: 'city', at: [0, up + 1.25, bar.at[2] - 4], color: '#000000', hidden: true }; E[name].light = { reach: 3.6, strength: 0.9, color: '#ffe9c4', aim: `shaft light ${i + 1}`, spread: 58, bounce: 0 }; } });
console.log(shapes, 'parts in all,', lamps, 'lamps'); writeFileSync(`${lot}/stage.json`, JSON.stringify(stage)); writeFileSync(`${lot}/scenario.json`, JSON.stringify(story, null, 1));
