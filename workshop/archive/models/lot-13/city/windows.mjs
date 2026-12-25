// The windows: frames as they were, with clear glass instead of painted panes.
const STEPS = 10;
const r3 = (value) => Number(value.toFixed(3));

/** The model of an arched window with one sheet of glass in place of its four glowing panels. */
export function clearModel({ about, parts, ...rest }, tint = 0.05) {
  const night = parts.filter((part) => part.glow);
  if (!night.length) return { about, ...rest, parts }; // it has its glass already
  const [low, width] = night[0].loft[0];
  const spring = night.at(-1).loft[0][0]; // where the arch starts
  const arc = Array.from({ length: STEPS + 1 }, (_, i) => (Math.PI * i) / (2 * STEPS)).map((a) => [(Math.cos(a) * width) / 2, spring + (Math.sin(a) * width) / 2]);
  const rows = [[width / 2, low], ...arc.map(([x, y]) => [Math.max(0.001, x), y])];
  const pane = { name: 'pane', skin: rows.map(([x, y]) => [[r3(x), r3(y), 0.03], [r3(-x), r3(y), 0.03]]), glass: tint, color: '#dfe8f2' };
  return { about: about.replace('the night behind its glass', 'clear glass'), ...rest, parts: [...parts.filter((part) => !part.glow), pane] };
}

/** A wooden window of the auction hall. The room is on its front side. */
export function casement({ width = 1.2, height = 2.82, tint = 0.05, wood = '#5a3b28' } = {}) {
  const bar = (x, y, wide, high) => ({ block: [r3(wide), r3(high), 0.14], at: [r3(x), r3(y), 0], color: wood, thin: true });
  const t = 0.09;
  const [half, top] = [width / 2, height + 0.1];
  return {
    about: 'A wooden window with clear glass.',
    size: [width + 0.3, height + 0.2, 0.3],
    parts: [
      { name: 'pane', skin: [[[half, 0.1, 0.03], [-half, 0.1, 0.03]], [[half, top, 0.03], [-half, top, 0.03]]], glass: tint, color: '#dfe8f2' },
      bar(-half + t / 2, 0.1, t, height), bar(half - t / 2, 0.1, t, height), bar(0, 0.1, t * 1.1, height),
      bar(0, 0.1, width, t), bar(0, top - t, width, t), bar(0, 0.1 + height * 0.68, width, t * 1.1),
      { name: 'sill', block: [width + 0.24, 0.06, 0.26], at: [0, 0.04, -0.02], color: '#6b4a32' },
    ],
  };
}
