import { toDegrees, toRadians, turnBetween } from '../engine/camera.js';
import { between, betweenPoints, smooth } from './ease.js';
import { speedOf } from './pace.js';
import { pathThrough } from './path.js';
import { bobAt } from './walk.js';

const HEAVY = 0.75; // how much of their usual speed is left behind something heavy
const SHOVE = 1.8; // metres a second gained each second
const HOLDS_BACK = 1.5; // and lost, by someone who is being pulled along
const BRAKES = 2.2; // and lost to come to a stop
const GRAVITY = 9.8;
const ARMS = 0.55; // metres from its end to whoever pushes it
const EYES = 0.72; // and to the eyes of the person on the feed
const WHEELS = 0.08; // how far in from its ends they are, out of its length
const STEP = 0.02; // metres between the points it is worked out at
const TAKING_HOLD = 0.8; // seconds until the person on the feed has got behind it
const LOOKS_DOWN = 15; // degrees, to see what they push and what lies ahead

export default {
  name: 'push',
  about: 'Someone pushes something on wheels: a trolley, a bed, a piano. Its front end goes to a place and the rest trails after it, so it swings round corners and cuts them a little, as a real one does. It tips on a slope and rolls faster down it. Whoever pushes goes right behind it.',
  settings: {
    thing: { type: 'thing', required: true },
    by: { type: 'thing', about: 'who pushes; leave out for the person on the feed' },
    via: { type: 'places', default: [], about: 'places its front end passes on the way, with their heights where there is a slope: a ramp needs its top and its foot' },
    to: { type: 'place', required: true, about: 'where its front end stops' },
    rollingIn: { type: 'flag', about: 'true if it is already rolling when this starts, such as at the start of a scene' },
    rollingOut: { type: 'flag', about: 'true if they keep going at the end, out of sight' },
    hurry: { type: 'flag', about: 'true for twice the usual pace' },
    seconds: { type: 'seconds', about: 'leave out for the usual pace, which is slower than walking with empty hands' },
  },
  pace: (stage, settings) => timed(route(stage, settings), settings, pusherOf(stage, settings)).seconds,
  start(stage, settings) {
    const { seconds } = settings;
    const { thing, holder, lead, long, path, rears, behind, heightAt } = route(stage, settings);
    const pusher = pusherOf(stage, settings);
    const times = timed({ path, heightAt }, settings, pusher);
    const { camera } = stage;
    const from = { at: [...camera.at], yaw: camera.yaw, pitch: camera.pitch, high: camera.at[1] - heightAt(-1) };
    return (t) => {
      const along = times.at(t * times.seconds);
      const front = path.at(along);
      const i = Math.min(rears.length - 1, along / STEP);
      const mixed = (list, places) => (places ? betweenPoints : between)(list[Math.floor(i)], list[Math.ceil(i)], i % 1);
      const rear = mixed(rears, true);
      const way = [(front[0] - rear[0]) / long, (front[2] - rear[2]) / long];
      const heading = toDegrees(Math.atan2(...way));
      const trails = mixed(behind);
      const inset = WHEELS * long;
      const [high, low] = [heightAt(along - inset), heightAt(trails + inset)];
      const slope = toDegrees(Math.atan2(high - low, long - 2 * inset));
      holder.yaw = turnBetween(holder.yaw, heading - lead.heading, 1);
      holder.at = [(front[0] + rear[0]) / 2, (high + low) / 2, (front[2] + rear[2]) / 2];
      if (lead.lengthwise) {
        thing.roll = slope * lead.way;
        // It rolls round its middle, and its wheels have to stay on the ground.
        const half = thing.size[1] / 2;
        const slips = half * Math.sin(toRadians(slope));
        holder.at = [holder.at[0] - way[0] * slips, holder.at[1] - half * (1 - Math.cos(toRadians(slope))), holder.at[2] - way[1] * slips];
      } else {
        thing.tip = slope * lead.way;
      }
      const away = pusher ? ARMS : EYES;
      const stands = [rear[0] - way[0] * away, heightAt(trails - away), rear[2] - way[1] * away];
      if (pusher) {
        pusher.at = stands;
        pusher.pushing = t < 1 ? way : null;
        return;
      }
      const held = settings.rollingIn ? 1 : smooth(Math.min(1, (t * seconds) / TAKING_HOLD));
      camera.at = betweenPoints(from.at, [stands[0], stands[1] + from.high, stands[2]], held);
      camera.yaw = turnBetween(from.yaw, heading, held);
      camera.pitch = between(from.pitch, slope - LOOKS_DOWN, held);
      camera.bob = bobAt(t * seconds, 0, seconds, settings.hurry);
    };
  },
};

/** Who pushes, or nothing for the person on the feed. */
const pusherOf = (stage, { by }) => by && stage.thing(by);

/** Where its front end goes, where the rest is meanwhile, and how high the ground is along the way. */
function route(stage, { thing: name, via, to }) {
  const thing = stage.thing(name);
  const holder = thing.mount ?? thing;
  const [wide, , deep = 0] = thing.size;
  const lengthwise = wide > deep;
  const long = Math.max(wide, deep);
  const stops = [...via, to].map((place) => stage.place(place));
  // The end that is nearer to where it goes leads.
  const heads = [1, -1].map((way) => {
    const heading = lengthwise ? 90 * way : way > 0 ? 0 : 180; // as seen from the thing itself
    const [sin, cos] = [Math.sin(toRadians(heading + holder.yaw)), Math.cos(toRadians(heading + holder.yaw))];
    return { way, heading, lengthwise, end: [holder.at[0] + (sin * long) / 2, holder.at[1], holder.at[2] + (cos * long) / 2] };
  });
  const lead = heads.sort((a, b) => apart(a.end, stops[0]) - apart(b.end, stops[0]))[0];
  const flat = ([x, , z]) => [x, 0, z];
  const path = pathThrough([lead.end, ...stops].map(flat));

  // The back end always goes toward the front end, so it takes the inside of a bend.
  let rear = flat([2 * holder.at[0] - lead.end[0], 0, 2 * holder.at[2] - lead.end[2]]);
  let trail = -long;
  const [rears, behind] = [[rear], [trail]];
  for (let i = 1; i <= Math.ceil(path.length / STEP); i++) {
    const front = path.at(Math.min(path.length, i * STEP));
    const share = long / apart(front, rear);
    rear = front.map((value, k) => value + (rear[k] - value) * share);
    if (trail < 0) trail += STEP; // it has yet to come to where the way starts
    else while (trail < path.length && apart(path.at(trail + STEP), rear) < apart(path.at(trail), rear)) trail += STEP;
    rears.push(rear);
    behind.push(trail);
  }

  // The ground goes evenly up or down from each place to the next.
  const marks = [[0, holder.at[1]]];
  for (const stop of stops) marks.push([nearest(path, stop, marks.at(-1)[0]), stop[1]]);
  const heightAt = (along) => {
    const next = marks.findIndex(([far]) => far > along);
    if (next <= 0) return next === 0 ? marks[0][1] : marks.at(-1)[1];
    const [[a, low], [b, high]] = [marks[next - 1], marks[next]];
    return between(low, high, (along - a) / (b - a));
  };
  return { thing, holder, lead, long, path, rears, behind, heightAt };
}

/** How long it all takes, and how far they have come at any time: slowly off the mark, faster down a slope, and gently to a stop. */
function timed({ path, heightAt }, { hurry, rollingIn, rollingOut }, pusher) {
  const usual = speedOf(pusher, hurry) * HEAVY;
  const count = Math.max(1, Math.ceil(path.length / STEP));
  const step = path.length / count;
  const speeds = [rollingIn ? usual : 0];
  for (let i = 1; i <= count; i++) {
    const before = speeds[i - 1];
    const falls = GRAVITY * Math.max(0, (heightAt((i - 1) * step) - heightAt(i * step)) / step);
    const gains = falls + (before < usual ? SHOVE : -HOLDS_BACK);
    const speed = Math.sqrt(Math.max(0, before ** 2 + 2 * gains * step));
    speeds.push(gains < 0 ? Math.max(usual, speed) : before < usual && !falls ? Math.min(usual, speed) : speed);
  }
  if (!rollingOut) for (let i = count; i >= 0; i--) speeds[i] = Math.min(speeds[i], Math.sqrt(2 * BRAKES * (count - i) * step));
  const times = [0];
  for (let i = 1; i <= count; i++) times.push(times[i - 1] + (2 * step) / (speeds[i] + speeds[i - 1]));
  return {
    seconds: times.at(-1),
    at: (time) => {
      let [low, high] = [0, count];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (times[middle] <= time) low = middle;
        else high = middle;
      }
      const share = Math.min(1, Math.max(0, (time - times[low]) / (times[high] - times[low])));
      // From standing still it covers little ground at first.
      const [v, w] = [speeds[low], speeds[high]];
      return (low + (share * (2 * v + (w - v) * share)) / (v + w)) * step;
    },
  };
}

const apart = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** How far along a path the point nearest to a place is, from some way along it on. */
function nearest(path, place, from) {
  let best = from;
  for (let along = from; along <= path.length + STEP; along += STEP) if (apart(path.at(along), place) < apart(path.at(best), place)) best = along;
  return Math.min(best, path.length);
}
