"""Gives the dealer of Lot 13 one face, as one_face.py did for the purple suit man.

As he began to talk he turned into another man: narrower, half-turned, both arms up at once. Now every picture of him
from the front has the head of the standing picture, pixel by pixel, with two mouths drawn on that same head, and he
talks with his arms down.

    python3 workshop/archive/people/dealer_face.py <game folder> <folder with the pictures as they were> <out>

The pictures as they were are the ones in Lot 13 before this change (commit 8c655b3).
"""
import sys

import numpy as np

GAME, ART, OUT = sys.argv[1:4]
sys.path.insert(0, f'{GAME}/workshop/tools')
import pixels as px  # noqa: E402

load = lambda name: px.load(f'{ART}/{name}.png').astype(int)
save = lambda picture, name: px.save(picture.astype(np.uint8), f'{OUT}/{name}.png')
strip = lambda *pictures: np.concatenate(pictures, 1)
solid = lambda p: p[..., 3] > 127
colour = lambda text: [int(text[i:i + 2], 16) for i in (0, 2, 4)] + [255]
rows, columns = lambda p: np.indices(p.shape[:2])[0], lambda p: np.indices(p.shape[:2])[1]
skin = lambda p: solid(p) & (p[..., 0] > p[..., 1] + 14) & (p[..., 1] > p[..., 2] + 6)  # his collar is lighter, his shoulders are greyer

DARK, INSIDE, LIP, NECK = map(colour, ('4a2c26', '2f1a18', '8e5a48', '6b4739'))
CHIN = 20  # above this row there is nothing but his head

stand, blink = load('dealer'), load('dealer-blink')


def headless(pose, last, collar):
    """A pose without its own head: everything above the row `collar`, and skin down to the row `last`."""
    out, r = pose.copy(), rows(pose)
    out[(r < collar) | (skin(pose) & (r <= last))] = 0
    return out


def head_of(picture):
    return np.where(((rows(picture) <= CHIN) | (skin(picture) & (rows(picture) <= 25)))[..., None], picture, 0)


def speaking(picture, how, dx=0, dy=0):
    """The same picture with the mouth under his moustache half or wide open. Nothing else moves."""
    out = picture.copy()
    marks = {'half': {19: {33: DARK, 34: DARK, 35: DARK, 36: DARK}},
             'wide': {19: {33: DARK, 34: INSIDE, 35: INSIDE, 36: DARK}, 20: {33: LIP, 34: DARK, 35: DARK, 36: LIP}}}[how]
    for y, row in marks.items():
        for x, c in row.items():
            out[y + dy, x + dx] = c
    return out


def on(body, dx, dy, picture=stand):
    """That body with the standing head. What shows between the head and the collar is his neck in the shadow."""
    moved = px.shifted(head_of(picture), dx, dy)
    tie = solid(body) & (body[..., 2] > body[..., 0] + 25)
    out = np.where((solid(moved) & ~tie)[..., None], moved, body)
    for r in range(CHIN + dy, 27 + dy):
        for c in range(31 + dx, 39 + dx):
            if not solid(out[r])[c]:
                out[r, c] = NECK
    return out


save(strip(stand, speaking(stand, 'half'), speaking(stand, 'wide')), 'dealer-talk')

explains = on(headless(load('dealer-explain'), 26, 21), 1, 0)
save(explains, 'dealer-explain')
save(strip(explains, speaking(explains, 'half', 1), speaking(explains, 'wide', 1)), 'dealer-explain-talk')

bows, shut = (on(headless(load('dealer-bow'), 29, 22), 0, 4, who) for who in (stand, blink))
save(bows, 'dealer-bow')
save(strip(bows, speaking(bows, 'half', 0, 4), speaking(bows, 'wide', 0, 4), shut), 'dealer-bow-talk')

save(on(headless(load('dealer-startled'), 25, 21), 0, 0), 'dealer-startled')
save(on(headless(load('dealer-glove'), 28, 21), 0, 3, blink), 'dealer-glove')  # he looks down at it

loupe = load('dealer-loupe')
held = columns(loupe) < 24
save(np.where((held & solid(loupe))[..., None], loupe, on(headless(loupe, 26, 20), -2, 1)), 'dealer-loupe')

# He looks through the loupe: it goes up to his eye, and his head down to it a little. The hand reaches a bit further than on the sheet.
looks = load('dealer-raise')
r, c = rows(looks), columns(looks)
hand = solid(looks) & (c <= 21) & (r >= 19) & ((r <= 28) | ((r <= 35) & (looks[..., :3].max(-1) > 105)))
rim = np.zeros_like(looks)
half = looks[13:19, 20:24]
rim[13:19, 20:24], rim[13:19, 23:27] = half, half[:, ::-1]  # on the sheet its right half ran into the shadow of his eye
rim[14:18, 22:25] = colour('f3ebe0')  # and there was no eye behind it
rim[15:17, 23] = colour('5c5049')
body = headless(looks, 27, 13)
body[(r < 29) & (c < 27) & ((r < 26) | (c <= 21))] = 0
body[hand & (r <= 31)] = 0
glass = px.shifted(np.where(hand[..., None], looks, rim), 3, -3)
through = on(body, -4, 2)
save(np.where(solid(glass)[..., None], glass, through), 'dealer-raise')
