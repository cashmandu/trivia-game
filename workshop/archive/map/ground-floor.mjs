// Draws the street, the lobby and the elevator into Lot 13's floor plan and ceiling heights, as a second plan under the top floor:
//   node ground-floor.mjs <folder with the old map.svg and heights.svg> <folder to write to> <game folder>/scenarios/lot-13/stage.json
// The old drawings, from before the lobby: git show ef56dd3:scenarios/lot-13/map/map.svg, and the same for heights.svg.
// Seats, tables and guests come from stage.json. The walls, the route and the labels are written down here. picture.cjs makes the pngs.
import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const [from, to, stage] = process.argv.slice(2); const round = (n) => +n.toFixed(1);
const SCALE = 22, DOWN = 462; // the ground floor is drawn this far below its real place, which is right under the hall
const X = (east) => round(1562 + east * SCALE), UP = (north) => round(752.4 - north * SCALE), Y = (north) => round(UP(north) + DOWN);
const box = ([w, s, e, n], fill, more = '', y = Y) => `<rect x="${X(w)}" y="${y(n)}" width="${round((e - w) * SCALE)}" height="${round((n - s) * SCALE)}" fill="${fill}"${more && ` ${more}`}/>`;
const text = (x, y, words, size = 15, fill = '#fff', more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle"${more && ` ${more}`}>${words}</text>`;
const line = (points, color, width, more = '') => `<polyline points="${points.map((p) => p.join()).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}"${more && ` ${more}`}/>`;
const INK = '#1a1512', EDGE = '#1b2b45', RED = '#e8401f', DOOR = '#f6efdc', BRASS = '#d8a13c', bold = 'font-weight="600"', wall = `stroke="${EDGE}" stroke-width="7"`;
const group = (...parts) => `<g>\n${parts.join('\n')}\n</g>`;
let map = readFileSync(join(from, 'map.svg'), 'utf8');
const drop = (piece) => { if (map.split(piece).length !== 2) throw new Error(`not there once: ${piece.slice(0, 90)}`); map = map.replace(piece, ''); };
const swap = (piece, other) => { if (map.split(piece).length !== 2) throw new Error(`not there once: ${piece.slice(0, 90)}`); map = map.replace(piece, () => other); };
const block = (start) => { const a = map.lastIndexOf('<g>', map.indexOf(start)); return map.slice(a, map.indexOf('</g>', a) + 5); };

// 1. What stood in front of the hall goes: the street, the concierge, question 0 and the start.
for (const start of ['<rect x="44" y="752.4"', '<rect x="44" y="950.4"', '<rect x="1589.3" y="854.5"', '<polyline points="1529,752.4', '>Front door<', '>South curb<', '<circle cx="1562" cy="846"', '<circle cx="1672" cy="926"']) drop(block(start));
drop('<circle cx="1608.2" cy="767.8" r="7" fill="#8a081c" stroke="#fff" stroke-width="2"/>\n<text x="1621.4" y="789.8" font-size="14" fill="#fff" text-anchor="middle">Concierge</text>\n');
drop('<polyline points="678.5,752.4 1870,752.4" fill="none" stroke="#1b2b45" stroke-width="9"/>\n'); // the front of the houses
map = map.replaceAll('1672,926 1621,926 1566.4,917.4 1562,870 1574,826 1562,741.4', `${X(0)},${UP(-0.9)}`);
const end = map.indexOf('<polyline points="1738,943.8'); map = map.slice(0, end); // the measure and the arrow come back further down

// 2. The elevator, the same twice: its doors open to the south downstairs and to the north upstairs.
const cab = ([east, north], y, front) => [box([east - 1.05, north - 0.9, east + 1.05, north + 0.9], '#8a6a45', `stroke="${EDGE}" stroke-width="5"`, y), line([[X(east - 0.55), y(north + front * 0.9)], [X(east + 0.55), y(north + front * 0.9)]], DOOR, 9)].join('\n');
const upstairs = group(cab([0, -0.68], UP, 1), text(X(2.75), UP(-1), 'Elevator'));

// 3. The ground floor.
const GREEN = '#2f5a46', COGNAC = '#a5663a', WOOD = '#815f46', seat = ([e, n], color, turn, [w, d] = [0.8, 0.8]) => `<rect x="${round(X(e) - w * 11)}" y="${round(Y(n) - d * 11)}" width="${w * 22}" height="${d * 22}" fill="${color}" rx="5" transform="rotate(${turn} ${X(e)} ${Y(n)})"/>`;
const round2 = ([e, n], metres, color) => `<circle cx="${X(e)}" cy="${Y(n)}" r="${round(metres * 11)}" fill="${color}"/>`;
const things = JSON.parse(readFileSync(stage)).rooms.lobby.things, CREAM = '#fbf4e6';
const isAt = (name) => { const { at } = things[name]; return [at[0], at.at(-1)]; };
const chair = (name, color, size) => seat(isAt(name), color, things[name].facing, size);
const lounges = [round2([5.7, 6.3], 4.7, '#c9b48c'), round2(isAt('lounge low table'), 1.12, WOOD), ...['south', 'middle', 'north'].map((name) => chair(`lounge sofa ${name}`, GREEN, [0.95, 0.9])), chair('lounge armchair south', CREAM), chair('lounge armchair north', CREAM),
  box([-7.6, 3.85, -4.2, 7.47], '#c9b48c'), round2(isAt('lounge small table'), 0.72, WOOD), chair('lounge leather chair west', COGNAC), chair('lounge leather chair east', COGNAC), chair('lounge daybed', GREEN, [2.2, 0.9])];
const guests = Object.entries(things).filter(([name]) => /^lobby guest \d+$/.test(name)), people = guests.map(([, { at }]) => [at[0], at.at(-1)]);
const tones = ['#8a081c', '#07505b', '#0b2848', '#c23a20', '#0b0b12']; console.log(`${people.length} guests in the lobby`);
const tiles = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) if ((i + k) % 2) tiles.push(box([-9 + 2 * i, Math.max(0.6, 13.6 - 2 * (k + 1)), -7 + 2 * i, 13.6 - 2 * k], '#e0d4b7'));
const route = [[3.5, -7.65], [2.6, -8.3], [0.1, -7.6], [0, -5], [0, 2.4], [1.75, 9.75], [0.1, 9.8], [-0.95, 10.4], [-2.1, 12.2], [-2.78, 13.02], [-3.4, 12.95], [-3.4, 15.1]].map(([e, n]) => [X(e), Y(n)]);
const between = [[X(-3.4), Y(15.9)], [X(-3.4), 832], [X(0), 832], [X(0), UP(-1.7)]];
const ground = [
  group(box([-69, -11.5, 14, 0], '#24324c')),
  group(box([-69, -11.5, 14, -9], '#17233a'), line([[X(-69), Y(-10.3)], [X(14), Y(-10.3)]], '#8c97ad', 3, 'stroke-dasharray="26 20"'), text(770, Y(-11.2), 'Road', 15, '#b9c3d6')),
  group(box([-9, 0.6, 9, 13.6], '#eae1c6'), ...tiles),
  group(...lounges, text(X(-6), Y(3), 'Lounge', 15, INK), text(X(5.7), Y(3.4), 'Lounge', 15, INK),
    ...people.map(([e, n], i) => `<circle cx="${X(e)}" cy="${Y(n)}" r="5.5" fill="${tones[i % 5]}"/>`)),
  group(`<circle cx="${X(0)}" cy="${Y(6)}" r="55" fill="none" stroke="#b08a48" stroke-width="3" stroke-dasharray="5 5"/>`, text(X(-0.85), Y(6), 'Hanging', 13.5, INK), text(X(-0.85), Y(5.25), 'art', 13.5, INK)),
  group(box([-8.2, 10, -6.8, 11.4], '#fff', 'stroke="#8d7f66" stroke-width="3"'), `<circle cx="${X(-7.5)}" cy="${Y(10.7)}" r="9" fill="#cfc6b2"/>`),
  group(box([-0.4, 10.55, 4.4, 11.3], '#6b4a30', `stroke="${EDGE}" stroke-width="2" rx="3"`), box([1.84, 10.8, 2.42, 11.08], '#0b0b12', 'stroke="#fff" stroke-width="1.5"'), `<circle cx="${X(1.95)}" cy="${Y(11.75)}" r="7" fill="#8a081c" stroke="#fff" stroke-width="2"/>`, text(X(3.95), Y(11.6), 'Concierge', 14, INK), text(X(2), Y(12.35), 'Reception', 15, INK)),
  group(box([-9, 0.6, 9, 13.6], 'none', wall)),
  group(line([[44, Y(0)], [X(-1.5), Y(0)]], EDGE, 9), line([[X(1.5), Y(0)], [1870, Y(0)]], EDGE, 9)),
  group(box([-1.5, 0, 1.5, 0.6], '#d9c7a2'), box([-1.15, -4.4, 1.15, 0], '#8a081c'), line([[X(-1.5), Y(0.6)], [X(1.5), Y(0.6)]], DOOR, 9), text(X(-3.6), Y(-0.95), 'Front door'), `<circle cx="${X(-0.72)}" cy="${Y(-4.32)}" r="7" fill="#d5642e" stroke="#fff" stroke-width="2"/>`, text(X(-2.4), Y(-4.55), 'Valet', 14)),
  group(cab([-6.2, 14.88], Y, -1), `<path d="M${X(-6.2) - 9} ${Y(14.88) - 9}l18 18m0 -18l-18 18" stroke="#f6efdc" stroke-width="2.5"/>`, cab([-3.4, 14.88], Y, -1), text(X(-9.25), Y(14.6), 'Always shut'), text(X(-0.45), Y(14.6), 'Elevator')),
  group(text(X(3.2), Y(2.2), 'Lobby', 22, INK, bold), text(X(4.6), Y(1.35), '18 by 13 metres, 6.4 high', 15, INK)),
  group(text(X(-9), Y(-5), 'South curb', 22, '#fff', bold)),
  group(box([1.24, -6.66, 5.56, -4.64], '#0b0b12', 'rx="10"'), text(X(7.73), Y(-5.9), 'Black SUV')),
];
const way = group(line(between, '#fff', 4, 'stroke-dasharray="4 8" stroke-linecap="round" stroke-linejoin="round"'), text(X(4.3), 837, 'The talk on the way up'), line(route, '#fff', 9, 'stroke-linejoin="round" opacity=".85"'), line(route, RED, 5, 'stroke-linejoin="round"'));
const mark = (x, y, n) => group(`<circle cx="${x}" cy="${y}" r="20" fill="${RED}" stroke="#fff" stroke-width="3"/>`, text(x, round(y + 8.4), n, 24, '#fff', bold));
const signs = group(`<circle cx="${X(3.5)}" cy="${Y(-7.65)}" r="9" fill="${RED}" stroke="#fff" stroke-width="3"/>`, text(X(5.2), Y(-7.92), 'Start', 17, '#fff', bold));
const floors = group(line([[44, 868], [1290, 868]], '#24324c', 3), `<text x="44" y="0" font-size="30" fill="#fff" ${bold}>Top floor</text>`, `<text x="44" y="24" font-size="15" fill="#fff">The private event</text>`,
  `<text x="44" y="918" font-size="30" fill="#fff" ${bold}>Ground floor</text>`, `<text x="44" y="942" font-size="15" fill="#fff">The street and the lobby</text>`);
const foot = [line([[1738, 943.8 + DOWN], [1848, 943.8 + DOWN]], '#fff', 3), text(1793, 937.2 + DOWN, '5 metres'), text(1914, 970.2 + DOWN, 'North'), line([[1914, 950.4 + DOWN], [1914, 902 + DOWN]], '#fff', 4), `<path d="M1914 ${884.4 + DOWN}l-9 20h18z" fill="#fff"/>`];
const height = 1074 + DOWN;
map = map.replace('viewBox="0 -64 1958 1074"', `viewBox="0 -64 1958 ${height}"`).replace('<rect y="-64" width="1958" height="1074"', `<rect y="-64" width="1958" height="${height}"`);
swap(block('<rect x="609.4" y="319" width="50.6" height="26.4" fill="#b98a63"/>'), [...ground, block('<rect x="609.4" y="319" width="50.6" height="26.4" fill="#b98a63"/>')].join('\n'));
const firstRoute = map.indexOf(`<polyline points="${X(0)},${UP(-0.9)}`); const before = map.lastIndexOf('<g>', firstRoute);
map = `${map.slice(0, before)}${upstairs}\n${way}\n${map.slice(before)}${mark(X(1.75), Y(9.75), 0)}\n${signs}\n${floors}\n${foot.join('\n')}\n</svg>\n`;
writeFileSync(join(to, 'map.svg'), map.replace(/\n\n+/g, '\n'));

// 4. The ceiling heights: two more columns on the left. A metre is 26 high, the floor is at 306.
const STEP = 110.77, more = [['Lobby', 6.4], ['Elevator', 2.45]]; let heights = readFileSync(join(from, 'heights.svg'), 'utf8'); const by = round(STEP * more.length);
heights = heights.replace(/ (x|d)="(M?)(?!0 306)([\d.]+)/g, (_, k, m, n) => ` ${k}="${m}${+(+n + STEP * more.length).toFixed(2)}`).replaceAll('1107', String(Math.round(1107 + by)));
const columns = more.map(([name, high], i) => { const x = +(5 + i * STEP).toFixed(2), top = round(306 - high * 26), mid = +(x + 50.38).toFixed(2);
  return [`<rect x="${x}" y="${top}" width="100.77" height="${round(high * 26)}" fill="#e3d3b4"/>`, `<rect x="${x + 10}" y="260.5" width="12" height="45.5" fill="#0b0b12" rx="5"/>`, text(mid, round(top - 8), `${high} m`, 16, '#fff', bold), text(mid, 326, name, 14, '#f6efdc')].join('\n'); });
writeFileSync(join(to, 'heights.svg'), heights.replace(/(<rect width="\d+" height="360"[^\n]*\n)/, `$1${columns.join('\n')}\n`));
