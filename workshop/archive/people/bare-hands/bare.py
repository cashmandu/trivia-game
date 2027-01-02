"""Turns Carter's black leather gloves into a man's bare hands, with a white shirt cuff and a black jacket sleeve.

Lot 13's Carter is a man from New York now, and there are no pictures of his hands yet (C37 to C41 in
workshop/pictures/still-wanted.md). So these are made from the gloves in shared/art/, which Cashus drew: the same
poses at the same places. What changes:

  - the leather's grey becomes skin: its deep shadows between the fingers stay, its shine and the folds at the
    wrist go, and every finger is shaded round
  - the hand is a man's: 6 % longer, 13 % wider, and each finger a pixel thicker on either side
  - nails, on every fingertip that shows its back
  - the glove's cuff is a shirt cuff and the sleeve of a dinner jacket

    python3 workshop/archive/people/bare-hands/bare.py            all hands and both sleeves
    python3 workshop/archive/people/bare-hands/bare.py left-grip  only this one

It writes scenarios/lot-13/art/hands/. The gloves stay as they are, for the original.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[4]
GLOVES = ROOT / 'shared/art'
GLOVED = Path(__file__).resolve().parent / 'gloved'  # the two in which she held something
OUT = ROOT / 'scenarios/lot-13/art/hands'
WIDE, TALL = 116, 144
WRIST = (58, 94)
FINE = 4  # it is worked out this much finer, and then every pixel takes one colour
LONGER, WIDER = 1.06, 1.13
WRIST_WIDER = 1.0  # and at the wrist itself
THICKER = 1.1  # pixels on either side of a finger
SKIN_ENDS = 97  # the row where the shirt cuff begins to hide the hand

# From the darkest to the lightest. Olive, a little red in the shadows.
SKIN = [(60, 35, 30), (88, 53, 42), (114, 72, 55), (137, 90, 69), (157, 107, 82), (175, 123, 94), (190, 138, 107),
        (203, 151, 119), (214, 164, 132), (224, 178, 146), (233, 192, 161), (240, 206, 178)]
NAIL = [(176, 122, 104), (212, 162, 143), (230, 186, 168), (243, 213, 199)]
SHIRT = [(128, 132, 146), (168, 172, 184), (204, 207, 214), (230, 231, 234), (246, 246, 246)]
JACKET = [(12, 12, 15), (18, 18, 22), (25, 25, 30), (33, 33, 39), (43, 43, 50), (56, 56, 64)]

# Which fingertips show their nail in each picture of a look. A number: so many, furthest from the wrist first.
# A pair of places: that one fingertip, at (x, y) and pointing to (dx, dy), in the first and in the last picture.
NAILS = {'open': [5], 'spread': [5] * 6, 'drum': ['thumb'] * 6, 'press': ['thumb'] * 6, 'grip': [5, 5, 2, 2, 2, 0], 'point': [5, 4, 3, 2, 2, 2],
         'take': [1] * 6, 'pinch': [0] * 6, 'steer': [0] * 6, 'cup': [0] * 6, 'drop': [0] * 6, 'hold': [0] * 6, 'banana': [0] * 16, 'paddle': [0] * 4}
PLACED = {'right-steer': ((34, 28, -0.4, -0.92), (41, 28, -0.15, -0.99)), 'left-steer': ((88, 24, 0.55, -0.83), (79, 23, 0.2, -0.98)),
          'right-pinch': ((41, 23, -0.05, -1), (47, 23, -0.05, -1)), 'left-pinch': ((74, 23, 0.05, -1), (68, 23, 0.05, -1)),
          'right-take': ((29, 29, -0.2, -0.98), (41, 30, -0.15, -0.99)), 'left-take': ((86, 29, 0.2, -0.98), (74, 30, 0.15, -0.99)),
          'right-banana': ((69, 32, 0, -1),) * 2, 'right-paddle': ((66, 29, 0, -1),) * 2}
# What Carter holds in some pictures is not part of the hand: how tall and wide those are, and around which spot the
# hand grows there, so that the thing keeps its size and its place
HELD = {'banana': (116, 168, 16, (52, 58)), 'paddle': (156, 200, 4, (52, 58))}


# A finger that people look at, such as the one he points with, stays as slim as it was drawn and is a little longer:
# where it begins and ends on the glove in each picture of a right hand, how much longer and wider it gets, and how
# many pixels thicker on either side. It gets that way while the fingers close.
SLIM = {'point': {'root': (54, 50), 'tips': [(46, 15), (48, 14), (50, 13), (52, 13), (55, 12), (57, 12)], 'longer': 1.07, 'wider': 1.08, 'thicker': 0.3}}


def smooth(values, mask, wide):
    """Evens values out over what the mask covers, and only over that."""
    return nd.gaussian_filter(values * mask, wide) / np.maximum(nd.gaussian_filter(mask.astype(float), wide), 1e-3)


def thing_in(frame):
    """What the hand holds: everything that is neither glove nor, near the wrist, bracelet."""
    rgb = frame[..., :3].astype(int)
    solid = frame[..., 3] > 127
    glove = (rgb.max(-1) - rgb.min(-1) < 26) & (rgb.max(-1) < 150)
    glove[82:] = True
    thing = solid & ~nd.binary_opening(glove & solid, iterations=1)
    label, count = nd.label(thing, np.ones((3, 3)))
    sizes = nd.sum(thing, label, range(1, count + 1))
    return np.isin(label, [n + 1 for n, size in enumerate(sizes) if size > 40])


def leather(frame, thing):
    """How light the glove is, without its bracelet, and where it is."""
    rgb, solid = frame[..., :3].astype(float), (frame[..., 3] > 127) & ~thing
    light = rgb @ [0.3, 0.59, 0.11]
    gold = solid & (rgb[..., 0] - rgb[..., 2] > 24)
    gold = nd.binary_dilation(gold, iterations=1) & solid
    if gold.any():
        near = nd.distance_transform_edt(gold | ~solid, return_distances=False, return_indices=True)
        light = np.where(gold, light[tuple(near)], light)
    near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return light[tuple(near)], solid


def along_finger(xs, ys, around, slim):
    """For a finger that stays slim: where each place of the finished hand is without that, and how much it is part of the finger."""
    root, tip = (around + (np.array(slim[end]) - around) * [WIDER, LONGER] for end in ('root', 'tip'))
    way = (tip - root) / np.hypot(*(tip - root))
    along, across = (xs - root[0]) * way[0] + (ys - root[1]) * way[1], (ys - root[1]) * way[0] - (xs - root[0]) * way[1]
    share = np.clip((along + 2) / 8, 0, 1) ** 2 * (3 - 2 * np.clip((along + 2) / 8, 0, 1))
    near = np.clip((11 - np.abs(across)) / 3, 0, 1) * share * slim['share']
    along = along / (1 + (slim['longer'] - 1) * share * slim['share'])
    across = across * (1 + (1 / slim['wider'] - 1) * near)
    return root[0] + along * way[0] - across * way[1], root[1] + along * way[1] + across * way[0], near


def larger(light, solid, around, slim=None):
    """The hand in fine pixels, longer and wider from the wrist, with thicker fingers."""
    ys, xs = (np.mgrid[0:TALL * FINE, 0:WIDE * FINE] + 0.5) / FINE
    thick = THICKER
    if slim:
        xs, ys, near = along_finger(xs, ys, around, slim)
        thick = THICKER + (slim['thicker'] - THICKER) * near
    wider = WRIST_WIDER + (WIDER - WRIST_WIDER) * np.clip((WRIST[1] - ys) / 26, 0, 1)
    sx, sy = (xs - around[0]) / wider + around[0], (ys - around[1]) / LONGER + around[1]
    soft = nd.gaussian_filter(solid.astype(float), 0.55)
    there = nd.map_coordinates(soft, [sy - 0.5, sx - 0.5], order=1) > 0.46
    outside, near = nd.distance_transform_edt(~there, return_indices=True)
    inside = nd.distance_transform_edt(there)
    high = nd.gaussian_filter(inside - outside, 1.2)
    gy, gx = np.gradient(high)
    steep = np.maximum(np.hypot(gx, gy), 1e-3)
    fades = np.clip(1 - np.maximum(high, 0) / (4.5 * FINE), 0, 1) * thick * FINE  # how far it is pushed outward here
    fromx, fromy = sx + gx / steep * fades / FINE / wider, sy + gy / steep * fades / FINE / LONGER
    tone = nd.map_coordinates(light, [fromy - 0.5, fromx - 0.5], order=1, mode='nearest')
    grown = outside <= thick * FINE
    # Two fingers that touch now have a line between them: where the ways out of both meet
    ridge = grown & ~there & (nd.laplace(nd.gaussian_filter(outside, 0.8)) < -0.35)
    return tone, grown, ridge


def tips(mask, many, side):
    """The ends of the fingers: (y, x, dy, dx, how wide), furthest from the wrist first. In fine pixels."""
    if not many:
        return []
    inside = nd.distance_transform_edt(mask)
    rows, columns = np.mgrid[0:mask.shape[0], 0:mask.shape[1]]
    away = np.hypot(rows - WRIST[1] * FINE, columns - WRIST[0] * FINE)
    reach = 9 * FINE
    ry, rx = np.mgrid[-reach:reach + 1, -reach:reach + 1]
    ring = (np.hypot(ry, rx) <= reach) & (np.hypot(ry, rx) >= reach - FINE)
    # Around a fingertip, less than a third of a circle is hand
    share = nd.convolve(mask.astype(float), ring / ring.sum(), mode='constant')
    ends = mask & (inside > 0.8 * FINE) & (share < 0.3) & (rows < 80 * FINE)
    label, count = nd.label(nd.binary_dilation(ends, iterations=FINE))
    found = []
    for n in range(1, count + 1):
        part = (label == n) & ends
        y, x = np.unravel_index(np.argmax(np.where(part, away, 0)), part.shape)
        hit = ring & mask[np.clip(y + ry, 0, mask.shape[0] - 1), np.clip(x + rx, 0, mask.shape[1] - 1)]
        if not hit.any():
            continue
        back = np.array([ry[hit].mean(), rx[hit].mean()])
        if np.hypot(*back) < reach * 0.6:
            continue
        dy, dx = -back / np.hypot(*back)
        cy, cx = int(y - dy * 5 * FINE), int(x - dx * 5 * FINE)
        near = inside[max(0, cy - 2 * FINE):cy + 2 * FINE, max(0, cx - 2 * FINE):cx + 2 * FINE]
        found.append((away[y, x], y, x, dy, dx, near.max() if near.size else 0))
    found = [f for f in found if f[5] > 2.4 * FINE]
    if many == 'thumb':
        return [f[1:] for f in sorted(found, key=lambda f: f[2] if side == 'right' else -f[2])[:1]]
    return [f[1:] for f in sorted(found, reverse=True)[:many]]


def spot(mask, placed):
    """The fingertip nearest to a place that was given, as tips() says it."""
    x, y, dx, dy = placed
    x, y = x * FINE, y * FINE
    _, (rows, columns) = nd.distance_transform_edt(~mask, return_indices=True)
    y, x = float(rows[int(y), int(x)]), float(columns[int(y), int(x)])
    while mask[int(y + dy), int(x + dx)]:
        x, y = x + dx, y + dy
    inside = nd.distance_transform_edt(mask)
    return y - dy * FINE, x - dx * FINE, dy, dx, inside[int(y - dy * 5 * FINE), int(x - dx * 5 * FINE)]


def skin(tone, mask, ridge, many, side, placed):
    """Colours for the hand: numbers into SKIN and NAIL, in fine pixels, before they are put together."""
    rows = np.arange(mask.shape[0])[:, None] / FINE
    base = smooth(tone, mask, 6 * FINE)
    detail = tone - base
    calm = np.clip((76 - rows) / 8, 0.12, 1)  # the glove's folds at the wrist go
    lines = np.minimum(detail, 0) / 17 * calm
    shine = np.maximum(detail, 0) / 34 * calm
    inside = nd.distance_transform_edt(mask)
    round_ = 1 - np.clip(inside / (3.6 * FINE), 0, 1)
    high = nd.gaussian_filter(np.minimum(inside, 9 * FINE), 1.4 * FINE)
    gy, gx = np.gradient(high)
    lit = -(gx * 0.55 + gy * 0.6)  # the light comes from the left above, as in all pictures
    value = 0.68 + 0.3 * np.tanh(lines * 1.1) + 0.2 * np.tanh(shine) - 0.17 * round_ ** 1.6 - 0.1 * np.clip(lit * -1, -1, 1)
    value += (base - np.median(tone[mask])) / 420
    value = nd.gaussian_filter(value, 0.35 * FINE)
    value[ridge] = 0.12
    edge = mask & (inside <= 0.75 * FINE)
    value[edge] = np.minimum(value[edge], 0.3)
    nails = np.full(mask.shape, -1.0)
    ys, xs = np.mgrid[0:mask.shape[0], 0:mask.shape[1]]
    for y, x, dy, dx, wide in tips(mask, many, side) + ([spot(mask, placed)] if placed else []):
        half = min(wide * 0.66, 3.4 * FINE)
        cy, cx = y - dy * half * 1.35, x - dx * half * 1.35
        along = (ys - cy) * dy + (xs - cx) * dx
        across = -(ys - cy) * dx + (xs - cx) * dy
        far = np.maximum(np.abs(across) / half, 0) ** 2.6 + np.abs(along / (half * 1.25)) ** 2.6
        on = far < 1
        nails[on] = 0.62 - 0.22 * (across[on] / half) + 0.3 * (along[on] > half * 0.72)
        rim = (far >= 1) & (far < 1.75) & (along < half * 0.8) & mask
        value[rim] -= 0.13
    return np.clip(value, 0, 1), nails


def paint(values, palette):
    colours = np.array(palette)
    return colours[np.clip((values * len(palette)).astype(int), 0, len(palette) - 1)]


CUFF_TOP, CUFF_HALF = 89.5, 20.0
JACKET_TOP, JACKET_HALF, JACKET_END = 98.5, 23.5, 143


def bow_of(xs):
    """The edges of both cuffs bow, because an arm is round."""
    return 2.6 * (1 - ((xs - WRIST[0]) / 24) ** 2)


def cuffs(mask):
    """The shirt cuff and the end of the jacket sleeve, in fine pixels: colours, and where they are."""
    ys, xs = (np.mgrid[0:TALL * FINE, 0:WIDE * FINE] + 0.5) / FINE
    aside = (xs - WRIST[0])
    colours, there = np.zeros((*xs.shape, 3)), np.zeros(xs.shape, bool)
    bow = bow_of(xs)
    # The shirt
    u = aside / CUFF_HALF
    shirt = (np.abs(u) < 1) & (ys > CUFF_TOP - bow * 0.8) & (ys < JACKET_TOP + 3)
    value = 0.93 - 0.55 * np.abs(u - -0.25) ** 2.2
    value[(ys < CUFF_TOP - bow * 0.8 + 1.1)] -= 0.16  # its hem
    value[ys > JACKET_TOP - bow - 1.4] -= 0.3  # the jacket's shadow on it
    colours[shirt] = paint(np.clip(value, 0, 0.999), SHIRT)[shirt]
    there |= shirt
    # The jacket
    half = JACKET_HALF + np.clip((ys - JACKET_TOP) / 45, 0, 1) * 1.5
    u = aside / half
    jacket = (np.abs(u) < 1) & (ys > JACKET_TOP - bow) & (ys < JACKET_END)
    value = 0.62 - 0.5 * np.abs(u + 0.3) ** 1.7
    value += 0.05 * np.sin(ys * 0.3 + aside * 0.22 + 1.0) * np.clip((ys - 108) / 10, 0, 1)
    hem = ys < JACKET_TOP - bow + 1.2
    value[hem] += 0.2
    value[(ys > JACKET_TOP - bow + 3.4) & (ys < JACKET_TOP - bow + 4.4)] -= 0.18
    value[np.abs(u) > 0.93] -= 0.15
    colours[jacket] = paint(np.clip(value, 0, 0.999), JACKET)[jacket]
    there |= jacket
    return colours, there


KINDS = [np.array(paints) for paints in (SKIN + NAIL, SHIRT, JACKET)]
ALL = np.concatenate(KINDS)


def frame_of(frame, many, side, placed=None, around=WRIST, held=False, slim=None):
    """One picture of a hand as numbers into ALL, 0 where nothing is, and where the thing lies that it holds."""
    thing = thing_in(frame) if held else np.zeros(frame.shape[:2], bool)
    light, solid = leather(frame, thing)
    solid[SKIN_ENDS:] = False
    tone, mask, ridge = larger(light, solid, around, slim)
    ys, xs = (np.mgrid[0:TALL * FINE, 0:WIDE * FINE] + 0.5) / FINE
    mask &= np.abs(xs - WRIST[0]) < CUFF_HALF - 0.6 + np.clip(CUFF_TOP - 1 - ys, 0, None) * 1.6  # it goes into the cuff
    value, nails = skin(tone, mask, ridge, many, side, placed)
    colours = np.where((nails >= 0)[..., None], paint(np.clip(nails, 0, 0.999), NAIL), paint(np.clip(value, 0, 0.999), SKIN)).astype(float)
    cloth, covered = cuffs(mask)
    colours[covered] = cloth[covered]
    kind = np.where(~covered, 0, np.where(ys > JACKET_TOP - bow_of(xs), 2, 1))
    return coarse(colours, mask | covered, kind), thing


def coarse(colours, there, kind):
    """One colour of the list for each pixel of the game: skin, shirt and jacket never mix."""
    tall, wide = there.shape[0] // FINE, there.shape[1] // FINE
    blocks = lambda values: values.reshape(tall, FINE, wide, FINE, -1).sum(axis=(1, 3))
    share = blocks(there)[..., 0]
    parts = np.stack([blocks(there & (kind == k))[..., 0] for k in range(3)], -1)
    most, numbers, first = parts.argmax(-1), np.zeros((tall, wide), int), 1
    for k, paints in enumerate(KINDS):
        mean = blocks(colours * (there & (kind == k))[..., None]) / np.maximum(parts[..., k:k + 1], 1)
        nearest = ((mean[..., None, :] - paints) ** 2 * [0.3, 0.59, 0.11]).sum(-1).argmin(-1)
        numbers[most == k] = nearest[most == k] + first
        first += len(paints)
    return np.where(share * 2 >= FINE * FINE, numbers, 0)


def save(numbers, path, more=()):
    picture = Image.fromarray(numbers.astype(np.uint8), 'P')
    picture.putpalette([0, 0, 0, *ALL.flatten().tolist(), *[tone for paint in more for tone in paint]])
    path.parent.mkdir(parents=True, exist_ok=True)
    picture.save(path, optimize=True, transparency=0)


def between(placed, n, count):
    return placed and tuple(a + (b - a) * n / max(1, count - 1) for a, b in zip(*placed))


def slim_in(look, side, n, count):
    """What SLIM says of one picture of a look, for a right or a left hand."""
    if look not in SLIM:
        return None
    finger = SLIM[look]
    seen = (lambda spot: spot) if side == 'right' else (lambda spot: (WIDE - spot[0], spot[1]))
    return {**finger, 'root': seen(finger['root']), 'tip': seen(finger['tips'][n]), 'share': n / (count - 1)}


def hand(name):
    side, look = name.split('-')
    strip = np.array(Image.open(GLOVES / f'carter-{name}.png').convert('RGBA'))
    count = len(NAILS[look])
    frames = [frame_of(strip[:, n * WIDE:(n + 1) * WIDE], many, side, between(PLACED.get(name), n, count), slim=slim_in(look, side, n, count))[0]
              for n, many in enumerate(NAILS[look])]
    save(np.concatenate(frames, axis=1), OUT / f'carter-{name}.png')


def holding(name):
    """A strip in which the hand holds something: that stays as it is, pixel by pixel."""
    side, look = name.split('-')
    wide, tall, count, around = HELD[look]
    strip = np.array(Image.open(GLOVED / f'carter-{name}.png').convert('RGBA'))
    aside, above = (wide - WIDE) // 2, tall - TALL
    done, paints = [], []
    for n in range(count):
        frame = strip[:, n * wide:(n + 1) * wide]
        lower, thing = frame_of(frame[above:, aside:aside + WIDE], 0, side, between(PLACED[name], n, count), around, held=True)
        picture = np.zeros((tall, wide), int)
        picture[above:, aside:aside + WIDE] = lower
        lies = np.ones((tall, wide), bool) & (frame[..., 3] > 127)
        lies[above:, aside:aside + WIDE] = thing
        for y, x in zip(*np.nonzero(lies)):
            colour = tuple(int(tone) for tone in frame[y, x, :3])
            if colour not in paints:
                paints.append(colour)
            picture[y, x] = len(ALL) + 1 + paints.index(colour)
        done.append(picture)
    assert len(ALL) + len(paints) < 256
    save(np.concatenate(done, axis=1), OUT / f'carter-{name}.png', paints)


def sleeve(side):
    """The arm of a dinner jacket, from the knitted sleeve: its folds stay, and it is as wide as a man's."""
    knit = np.array(Image.open(GLOVES / f'carter-arm-{side}.png').convert('RGBA')).astype(float)
    tall, wide = knit.shape[:2]
    light, solid = knit[..., :3] @ [0.3, 0.59, 0.11], knit[..., 3] > 127
    numbers = np.zeros((tall, wide), int)
    first = len(ALL) - len(JACKET) + 1
    middle = float(light[solid].mean())
    light = smooth(light, solid, 1.2)
    for y in range(tall):
        columns = np.nonzero(solid[y])[0]
        half = np.interp(y, [0, 60, 125, 180, 262], [JACKET_HALF, JACKET_HALF + 1.5, 28.5, 29.5, 31])
        for x in range(wide):
            u = (x + 0.5 - wide / 2) / half
            if abs(u) >= 1:
                continue
            fold = light[y, int(np.clip(columns[0] + (u + 1) / 2 * (len(columns) - 1), columns[0] + 1, columns[-1] - 1))]
            value = 0.62 - 0.5 * abs(u + 0.3) ** 1.7 + np.clip((fold - middle) / 60, -0.2, 0.25) - 0.15 * (abs(u) > 0.93)
            numbers[y, x] = first + int(np.clip(value, 0, 0.999) * len(JACKET))
    save(numbers, OUT / f'carter-arm-{side}.png')


if __name__ == '__main__':
    looks = ['open', 'grip', 'steer', 'spread', 'press', 'cup', 'point', 'pinch', 'take', 'hold', 'drop']
    names = [f'{side}-{look}' for side in ('left', 'right') for look in looks] + ['right-drum', 'right-banana', 'right-paddle', 'arm-left', 'arm-right']
    for name in sys.argv[1:] or names:
        first, second = name.split('-')
        sleeve(second) if first == 'arm' else holding(name) if second in HELD else hand(name)
        print(name)
