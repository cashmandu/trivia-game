import { between, steady } from './ease.js';

const RAMP = 0.2; // of the time, to get going and again to stop
const HALF = 0.4; // of a roller's width: how far from its middle the cloth comes off, inside its iron ends
const LOOSE = 0.72; // how far out the first of the cloth hangs, for how far away the roller starts
const LAYER = 0.05; // metres each time round lies outside the one before
const STEP = 0.1; // radians between two points of the cloth
const TAUT = 5; // points on the way from the person to the roller

export default {
  name: 'bundle',
  about: 'Somebody is wound up in cloth: a roller goes round and round them, the cloth comes off it and closes in on them. Two rollers with a cloth each do it from both sides.',
  settings: {
    thing: { type: 'thing', required: true, about: 'the roller' },
    cloth: { type: 'thing', required: true, about: 'a thing with "cloth", which appears by itself' },
    around: { type: 'place', default: 'camera' },
    turns: { type: 'number', default: 2, about: 'times round; negative goes the other way' },
    closeTo: { type: 'number', default: 0.7, about: 'metres from them that the roller ends up' },
    tight: { type: 'number', default: 0.42, about: 'metres from them that the cloth ends up' },
    shows: { type: 'number', default: 1.1, about: 'times round that are drawn when it is the camera that is wound up, who sees no more of it from inside; 0.6 is enough if a second roller does the other half' },
    seconds: { type: 'seconds', default: 3 },
  },
  start(stage, { thing: name, cloth: clothName, around, turns, closeTo, tight, shows }) {
    const [roller, cloth] = [stage.thing(name), stage.thing(clothName)];
    const [x, , z] = stage.place(around);
    const [east, north] = [roller.at[0] - x, roller.at[2] - z];
    const [start, distance, yaw] = [Math.atan2(east, north), Math.hypot(east, north), roller.yaw];
    const way = Math.sign(turns) || 1;
    const thick = roller.size[0] * HALF;
    const point = (angle, far) => [Math.sin(angle) * far, 0, Math.cos(angle) * far];
    cloth.at = [x, cloth.at[1], z];
    cloth.yaw = 0;
    return (time) => {
      const t = steady(time, RAMP);
      const gone = Math.abs(turns) * t * Math.PI * 2;
      const away = between(distance, closeTo, t);
      const now = start + way * gone;
      const [sin, cos] = [Math.sin(now), Math.cos(now)];
      roller.at = [x + sin * away, roller.at[1], z + cos * away];
      roller.yaw = yaw - way * ((gone * away) / thick) * (180 / Math.PI);

      const far = (angle) => between(distance * LOOSE, tight, t) + (angle / (Math.PI * 2)) * LAYER;
      // It leaves what is wound already where the way to the roller just touches that.
      const behind = Math.acos(Math.min(1, (far(gone) - thick) / away));
      const wound = Math.max(0, gone - behind);
      const line = [];
      for (let angle = 0; angle < wound; angle += STEP) line.push(point(start + way * angle, far(angle)));
      const [from, turned] = [point(start + way * wound, far(wound)), now - way * behind];
      const to = [sin * away + Math.sin(turned) * thick, 0, cos * away + Math.cos(turned) * thick];
      for (let i = 0; i <= TAUT; i++) line.push(from.map((value, k) => between(value, to[k], i / TAUT)));
      cloth.line = line;
      cloth.drawn = around === 'camera' && wound > shows * Math.PI * 2 ? Math.ceil((shows * Math.PI * 2) / STEP) : null;
      cloth.visible = true;
    };
  },
};
