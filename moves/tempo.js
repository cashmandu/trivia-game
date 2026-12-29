// How fast a car goes from place to place along a road that bends: slower
// before a bend, through it at a speed that everybody in it can bear, and
// faster again behind it.

const STEP = 0.25; // metres between the places its speed is worked out at
const TICK = 0.02; // seconds between those of the finished drive
const EASY = 0.6; // of how hard it brakes, how hard it speeds up
const WIDE = 60; // metres: a bend wider than this is as good as straight
const GENTLY = 0.7; // seconds over which any change of speed is spread, so that nobody is jerked

/**
 * road: what bendThrough gives. top: metres a second on the straight. bends:
 * metres a second in the tightest bend, and faster in the wider ones. braking:
 * metres a second lost each second. from and to: how fast it goes at the start
 * and at the end. Gives the seconds it takes, metres(seconds), and when it
 * begins to brake for the last time.
 */
export function tempo(road, { top, bends, braking, from, to }) {
  const count = Math.max(2, Math.ceil(road.length / STEP));
  const step = road.length / count;
  const curves = Array.from({ length: count + 1 }, (_, i) => Math.abs(road.curve(i * step)));
  const push = bends ** 2 * Math.max(...curves, 1 / WIDE); // metres a second sideways, each second, that it goes up to
  const straight = (i) => Math.max(top, Math.sqrt(Math.max(0, from ** 2 - 2 * braking * i * step))); // it may come in faster than it goes on
  const speeds = curves.map((curve, i) => Math.min(straight(i), Math.sqrt(push / Math.max(curve, 1e-9))));
  speeds[0] = Math.min(speeds[0], from);
  speeds[count] = Math.min(speeds[count], to);
  for (let i = 1; i <= count; i++) speeds[i] = Math.min(speeds[i], Math.sqrt(speeds[i - 1] ** 2 + 2 * braking * EASY * step));
  for (let i = count - 1; i >= 0; i--) speeds[i] = Math.min(i ? speeds[i] : from, Math.sqrt(speeds[i + 1] ** 2 + 2 * braking * step));

  // From places to times: how fast it goes at every tick.
  const ticks = [];
  let [i, inStep] = [0, 0];
  const lasts = (k) => (2 * step) / Math.max(speeds[k] + speeds[k + 1], 0.01);
  for (; i < count; inStep += TICK) {
    while (i < count && inStep >= lasts(i)) inStep -= lasts(i++);
    if (i < count) ticks.push(speeds[i] + ((speeds[i + 1] - speeds[i]) * inStep) / lasts(i));
  }

  // Every change spread out. That takes a little longer where it starts or stops.
  const half = Math.round(GENTLY / TICK / 2);
  const [lead, tail] = [from ? 0 : half, to ? 0 : half];
  const speedAt = (k) => (k < 0 ? speeds[0] : k >= ticks.length ? speeds[count] : ticks[k]);
  let sum = 0;
  for (let k = -lead - half; k <= -lead + half; k++) sum += speedAt(k);
  const gone = [0];
  const spread = [];
  for (let k = -lead; k < ticks.length + tail; k++) {
    spread.push(sum / (2 * half + 1));
    gone.push(gone.at(-1) + spread.at(-1) * TICK);
    sum += speedAt(k + half + 1) - speedAt(k - half);
  }
  const share = road.length / gone.at(-1);
  const last = gone.length - 1;
  let slows = last;
  while (slows > 1 && spread[slows - 2] <= spread[slows - 1] + 1e-6) slows--; // it may speed up again after that
  while (slows > 1 && spread[slows - 2] > spread[slows - 1] + 1e-6) slows--;
  return {
    seconds: last * TICK,
    slows: slows * TICK,
    metres(seconds) {
      const at = Math.max(0, Math.min(last, seconds / TICK));
      const low = Math.min(last - 1, Math.floor(at));
      return (gone[low] + (gone[low + 1] - gone[low]) * (at - low)) * share;
    },
  };
}
