// A person drawn in code, for any scenario. Describe someone and get art that
// breathes, blinks, walks, talks and poses:
//
//   import { person } from '../../../shared/art/person.js';
//   export const { size, draw } = person({ metres: [0.7, 1.8], jacket: '#0b0b12' });
//
// "metres" must match the thing's size in stage.json. Everything else has a
// default. wear(tools) draws what makes someone unique: a cap, a flower, a tool.

import { CLEAR, Surface, color, mix } from '../../engine/surface.js';

const PIXELS_PER_METRE = 72; // right for someone about 2.8 m from the camera
const INK = '#0b0b12';
const STEPS_PER_SECOND = 1.8;

// Where a hand and its elbow go, as [across, up], in parts of the person's height.
const POSES = {
  stand: { elbow: [0.155, 0.64], hand: [0.14, 0.49] },
  raise: { elbow: [0.17, 0.67], hand: [0.085, 0.86] }, // something held up to the eye
  palm: { elbow: [0.17, 0.66], hand: [0.155, 0.82], open: true }, // stop!
  point: { elbow: [0.16, 0.68], hand: [0.09, 0.72] },
  reach: { elbow: [0.15, 0.62], hand: [0.05, 0.6], open: true },
  surrender: { elbow: [0.17, 0.72], hand: [0.15, 0.93], open: true, both: true },
};

const dark = (paint, amount = 0.4) => mix(paint, INK, amount);
const light = (paint, amount = 0.18) => mix(paint, '#ffffff', amount);

export function person({
  metres = [0.7, 1.8],
  detail = PIXELS_PER_METRE, // lower it for people who are always far away
  skin = '#d9a47c',
  hair = '#3a241a',
  hairStyle = 'short', // short, slick, bun, long, bald
  jacket = '#0b0b12',
  shirt = '#eae1c6',
  tie = null, // a colour for a bow tie
  trousers = jacket,
  gown = false, // one long dress in the jacket colour
  gloves = null,
  shoulders = 0.125, // half widths, in parts of the height
  waist = 0.085,
  belly = 0,
  head = [0.056, 0.07],
  brows = 0, // above 0 is stern, below 0 is worried
  moustache = null,
  wear = () => {},
} = {}) {
  const size = metres.map((length) => Math.round(length * detail));
  const [width, height] = size;
  const tall = height - 3;
  const seed = [...`${jacket}${hair}${metres}`].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) % 97;

  function draw(target, { time = 0, thing = null }) {
    const surface = new Surface(width, height);
    const { speed = 0, across = 0, away = 0 } = thing?.walk ?? {};
    const walking = speed > 0.2;
    const back = walking && away > 0.6;
    const stride = walking ? Math.sin(time * Math.PI * STEPS_PER_SECOND * Math.min(2, Math.max(1, speed / 1.4))) : 0;
    const turn = walking && !back ? Math.round(across * 2) : 0; // the face looks where they are going
    const breath = Math.sin(time * 1.6 + seed) > 0 ? 1 : 0;
    const blink = (time * 1.3 + seed * 0.37) % 4 < 0.12;
    const talking = Boolean(thing?.talking) && Math.floor(time * 7) % 2 === 0;

    // Everything below is placed in parts of the height, from between the feet.
    const X = (x) => width / 2 + x * tall;
    const Y = (y) => height - 2 - y * tall;
    const upper = (y) => y + (breath && !walking ? 1 / tall : 0) + (walking ? (Math.abs(stride) * 1.5) / tall : 0);
    const shape = (points, paint) => surface.polygon(points.map(([x, y]) => [X(x), Y(y)]), paint);
    const oval = (x, y, rx, ry, paint) => surface.ellipse(X(x), Y(y), rx * tall, ry * tall, paint);
    const dot = (x, y, w, h, paint) =>
      surface.rect(Math.round(X(x)) - Math.floor(w / 2), Math.round(Y(y)), w, h, paint);
    const limb = ([x1, y1], [x2, y2], from, to, paint) => {
      const length = Math.hypot(x2 - x1, y2 - y1) || 1;
      const [nx, ny] = [-(y2 - y1) / length, (x2 - x1) / length];
      shape([[x1 + nx * from, y1 + ny * from], [x2 + nx * to, y2 + ny * to], [x2 - nx * to, y2 - ny * to], [x1 - nx * from, y1 - ny * from]], paint);
    };

    // Legs, or a dress down to the floor.
    if (gown) {
      const sway = stride * 0.02;
      shape([[-waist, 0.6], [waist, 0.6], [0.15 + sway, -0.004], [-0.15 + sway, -0.004]], jacket);
      shape([[waist * 0.3, 0.6], [waist, 0.6], [0.15 + sway, -0.004], [0.07 + sway, -0.004]], dark(jacket));
      for (const fold of [-0.08, -0.01]) limb([fold * 0.5, 0.5], [fold + sway, 0], 0.004, 0.006, dark(jacket, 0.25));
    } else {
      for (const side of [-1, 1]) {
        const swing = stride * side;
        const foot = [side * 0.05 + swing * across * 0.09, 0.02 + Math.max(0, swing) * 0.045];
        const knee = [side * 0.055 + swing * across * 0.05, 0.26 + Math.max(0, swing) * 0.03];
        const paint = side > 0 ? dark(trousers, 0.3) : trousers;
        limb([side * 0.045, 0.5], knee, 0.046, 0.038, paint);
        limb(knee, foot, 0.038, 0.03, paint);
        oval(foot[0] + side * 0.008, foot[1], 0.036, 0.017, '#1a1410');
      }
    }

    // Arms go behind the chest while they hang, and in front once raised.
    const arm = (side) => {
      const amount = thing?.poseAmount ?? 1;
      const pick = (name) => {
        const pose = POSES[name] ?? POSES.stand;
        return side > 0 || pose.both ? pose : POSES.stand;
      };
      const [from, to] = [pick(thing?.poseFrom ?? 'stand'), pick(thing?.pose ?? 'stand')];
      const blend = (key) => from[key].map((value, i) => value + (to[key][i] - value) * amount);
      const [elbow, hand] = [blend('elbow'), blend('hand')];
      const hanging = to === POSES.stand;
      const swing = hanging ? -stride * side * 0.03 : 0;
      const spread = shoulders - 0.125;
      const joint = [side * (shoulders - 0.02), upper(0.785)];
      const bend = [side * (elbow[0] + spread), upper(elbow[1]) + swing * 0.3];
      const end = [side * (hand[0] + (hanging ? spread : 0)) + swing * across, upper(hand[1]) + swing * 0.5];
      const paint = side > 0 ? dark(jacket, 0.3) : light(jacket, 0.06);
      return {
        hanging,
        end,
        draw() {
          limb(joint, bend, 0.036, 0.03, paint);
          limb(bend, end, 0.03, 0.024, paint);
          oval(...bend, 0.029, 0.029, paint);
          const palm = gloves ?? skin;
          oval(...end, 0.024, 0.026, palm);
          if (to.open && amount > 0.5) {
            const long = Math.round(0.045 * tall);
            for (const finger of [-3, -1, 1, 3]) surface.rect(X(end[0]) + finger, Y(end[1]) - long, 1, long, palm);
          }
        },
      };
    };
    const arms = [arm(-1), arm(1)];
    for (const one of arms) if (one.hanging) one.draw();

    // Body.
    const [top, middle, low] = [upper(0.815), upper(0.6), 0.455];
    shape([[-shoulders, top - 0.025], [-shoulders * 0.6, top], [shoulders * 0.6, top], [shoulders, top - 0.025], [waist, middle], [waist + 0.012, low], [-waist - 0.012, low], [-waist, middle]], jacket);
    if (belly) oval(0, 0.57, waist + belly, 0.11, jacket);
    shape([[shoulders * 0.35, top], [shoulders, top - 0.025], [waist + belly, middle], [waist + 0.012, low], [waist * 0.5, low]], dark(jacket, 0.3));
    limb([-shoulders + 0.012, top - 0.03], [-waist + 0.006, middle], 0.006, 0.004, light(jacket));

    // Head.
    const [hw, hh] = head;
    const face = upper(0.9);
    limb([0, top - 0.01], [0, face - hh * 0.6], 0.03, 0.028, dark(skin, 0.3));
    if (!back) {
      shape(gown ? [[-0.05, top], [0.05, top], [0, top - 0.06]] : [[-0.036, top], [0.036, top], [0, top - 0.17]], gown ? skin : shirt);
      if (!gown) {
        limb([-0.04, top], [-0.004, top - 0.17], 0.01, 0.004, light(jacket));
        limb([0.04, top], [0.004, top - 0.17], 0.01, 0.004, dark(jacket, 0.15));
        for (const button of [0.21, 0.26]) dot(0, top - button, 1, 1, light(jacket, 0.5));
      }
      if (tie) {
        shape([[0, top - 0.012], [-0.03, top + 0.004], [-0.03, top - 0.028]], tie);
        shape([[0, top - 0.012], [0.03, top + 0.004], [0.03, top - 0.028]], dark(tie, 0.25));
      }
    }
    if (hairStyle === 'long') shape([[-hw * 1.25, face + hh * 0.5], [hw * 1.25, face + hh * 0.5], [hw * 1.4, top - 0.04], [-hw * 1.4, top - 0.04]], dark(hair, 0.2));
    if (hairStyle === 'bun') oval(0, face + hh * 1.05, 0.026, 0.022, hair);
    for (const side of [-1, 1]) oval(side * hw, face - 0.004, 0.01, 0.016, side > 0 ? dark(skin, 0.25) : skin);
    oval(0, face, hw, hh, skin);
    shape([[-hw * 0.85, face - hh * 0.4], [hw * 0.85, face - hh * 0.4], [hw * 0.42, face - hh * 1.02], [-hw * 0.42, face - hh * 1.02]], skin);

    if (back) {
      oval(0, face + 0.004, hw * 1.05, hh * (hairStyle === 'bald' ? 0.98 : 1.02), hairStyle === 'bald' ? dark(skin, 0.15) : hair);
    } else {
      const px = turn / tall;
      shape([[hw * 0.55, face + hh * 0.5], [hw * 0.95, face + hh * 0.3], [hw * 0.85, face - hh * 0.4], [hw * 0.42, face - hh], [hw * 0.3, face - hh * 0.7]], dark(skin, 0.22));
      for (const side of [-1, 1]) {
        const x = side * hw * 0.42 + px;
        if (blink) dot(x, face, 3, 1, dark(skin, 0.5));
        else {
          dot(x, face + 0.008, 3, 2, '#fff1cc');
          dot(x + px / 2, face + 0.008, detail > 50 ? 2 : 1, 2, INK);
        }
        // The inner end of a stern brow is lower than the outer end.
        const inner = x - side * hw * 0.28;
        const outer = x + side * hw * 0.3;
        surface.line(X(inner), Y(face + 0.024 - brows * 0.008), X(outer), Y(face + 0.024 + brows * 0.008), hairStyle === 'bald' ? dark(skin, 0.6) : dark(hair, 0.3));
      }
      limb([px * 1.5, face + 0.004], [px * 1.5 + 0.004, face - hh * 0.32], 0.004, 0.008, dark(skin, 0.3));
      if (talking) oval(px, face - hh * 0.62, 0.016, 0.012, '#4a1018');
      else dot(px, face - hh * 0.58, Math.max(3, Math.round(0.03 * tall)), 1, dark(skin, 0.55));
      if (moustache) {
        shape([[px, face - hh * 0.34], [px - 0.034, face - hh * 0.62], [px - 0.004, face - hh * 0.54]], moustache);
        shape([[px, face - hh * 0.34], [px + 0.034, face - hh * 0.62], [px + 0.004, face - hh * 0.54]], dark(moustache, 0.25));
      }
      if (hairStyle !== 'bald') {
        const fringe = hairStyle === 'slick' ? 0.62 : 0.42;
        shape([[-hw * 1.08, face + hh * 0.1], [-hw * 1.08, face + hh * 0.65], [-hw * 0.6, face + hh * 1.12], [hw * 0.6, face + hh * 1.12], [hw * 1.08, face + hh * 0.65], [hw * 1.08, face + hh * 0.1], [hw * 0.82, face + hh * fringe], [-hw * 0.3, face + hh * (fringe + 0.2)], [-hw * 0.82, face + hh * fringe]], hair);
        limb([-hw * 0.6, face + hh * 0.85], [hw * 0.1, face + hh * 0.95], 0.004, 0.003, light(hair, 0.25));
      }
    }

    const tools = {
      surface, back, X, Y, shape, oval, dot, limb, dark, light,
      pose: thing?.pose ?? 'stand',
      head: { x: turn / tall, y: face, width: hw, height: hh },
      chest: { y: top },
      hand: arms[1].end, // the one that poses
    };
    wear({ ...tools, layer: 'body' });
    for (const one of arms) if (!one.hanging) one.draw();
    wear({ ...tools, layer: 'front' });

    outline(surface);
    target.copy(surface, 0, 0);
  }

  return { size, draw };
}

/** One dark pixel all the way round, so people stand out from any wall. */
function outline(surface) {
  const { width, height } = surface;
  const before = surface.pixels.slice();
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && before[y * width + x] !== CLEAR;
  const ink = color(INK);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) surface.pixels[y * width + x] = ink;
    }
  }
}
