// node walls.mjs <repo>: gives the gala's walls a thickness where Carter sees through or past them.
// The two sides of a wall are moved apart. Each is half of the wall, and they meet in the middle.
import { readFileSync, writeFileSync } from 'fs'; import { formatStage } from './format.mjs';
const file = `${process.argv[2]}/scenarios/gala/stage.json`; const text = readFileSync(file, 'utf8'); const stage = JSON.parse(text);
if (formatStage(stage) !== text) throw new Error('stage.json is laid out in a way format.mjs does not know');
const { museum, auction } = stage.rooms; const near = (a, b) => Math.abs(a - b) < 0.005;
const on = (room, axis, at) => room.walls.filter((w) => near(w.from[axis], at) && near(w.to[axis], at));
const long = (w) => Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]);
let n = 0; const move = (walls, axis, to) => walls.forEach((w) => { w.from = [...w.from]; w.to = [...w.to]; w.from[axis] = w.to[axis] = to; n++; });
const thicken = (walls, thick, facing) => { if (!walls.length) throw new Error('no walls ' + facing); walls.forEach((w) => { w.thick = thick; w.facing = facing; n++; }); };
// The front: its picture outside, stone inside.
const front = on(museum, 1, 0.02); move(front, 1, 0.6); thicken(front, 0.59, 'north');
// Between the hall and the four-door room, with the way into the hallway.
const gallery = on(museum, 0, -11.02); move(gallery, 0, -11.4); thicken(gallery, 0.2, 'west'); thicken(on(museum, 0, -11), 0.2, 'east');
// Between the hallway and the four-door room, with the arch.
const arch = on(museum, 1, 7.21); move(arch, 1, 7.6); thicken(arch, 0.2, 'north'); thicken(on(museum, 1, 7.19), 0.21, 'south');
// The four doors.
const doors = on(museum, 0, -27).filter((w) => long(w) > 20); move(on(museum, 0, -27).filter((w) => long(w) < 20), 0, -27.4); thicken(doors, 0.4, 'east');
// From the Dali room to the salon, and out of it behind the curtain.
thicken(on(museum, 0, -37), 0.3, 'east');
thicken(on(museum, 0, -44).filter((w) => w.doorways), 0.2, 'east');
thicken(on(museum, 1, 19.7), 0.3, 'north');
// Into the auction hall, and out by the side door.
thicken(on(auction, 1, 18.5), 0.3, 'south'); thicken(on(auction, 0, -45), 0.4, 'west'); thicken(on(auction, 1, 8).filter((w) => long(w) > 5), 0.4, 'north');
// The last hallway light hangs in front of the arch, so that both of its sides are lit.
museum.things['hallway light 3'].at = [-13.4, 3.93, 5.2];
writeFileSync(file, formatStage(stage)); console.log(n, 'walls changed');
