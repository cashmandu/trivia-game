// Finds what can't be in the real world: things that move into other things,
// Carter's eyes going through something, people walking through walls, things
// sinking into the floor, things that jump, falls that are too fast or too slow,
// and parts of a car that stand still in front of its steering wheel.
// Plays every scene without drawing it.
//
//   node workshop/tools/clashes.mjs <scenario> [--scenes "hired,sold"] [--all] [--short] [--game <folder>]
//
// It looks at the real shape of every model and box. Lists what is deep enough
// to show, and with --all the rest too. Film the seconds it names and look:
// some of it nobody can see, such as a buyer whose feet are in a ramp. --short
// puts everything on one line, as ready.mjs needs it.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open, options, playEveryScene } from './game.mjs';

const { words: [name], game: folder, scenes: only, all, short } = options(process.argv.slice(2), ['all', 'short']);
if (!name) throw new Error('Usage: node workshop/tools/clashes.mjs <scenario> [--scenes "one,another"] [--all]');
const world = await open(name, folder);
const { root, project, config: { FEED, FRAMES_PER_SECOND } } = world;
const part = (file) => import(pathToFileURL(join(root, file)));
const [{ place }, { isShown }, { solidFrom }] = await Promise.all([part('engine/renderer.js'), part('engine/mounts.js'), part('engine/solids.js')]);
const wanted = only?.split(',').map((scene) => scene.trim());

const DEEP = all ? 0.02 : 0.08; // metres one thing may be in another before it shows
const TILTED = 5; // degrees; whoever leans further than that isn't on foot, but falls or is turned over
const LENS = 0.08; // metres from Carter's eyes; anything nearer is cut open by the picture
const EYES = 1.6; // metres they are up on foot
const BELOW = [0.45, 0.8, 1.15].map((down) => [down, 0.12, 'Carter walks']); // metres below the eyes, and the room it needs
const SHOULDER = 0.1; // metres a person's middle keeps from a wall
const FAR = 14; // metres from Carter; nobody sees small mistakes further off
const JUMP = 1.5; // metres from one picture to the next; nothing moves that fast
const IN_FRONT = 0.1; // metres in front of a steering wheel; whatever is there looks like a part of it
const POINTS = 80; // of a thing that moves, to try
const [LIGHTEST, HEAVIEST] = [6, 14]; // metres a second, gained each second in a fall; really it is 9.8
const BODY = [0.15, 0.5, 0.9, 1.3].flatMap((up) => [[-0.16, 0], [0.16, 0], [0, 0.12], [0, -0.12]].map(([east, north]) => [east, up, north]));

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (value) => Math.min(1, Math.max(0, value));
const FAR_OFF = 100; // metres; whatever is wider than this is a sky or a city far off, which nothing can run into
const isPerson = ({ shape, views, looks }) => shape === 'card' && Boolean(views || looks?.walk || looks?.cross);

const solids = new Map();
const CUBE = solidFrom({ parts: [{ block: [1, 1, 1] }] });

/** Whether there is a floor under a place. Where a model is the ground, such as a street that goes on and on, nobody knows how high it is. */
const hasFloor = ({ floors = [] }, [x, , z]) => floors.some(({ area: [x1, z1, x2, z2] }) => x >= x1 && x <= x2 && z >= z1 && z <= z2);

/** The triangles of a thing, or null if it is flat or soft. */
function solidOf(thing) {
  if (thing.shape === 'box') return CUBE;
  if (thing.shape !== 'model' || !thing.model || thing.line || thing.gathers || thing.shapes) return null;
  if (Math.max(...thing.size) > FAR_OFF) return null;
  if (!solids.has(thing.model)) {
    let solid = null;
    try {
      solid = solidFrom(JSON.parse(readFileSync(world.place(thing.model), 'utf8')));
    } catch { /* a model that isn't there yet shows as a box with its name */ }
    solids.set(thing.model, solid);
  }
  return solids.get(thing.model);
}

/** Where a thing is now: its corner points in the room, and the way back from there onto the thing. */
function standing(thing, camera) {
  const base = place(thing, [0, 0, 0], camera);
  const sides = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((side) => minus(place(thing, side, camera), base));
  const size = [thing.size[0], thing.size[1], thing.size[2] ?? 0.001];
  const out = ([x, y, z]) => [0, 1, 2].map((k) => base[k] + x * size[0] * sides[0][k] + y * size[1] * sides[1][k] + z * size[2] * sides[2][k]);
  const onto = (point) => sides.map((side, k) => dot(minus(point, base), side) / size[k]);
  return { thing, solid: solidOf(thing), out, onto, size, middle: out([0, 0.5, 0]), reach: Math.hypot(...size) / 2 };
}

/** How far a point is from a triangle. */
function farFrom(point, [a, b, c]) {
  const [ab, ac, ap] = [minus(b, a), minus(c, a), minus(point, a)];
  const normal = cross(ab, ac);
  const area = dot(normal, normal);
  if (area > 1e-14) {
    const [v, w] = [dot(cross(ap, ac), normal) / area, dot(cross(ab, ap), normal) / area];
    if (v >= 0 && w >= 0 && v + w <= 1) return Math.abs(dot(ap, normal)) / Math.sqrt(area);
  }
  return Math.min(...[[a, b], [b, c], [c, a]].map(([from, to]) => {
    const along = minus(to, from);
    const t = clamp(dot(minus(point, from), along) / (dot(along, along) || 1));
    return Math.hypot(...minus(point, from.map((value, k) => value + along[k] * t)));
  }));
}

/** How far a point is from the outside of a solid thing, or `within` if it is further than that. */
function nearest(point, { solid: { places, corners, paints }, onto, size }, within = Infinity) {
  const at = onto(point).map((value, k) => value * size[k]);
  let least = within;
  for (let face = 0; face < paints.length; face++) {
    const [a, b, c] = [corners[face * 3] * 3, corners[face * 3 + 1] * 3, corners[face * 3 + 2] * 3];
    let near = true;
    for (let k = 0; k < 3 && near; k++) {
      const [p, q, r] = [places[a + k] * size[k] - at[k], places[b + k] * size[k] - at[k], places[c + k] * size[k] - at[k]];
      near = Math.min(p, q, r) < least && Math.max(p, q, r) > -least;
    }
    if (near) least = Math.min(least, farFrom(at, [a, b, c].map((i) => [places[i] * size[0], places[i + 1] * size[1], places[i + 2] * size[2]])));
  }
  return least;
}

/** Is a point in there? Looking out of a closed solid, one goes out through its sides once more often than in, whichever way one looks. An open sheet laid on a solid, such as the land on a globe, counts one way only, so it has to be so both ways. */
function isIn(point, { solid, onto }) {
  const at = onto(point);
  return leaves(solid, at, 0, 1, 2) && leaves(solid, at, 2, 0, 1) && leaves(solid, at, 1, 2, 0); // up as well, or a street between two rows of houses would be a solid
}

/** Does a line from a point along side k go out of a solid more often than in, or the other way round, both forwards and backwards? The heart of this tool, so written to be fast. */
function leaves({ places, corners, paints }, at, k, i, j) {
  let forwards = 0;
  let backwards = 0;
  const [x, y, z] = [at[i], at[j], at[k]];
  for (let face = 0, n = 0; face < paints.length; face++, n += 3) {
    const a = corners[n] * 3;
    const b = corners[n + 1] * 3;
    const c = corners[n + 2] * 3;
    const ax = places[a + i] - x;
    const bx = places[b + i] - x;
    const cx = places[c + i] - x;
    if ((ax > 0 && bx > 0 && cx > 0) || (ax < 0 && bx < 0 && cx < 0)) continue;
    const ay = places[a + j] - y;
    const by = places[b + j] - y;
    const cy = places[c + j] - y;
    const wa = bx * cy - cx * by;
    const wb = cx * ay - ax * cy;
    const wc = ax * by - bx * ay;
    if (!((wa > 0 && wb > 0 && wc > 0) || (wa < 0 && wb < 0 && wc < 0))) continue;
    if ((places[a + k] * wa + places[b + k] * wb + places[c + k] * wc) / (wa + wb + wc) > z) forwards += wa > 0 ? 1 : -1;
    else backwards += wa > 0 ? 1 : -1;
  }
  return forwards !== 0 && backwards !== 0;
}

const inBox = ([x, y, z], more = 0) => Math.abs(x) < 0.5 + more && y > -more && y < 1 + more && Math.abs(z) < 0.5 + more;

/** Do they belong together, as a wheel and its car do? */
function together(a, b) {
  const chain = (thing) => [thing, ...(thing.mount ? chain(thing.mount.by) : []), ...(thing.carried?.by ? chain(thing.carried.by) : []), ...(thing.pushing ? [thing.pushing] : [])];
  const [one, other] = [chain(a), chain(b)];
  return one.some((thing) => other.includes(thing));
}

/** Points of something that moves, spread over all of it. */
function pointsOf(now) {
  if (isPerson(now.thing)) return BODY.map((point) => point.map((value, k) => value + now.thing.at[k]));
  if (!now.solid) return [];
  const { places } = now.solid;
  const step = Math.max(1, Math.floor(places.length / 3 / POINTS)) * 3;
  const points = [];
  for (let i = 0; i < places.length; i += step) points.push(now.out([places[i], places[i + 1], places[i + 2]]));
  return points;
}

/** How many metres something of a vehicle sticks out in front of its steering wheel, where it stands still while the wheel turns. */
function sticksOut(wheel, vehicle) {
  if (!vehicle.solid) return 0;
  const { places, corners } = vehicle.solid;
  let most = 0;
  for (let n = 0; n < corners.length; n += 3) {
    const face = [corners[n], corners[n + 1], corners[n + 2]].map((i) => [places[i * 3], places[i * 3 + 1], places[i * 3 + 2]]);
    const [x, y, z] = wheel.onto(vehicle.out([0, 1, 2].map((k) => (face[0][k] + face[1][k] + face[2][k]) / 3)));
    const front = -z * wheel.size[2];
    if (Math.hypot(x, y - 0.5) < 0.5 && front < IN_FRONT) most = Math.max(most, front);
  }
  return most;
}

const poseOf = ({ at, yaw = 0, tip = 0, roll = 0, open = 0 }) => [...at, yaw / 50, tip / 50, roll / 50, open];
const hasMoved = (was, now) => now.some((value, k) => Math.abs(value - was[k]) > 0.002);

const found = new Map(); // by scene, then by what it is
function note(scene, what, seconds, amount) {
  if (!found.has(scene)) found.set(scene, new Map());
  const list = found.get(scene);
  const known = list.get(what);
  if (!known) list.set(what, { from: seconds, to: seconds, amount, worst: seconds });
  else {
    known.to = seconds;
    if (amount > known.amount) Object.assign(known, { amount, worst: seconds });
  }
}

/** Everything that is wrong in one picture. before: where everything was in the last one, or null at the start of a scene. */
function look({ stage, player: { sceneId: scene } }, seconds, before) {
  const { camera, room } = stage;
  const { eye } = camera;
  const say = (what, amount) => note(scene, what, seconds, amount);
  const shown = [...stage.things.values()].filter((thing) => isShown(thing) && !thing.shard && thing.held == null && !thing.swims && thing.shape !== 'arm');
  const now = new Map();
  const standingNow = (thing) => now.get(thing) ?? now.set(thing, standing(thing, camera)).get(thing);
  const around = (middle, reach) => shown.filter((thing) => (thing.shape === 'box' || thing.shape === 'model') && Math.hypot(...minus(standingNow(thing).middle, middle)) < reach + standingNow(thing).reach && standingNow(thing).solid);

  for (const thing of shown) {
    const was = before?.poses.get(thing.name);
    const pose = poseOf(thing);
    if (!was || !hasMoved(was, pose)) continue;
    const far = Math.hypot(...minus(pose, was).slice(0, 3));
    const spot = project(camera.view(FEED.width, FEED.height), thing.at);
    if (far > JUMP && stage.lens.dark < 1 && !thing.mount && !thing.passes && !thing.beyond && spot && spot.x > 0 && spot.x < FEED.width) say(`${thing.name} jumps`, far);
    if (Math.hypot(thing.at[0] - eye[0], thing.at[2] - eye[2]) > FAR) continue;
    const mine = standingNow(thing);
    if (thing.part === 'steering wheel') say(`something of ${thing.mount.by.name} stands still in front of ${thing.name}`, sticksOut(mine, standingNow(thing.mount.by)));
    const points = pointsOf(mine);
    if (!points.length) continue;
    for (const other of around(mine.middle, mine.reach)) {
      if (other === thing || together(thing, other)) continue;
      const theirs = standingNow(other);
      const inside = points.filter((point) => inBox(theirs.onto(point)) && isIn(point, theirs));
      if (inside.length) say(`${thing.name} is in ${other.name}`, Math.max(...inside.map((point) => nearest(point, theirs))));
    }
    if (isPerson(thing)) for (const wall of room.walls ?? []) say(`${thing.name} walks through a wall`, SHOULDER - farFromWall([thing.at[0], thing.at[1] + 1, thing.at[2]], wall));
    else if (pose[1] <= was[1] && far < JUMP && hasFloor(room, thing.at)) say(`${thing.name} sinks into the floor`, stage.groundUnder(thing.at) - Math.min(...points.map((point) => point[1])));
  }

  // Carter: the eyes always, and on foot the body too, all the way from the last picture to this one.
  const from = before?.eye ?? eye;
  const far = Math.hypot(...minus(eye, from));
  const walks = far > 0.05 && far < JUMP && Math.abs(eye[1] - stage.groundUnder(eye) - EYES) < 0.15 && Math.abs(camera.lean) < TILTED;
  const steps = walks ? Math.ceil(far / LENS) : 1;
  for (let step = 1; step <= steps; step++) {
    const at = eye.map((value, k) => value + (from[k] - value) * (1 - step / steps));
    for (const [down, close, what] of [[0, LENS, 'Carter\'s eyes go'], ...(walks ? BELOW : [])]) {
      const point = [at[0], at[1] - down, at[2]];
      for (const thing of around(point, close)) {
        const theirs = standingNow(thing);
        if (!inBox(theirs.onto(point), close / Math.min(...theirs.size))) continue;
        const gap = nearest(point, theirs, close);
        if (gap < close) say(`${what} through ${thing.name}`, close - gap);
      }
      for (const wall of room.walls ?? []) if (farFromWall(point, wall) < close) say(`${what} through a wall`, close);
    }
  }
  return { eye: [...eye], poses: new Map(shown.map((thing) => [thing.name, poseOf(thing)])) };
}

/** How far a point is from a wall, or Infinity over it, beside it or in one of its doorways. */
function farFromWall([x, y, z], { from, to, height, base = 0, doorways = [] }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [east, north] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const along = (x - from[0]) * east + (z - from[1]) * north;
  if (along < 0 || along > long || y < base || y > base + height) return Infinity;
  if (doorways.some((door) => Math.abs(along - door.along) < door.width / 2 && y < base + door.height)) return Infinity;
  return Math.abs((z - from[1]) * east - (x - from[0]) * north);
}

/** Does it fall as things really do? */
function weigh({ beat, seconds }, { stage }, { scene, seconds: now }) {
  if (beat.move !== 'fall') return;
  const high = stage.thing(beat.thing).at[1] - (beat.onto ? stage.place(beat.onto)[1] : 0);
  const pull = (2 * high) / seconds ** 2;
  if (high > 0.3 && (pull < LIGHTEST || pull > HEAVIEST)) note(scene, `${beat.thing} falls ${high.toFixed(1)} m in ${seconds} s instead of ${Math.sqrt((2 * high) / 9.8).toFixed(2)}`, now, 1);
}

const played = playEveryScene(world, {
  only: wanted,
  settings: (run) => ({ onMove: (move) => run.moment() && weigh(move, run.game, run.moment()) }),
  eachFrame(game, scene, seconds, run) {
    const before = run.scene === scene ? run.before : null;
    Object.assign(run, { scene, before: look(game, seconds, before) });
  },
});

let count = 0;
for (const [scene, list] of found) {
  const worth = [...list].filter(([what, { amount }]) => amount > (/^Carter|falls|jumps|stands still/.test(what) ? 0 : DEEP)).sort((a, b) => b[1].amount - a[1].amount);
  if (!worth.length) continue;
  count += worth.length;
  if (!short) console.log(`\n${scene}`);
  for (const [what, { from, to, amount, worst }] of worth) {
    const deep = /^Carter|falls/.test(what) ? '' : `, ${amount < 1 ? `${(amount * 100).toFixed(0)} cm` : `${amount.toFixed(1)} m`}`;
    if (short) console.log(`${scene}: ${from.toFixed(1)} s, ${what}${deep}`);
    else console.log(`   ${from.toFixed(1)} to ${to.toFixed(1)} s  ${what}${deep}${to - from > 0.2 ? `, worst at ${worst.toFixed(1)}` : ''}`);
  }
}
if (!short) console.log(`\n${count} clashes in ${played.length} scenes`);
