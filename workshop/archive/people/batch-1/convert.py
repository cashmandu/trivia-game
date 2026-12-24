"""Turns a character sheet into pixel art for the game.

  1. python convert.py split sheet.png work stand talk walk     one name per view, left to right
  2. node cut.mjs work/stand-in.png work/stand-cut.png          for each view: removes the background
  3. python convert.py pixels work out stand talk walk          writes out/stand.png and so on

Nothing is drawn. It shrinks the picture, gives back the contrast that
shrinking loses, limits it to a few colours and tidies stray pixels. All the
views share one scale, one palette and one size, with the feet on the bottom row.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import lab2rgb, rgb2lab
from sklearn.cluster import KMeans

PLUS = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]])
AROUND = np.array([[0.7, 1, 0.7], [1, 0, 1], [0.7, 1, 0.7]])
HEAD = 0.145  # the top of the picture, down to the mouth


def split(sheet, folder, names):
    """Save each view on its own square. The views must not overlap side to side."""
    picture = Image.open(sheet).convert('RGB')
    pixels = np.asarray(picture).astype(int)
    brightest, darkest = pixels.max(2), pixels.min(2)
    used = ((brightest < 170) | (brightest - darkest > 45)).any(0)
    edges = np.flatnonzero(np.diff(np.concatenate([[0], used.astype(int), [0]])))
    runs = [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a > 20]
    if len(runs) != len(names):
        raise SystemExit(f'Found {len(runs)} views, but {len(names)} names')
    for i, ((left, right), name) in enumerate(zip(runs, names)):
        start = max(left - 28, (runs[i - 1][1] + left) // 2 if i else 0)
        end = min(right + 28, (right + runs[i + 1][0]) // 2 if i + 1 < len(runs) else picture.width)
        view = picture.crop((start, 0, end, picture.height))
        side = max(view.size)
        behind = tuple(int(v) for v in np.median(np.asarray(view)[:40].reshape(-1, 3), 0))
        square = Image.new('RGB', (side, side), behind)
        square.paste(view, ((side - view.width) // 2, 0))
        square.save(Path(folder, f'{name}-in.png'))


def line_up(cuts, height):
    """Crop every view to the same window: feet level, head in the middle, and one spare pixel above and below."""
    spans = {}
    for name, (_, alpha) in cuts.items():
        ys, xs = np.nonzero(alpha > 0.5)
        head = xs[ys < ys.min() + 0.14 * np.ptp(ys)]
        middle = (head.min() + head.max()) / 2
        spans[name] = (ys.min(), ys.max() + 1, middle, max(middle - xs.min(), xs.max() + 1 - middle))
    cell = max(bottom - top for top, bottom, *_ in spans.values()) / height
    tall = round((height + 2) * cell)
    half = max(reach for *_, reach in spans.values()) + 1.5 * cell
    lined = {}
    for name, (rgb, alpha) in cuts.items():
        _, bottom, middle, _ = spans[name]
        pad = 400
        rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
        alpha = np.pad(alpha, pad)
        low, left = pad + bottom + round(cell), pad + round(middle - half)
        window = np.s_[low - tall : low, left : left + round(2 * half)]
        lined[name] = (rgb[window], alpha[window])
    return lined, height + 2


def clean_edges(rgb, alpha):
    """The rim of a cut-out holds a little of its old background. Give it the colour just inside."""
    inside = ndi.binary_erosion(alpha > 0.97)
    row, column = ndi.distance_transform_edt(~inside, return_distances=False, return_indices=True)
    return rgb[row, column]


def average(values, weight, height, width):
    """Average each cell of a height x width grid laid over the picture, counting only solid parts."""
    shrink = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((width, height), Image.BOX))
    covered = shrink(weight)
    return np.stack([shrink(values[..., i] * weight) / np.maximum(covered, 1e-4) for i in range(3)], -1), covered


def shrink_crisply(lab, solid, height, width):
    """Shrink, then give each spot back the contrast it had at full size (Oztireli and Gross, 2015)."""
    small, covered = average(lab, solid, height, width)
    squares, _ = average(lab**2, solid, height, width)
    weight = np.where(covered > 0.02, covered, 0)
    around = lambda a: ndi.uniform_filter(a, 3, mode='constant')
    count = np.maximum(around(weight), 1e-4)
    out = np.empty_like(small)
    for i in range(3):
        mean = around(small[..., i] * weight) / count
        now = np.maximum(around(small[..., i] ** 2 * weight) / count - mean**2, 0)
        before = np.maximum(around(squares[..., i] * weight) / count - mean**2, 0)
        gain = np.clip(np.where(now < 1e-3, 0, np.sqrt(before / np.maximum(now, 1e-3))), 0, 3)
        out[..., i] = (
            around(mean * weight) / count + around(gain * weight) / count * small[..., i] - around(gain * mean * weight) / count
        )
        darkest, brightest = extremes(lab[..., i], solid, height, width)
        out[..., i] = np.clip(out[..., i], darkest, brightest)
    return out, covered


def extremes(values, solid, height, width):
    """The range each cell really holds, so that sharpening cannot invent a colour."""
    size = round(values.shape[0] / height)
    rows = ((np.arange(height) + 0.5) * values.shape[0] / height).astype(int)
    columns = ((np.arange(width) + 0.5) * values.shape[1] / width).astype(int)
    pick = np.ix_(rows, columns)
    low = ndi.minimum_filter(np.where(solid > 0, values, 999), size)[pick]
    high = ndi.maximum_filter(np.where(solid > 0, values, -999), size)[pick]
    return np.where(low > high, -999, low), np.where(low > high, 999, high)


def best_fit(rgb, alpha, height):
    """Where the pixel grid falls decides whether an eye gets its own pixel. Try every offset and keep the clearest face."""
    tall, wide = alpha.shape
    cell = tall / height
    width = round(wide * height / tall)
    rows = round(tall * HEAD)
    best = None
    for down in range(-round(cell / 2), round(cell / 2) + 1):
        for across in range(-round(cell / 2), round(cell / 2) + 1):
            colours, cover = np.roll(rgb, (down, across), (0, 1)), np.roll(alpha, (down, across), (0, 1))
            lab = rgb2lab(clean_edges(colours, cover)).astype(np.float32)
            small, _ = shrink_crisply(lab, (cover > 0.5).astype(np.float32), height, width)
            light = np.asarray(Image.fromarray(small[..., 0].astype(np.float32)).resize((wide, tall), Image.NEAREST))[:rows]
            face = ndi.binary_erosion(cover[:rows] > 0.5, iterations=5)
            seen = ndi.gaussian_filter(light, cell / 2)[face]
            real = ndi.gaussian_filter(lab[:rows, :, 0], cell / 3)[face]
            likeness = np.corrcoef(seen, real)[0, 1]
            if best is None or likeness > best[0]:
                best = (likeness, colours, cover)
    return best[1:]


def tidy_outline(solid):
    """Fill one-pixel nicks, and drop stray pixels and specks."""
    for _ in range(2):
        sides = ndi.convolve(solid.astype(int), PLUS, mode='constant')
        solid = np.where(solid, sides >= 1, sides >= 4)
    parts, count = ndi.label(solid, np.ones((3, 3)))
    size = ndi.sum(solid, parts, range(1, count + 1))
    return np.isin(parts, 1 + np.flatnonzero(size >= max(12, 0.004 * size.sum())))


def fill_pinholes(solid, small, biggest=9):
    """A see-through gap of a few pixels, such as between arm and body, reads as noise."""
    row, column = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    gaps, count = ndi.label(~solid)
    border = np.unique(np.concatenate([gaps[0], gaps[-1], gaps[:, 0], gaps[:, -1]]))
    for gap in range(1, count + 1):
        spot = gaps == gap
        if gap not in border and spot.sum() <= biggest:
            small[spot] = small[row[spot], column[spot]]
            solid = solid | spot
    return solid


def settle(small, solid, palette, calm, head, skin):
    """Give each pixel its nearest palette colour, though it would rather match its neighbours than stand alone."""
    cost = np.linalg.norm(small[:, :, None] - palette, axis=3)
    cost[:head, :, skin:] += 10  # keeps the colours of clothes off the face, unless nothing else is close
    chosen = cost.argmin(2)
    beside = ndi.convolve(solid.astype(np.float32), AROUND, mode='constant')[..., None]
    for _ in range(6):
        same = [ndi.convolve(((chosen == k) & solid).astype(np.float32), AROUND, mode='constant') for k in range(len(palette))]
        better = (cost + calm[..., None] * (beside - np.stack(same, 2))).argmin(2)
        if (better == chosen).all():
            break
        chosen = better
    return chosen


def pixelate(views, height, colours=28, calm=1.2, contrast=1.12, lift=10):
    """calm: how strongly stray pixels join their neighbours. lift: lightens the darkest parts, because the game's lamps dim everything."""
    ready = {}
    head = round(height * HEAD) + 1
    for name, (rgb, alpha) in views.items():
        rgb, alpha = best_fit(rgb, alpha, height)
        width = round(rgb.shape[1] * height / rgb.shape[0])
        lab = rgb2lab(clean_edges(rgb, alpha)).astype(np.float32)
        small, covered = shrink_crisply(lab, (alpha > 0.5).astype(np.float32), height, width)
        light = 50 + (small[..., 0] - 50) * contrast
        small[..., 0] = np.clip(light + lift * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
        ready[name] = (small, fill_pinholes(tidy_outline(covered >= 0.5), small))
    skin = round(colours * 0.4)
    pick = lambda count, rows: KMeans(count, n_init=6, random_state=3).fit(
        np.concatenate([small[rows][solid[rows]] for small, solid in ready.values()])
    ).cluster_centers_
    palette = np.concatenate([pick(skin, np.s_[:head]), pick(colours - skin, np.s_[head:])])
    paint = np.round(np.clip(lab2rgb(palette[None])[0], 0, 1) * 255).astype(np.uint8)
    finished = {}
    for name, (small, solid) in ready.items():
        calmness = np.full(solid.shape, calm, np.float32)
        calmness[:head] /= 2
        chosen = settle(small, solid, palette, calmness, head, skin)
        art = np.zeros(solid.shape + (4,), np.uint8)
        art[solid] = np.concatenate([paint[chosen[solid]], np.full((solid.sum(), 1), 255, np.uint8)], 1)
        finished[name] = art
    solid_rows = {name: np.flatnonzero(art[..., 3].any(1)) for name, art in finished.items()}
    needed = max(rows[-1] + 1 - rows[0] for rows in solid_rows.values())
    return {name: Image.fromarray(art[solid_rows[name][-1] + 1 - needed : solid_rows[name][-1] + 1]) for name, art in finished.items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('step', choices=['split', 'pixels'])
    parser.add_argument('source')
    parser.add_argument('folder')
    parser.add_argument('names', nargs='+')
    parser.add_argument('--height', type=int, default=150, help='pixels tall, about the size when closest to the camera')
    parser.add_argument('--colours', type=int, default=28)
    args = parser.parse_args()
    Path(args.folder).mkdir(parents=True, exist_ok=True)
    if args.step == 'split':
        return split(args.source, args.folder, args.names)
    cuts = {}
    for name in args.names:
        rgba = np.asarray(Image.open(Path(args.source, f'{name}-cut.png')).convert('RGBA')).astype(np.float32) / 255
        cuts[name] = (rgba[..., :3], rgba[..., 3])
    views, rows = line_up(cuts, args.height)
    for name, art in pixelate(views, rows, args.colours).items():
        art.save(Path(args.folder, f'{name}.png'))


if __name__ == '__main__':
    main()
