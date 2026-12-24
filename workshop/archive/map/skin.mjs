// Carries the look of an old wall over to a new one. A wall can be one plain
// piece or a stack of pictures: skirting, wall and cornice.
const r2 = (n) => Math.round(n * 1000) / 1000;
const same = (a, b) => Math.abs(a[0] - b[0]) < 0.011 && Math.abs(a[1] - b[1]) < 0.011;
export function stack(walls, from, to) {
  const found = walls.filter((w) => same(w.from, from) && same(w.to, to)).sort((a, b) => (a.base ?? 0) - (b.base ?? 0));
  if (!found.length) throw new Error(`no wall from ${from} to ${to}`);
  return found;
}
/** top: how high the new wall reaches. Only the piece under the cornice gets taller. doorways: heights are from the floor. */
export function build(bands, from, to, top, doorways = []) {
  const last = bands.length - 1;
  return bands.map((band, i) => {
    let [base, height] = [band.base ?? 0, band.height];
    if (i === last && last > 0) base = r2(top - height);
    else if (i === Math.max(0, last - 1)) height = r2(top - (last > 0 ? bands[last].height : 0) - base);
    const { doorways: _, base: __, from: ___, to: ____, height: _____, color, trim, ...rest } = band;
    const cut = doorways.filter((d) => d.height > base + 0.001).map((d) => ({ ...d, height: r2(Math.min(d.height - base, height)) }));
    return { from, to, height, ...(base ? { base } : {}), color, ...(trim ? { trim } : {}), ...(cut.length ? { doorways: cut } : {}), ...rest };
  });
}
