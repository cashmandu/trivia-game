// The hallway between the first room and the one with the four doors, hung as a small exhibition.
import fs from 'node:fs';
export const X = -17.375, W = 3.2, E = 7.19, DOOR = -21.625, FACE = W + 0.062;
export function hallway(stage, L) {
  const { museum, cloakroom } = stage.rooms;
  const T = museum.things;
  // The way into the four-door room is further along, so that the main exhibit hangs between the entrance and it.
  for (const wall of museum.walls) {
    if (!wall.doorways) continue;
    if (wall.from[1] === 7.19) wall.doorways[0].along = DOOR + 28;
    if (wall.from[1] === 7.6) wall.doorways[0].along = DOOR + 27;
  }
  for (const n of [1, 2, 3, 4]) T[`rope post ${n}`].at[0] = -23.95;
  for (const n of [1, 2, 3]) T[`velvet rope ${n}`].at[0] = -23.95;
  T['rope barrier spot'].at[0] = -18.2;
  T['rope barrier spot'].light.aim[0] = -23.95;
  T['hallway rug'].at[0] = X;
  for (const n of [2, 3, 4]) delete T[`hallway window ${n}`];
  delete T['her bed'];
  T['third plinth'].at = [-12.3, 9];
  T['third sculpture'].at = [-12.3, 0.9, 9];
  T['gallery spot 12'].light.aim = [-12.3, 1.6, 9];
  const add = {};
  const picture = (n, x, side, frame, outer, inner, middle, color, depth) => {
    const left = side === 'left', z = (off) => +(left ? W + off : E - off).toFixed(3), facing = left ? 'north' : 'south';
    add[`art ${n} frame`] = { label: 'Frame', shape: 'model', size: [...outer, depth], at: [x, +(middle - outer[1] / 2).toFixed(3), z(depth / 2 + 0.005)], facing, color: '#5e2f1f', model: `models/${frame}.json` };
    add[`art ${n}`] = { label: `ART ${n}`, shape: 'box', size: [...inner, 0.02], at: [x, +(middle - inner[1] / 2).toFixed(3), z(0.026)], facing, color };
  };
  const lamp = (n, x, side, top) => {
    const left = side === 'left';
    add[`picture lamp ${n}`] = { label: 'Picture lamp', shape: 'model', size: [0.32, 0.105, 0.235], at: [x, top, left ? W + 0.125 : E - 0.125], facing: left ? 'north' : 'south', color: '#17161b', model: 'models/picture-lamp.json', light: { aim: [x, +(top - 0.8).toFixed(2), left ? W : E], spread: 112, reach: 2.8, strength: 1.6, up: 0.045, bounce: 0, color: '#fff3de' } };
  };
  picture(1, -13.125, 'right', 'frame-gold', [1.76, 1.36], [1.5, 1.1], 1.62, '#8d9aa0', 0.1); lamp(1, -13.125, 'right', 2.36);
  picture(2, -13.125, 'left', 'portrait-frame', [1.66, 2.06], [1.5, 1.9], 1.66, '#a08d84', 0.1); lamp(2, -13.125, 'left', 2.75);
  picture(3, -16.5, 'right', 'frame-oval', [0.755, 0.982], [0.6, 0.82], 1.62, '#93a08c', 0.06);
  picture(4, -17.55, 'right', 'frame-black-gold', [1.22, 1.14], [1, 0.92], 1.62, '#9a90a4', 0.09); lamp(4, -17.55, 'right', 2.4);
  picture(5, -18.6, 'right', 'frame-tower', [0.52, 1.45], [0.42, 1.35], 1.62, '#a39a80', 0.05);
  picture(6, DOOR, 'left', 'frame-panorama', [2.18, 0.8], [2, 0.62], 1.62, '#8a949e', 0.07); lamp(6, DOOR, 'left', 2.1);
  // The main exhibit.
  const slat = (w, h, d, x, y, z, color = '#4a3626') => ({ block: [w, h, d], at: [x, y, z], color, ...(color === '#4a3626' && { shine: 0.2 }) });
  fs.writeFileSync(`${L}models/white-canvas.json`, `${JSON.stringify({ about: 'A blank white canvas on a wooden stretcher.', parts: [
    { name: 'front', block: [1.5, 1.2, 0.036], at: [0, 0, 0], color: '#c4c8cf' },
    { name: 'stretcher', block: [1.44, 1.14, 0.02], at: [0, 0.03, 0.025], color: '#8a6d4a' },
  ] })}\n`);
  fs.writeFileSync(`${L}models/canvas-edge.json`, `${JSON.stringify({ about: 'A slim edge of dark oak round a canvas, with a gap between the two.', parts: [
    slat(1.56, 0.018, 0.05, 0, 0, 0), slat(1.56, 0.018, 0.05, 0, 1.242, 0), slat(0.018, 1.26, 0.05, -0.771, 0, 0), slat(0.018, 1.26, 0.05, 0.771, 0, 0),
    slat(1.55, 1.25, 0.01, 0, 0.005, 0.018, '#2c2119'),
  ] })}\n`);
  add['white canvas'] = { label: 'White canvas', shape: 'model', size: [1.5, 1.2, 0.053], at: [X, 0.93, 3.23], facing: 'north', color: '#c4c8cf', model: 'models/white-canvas.json', covers: false };
  add['canvas edge'] = { label: 'Frame', shape: 'model', size: [1.56, 1.26, 0.05], at: [X, 0.9, 3.23], facing: 'north', color: '#4a3626', model: 'models/canvas-edge.json', covers: false };
  add['banana card'] = { label: 'Card', shape: 'model', size: [0.16, 0.11, 0.012], at: [X - 0.98, 1.28, 3.208], facing: 'north', color: '#f4f1ea', model: 'models/wall-label.json' };
  add['banana spot'] = { label: 'Spot', shape: 'model', size: [0.15, 0.285, 0.15], at: [X, 3.95, 5.6], facing: 0, color: '#e8e6e0', model: 'models/white-spotlight.json', light: { reach: 6, strength: 0.55, color: '#fff6e6', aim: [X, 1.5, W], spread: 44, up: -0.1, bounce: 0 } };
  add.banana = { ...cloakroom.things.banana, at: [X, 1.486, +(FACE + 0.026).toFixed(3)], facing: 'north', roll: -25 };
  const TAPE = ['tape-peeling-1', 'tape-peeling-2', 'tape-peeling-3', 'tape-peeling-4', 'tape-peeling-5', 'tape-let-go'];
  add['banana tape'] = { label: 'Tape', shape: 'model', size: [0.06, 0.3, 0.3], at: [X, 1.36, FACE], facing: 'north', roll: -25, color: '#aeb2b8', model: 'models/tape-stuck.json', shapes: TAPE.map((n) => `models/${n}.json`) };
  // The guard, in red. The same man stands in the back hallway.
  const red = (thing) => JSON.parse(JSON.stringify(thing).replaceAll('art/guard', 'art/museum-guard'));
  cloakroom.things.guard = { ...red(cloakroom.things.guard), color: '#7b0f24' };
  delete cloakroom.things.guard.looks.reach;
  add.guard = { ...structuredClone(cloakroom.things.guard), at: [-23.1, 4.1] };
  if (fs.existsSync('/tmp/work/guard/strip.json')) add.guard.strip = JSON.parse(fs.readFileSync('/tmp/work/guard/strip.json')).strip;
  if (add.guard.strip) add.guard.strip.frames = 59; // walk.py adds 18 to the 41 in which he tapes
  // Her hands.
  for (const arm of ['left arm', 'right arm']) Object.assign(T[arm].looks, structuredClone(cloakroom.things[arm].looks));
  const { looks, ...right } = structuredClone(T['right arm']);
  add['hand with the banana'] = { ...right, strip: { art: 'art/carter-right-banana.png', frames: 14, size: [0.252, 0.365], holds: [-0.013, 0.079] } };
  // Put the new things behind the ones of the hallway, not at the end of the room.
  const at = Object.keys(T).indexOf('hallway rug') + 1;
  const list = Object.entries(T);
  museum.things = Object.fromEntries([...list.slice(0, at), ...Object.entries(add), ...list.slice(at)]);
  Object.assign(museum.takes, { 'eating the art': 'takes/eating-the-art.json' });
  if (fs.existsSync(`${L}takes/taping-up-another.json`)) Object.assign(museum.takes, { 'over to the canvas': 'takes/over-to-the-canvas.json', 'taping up another': 'takes/taping-up-another.json' });
  const spots = {
    'at the art hallway': { at: [-10.1, 5.2] },
    'by the first picture': { at: [-12.75, 5.1] },
    'by the second picture': { at: [-13.3, 5.75] },
    'seeing the banana': { at: [-16.1, 5.35] },
    'at the banana': { at: [+(X + 0.04).toFixed(3), 3.79] },
    'back from the banana': { at: [+(X + 0.12).toFixed(3), 3.98] },
    'beside the banana': { at: [+(X + 1.25).toFixed(3), 5] },
    'at the arch': { at: [-21.4, 5.6] },
    'in the four-door room': { at: [-21.625, 8.9] },
  };
  delete museum.spots.hallway;
  const old = Object.entries(museum.spots), first = old.findIndex(([n]) => n === 'at the arch');
  museum.spots = Object.fromEntries([...old.slice(0, first), ...Object.entries(spots), ...old.slice(first).filter(([n]) => !spots[n])]);
}
