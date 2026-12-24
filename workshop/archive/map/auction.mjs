// Refits the auction room: 24 x 16.5 m, a 1 m stage, eight rows a side. Now in
// the museum's own metres, so the salon curtain leads to the same place in both.
import { span } from './museum.mjs';
import { build, stack } from './skin.mjs';
const r2 = (n) => Math.round(n * 1000) / 1000;
const AISLE = 16.25, WIDER = 1.35, LIFT = 0.4;
const DARK = '#2a1a12';

/** From Garret's room to the new one. Everything keeps its distance from Carter or from the stage. */
export function move(p) {
  const [x, y] = [p[0], p[p.length - 1]];
  let to;
  if (x > -16.5) to = [x - 27, y > 5.4 ? y + 13 : AISLE];          // the way in
  else if (x > -23.5) to = [x - 29.6, y + 16];                     // around Carter in the aisle
  else to = [x > -26.2 ? x - 36.3 : x - 36.5, y < -4.5 ? y + 13 : y + 16]; // the front, the stage, the side door
  const up = p.length === 3 ? [x <= -26.2 && p[1] >= 0.5 && p[1] < 9 ? r2(p[1] + LIFT) : p[1]] : [];
  return [r2(to[0]), ...up, r2(to[1])];
}
const spread = (y) => r2(AISLE + WIDER * (y - 0.25));
const isDrape = (x) => x > -28.6 && x < -27.9;

export function auction(old, say) {
  const T = old.things;
  const room = { ...old };
  room.floors = [
    { ...old.floors[0], area: [-69, 8, -45, 24.5] },
    { ...old.floors[0], area: [-45, 13.5, -41, 19.7] },
    { ...old.floors[0], area: [-63.3, 6.6, -60.7, 8] },
    { ...old.floors[1], area: [-63, 15.45, -41, 17.05] },
    { ...old.floors[2], area: [-69, 8, -63, 24.5], height: 1 },
  ];
  const [plaster, low] = old.ceilings;
  room.ceilings = [
    { ...plaster, area: [-69, 8, -45, 24.5] },
    { ...plaster, area: [-45, 13.5, -41, 18.5], height: 4.6 },
    { ...low, area: [-43.3, 18.5, -41, 19.7] },
    ...[-62.8, -58.75, -55.25, -51.75, -48.25].map((x) => ({ ...old.ceilings.at(-1), area: [r2(x - 0.2), 8, r2(x + 0.2), 24.5] })),
  ];
  const drapes = old.walls.filter(({ from, to }) => isDrape(from[0]) && isDrape(to[0])).map((w) => {
    const next = { ...w, from: [r2(w.from[0] - 36.5), spread(w.from[1])], to: [r2(w.to[0] - 36.5), spread(w.to[1])] };
    if (w.from[1] <= -4.9) next.from[1] = 8;
    if (w.to[1] >= 5.4) next.to[1] = 24.5;
    if (w.base !== undefined) next.base = r2(w.base + LIFT);
    if (/curtain/.test(w.art)) next.repeat = [r2(w.repeat[0] * WIDER), w.repeat[1]];
    if (next.base + next.height > 10) next.height = r2(10 - next.base);
    if (w.from[0] > -28.1) { // the cords of the sign
      const y = (next.from[1] + next.to[1]) / 2;
      Object.assign(next, { from: [next.from[0], r2(y - 0.05)], to: [next.to[0], r2(y + 0.05)], base: 5.8, height: 4.2 });
    }
    return next;
  });
  // What hangs on the side walls, and any columns, spaced out along the longer hall.
  const northern = old.walls.filter(({ from, to, base = 0 }) => from[1] > 5.4 && from[1] < 5.48 && to[0] - from[0] < 3 && base < 5);
  const middle = (w) => (w.from[0] + w.to[0]) / 2;
  const hung = northern.filter((w) => w.base), columns = northern.filter((w) => !w.base);
  const groups = [...new Set(hung.map((w) => Math.round(middle(w))))].map((x) => hung.filter((w) => Math.round(middle(w)) === x));
  const side = (y, inside) => {
    const at = (w) => r2(y + inside * (5.5 - w.from[1]));
    const put = (w, x) => { const half = (w.to[0] - w.from[0]) / 2; return { ...w, from: [r2(x - half), at(w)], to: [r2(x + half), at(w)] }; };
    return [
      ...(columns.length ? [-64.7, -60.45, -57, -53.5, -50, -46.5].map((x) => put(columns[0], x)) : []),
      ...[-58.75, -55.25, -51.75, -48.25].flatMap((x, i) => groups[i % groups.length].map((w) => ({ ...put(w, x), base: r2(w.base + 0.3) }))),
    ];
  };
  const cream = stack(old.walls, [-32, 5.5], [-14, 5.5]);
  const [riser, edge] = old.walls.filter(({ from, to }) => from[0] < -26.4 && from[0] > -26.6 && to[0] === from[0]);
  room.walls = [
    ...build(cream, [-69, 24.5], [-45, 24.5], 10),
    ...build(cream, [-69, 8], [-45, 8], 10, [{ along: 7, width: 1.5, height: 2.6 }]),
    ...build(cream, [-45, 8], [-45, 24.5], 10, [{ along: 8, width: 4.6, height: 4 }]),
    ...build(cream, [-69, 8], [-69, 24.5], 10),
    ...build(cream, [-45, 13.5], [-41, 13.5], 4.6),
    ...build(cream, [-41, 13.5], [-41, 19.7], 4.6),
    ...build(cream, [-45, 18.5], [-41, 18.5], 4.6, [{ along: 2.6, width: 1.5, height: 2.6 }]),
    { from: [-43.3, 18.5], to: [-43.3, 19.7], height: 3.4, color: DARK },
    { from: [-63.3, 6.6], to: [-60.7, 6.6], height: 3, color: DARK },
    { from: [-63.3, 6.6], to: [-63.3, 8], height: 3, color: DARK },
    { from: [-60.7, 6.6], to: [-60.7, 8], height: 3, color: DARK },
    { ...riser, from: [-63, 8], to: [-63, 24.5], height: 1, ...(riser.repeat ? { repeat: [riser.repeat[0], 1] } : {}) },
    { ...edge, from: [-62.98, 8], to: [-62.98, 24.5], base: 0.92 },
    ...drapes,
    ...side(24.5, -1),
    ...side(8, 1),
  ];
  room.signs = old.signs.map((s) => ({ ...s, at: [-64.5, 5.4, AISLE], size: [6, 0.85] }));

  room.spots = {};
  for (const [name, s] of Object.entries(old.spots)) {
    room.spots[name] = { ...s, at: move(s.at) };
    if (Array.isArray(s.look)) room.spots[name].look = move(s.look);
    if (s.floor && s.at[0] <= -26.2) room.spots[name].floor = r2(s.floor + LIFT);
  }
  room.spots['back of the hall'] = { ...old.spots['back of the hall'], at: [-45.6, AISLE] };

  // ---- Lamps ----
  const things = {};
  const wide = T['back ceiling light'], picture = T['north picture spot 1'], sconce = T['north wall light 1'];
  let n = 0;
  for (const x of [-60.5, -53.5, -47.2]) for (const y of [12.2, 20.3]) things[`hall ceiling light ${++n}`] = { ...wide, at: [x, 9.82, y], light: { reach: 14, strength: 0.72 } };
  things['way in light'] = { ...wide, size: [1.4, 0.06, 0.8], at: [-43, 4.52, 16], light: { reach: 9, strength: 1.2 } };
  for (const [name, y, back, at] of [['north', 24.4, 22.3, 24.33], ['south', 8.1, 10.2, 8.17]]) {
    [-58.75, -55.25, -51.75, -48.25].forEach((x, i) => (things[`${name} picture spot ${i + 1}`] = { ...picture, at: [x, 9.6, back], light: { ...picture.light, aim: [x, 2.7, y] } }));
    [-60.3, -57, -53.5, -50, -46.5].forEach((x, i) => (things[`${name} wall light ${i + 1}`] = { ...sconce, at: [x, 2.4, at] }));
  }

  things['side door light'] = { ...sconce, size: [0.5, 0.2, 0.14], at: [-62, 2.8, 8.12], light: { reach: 6.5, strength: 1.2 } };
  things['side passage light'] = { ...sconce, at: [-60.8, 2, 7.3], light: { reach: 4, strength: 0.9 } };

  // ---- Rows of seats, and who is in them ----
  const seats = T['front right seats'];
  const bidders = Object.keys(T).filter((name) => /^bidder /.test(name));
  const WHO = [1, 3, 4, 6, 2, 1, 4, 5, 3, 6, 4, 1, 3, 6].map((i) => ({ 1: [0.55, 1.32, '#0b2848'], 2: [0.61, 1.52, '#e84122'], 3: [0.58, 1.37, '#0b0b12'], 4: [0.57, 1.36, '#07505b'], 5: [0.58, 1.51, '#8a081c'], 6: [0.56, 1.34, '#6e3b6a'] })[i].concat(i));
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const CHAIR = 3.1 / 6;
  let count = 0;
  for (let row = 7; row >= 0; row--) {
    const x = r2(-60.6 + 1.3 * row);
    for (const [hand, way] of [['right', 1], ['left', -1]]) {
      for (const [part, off] of [['aisle', 1.3], ['wall', 4.4]]) {
        things[`row ${row + 1} ${hand} ${part} seats`] = { ...seats, size: [3.1, 0.92, 0.5], at: [x, r2(AISLE + way * (off + 1.55))] };
      }
      for (let chair = 0; chair < 12; chair++) {
        const empty = random() > (chair < 3 ? 0.78 : 0.6);
        const who = WHO[Math.floor(random() * WHO.length)];
        if (empty || (hand === 'right' && row >= 6 && chair < 2)) continue; // room for the buyer
        const [wide, tall, color, i] = who[3] % 3 === 2 && hand === 'left' && chair < 9 ? WHO[0] : who; // no paddles in front of the side door
        things[`bidder ${++count}`] = { label: 'Bidder', size: [wide, tall], at: [r2(x + 0.45), r2(AISLE + way * (1.3 + CHAIR * (chair + 0.5)))], color, art: `art/bidder-${i}.png` };
      }
    }
  }
  say(`${count} bidders`);

  // ---- Everything else keeps its place by the stage, Carter or the door ----
  const replaced = /^(back|middle) ceiling light$|^(north|south) (picture spot|wall light) \d$|^bidder |seats$/;
  for (const [name, thing] of Object.entries(T)) {
    if (replaced.test(name)) continue;
    const next = { ...thing, at: thing.held || (thing.at[0] === 0 && thing.at.at(-1) === 0) ? thing.at : move(thing.at) };
    if (Array.isArray(thing.light?.aim)) next.light = { ...thing.light, aim: move(thing.light.aim) };
    if (/stage curtain$/.test(name)) { next.size = [r2(thing.size[0] * WIDER), thing.size[1]]; next.at[2] = spread(thing.at[2]); }
    things[name] = next;
  }
  const rope = things['hoist rope'];
  if (rope) rope.size = [rope.size[0], r2(10 - rope.at[1])];
  things.steps = { ...things.steps, size: [1.6, 0.67, 0.4], at: [-62.8, AISLE] };
  things['lower step'] = { ...things.steps, size: [1.6, 0.33, 0.4], at: [-62.4, AISLE] };
  if (things['sign spot']) things['sign spot'].light = { ...things['sign spot'].light, aim: [-64.5, 5.4, AISLE], spread: 72, reach: 10 };
  room.things = things;
  return room;
}

export function auctionScenes(text, say) {
  const lot54 = text.includes('\n    "think quick": {') ? 'think quick' : 'chandelier';
  const scenes = ['auction', 'piano', lot54, 'crocodile', 'going, gone', 'sold'];
  for (const scene of scenes) {
    const [start, end] = span(text, scene);
    const part = text.slice(start, end).replace(/\[(-?[\d.]+), (?:(-?[\d.]+), )?(-?[\d.]+)\]/g, (whole, x, up, y) => {
      const to = move(up === undefined ? [+x, +y] : [+x, +up, +y]);
      if (/^-28\.5, 0\.6/.test(whole.slice(1))) to[2] = spread(+y); // where the stage curtains draw back to
      return `[${to.join(', ')}]`;
    });
    text = text.slice(0, start) + part + text.slice(end);
  }
  const change = (scene, from, to) => {
    const [start, end] = span(text, scene);
    const part = text.slice(start, end);
    if (part.split(from).length !== 2) return say(`"${scene}": check by hand, not found once: ${from}`);
    text = text.slice(0, start) + part.replace(from, () => to) + text.slice(end);
  };
  change('piano', '"look": [-65, 2.2, 16.25], "seconds": 3 }', '"look": [-65, 2.2, 16.25], "seconds": 4.6 }');
  change('piano', '"to": "top of the steps", "seconds": 0.9', '"to": "top of the steps", "seconds": 1.1');
  change('piano', '"metres": -0.6, "seconds": 0.9', '"metres": -1, "seconds": 1.1');
  change('crocodile', '"to": [-52, 16.25], "seconds": 0.8', '"to": [-52, 16.25], "seconds": 1.9');
  change('sold', '"to": [-62, 16.25], "seconds": 1.1', '"to": [-62, 16.25], "seconds": 2');
  change('sold', '"to": [-62, 7.2], "seconds": 1.8', '"to": [-62, 7.2], "seconds": 2');
  change('sold', '"look", "at": "buyer", "seconds": 1.3', '"look", "at": "buyer", "seconds": 2.2');
  if (text.includes('"thing": "c4", "at": [')) change(lot54, '"arc": 1, "turns": 2, "seconds": 0.8', '"arc": 2, "turns": 3, "seconds": 1.2');
  return text;
}
