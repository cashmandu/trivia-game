// Refits the museum room of the gala onto the approved map. Reads whatever
// Garret's files hold now, so it can be run again on newer versions.
import { readFileSync } from 'fs';
import { build, stack } from './skin.mjs';
const P = JSON.parse(readFileSync(new URL('./people.json', import.meta.url)));
export const EAST = -27, NORTH = 13;           // how far the salon moves
const SALON = [-18, 5.5, -10, 13.7];           // where it is now: west, south, east, north
const r2 = (n) => Math.round(n * 1000) / 1000;
export const inSalon = (x, y) => x >= SALON[0] - 0.01 && x <= SALON[2] + 0.01 && y >= SALON[1] - 0.01 && y <= SALON[3] + 0.01;
export const shift = (p) => (p.length === 2 ? [r2(p[0] + EAST), r2(p[1] + NORTH)] : [r2(p[0] + EAST), p[1], r2(p[2] + NORTH)]);
const flat = (p) => [p[0], p[p.length - 1]];

const STONE = '#aa9885', TRIM = '#4a3428', WOOD = '#815f46', CREAM = '#eae1c6';
const DOORS = [['picasso', 'PICASSO', 10.4], ['van gogh', 'VAN GOGH', 16.8], ['dali', 'DALÍ', 23.2], ['monet', 'MONET', 29.6]];
const DOOR = [1.34, 3.2], FRAME = [1.67, 3.4];
const NOTHING = 'art/nothing.png';
const sidesOf = (picture) => ({ front: picture, back: picture, left: picture, right: picture, top: picture });

const lamp = (kind) => (at, light, size) => ({
  label: kind[0], shape: 'box', size: size ?? kind[1], at, color: kind[2], glow: true, light,
});
const ceiling = lamp(['Ceiling light', [1.6, 0.06, 1.6], '#ffecd0']);
const spot = lamp(['Spot', [0.14, 0.2, 0.14], '#ffecd0']);

const ROUTE = [[0.6, -7.5], [0, 0.5], [-1.5, 5], [-11, 5.5], [-13.4, 5.7], [-12.2, 20]];
const ROOMY = 1.5; // metres; nobody stands closer than this to where Carter walks
function clear([x, y], route) {
  for (let i = 1; i < route.length; i++) {
    const [[ax, ay], [bx, by]] = [route[i - 1], route[i]];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    const [px, py] = [ax + (bx - ax) * t, ay + (by - ay) * t];
    const far = Math.hypot(x - px, y - py);
    if (far < ROOMY) [x, y] = [px + ((x - px) / far) * ROOMY, py + ((y - py) / far) * ROOMY];
  }
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}

export function museum(old, say) {
  const room = { ...old };
  const T = old.things;
  const used = new Set();
  const take = (name, change = {}) => {
    if (!T[name]) throw new Error(`the museum has no "${name}" any more`);
    used.add(name);
    return { ...T[name], ...change };
  };
  const moved = (list, ends) => list.filter((x) => ends(x).every(([a, b]) => inSalon(a, b)));
  const area = ({ area: [a, b, c, d] }) => [[a, b], [c, d]];
  const line = ({ from, to }) => [from, to];
  const shiftArea = (f) => ({ ...f, area: [...shift(f.area.slice(0, 2)), ...shift(f.area.slice(2))] });

  room.lights = old.lights.map((l) => ({ ...l, at: shift(l.at) }));
  const floorLike = (test, change) => { const f = old.floors.find(({ area: a }) => test(...a)); if (!f) throw new Error('a floor is gone'); return { ...f, ...change }; };
  const marble = (area) => floorLike((x, y, X, Y) => x === -4 && Y === 16, { area });
  const wood = (area) => floorLike((x, y, X, Y) => x === -10 && Y === 11.4, { area });
  room.floors = [
    ...old.floors.filter(({ area: a }) => a[3] <= 0),
    marble([-11, 0, 11, 24]),
    marble([-28, 3.2, -11, 7.2]),
    marble([-27, 7.2, -11, 32.8]),
    wood([-37, 7.2, -27, 26.4]),
    floorLike((x) => x === -5, { area: [-27.6, 26.4, -27, 32.8] }),
    floorLike((x, y, X) => x === -10 && X === -5, { area: [-37, 26.4, -27.6, 32.8] }),
    ...moved(old.floors, area).map(shiftArea),
  ];
  const plaster = (area, height) => ({ ...old.ceilings.find(({ area: a }) => a[1] === 0), area, height });
  room.ceilings = [
    plaster([-11, 0, 11, 24], 8),
    plaster([-28, 3.2, -11, 7.2], 4),
    plaster([-27, 7.2, -11, 32.8], 6),
    plaster([-37, 7.2, -27, 13.6], 8),
    plaster([-37, 13.6, -27, 26.4], 6),
    plaster([-37, 26.4, -27, 32.8], 5),
    ...moved(old.ceilings, area).map(shiftArea),
  ];
  const stone = stack(old.walls, [-4, 0], [-4, 16]);
  const shaded = stack(old.walls, [4, 0], [4, 16]);
  const walnut = stack(old.walls, [-10, 4.2], [-4, 4.2]);
  const front = old.walls.filter(({ from, to }) => from[1] === 0 && to[1] === 0);
  const inside = old.walls.some(({ from }) => from[1] === 0.02);
  const mouth = (along) => [{ along, width: 3.2, height: 3.4 }];
  const arch = (along) => [{ along, width: 2.8, height: 3.4 }];
  const doors = DOORS.map(([, , y]) => ({ along: r2(y - 7.2), width: DOOR[0], height: DOOR[1] }));
  room.walls = [
    ...front.map((w) => (w.height >= 7 ? { ...w, height: Math.max(8.4, w.height) } : w)),
    ...(inside ? build(stone, [-11, 0.02], [11, 0.02], 8, [{ along: 11, width: 3, height: 3.4 }]) : []),
    ...build(shaded, [11, 0], [11, 24], 8),
    ...build(shaded, [-11, 24], [11, 24], 8),
    ...build(stone, [-11, 0], [-11, 24], 8, mouth(5.2)),
    ...build(stone, [-28, 3.2], [-11, 3.2], 4),
    ...build(stone, [-28, 3.2], [-28, 7.2], 4),
    ...build(stone, [-28, 7.19], [-11, 7.19], 4, arch(14.6)),
    ...build(stone, [-27, 7.21], [-11, 7.21], 6, arch(13.6)),
    ...build(shaded, [-11.02, 7.21], [-11.02, 32.8], 6),
    ...build(shaded, [-27, 32.8], [-11, 32.8], 6),
    ...build(stone, [-27, 7.2], [-27, 32.8], 6, doors),
    { ...build(walnut, [-27, 7.2], [-27, 13.6], 8).at(-2) , base: 6, height: 2, doorways: undefined },
    ...build(walnut, [-37, 7.2], [-37, 13.6], 8),
    ...build(walnut, [-37, 13.6], [-37, 26.4], 6, [{ along: 9.6, width: 2.4, height: 3 }]),
    ...build(walnut, [-37, 26.4], [-37, 32.8], 5),
    ...build(walnut, [-37, 7.2], [-27, 7.2], 8),
    ...build(walnut, [-37, 13.6], [-27, 13.6], 8),
    ...build(walnut, [-37, 20], [-27, 20], 6),
    ...build(walnut, [-37, 26.4], [-27, 26.4], 6),
    ...build(walnut, [-37, 32.8], [-27, 32.8], 5),
    { ...walnut[0], from: [-27.6, 26.4], to: [-27.6, 32.8], height: 0.9, base: -0.9 },
    ...moved(old.walls, line).filter((w) => !(w.from[0] === -10 && w.to[0] === -10)).map((w) => ({ ...w, from: shift(w.from), to: shift(w.to) })),
  ];
  room.signs = DOORS.map(([, text, y]) => ({ text, at: [-27, 4, y], facing: 'east', size: [3.7, 0.8], color: '#0b0b12', plate: CREAM }));

  const spots = {
    curb: old.spots.curb,
    entrance: old.spots.entrance,
    'in the hall': { at: [-1.5, 5] },
    hallway: { at: [-11, 5.5] },
    'at the arch': { at: [-13.4, 5.7] },
    loop: { at: [-12.2, 20] },
    doors: { at: [-27, 20], floor: 2 },
  };
  for (const [name, , y] of DOORS) spots[`outside ${name}`] = { at: [-24.8, y] };
  spots['inside picasso'] = { at: [-30.2, 10.4] };
  spots['inside van gogh'] = { at: [-30.2, 16.8] };
  spots['on the bridge'] = { at: [-32, 29.6] };
  spots.pond = { at: [-36.2, 29.6], floor: 0.1 };
  for (const [name, s] of Object.entries(old.spots)) {
    if (spots[name]) continue;
    if (!inSalon(...s.at) && name !== 'salon door') say(`spot "${name}" is not on the map yet; left where it was`);
    else {
      spots[name] = { ...s, at: shift(s.at) };
      if (Array.isArray(s.look)) spots[name].look = shift(s.look);
      continue;
    }
    spots[name] = s;
  }
  room.spots = spots;

  // ---- Lamps ----
  const things = {};
  const sconce = (at, light) => ({ ...T['wall light 1'], at, light });
  let n = 0;
  for (const y of [4, 12, 20]) for (const x of [-7, 0, 7]) things[`hall light ${++n}`] = ceiling([x, 7.93, y], { reach: 13.5, strength: 0.56 }, [1.8, 0.06, 1.8]);
  n = 0;
  for (const x of [-24.6, -19.5, -14.4]) things[`hallway light ${++n}`] = ceiling([x, 3.93, 5.2], { reach: 9, strength: 0.6 }, [2.2, 0.06, 0.8]);
  n = 0;
  for (const y of [10, 16.6, 23.2, 29.8]) for (const x of [-22.4, -15.4]) things[`four-door light ${++n}`] = ceiling([x, 5.93, y], { reach: 11, strength: 0.45 });
  for (const [name, , y] of DOORS) things[`${name} door spot`] = spot([-23.4, 5.6, y], { aim: [-27, 2.6, y], spread: 62, reach: 11, strength: 0.95 });
  n = 0;
  for (const y of [8, 13.6, 20, 26.4, 32]) things[`wall light ${++n}`] = sconce([-26.9, 2.1, y], { reach: 4, strength: 0.75 });
  for (const name of ['west entrance lamp', 'east entrance lamp']) things[name] = take(name);
  for (const name of ['west front lamp', 'east front lamp', 'street lamp post', 'street lamp']) things[name] = take(name);
  things['marble head spot'] = spot([-29.6, 7.7, 10.4], { aim: [-33.4, 4.2, 10.4], spread: 50, reach: 10, strength: 0.95 });
  for (const [i, x] of [-29.8, -34.2].entries()) things[`picasso ceiling light ${i + 1}`] = ceiling([x, 7.93, 10.4], { reach: 13, strength: 0.62 });
  things['sunflower spot'] = spot([-29.6, 5.7, 16.8], { aim: [-33.4, 2.6, 16.8], spread: 54, reach: 9, strength: 1.12 });
  for (const [i, x] of [-29.8, -34.2].entries()) things[`van gogh ceiling light ${i + 1}`] = ceiling([x, 5.93, 16.8], { reach: 11, strength: 0.75 });
  for (const [i, x] of [-29.8, -34.2].entries()) things[`dali ceiling light ${i + 1}`] = ceiling([x, 5.93, 23.2], { reach: 11, strength: 0.7 });
  things['melting watch spot'] = spot([-30, 5.7, 23.6], { aim: [-32.6, 1.6, 25.1], spread: 50, reach: 8, strength: 1 });
  for (const [i, x] of [-29.8, -34.2].entries()) things[`monet ceiling light ${i + 1}`] = ceiling([x, 4.93, 29.6], { reach: 10.5, strength: 0.7 });
  n = 0;
  for (const y of [26.48, 32.72]) for (const x of [-29.4, -32, -34.6]) things[`pond light ${++n}`] = sconce([x, 1.7, y], { reach: 5.5, strength: 0.7 });
  for (const name of Object.keys(T)) if (/^(ceiling light|wall light|far wall spot|pond light) \d+$|^spot rail$|^(picasso|van gogh|dali|monet) (door spot|ceiling light)$|^(bronze loop|marble head|sunflower) spot$|^van gogh ceiling light$|^passage light$/.test(name)) used.add(name);

  // ---- People and props ----
  for (const name of ['suv', 'concierge', 'carter hands']) things[name] = take(name);
  // Sculptures: a plinth, then the piece on it. No pictures yet, so they are boxes.
  const pieces = [
    ['centre', 0, 13, 2.6, 4.6], ['west', -6.8, 11, 1.5, 2.8], ['east', 6.8, 12.2, 1.5, 2.8], ['north-west', -6.2, 19.6, 1.7, 3], ['north-east', 6.2, 19.6, 1.7, 3],
    ['first', -21.6, 16, 1.2, 2.4], ['second', -21.6, 24, 1.2, 2.4], ['third', -21.8, 11, 1.5, 2.6], ['fourth', -21.2, 30.2, 1.5, 2.6], ['fifth', -15.6, 28.4, 1.5, 2.6],
  ];
  pieces.forEach(([name, x, y, wide, tall], i) => {
    const foot = i === 0 ? 1.4 : 0.9;
    const hall = i < 5;
    things[`${name} sculpture spot`] = spot(hall ? [r2(x + 0.8), 7.6, r2(y - 3.4)] : [r2(x + 3), 5.6, r2(y - 0.8)], { aim: [x, r2(tall * 0.45), y], spread: hall ? 36 : 40, reach: hall ? 13 : 10, strength: 0.85 });
    things[`${name} plinth`] = { label: 'Plinth', shape: 'box', size: [r2(wide * 0.75), foot, r2(wide * 0.75)], at: [x, y], color: STONE, sides: sidesOf('art/pedestal-low.png') };
    things[`${name} sculpture`] = { label: 'Sculpture', size: [wide, r2(tall - foot)], at: [x, foot, y], color: i % 2 ? '#bb7b44' : CREAM };
  });
  things['bronze loop spot'] = spot([-18.2, 5.6, 18.4], { aim: [-20, 1.6, 20], spread: 40, reach: 8, strength: 1.05 });
  things['bronze loop'] = take('bronze loop', { size: [1.33, 3], at: [-20, 20] });

  const looks = ['guest-three', 'guest-four', 'guest-one', 'guest-two'];
  const guest = ([x, y], i) => {
    const tall = [1.84, 1.72, 1.78, 1.66, 1.88, 1.7, 1.8][i % 7];
    const picture = looks[(i * 7 + (i >> 2)) % 4];
    return { label: 'Guest', size: [r2(Math.round(tall * 0.3424 * 100) / 100), tall], at: [x, y], color: /one|three/.test(picture) ? '#0b2848' : '#e84122', art: `art/${picture}.png` };
  };
  used.add('guest one').add('guest two');
  const all = [...P.guests, ...P.galleryGuests].map((g) => clear(g, ROUTE));
  const [hallGuests, doorGuests] = [all.slice(0, P.guests.length), all.slice(P.guests.length)];
  hallGuests.forEach((g, i) => (things[`hall guest ${i + 1}`] = guest(g, i)));
  doorGuests.forEach((g, i) => (things[`four-door guest ${i + 1}`] = guest(g, i + 3)));

  for (const [name, , y] of DOORS) {
    things[`${name} door`] = take(`${name} door`, { size: DOOR, at: [-27, y] });
    if (T[`${name} door frame`]) things[`${name} door frame`] = take(`${name} door frame`, { size: [...FRAME, 0.02], at: [-27, y] });
  }
  things.pedestal = take('pedestal', { size: [1.7, 3, 1.7], at: [-33.4, 10.4] });
  things['marble head'] = take('marble head', { size: [1.53, 2.4], at: [-33.4, 3, 10.4] });
  things['flower stem'] = take('flower stem', { size: [0.66, 2.64], at: [-33.48, 16.8] });
  things['brass sunflower'] = take('brass sunflower', { size: [2.4, 2.4], at: [-33.4, 1.44, 16.8] });
  things['melting watch'] = { label: 'Melting watch', size: [2.2, 2], at: [-32.6, 0.6, 25.1], color: '#ffc532' };
  things['melting watch plinth'] = { label: 'Plinth', shape: 'box', size: [1.8, 0.6, 1.3], at: [-32.6, 25.1], color: STONE, sides: sidesOf('art/pedestal-low.png') };

  // The bridge is two of the old lengths end to end. Both halves go down together.
  const old1 = -29.9, old2 = -34.5;
  things.footbridge = take('footbridge', { at: [old1, -0.15, 29.6] });
  things['far footbridge'] = take('footbridge', { at: [old2, -0.15, 29.6] });
  for (const side of ['south', 'north']) {
    const y = side === 'south' ? 29.19 : 30.01;
    if (!T[`${side} rail`]) continue;
    things[`${side} rail`] = take(`${side} rail`, { at: [old1, -0.34, y] });
    things[`far ${side} rail`] = take(`${side} rail`, { at: [old2, -0.34, y] });
  }
  things['lily pad'] = take('lily pad', { at: [-33.8, -0.85, 29.1] });
  things['far lily pad'] = take('far lily pad', { at: [-34.4, -0.85, 30.7] });
  if (T['sinking lily pad']) things['sinking lily pad'] = take('sinking lily pad', { at: [-33.7, -0.75, 29.3] });
  [[-29.2, 28], [-30.6, 31.2], [-31.4, 27.6], [-32.6, 32], [-33.6, 27.4], [-35.6, 28.2], [-36.1, 31.6], [-29, 31.8], [-35.2, 32.1]]
    .forEach(([x, y], i) => (things[`more lily pads ${i + 1}`] = take(i % 2 ? 'lily pad' : 'far lily pad', { at: [x, -0.85, y] })));

  // ---- The salon, moved as it stands ----
  for (const [name, thing] of Object.entries(T)) {
    if (used.has(name)) continue;
    const next = { ...thing };
    if (inSalon(...flat(thing.at))) {
      next.at = shift(thing.at);
      if (Array.isArray(thing.light?.aim)) next.light = { ...thing.light, aim: shift(thing.light.aim) };
    } else say(`thing "${name}" is new and not in the salon; left where it was`);
    things[name] = next;
  }
  room.things = things;
  return room;
}

/** Question 1's walks, and the salon's own places, in scenario.json's text. */
export function museumScenes(text, say) {
  const change = (scene, from, to) => {
    const [start, end] = span(text, scene);
    const part = text.slice(start, end);
    if (part.split(from).length !== 2) throw new Error(`"${scene}" no longer has exactly one: ${from}`);
    text = text.slice(0, start) + part.replace(from, () => to) + text.slice(end);
  };
  change('arrival', '"via": ["entrance"], "to": "loop", "look": "doors", "seconds": 6 }',
    '"via": ["entrance", "in the hall", "hallway", "at the arch"], "to": "loop", "look": "doors", "lookOver": 1, "seconds": 13.9 }');
  change('arrival', '{ "pause": 4.5 }', '{ "pause": 12.4 }');
  change('bust', '"look": "picasso door", "seconds": 2.8', '"look": "picasso door", "seconds": 5.6');
  change('bust', '"look": "marble head", "seconds": 1.8', '"look": "marble head", "lookOver": 1, "seconds": 2.2');
  change('bust', '"turns": 0.05, "seconds": 0.6', '"turns": 0.05, "seconds": 0.9');
  change('sunflower', '"look": "van gogh door", "seconds": 2.5', '"look": "van gogh door", "seconds": 4.6');
  change('sunflower', '"look": "brass sunflower", "seconds": 1.8', '"look": "brass sunflower", "lookOver": 1, "seconds": 2.2');
  change('lilies', '"look": "monet door", "seconds": 2.8', '"look": "monet door", "seconds": 5.6');
  change('lilies', '"look": "pond", "seconds": 2.2', '"look": "pond", "seconds": 2.8');
  change('lilies', '"at": "footbridge"', '"at": [-32, 0, 29.6]');
  for (const thing of ['footbridge', 'south rail', 'north rail']) {
    const [s, e] = span(text, 'lilies');
    const line = `{ "move": "sink", "thing": "${thing}", "metres": 3, "seconds": 0.8 },`;
    if (text.slice(s, e).includes(line)) change('lilies', line, `${line}\n          ${line.replace(`"${thing}"`, `"far ${thing}"`)}`);
    else say(`"lilies" no longer sinks the ${thing} the same way`);
  }
  change('salon', '"look": "dali door", "seconds": 2.4', '"look": "dali door", "seconds": 4.6');
  change('salon', '"look": "ceiling painting", "seconds": 3.2', '"look": "ceiling painting", "seconds": 4.2');
  for (const scene of ['canvas', 'hung up', 'paper press', 'copper bell', 'hired']) {
    const [start, end] = span(text, scene);
    const part = text.slice(start, end).replace(/\[(-?[\d.]+), (?:(-?[\d.]+), )?(-?[\d.]+)\]/g, (whole, x, up, y) => {
      if (!inSalon(+x, +y)) { say(`"${scene}" has a place outside the salon: ${whole}`); return whole; }
      return `[${shift(up === undefined ? [+x, +y] : [+x, +up, +y]).join(', ')}]`;
    });
    text = text.slice(0, start) + part + text.slice(end);
  }
  return text;
}
export function span(text, scene) {
  const start = text.indexOf(`\n    "${scene}": {\n`, text.indexOf('"scenes": {'));
  if (start < 0) throw new Error(`no scene "${scene}"`);
  const next = /\n    \},?\n/g;
  next.lastIndex = start + 1;
  return [start, next.exec(text).index];
}
