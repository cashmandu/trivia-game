"""Turns pictures of people into the game's pixel art. Nothing is drawn: every colour comes from the picture.

  python3 pixels.py split   <cut-out sheet> <folder>                 one file for each figure on it, from left to right
  python3 pixels.py convert <folder> <figure> [figure ...]           figures of one person, at the game's size and in few colours
              --tall 150            how many pixels tall the first figure gets; the others keep their size next to it
              --colours 28          how many colours all of them share
              --colours-from <art> [art ...]    use the colours of pictures the person already has
              --middle head         put the head in the middle, for walks; otherwise it is the feet
              --like <art>          the standing picture the person already has: the same height of canvas, feet on the same line
  python3 pixels.py strip   <out> <picture> [picture ...]            pictures side by side, as the game wants them
  python3 pixels.py lock    <standing> <pose or strip> <out>         keeps the standing picture wherever a pose doesn't act
  python3 pixels.py talk    <shut> <half open> <open> <out>          three mouths on one unmoving body
  python3 pixels.py measure <strip> <frames>                         how much changes from one picture to the next
  python3 pixels.py small   <picture> [picture ...]                  saves pictures as smaller files, pixel for pixel the same

Take the background away first, with cut.mjs. Needs: pip install numpy scipy scikit-image scikit-learn pillow
"""
import argparse
import io
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import lab2rgb, rgb2lab
from sklearn.cluster import KMeans

SOLID = 0.5  # how much of a pixel something has to fill to be there
CALM = 1.2  # how much a pixel wants the colour of those around it; more gives larger even patches
CONTRAST, LIFT = 1.12, 10  # makes up for what shrinking takes away, and keeps dark clothes from going black
FACES = 0.4  # how many of the colours are for the head, where people look
PLUS = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]])
AROUND = np.array([[0.7, 1, 0.7], [1, 0, 1], [0.7, 1, 0.7]])


# ---------------------------------------------------------------- files

def load(path):
    return np.asarray(Image.open(path).convert('RGBA'))


def save(pixels, path):
    """With up to 256 colours as a palette picture, which is about half the size and exactly the same."""
    pixels = pixels.copy()
    pixels[pixels[..., 3] == 0] = 0
    colours, which = np.unique(pixels.reshape(-1, 4), axis=0, return_inverse=True)
    if len(colours) > 256:
        Image.fromarray(pixels).save(path, optimize=True)
        return
    image = Image.fromarray(which.reshape(pixels.shape[:2]).astype(np.uint8), 'P')
    image.putpalette(colours[:, :3].tobytes())
    data = io.BytesIO()
    image.save(data, 'PNG', optimize=True, transparency=colours[:, 3].tobytes())
    if not (np.asarray(Image.open(io.BytesIO(data.getvalue())).convert('RGBA')) == pixels).all():
        raise SystemExit(f'{path} would not have stayed the same')
    with open(path, 'wb') as file:
        file.write(data.getvalue())


def frames_of(path, height=None):
    """The pictures of a strip whose frames are as wide as `height` says; one if it says nothing."""
    pixels = load(path)
    return [pixels] if height is None else [pixels[:, x:x + height] for x in range(0, pixels.shape[1], height)]


# ---------------------------------------------------------------- from a sheet to figures

def split(sheet, folder):
    pixels = load(sheet)
    parts, count = ndi.label(ndi.binary_dilation(pixels[..., 3] > 127, iterations=2))
    size = np.bincount(parts.ravel())[1:]
    # Loose bits, such as a hat in a hand, go with the figure they are nearest to.
    figures = [i + 1 for i in np.flatnonzero(size > 0.15 * size.max())]
    distance = np.stack([ndi.distance_transform_edt(parts != i) for i in figures])
    nearest = distance.argmin(0)
    order = np.argsort([np.flatnonzero((parts == i).any(0)).mean() for i in figures])
    name = os.path.splitext(os.path.basename(sheet))[0]
    os.makedirs(folder, exist_ok=True)
    for n, i in enumerate(order, 1):
        own = pixels.copy()
        own[(nearest != i) | (own[..., 3] < 8)] = 0
        rows, columns = np.flatnonzero(own[..., 3].any(1)), np.flatnonzero(own[..., 3].any(0))
        path = os.path.join(folder, f'{name}-{n}.png')
        Image.fromarray(own[rows[0]:rows[-1] + 1, columns[0]:columns[-1] + 1]).save(path)
        print(path, own.shape[1::-1])


# ---------------------------------------------------------------- from a figure to pixels

def fill_holes(alpha):
    """Doubtful patches inside someone belong to them."""
    holes, count = ndi.label(alpha < 0.6)
    outside = np.unique(np.concatenate([holes[0], holes[-1], holes[:, 0], holes[:, -1]]))
    for i in range(1, count + 1):
        if i not in outside and alpha[holes == i].mean() > 0.35:
            alpha = np.where(holes == i, 1, alpha)
    return alpha


def clean_edges(rgb, alpha, reach=3):
    """The rim of a cut-out holds a little of its old background. Give it the colour just inside."""
    inside = ndi.binary_erosion(alpha > 0.97)
    if not inside.any():
        return rgb
    far, (row, column) = ndi.distance_transform_edt(~inside, return_indices=True)
    return np.where((far > reach)[..., None] & (alpha > 0.5)[..., None], rgb, rgb[row, column])


def shrink(values, box, size):
    return np.asarray(Image.fromarray(values.astype(np.float32)).resize(size, Image.BOX, box=box))


def shrink_crisply(lab, solid, box, size, cell):
    """Averages, but with as much contrast between neighbours as the large picture has there. Plain averages look soft."""
    covered = shrink(solid, box, size)
    safe = np.maximum(covered, 1e-4)
    average = lambda values: np.stack([shrink(values[..., i] * solid, box, size) / safe for i in range(3)], -1)
    small, squares = average(lab), average(lab ** 2)
    weight = np.where(covered > 0.02, covered, 0)
    around = lambda values: ndi.uniform_filter(values, 3, mode='constant')
    count = np.maximum(around(weight), 1e-4)
    rows = np.clip((box[1] + (np.arange(size[1]) + 0.5) * cell).astype(int), 0, lab.shape[0] - 1)
    columns = np.clip((box[0] + (np.arange(size[0]) + 0.5) * cell).astype(int), 0, lab.shape[1] - 1)
    window = max(1, round(cell))
    crisp = np.empty_like(small)
    for i in range(3):
        mean = around(small[..., i] * weight) / count
        now = np.maximum(around(small[..., i] ** 2 * weight) / count - mean ** 2, 0)
        before = np.maximum(around(squares[..., i] * weight) / count - mean ** 2, 0)
        gain = np.clip(np.where(now < 1e-3, 0, np.sqrt(before / np.maximum(now, 1e-3))), 0, 3)
        value = around(mean * weight) / count + around(gain * weight) / count * small[..., i] - around(gain * mean * weight) / count
        # Never lighter or darker than anything that is really there.
        low = ndi.minimum_filter(np.where(solid > 0, lab[..., i], 999), window)[np.ix_(rows, columns)]
        high = ndi.maximum_filter(np.where(solid > 0, lab[..., i], -999), window)[np.ix_(rows, columns)]
        crisp[..., i] = np.clip(value, np.where(low > high, -999, low), np.where(low > high, 999, high))
    return crisp, covered


def tidy_outline(solid, least=12):
    """No single pixels sticking out, no notches, no crumbs."""
    for _ in range(2):
        sides = ndi.convolve(solid.astype(int), PLUS, mode='constant')
        solid = np.where(solid, sides >= 1, sides >= 4)
    parts, count = ndi.label(solid, np.ones((3, 3)))
    if not count:
        return solid
    return np.isin(parts, 1 + np.flatnonzero(ndi.sum(solid, parts, range(1, count + 1)) >= least))


def fill_pinholes(solid, small, biggest=9):
    row, column = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    gaps, count = ndi.label(~solid)
    border = np.unique(np.concatenate([gaps[0], gaps[-1], gaps[:, 0], gaps[:, -1]]))
    for gap in range(1, count + 1):
        spot = gaps == gap
        if gap not in border and spot.sum() <= biggest:
            small[spot] = small[row[spot], column[spot]]
            solid = solid | spot
    return solid


def head_of(solid):
    """The columns and rows of someone's head."""
    ys, xs = np.nonzero(solid)
    top, tall = ys.min(), np.ptp(ys)
    middle = np.median(xs[ys < top + 0.05 * tall])
    near = (ys < top + 0.15 * tall) & (np.abs(xs - middle) < 0.1 * tall)
    return xs[near].min(), top, xs[near].max() + 1, round(top + 0.15 * tall)


def feet_of(solid, part=0.035):
    """The middle of what touches the floor, and the floor."""
    ys, xs = np.nonzero(solid)
    low = xs[ys > ys.max() - part * np.ptp(ys)]
    return (low.min() + low.max() + 1) / 2, ys.max() + 1


def colours_for(pixels, count, accents=6, far=13, few=6):
    """The colours that fit best, plus some for small bright details, such as a brass button, that are too few to win one."""
    pick = lambda many, which: KMeans(min(many, len(which)), n_init=6, random_state=3).fit(which)
    palette = pick(count, pixels).cluster_centers_
    away = np.sqrt(((pixels[:, None] - palette[None]) ** 2).sum(2)).min(1)
    odd = pixels[away > far]
    if not accents or len(odd) < few:
        return palette
    groups = pick(min(accents, len(odd) // few), odd)
    kept = [colour for i, colour in enumerate(groups.cluster_centers_) if (groups.labels_ == i).sum() >= few]
    return np.concatenate([palette, kept]) if kept else palette


def paint(small, solid, palette, calm):
    """A colour from the palette for each pixel: near its own, and preferably that of its neighbours."""
    cost = np.linalg.norm(small[:, :, None] - palette, axis=3)
    chosen = cost.argmin(2)
    beside = ndi.convolve(solid.astype(np.float32), AROUND, mode='constant')[..., None]
    for _ in range(6):
        same = [ndi.convolve(((chosen == k) & solid).astype(np.float32), AROUND, mode='constant') for k in range(len(palette))]
        better = (cost + calm[..., None] * (beside - np.stack(same, 2))).argmin(2)
        if (better == chosen).all():
            break
        chosen = better
    rgb = np.round(np.clip(lab2rgb(palette[None])[0], 0, 1) * 255).astype(np.uint8)
    out = np.zeros(solid.shape + (4,), np.uint8)
    out[solid] = np.concatenate([rgb[chosen[solid]], np.full((solid.sum(), 1), 255, np.uint8)], 1)
    return out


def convert(figures, tall=150, colours=28, colours_from=None, middle='feet', like=None):
    """Pictures of one person, all on a canvas of one size with the feet on its last row."""
    ready = []
    for path in figures:
        pixels = load(path).astype(np.float32) / 255
        alpha = fill_holes(pixels[..., 3])
        ready.append((pixels[..., :3], alpha))
    first = np.flatnonzero((ready[0][1] > SOLID).any(1))
    cell = (first[-1] + 1 - first[0]) / tall  # pixels of the large picture in one of the game's

    anchors = []
    for _, alpha in ready:
        solid = alpha > SOLID
        x, y = feet_of(solid)
        if middle == 'head':
            left, _, right, _ = head_of(solid)
            x = (left + right) / 2
        anchors.append((x, y))
    reach = max(max(x - np.nonzero(a > SOLID)[1].min(), np.nonzero(a > SOLID)[1].max() + 1 - x) for (_, a), (x, _) in zip(ready, anchors))
    half = int(np.ceil(reach / cell + 0.6))
    height = int(np.ceil(max(y - np.nonzero(a > SOLID)[0].min() for (_, a), (_, y) in zip(ready, anchors)) / cell + 0.6))
    size = (2 * half, height)

    shrunk = []
    for (rgb, alpha), (x, y) in zip(ready, anchors):
        room = int(np.ceil(half * cell + 3 * cell))
        rgb = np.pad(rgb, ((room, room), (room, room), (0, 0)), mode='edge')
        alpha = np.pad(alpha, room)
        above = int(np.ceil(height * cell + 3 * cell))
        rgb = np.pad(rgb, ((above, 0), (0, 0), (0, 0)), mode='edge')
        alpha = np.pad(alpha, ((above, 0), (0, 0)))
        x, y = x + room, y + room + above
        solid = (alpha > SOLID).astype(np.float32)
        lab = rgb2lab(clean_edges(rgb, alpha)).astype(np.float32)
        left, top, right, bottom = head_of(solid > 0)
        head = np.zeros(alpha.shape, bool)
        head[top:bottom, left:right] = True
        # Where the grid of pixels falls decides whether a face can be recognised. Try some places and keep the best.
        face = head & ndi.binary_erosion(solid > 0, iterations=max(1, round(cell / 2)))
        real = ndi.gaussian_filter(lab[..., 0], cell / 3)[face]
        rows, columns = np.nonzero(face)
        best = None
        for dy in np.arange(-0.5, 0.5, 0.25):
            for dx in np.arange(-0.5, 0.5, 0.25):
                box = (x - half * cell + dx * cell, y - height * cell + dy * cell, x + half * cell + dx * cell, y + dy * cell)
                small, covered = shrink_crisply(lab, solid, box, size, cell)
                row = np.clip(((rows + 0.5 - box[1]) / cell).astype(int), 0, size[1] - 1)
                column = np.clip(((columns + 0.5 - box[0]) / cell).astype(int), 0, size[0] - 1)
                likeness = np.corrcoef(small[row, column, 0], real)[0, 1]
                if best is None or likeness > best[0]:
                    best = (likeness, box, small, covered)
        _, box, small, covered = best
        light = 50 + (small[..., 0] - 50) * CONTRAST
        small[..., 0] = np.clip(light + LIFT * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
        spot = shrink(head, box, size) > 0.5
        shrunk.append((small, fill_pinholes(tidy_outline(covered >= SOLID), small), spot))

    if colours_from:
        own = np.concatenate([art[art[..., 3] > 0][:, :3] for art in map(load, colours_from)])
        found, times = np.unique(own, axis=0, return_counts=True)
        palette = rgb2lab(found[times > 3][None] / 255)[0]
    else:
        faces = np.concatenate([small[solid & spot] for small, solid, spot in shrunk])
        rest = np.concatenate([small[solid & ~spot] for small, solid, spot in shrunk])
        for_faces = round(colours * FACES)
        palette = np.concatenate([colours_for(faces, for_faces, 0), colours_for(rest, colours - for_faces)])

    made = [paint(small, solid, palette, np.where(spot, CALM / 2, CALM)) for small, solid, spot in shrunk]
    if like is None:
        return made
    lowest = lambda art: np.flatnonzero(art[..., 3].any(1))[-1]
    standing = load(like)
    down = lowest(standing) - max(map(lowest, made))
    placed = [np.zeros((len(standing), art.shape[1], 4), np.uint8) for art in made]
    for art, canvas in zip(made, placed):
        rows = np.flatnonzero(art[..., 3].any(1))
        if rows[0] + down < 0 or rows[-1] + down >= len(canvas):
            raise SystemExit(f'A figure does not fit on a canvas as tall as {like}. Make it smaller with --tall')
        canvas[rows + down] = art[rows]
    return placed


# ---------------------------------------------------------------- from pictures to movement

def shifted(pixels, dx, dy):
    out = np.zeros_like(pixels)
    h, w = pixels.shape[:2]
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = pixels[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return out


def unlike(a, b):
    """How far apart two pictures are, pixel by pixel."""
    a, b = a.astype(int), b.astype(int)
    here, there = a[..., 3] > 127, b[..., 3] > 127
    difference = np.abs(a[..., :3] - b[..., :3]).max(2).astype(float)
    difference[~here & ~there] = 0
    difference[here != there] = 140
    return difference


def lock(standing, frames, near=30, waist=0.57):
    """A pose, with the standing picture's own pixels wherever they are nearly the same, and always for the legs."""
    height = standing.shape[0]
    body = slice(int(height * 0.18), int(height * 0.62))
    shifts = [(dx, dy) for dy in range(-3, 4) for dx in range(-7, 8)]
    away = lambda shift: np.minimum(unlike(standing, shifted(frames[0], *shift))[body], 60).sum() * (1 + 0.004 * (abs(shift[0]) + abs(shift[1])))
    dx, dy = min(shifts, key=away)
    moved = [shifted(frame, dx, dy) for frame in frames]
    difference = unlike(standing, moved[0])
    # The legs start at the row where the two pictures meet with the least difference.
    rows = range(int(height * waist), int(height * 0.97))
    seam = min(rows, key=lambda row: difference[row - 1:row + 1].sum())
    same = difference <= near
    same &= ndi.convolve(same.astype(int), np.ones((3, 3), int), mode='constant') >= 5  # no stray pixels
    same[seam:] = True
    out = [np.where(same[..., None], standing, frame) for frame in moved]
    print(f'shifted by {dx}, {dy}; the standing picture from row {seam} down; '
          f'{100 * (unlike(standing, out[0]) > 0).sum() / (standing[..., 3] > 0).sum():.0f}% of the body differs, before {100 * (unlike(standing, frames[0]) > 0).sum() / (standing[..., 3] > 0).sum():.0f}%')
    return out


def talk(shut, half, wide):
    """The body of the first picture, with the mouth of each. Everything outside the face stays as it is."""
    left, top, right, bottom = head_of(shut[..., 3] > 127)
    lower = slice(top + round((bottom - top) * 0.45), bottom + 1)
    out = [shut]
    for other in (half, wide):
        frame = shut.copy()
        frame[lower, left:right] = np.where((shut[lower, left:right, 3:] > 0) & (other[lower, left:right, 3:] > 0), other[lower, left:right], shut[lower, left:right])
        out.append(frame)
    return out


def measure(frames):
    body = (frames[0][..., 3] > 127).sum()
    for i, frame in enumerate(frames):
        after = frames[(i + 1) % len(frames)]
        changed = (frame != after).any(2).sum()
        outline = ((frame[..., 3] > 127) != (after[..., 3] > 127)).sum()
        print(f'{i + 1} to {(i + 1) % len(frames) + 1}: {changed} pixels change ({100 * changed / body:.1f}% of the body), {outline} of them on the outline')


# ---------------------------------------------------------------- commands

def main():
    command, *rest = sys.argv[1:] or ['help']
    if command == 'split' and len(rest) == 2:
        split(*rest)
    elif command == 'convert':
        words = argparse.ArgumentParser(prog='pixels.py convert')
        words.add_argument('folder')
        words.add_argument('figures', nargs='+')
        words.add_argument('--tall', type=int, default=150)
        words.add_argument('--colours', type=int, default=28)
        words.add_argument('--colours-from', nargs='+')
        words.add_argument('--middle', choices=['feet', 'head'], default='feet')
        words.add_argument('--like')
        given = words.parse_args(rest)
        os.makedirs(given.folder, exist_ok=True)
        for path, art in zip(given.figures, convert(given.figures, given.tall, given.colours, given.colours_from, given.middle, given.like)):
            out = os.path.join(given.folder, os.path.basename(path))
            save(art, out)
            print(out, f'{art.shape[1]} x {art.shape[0]}, {len(np.unique(art[art[..., 3] > 0], axis=0))} colours')
    elif command == 'strip' and len(rest) > 1:
        save(np.concatenate([load(path) for path in rest[1:]], 1), rest[0])
    elif command == 'lock' and len(rest) == 3:
        standing = load(rest[0])
        save(np.concatenate(lock(standing, frames_of(rest[1], standing.shape[1])), 1), rest[2])
    elif command == 'talk' and len(rest) == 4:
        save(np.concatenate(talk(*map(load, rest[:3])), 1), rest[3])
    elif command == 'measure' and len(rest) == 2:
        pixels = load(rest[0])
        measure(np.split(pixels, int(rest[1]), 1))
    elif command == 'small' and rest:
        for path in rest:
            before = os.path.getsize(path)
            save(load(path), path)
            print(path, before, '->', os.path.getsize(path), 'bytes')
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main()
