"""Gives the buyer, the museum guard and the Baron of Lot 13 one face, as one_face.py did for the purple suit man.

As they began to talk each turned into another drawing: the buyer got another hairline and one arm up, the Baron one arm
out, and the guard's head hopped up by a pixel. Now they speak with the picture in which they stand, and only the mouth
opens on it. The guard's other pictures from the front get the head of the standing one too, pixel by pixel.

    python3 workshop/archive/people/speaking_faces.py <game folder> <folder with the pictures as they were> <out>

The pictures as they were are the ones in Lot 13 before this change (commit d158b56).
"""
import sys

import numpy as np

GAME, ART, OUT = sys.argv[1:4]
sys.path.insert(0, f'{GAME}/workshop/tools')
import pixels as px  # noqa: E402

load = lambda name: px.load(f'{ART}/{name}.png').astype(int)
save = lambda picture, name: px.save(picture.astype(np.uint8), f'{OUT}/{name}.png')
strip = lambda *pictures: np.concatenate(pictures, 1)
cut = lambda whole, frames: np.split(whole, frames, 1)
solid = lambda p: p[..., 3] > 127
colour = lambda text: [int(text[i:i + 2], 16) for i in (0, 2, 4)] + [255]
rows, columns = lambda p: np.indices(p.shape[:2])[0], lambda p: np.indices(p.shape[:2])[1]
skin = lambda p: solid(p) & (p[..., 0] > p[..., 1] + 14) & (p[..., 1] > p[..., 2] + 6)


def mouths(talk, frames, dx=0, dy=0):
    """What changes in a talk strip after its first picture, as a list of pictures with nothing else on them."""
    first, *others = cut(talk, frames)
    changed = [np.where((other != first).any(-1)[..., None], other, 0) for other in others]
    return [px.shifted(mouth, dx, dy) for mouth in changed]


def on(picture, layer):
    return np.where(solid(layer)[..., None], layer, picture)


# The buyer. His talk pictures were another drawing, so his mouths are set by hand.
DARK, INSIDE, LIP = map(colour, ('4a2c26', '2f1a18', '9c5f4a'))
stand = load('buyer')
half, wide = stand.copy(), stand.copy()
for picture, marks in (
    (half, {18: {50: DARK, 51: DARK, 52: DARK}}),
    (wide, {18: {49: LIP, 50: DARK, 51: DARK, 52: DARK, 53: LIP}, 19: {50: INSIDE, 51: INSIDE, 52: DARK}, 20: {50: LIP, 51: LIP, 52: LIP}}),
):
    for y, row in marks.items():
        for x, c in row.items():
            picture[y, x] = c
save(strip(stand, half, wide), 'buyer-talk')

# The Baron, half-turned.
stand = load('guest-man-42-quarter')
save(strip(stand, *(on(stand, mouth) for mouth in mouths(load('guest-man-42-quarter-speaking'), 3))), 'guest-man-42-quarter-speaking')

# The museum guard. The fourth picture of each strip is the one in which he blinks.
CHIN = 24  # above this row there is nothing but his head and his cap
NECK = colour('6f4a3b')
stand, blink = load('museum-guard'), load('museum-guard-blink')
half, wide, _ = mouths(load('museum-guard-talk'), 4, 0, 1)
speaking = [stand, on(stand, half), on(stand, wide), blink]
save(strip(*speaking), 'museum-guard-talk')


def head_of(picture):
    near = (columns(picture) >= 34) & (columns(picture) <= 45)
    return np.where(((rows(picture) <= CHIN) | (skin(picture) & near & (rows(picture) <= CHIN + 4)))[..., None], picture, 0)


def where_the_head_is(pose):
    """How far the head of a pose is from the standing one: the place where the two are most alike."""
    head = head_of(stand)[:CHIN + 1]
    held = solid(head)
    best = None
    for dy in range(8):
        for dx in range(-16, 6):
            there = np.roll(pose, (-dy, -dx), (0, 1))[:CHIN + 1, :stand.shape[1]]
            off = np.abs(there - head[:, :there.shape[1]])[..., :3].sum(-1)[held[:, :there.shape[1]]].mean()
            if best is None or off < best[0]:
                best = (off, dx, dy)
    return best[1:]


def with_head(pose, *heads):
    dx, dy = where_the_head_is(pose)
    print(dx, dy)
    r, c = rows(pose), columns(pose)
    body = pose.copy()
    body[(r < CHIN + dy - 1) | (skin(pose) & (r <= CHIN + dy + 5) & (c >= 33 + dx) & (c <= 46 + dx))] = 0
    done = []
    for head in heads:
        whole = np.zeros((*pose.shape[:2], 4), int)
        moved = np.zeros((pose.shape[0], stand.shape[1] + 40, 4), int)
        moved[dy:, 20 + dx:20 + dx + stand.shape[1]] = head_of(head)[:pose.shape[0] - dy]
        whole[:] = moved[:, 20:20 + pose.shape[1]]
        out = on(whole, body)
        for y in range(CHIN + dy, CHIN + dy + 7):
            line = solid(out[y])
            for x in range(35 + dx, 45 + dx):
                if not line[x] and line[:x].any() and line[x:].any():
                    out[y, x] = NECK
        done.append(out)
    return done


palm = with_head(load('museum-guard-palm'), *speaking)
save(palm[0], 'museum-guard-palm')
save(strip(*palm), 'museum-guard-palm-talk')
save(*with_head(load('museum-guard-startled'), stand), 'museum-guard-startled')
save(strip(*(with_head(step, stand)[0] for step in cut(load('museum-guard-walk'), 4))), 'museum-guard-walk')
