// The street across from the glass elevator, an old town by lantern light, and the ride itself: node old-town.mjs
// The ride is 25 m high, as high as the museum. What is far away ends where it always did, so the view from the top stays the same.
// The houses are lit by their own lanterns, shops and windows. houses.mjs says what they look like, parts.mjs builds them.
import { readFileSync, writeFileSync } from 'node:fs';
import { Front, IRON, Model, dim, mix, rng } from './kit.mjs'; import { makers } from './parts.mjs'; import houses from './houses.mjs'; import { LOT, before, dropModel, putThings, saveModel } from './save.mjs';
const RIDE = 25, EXTRA = RIDE - 11; const STREET = -12.2 - EXTRA; const NORTH = 9; // where the ground is at the top of the ride, and where the fronts stand, metres north of her
const old = before('stage.json').rooms; const city = old.elevator.things.city; const LOBBY = [-3.4, RIDE, 14.88]; // from the elevator's room at the top of the ride to where it starts in the lobby
const elevator = {}, lobby = {}; const r = rng(17); const r3 = (v) => Math.round(v * 1000) / 1000;
/** Puts a thing on the city, given where it is at the top of the ride. In the lobby it stands where the ride starts. */
const onCity = (name, { label, shape, size, at, ...rest }) => { elevator[name] = { label, shape, size, on: 'city', at: at.map((v, k) => r3(v - city.at[k] + (k === 1 ? RIDE : 0))), ...rest }; lobby[name] = { label, shape, size, at: at.map((v, k) => r3(v + LOBBY[k])), ...rest, with: 'city' }; };
const add = (model, about, label = 'House') => { const { model: made, thing } = model.done(); saveModel(model.name, about, made.size, made.parts); onCity(model.name, { ...thing, label }); };
saveModel('elevator-street-lamp', 'A lantern\'s glass, or a small lamp on a wall, in the street outside the elevator.', [0.36, 0.44, 0.36], [{ loft: [[0, 0.16, 0.16], [0.08, 0.26, 0.26], [0.4, 0.34, 0.34], [0.44, 0.1, 0.1]], color: '#ffe6b4', glow: true, round: 6, steps: 1 }]);
let lamps = 0; const lamp = (at, light = {}, size = [0.36, 0.44, 0.36]) => onCity(`street light ${++lamps}`, { label: 'Lamp', shape: 'model', size, at, color: '#ffd9a0', model: 'models/elevator-street-lamp.json', covers: false, glow: true, light: { reach: 8, strength: 0.95, up: 0.2, ...light } });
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
const kit = { F, STREET, r, lamp, front, lantern, tiles, chimney, furnished, WARM, night }; houses({ ...kit, ...makers(kit), add });
{ // The ground: paving that the lamps light. In pieces, because one that reaches behind Carter is drawn without its stones.
  const m = new Model('elevator-street-ground'); const paving = { color: '#a8916a', shine: 0.25, stones: { size: [0.8, 0.6], joint: 0.03, rough: 0.2, uneven: 0.4, colors: ['#a8916a', '#94805c', '#b89f78', '#9c8762'], gap: '#4a3c28' } }; for (let x = -24; x < 24; x += 4) for (const [z0, z1] of [[1.4, 5], [5, 9], [9, 27]]) m.quad([x, STREET, z0], [x + 4, STREET, z0], [x + 4, STREET, z1], [x, STREET, z1], paving); add(m, 'Outside the elevator: the paving of the street below.', 'Street');
  const was = before('models/elevator-city-ground.json'); saveModel('elevator-city-ground', was.about, was.size, was.parts.filter((p) => !p.stones));
}
{ // The roofs behind the street stand as high over it as the ride is longer, and their walls go on down.
  const was = before('models/elevator-city-near-roofs.json'); const walls = [];
  for (const p of was.parts) if (p.skin?.length === 2 && p.skin[0].every(([, y]) => Math.abs(y) < 0.02)) { const [a, b] = p.skin[0]; const down = ([x, , z]) => [x, -EXTRA, z]; const dark = mix(dim(p.color, 0.45), '#1a2146', 0.5); walls.push({ skin: [[down(a), down(b)], [a, b]], color: p.color, ...(Math.abs(b[0] - a[0]) > 3 && { stones: { size: [1.5, 3.4], joint: 0.8, rough: 0, uneven: 0, even: true, colors: [dark, dark, '#e8b060', dark, dark, '#f4cc8a', dark], gap: p.color } }) }); }
  const size = [was.size[0], r3(was.size[1] + EXTRA), was.size[2]]; saveModel('elevator-city-near-roofs', was.about, size, [...was.parts, ...walls].map((p) => ({ ...p, skin: p.skin.map((row) => row.map(([x, y, ...rest]) => [x, y + EXTRA, ...rest])) })));
  for (const [room, things] of [['elevator', elevator], ['lobby', lobby]]) { things['near roofs'] = { ...old[room].things['near roofs'], size }; for (const name of ['landmarks', 'far roofs']) { const t = old[room].things[name]; if (t) things[name] = { ...t, at: [t.at[0], r3(t.at[1] + EXTRA), t.at[2]] }; } for (const name of ['house west', 'house east']) things[name] = null; }
  dropModel('elevator-city-house-west'); dropModel('elevator-city-house-east');
}
// A beam of the shaft at each floor of the museum. The ones she comes past have a light under them.
[4.2, 8.7, 13.2, 17.7, 22.2].forEach((up, i) => { const { light, ...beam } = old.elevator.things['shaft beam 1']; const y = r3(up + 1.25); elevator[`shaft beam ${i + 1}`] = { ...beam, at: [0, y, beam.at[2]], ...(i < 4 && { light: { ...light, aim: `shaft light ${i + 1}` } }) }; if (i < 4) elevator[`shaft light ${i + 1}`] = { ...old.elevator.things['shaft light 1'], at: [0, y, beam.at[2] - 4] }; });
putThings('elevator', elevator); putThings('lobby', lobby); console.log(lamps, 'lamps');
const story = `${LOT}scenario.json`; writeFileSync(story, readFileSync(story, 'utf8').replace(/("thing":"city","to":\[0,)-[\d.]+/, `$1${city.at[1] - RIDE}`));
