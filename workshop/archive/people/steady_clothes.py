"""Keeps the clothes and the skin of Lot 13's guests, the Baron and the purple suit man the same in every pose.

Their poses were cut out of different sheets, and each was given its colours on its own. So the shadows of a
jacket came out black in some, a pale stripe lay on a dark shoulder, and a blink darkened the whole jacket.
Here everything that a pose does not move is taken from the standing picture, pixel by pixel, and what it does
move gets the shades that the standing picture has.

    python3 workshop/archive/people/steady_clothes.py [<folder with the pictures>]

Run it on pictures as they were before: on its own work it changes nothing more.
"""

import re
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

folder = Path(sys.argv[1] if len(sys.argv) > 1 else 'scenarios/lot-13/art')
CHIN = {'man': 23, 'woman': 25}  # the row from which on a turned head leaves the body alone
HAND = {'man': (42, 44), 'woman': (40, 42)}  # right of and below this, somebody who talks holds out a hand
TIE = (slice(22, 32), slice(26, 42))  # what is black here is meant to be
FAR_ARM = {'man': 45, 'woman': 43}  # right of this and below row 60 hangs the arm that does not lift the glass
EVERYBODYS = {  # skin that was left in one shade on every guest, and which shade of a face it stands for: 0 is the lightest
    (253, 217, 194): 0, (253, 216, 192): 0, (245, 207, 179): 0, (242, 191, 162): 0, (241, 191, 162): 0, (237, 187, 163): 0,
    (233, 186, 156): 0, (225, 170, 139): 1, (217, 162, 129): 1, (214, 158, 133): 1, (208, 145, 116): 2,
}
TIES = {  # how far the bow tie is from where it is when he stands, across and down, and the rows it is in, each from where to where
    'lift': (1, 0, {26: (28, 31), 27: (28, 37), 28: (28, 36), 29: (28, 36)}),
    'sip': (-1, -1, {25: (27, 35), 26: (26, 36), 27: (26, 36), 28: (26, 36), 29: (27, 35)}),
    'watch': (7, 0, {26: (33, 44), 27: (33, 44), 28: (34, 43), 29: (35, 43), 30: (35, 43)}),
}
CREASE = 0.8  # how much darker than the darkest shade of the jacket the crease of a bent arm is


def read(name):
    return np.array(Image.open(folder / f'{name}.png').convert('RGBA')).astype(int)


def save(name, picture):
    """With its colours in a list, whose first one is clear, as all pictures of people are."""
    colours = sorted({tuple(p[:3]) for p in picture.reshape(-1, 4) if p[3] > 127})
    number = {c: i + 1 for i, c in enumerate(colours)}
    pixels = np.array([[number[tuple(p[:3])] if p[3] > 127 else 0 for p in row] for row in picture], np.uint8)
    done = Image.fromarray(pixels)
    done.putpalette([0, 0, 0] + [v for c in colours for v in c])
    done.save(folder / f'{name}.png', optimize=True, transparency=0)


solid = lambda p: p[..., 3] > 127
bright = lambda p: p[..., :3].sum(-1)
vivid = lambda p: p[..., :3].max(-1) - p[..., :3].min(-1)
grey = lambda p: solid(p) & (vivid(p) < 16)
fleshy = lambda p: solid(p) & (p[..., 0] > p[..., 1] + 12) & (p[..., 1] > p[..., 2] + 10)


def skin_of(standing):
    """The shades of the face, lightest first."""
    face = standing[8:21, 20:42].reshape(-1, 4)
    shades = Counter(tuple(p[:3]) for p in face[fleshy(face)])
    return sorted((c for c, n in shades.items() if n >= 3), key=sum, reverse=True)


def jacket_of(standing):
    """The shades of a jacket, darkest first."""
    cloth = standing[62:83, 12:44].reshape(-1, 4)
    shades = Counter(tuple(p[:3]) for p in cloth[solid(cloth)])
    return sorted((c for c, n in shades.items() if n >= 8), key=sum)


def own_skin(pose, standing):
    """The shades of skin that nobody's own colours were given to: they were the same on every guest."""
    shades = skin_of(standing)
    for paint, shade in EVERYBODYS.items():
        if (solid(standing) & (standing[..., :3] == paint).all(-1)).any():
            continue  # it is this guest's own as well
        pose[solid(pose) & (pose[..., :3] == paint).all(-1), :3] = shades[min(shade, len(shades) - 1)]


def tuft(pose):
    """A pixel or two of hair that stand up alone."""
    for y in range(pose.shape[0]):
        if solid(pose[y]).sum() > 2:
            return
        pose[y] = 0


def still(pose, standing, kind, hand=False):
    """Everything below the chin as it is in the standing picture, apart from a hand that is held out."""
    keep = np.zeros(pose.shape[:2], bool)
    keep[:CHIN[kind]] = True
    if hand:
        across, down = HAND[kind]
        keep[down:, across:] = True
    swapped = keep & grey(pose) & (bright(pose) < 130) & solid(standing) & (vivid(standing) >= 16)
    swapped[:CHIN[kind]] = False
    pose[~keep | swapped] = standing[~keep | swapped]


def at_rest(pose, standing, kind):
    """The legs, and the arm that hangs down while the other lifts a glass."""
    for part in ((slice(60, None), slice(FAR_ARM[kind], None)), (slice(86, None), slice(None))):
        pose[part] = standing[part]


def crease(pose, standing):
    """The folds of a bent arm in the jacket's own colour, neither black nor grey."""
    shades = jacket_of(standing)
    darkest = np.array(shades[0])
    if np.ptp(darkest) < 5:
        return  # a black or a grey jacket has black folds
    fold = np.round(darkest * CREASE).astype(int)
    known = {tuple(p[:3]) for p in standing.reshape(-1, 4)}
    for y in range(26, 84):
        for x in range(pose.shape[1]):
            if pose[y, x, 3] < 128 or (TIE[0].start <= y < TIE[0].stop and TIE[1].start <= x < TIE[1].stop):
                continue
            colour = pose[y, x, :3]
            black = np.ptp(colour) < 16 and bright(pose[y, x]) < min(130, sum(darkest) + 1)
            deep = tuple(colour) not in known and bright(pose[y, x]) < sum(darkest) * CREASE and not fleshy(pose[y, x])
            if black or deep:
                pose[y, x, :3] = fold


def tie(pose, standing, look):
    """The bow tie and the collar beside it, whole: the jacket's colour had got into them."""
    across, down, rows = TIES[look]
    for y, (first, last) in rows.items():
        pose[y, first:last + 1] = standing[y - down, first - across:last + 1 - across]


def knuckles(pose, standing):
    """A few pixels of a pale jacket in the middle of a darker hand become skin like what is round them."""
    pale = solid(pose) & (bright(pose) > sum(skin_of(standing)[0]) + 60)
    seen = set()
    for spot in zip(*np.nonzero(pale[24:60, 1:-1])):
        patch, edge = [(spot[0] + 24, spot[1] + 1)], []
        if patch[0] in seen:
            continue
        for y, x in patch:
            for beside in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if not pale[beside]:
                    edge.append(tuple(pose[beside]))
                elif beside not in patch:
                    patch.append(beside)
        seen.update(patch)
        edge = np.array(edge)
        if len(patch) <= 6 and (fleshy(edge) & (edge[:, 1] < 0.87 * edge[:, 0])).all():  # not champagne, which is yellower
            for beside in patch:
                pose[beside][:3] = Counter(map(tuple, edge)).most_common(1)[0][0][:3]


def guests():
    for path in sorted(folder.glob('guest-*-quarter-lift.png')):
        who = path.name.removesuffix('-lift.png')
        kind = re.match(r'guest-(\w+)-', who)[1]
        standing = read(who)
        wide = standing.shape[1]
        for look in ('laugh', 'talk', 'speaking', 'blink', 'lift', 'sip', 'watch'):
            name = f'{who}-{look}'
            if not (folder / f'{name}.png').exists():
                continue
            strip = read(name)
            if look == 'watch':
                tie(strip, standing, look)
                save(name, strip)
                continue
            for left in range(0, strip.shape[1], wide):
                pose = strip[:, left:left + wide]
                tuft(pose)
                own_skin(pose, standing)
                if look in ('laugh', 'blink'):
                    still(pose, standing, kind)
                elif look in ('talk', 'speaking'):
                    still(pose, standing, kind, hand=True)
                else:
                    if kind == 'man':
                        crease(pose, standing)
                        tie(pose, standing, look)
                        knuckles(pose, standing)
                    at_rest(pose, standing, kind)
            save(name, strip)


def purple_suit():
    """His lapels, whole again where he talks and where he does up his cuff."""
    standing = read('admirer')
    wide = standing.shape[1]
    lapel = grey(standing) & (bright(standing) < 480)

    strip = read('admirer-talk')
    for left in range(0, strip.shape[1], wide):
        pose = strip[:, left:left + wide]
        # He leans a little to one side here, so each row is laid against the edge of his shirt.
        edge = lambda picture, y: 24 + np.argmax(bright(picture[y, 24:46]) > 600)
        for y in range(28, 54):
            here, there = edge(pose, y), edge(standing, y)
            if min(here, there) < 30:
                break  # below the shirt
            for back in range(1, 16):
                new, old = standing[y, there - back], pose[y, here - back]
                if fleshy(old) or bright(old) > 480:
                    continue
                if (lapel[y, there - back] and back < 9) or (grey(old) and bright(old) > 150 and vivid(new) >= 16):
                    pose[y, here - back] = new
    save('admirer-talk', strip)

    if not (folder / 'admirer-cuff.png').exists():
        return  # Lot 13 no longer has it
    pose = read('admirer-cuff')
    part = (slice(24, 45), slice(38, 50))
    free = solid(pose[part]) & solid(standing[part]) & ~fleshy(pose[part]) & (bright(pose[part]) < 480)
    pose[part][free] = standing[part][free]
    save('admirer-cuff', pose)


guests()
purple_suit()
