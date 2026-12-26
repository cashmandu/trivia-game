"""Gives the purple suit man of Lot 13 one face, and leaves still what he does not use.

Each of his poses came from another drawing, and at this size every drawing turned into another man: another
forehead, another jaw, other eyes. Here every picture of him from the front gets the head of the standing picture,
pixel by pixel, with three mouths drawn on that same head. Half-turned and from the side he is made anew from
Cashus's own sheets (C12 and M7), in the colours of that head, and he no longer looks up at the ceiling.

    python3 workshop/archive/people/one_face.py <game folder> <folder with the pictures as they were> <out>

The pictures as they were are the ones in scenarios/gala/art and in Lot 13 before this change (commit 0205c80).
"""
import sys

import numpy as np
from PIL import Image

GAME, ART, OUT = sys.argv[1:4]
sys.path.insert(0, f'{GAME}/workshop/tools')
import pixels as px  # noqa: E402

CHIN = 20  # the last row of his head as he stands
CELL = 4.17  # pixels of a sheet for one of his
load = lambda name: px.load(f'{ART}/{name}.png').astype(int)
save = lambda picture, name: px.save(picture.astype(np.uint8), f'{OUT}/{name}.png')
solid = lambda p: p[..., 3] > 127
colour = lambda text: [int(text[i:i + 2], 16) for i in (0, 2, 4)] + [255]
vivid = lambda p: p[..., :3].max(-1) - p[..., :3].min(-1)
skin = lambda p: solid(p) & (p[..., 0] > p[..., 1] + 12) & (p[..., 1] > p[..., 2] + 10)
hair = lambda p: solid(p) & (vivid(p) < 20)
rows, columns = lambda p: np.indices(p.shape[:2])[0], lambda p: np.indices(p.shape[:2])[1]

DARK, TEETH, LIP, SHADE, NECK = map(colour, ('5c3e33', 'a19894', '723f36', '9a634f', '96604f'))

stand, blink = load('admirer'), load('admirer-blink')
for picture in (stand, blink):  # beside his nose was one dark line, which came and went as he walked up to us
    picture[12:15, 39] = colour('ba836b')
    picture[0, 38] = 0  # and one hair stood up, which did the same
save(stand, 'admirer')
save(blink, 'admirer-blink')
WIDE = stand.shape[1]
head = np.where((rows(stand) <= CHIN)[..., None], stand, 0)


def speaking(face, how, dx=0, dy=0):
    """The same face with its mouth half or wide open. Nothing else moves, not even his chin."""
    out = face.copy()
    marks = {'half': {18: {37: DARK, 38: LIP, 39: LIP, 40: DARK}},
             'wide': {18: {37: DARK, 38: TEETH, 39: TEETH, 40: DARK}, 19: {37: SHADE, 38: LIP, 39: LIP, 40: SHADE}}}[how]
    for y, row in marks.items():
        for x, c in row.items():
            out[y + dy, x + dx] = c
    return out


def on(body, dx, dy, head=head):
    """A body without a head, with this one put on it."""
    moved = px.shifted(head, dx, dy)
    return np.where(solid(moved)[..., None], moved, body)


def strip(*pictures):
    return np.concatenate(pictures, 1)


# He talks as he stands: only his mouth moves. The last picture is a blink.
save(strip(stand, speaking(stand, 'half'), speaking(stand, 'wide'), blink), 'admirer-talk')


def beheaded(pose, last, collar):
    """A pose without its own head: what is hair or skin down to row `last`. Skin below the row `collar` is his neck
    in the shadow of his chin; whatever of the head was in front of his jacket becomes the jacket beside it."""
    y, x = rows(pose), columns(pose)
    gone = (y <= last) & (skin(pose) | (hair(pose) & (y < collar)))
    out = pose.copy()
    out[gone] = 0
    for r in range(collar, last + 1):
        for c in np.nonzero(gone[r])[0]:
            here = solid(out[r])
            if here[:c].any() and here[c + 1:].any():
                out[r, c] = NECK
    return out


# The dismissive hand: only his right arm. Everything else is as he stands.
scoff = load('admirer-scoff')
arm = columns(stand) < 24
palm = np.where(arm[..., None], scoff, stand)
save(palm, 'admirer-scoff')
save(strip(palm, speaking(palm, 'half'), speaking(palm, 'wide')), 'admirer-scoff-talk')

# Hand on his chin. The hand stays in front of the face.
curious = beheaded(load('admirer-curious'), 23, 25)
curious[[40, 44], 58] = 0  # two threads on his sleeve
thinks = on(curious, -2, 3)
save(thinks, 'admirer-curious')
save(strip(thinks, speaking(thinks, 'half', -2, 3), speaking(thinks, 'wide', -2, 3)), 'admirer-curious-talk')

# He bows slightly, as the script says: no deeper than half way down on the sheet, and a little of that on the way there.
bow = beheaded(load('admirer-bow-half'), 33, 27)
UP, BELT, THIGHS = 7, 62, 100
r = np.arange(len(bow))
higher = np.where(r < BELT - UP, r + UP, np.where(r < THIGHS, BELT + (r - BELT + UP) * (THIGHS - BELT) / (THIGHS - BELT + UP), r)).round().astype(int)
save(on(bow, 0, 10), 'admirer-bow')
save(on(bow[higher], 0, 10 - UP), 'admirer-bow-half')


# He walks up to us. Each step had a head of its own, cut off at the top, and he stood tallest with his legs apart.
# Now the head, the collar and the bow tie are those of the standing picture, his body is lowest when a foot lands
# and as high as when he stands when his legs pass, and he sways half as far to the side.
neck = np.where(((rows(stand) <= CHIN) | ((rows(stand) < 30) & (columns(stand) > 31) & (columns(stand) < 44)))[..., None], stand, 0)
WAS = [(2, -2), (1, -1), (0, 0), (-1, -1), (-2, -2), (-1, -1), (0, 0), (1, -1)]  # where the bow tie is, seen from where he stands
IS = [(1, 2), (1, 1), (0, 0), (-1, 1), (-1, 2), (-1, 1), (0, 0), (1, 1)]
HANDS, KNEES = 90, 128  # the row below his hands, and the one from which on his legs stay as they are
walk, steps = load('admirer-walk'), []
for i, ((wasx, wasy), (x, y)) in enumerate(zip(WAS, IS)):
    body = beheaded(walk[:, i * WIDE:(i + 1) * WIDE], 24 + wasy, 22 + wasy)
    down = y - wasy
    r = np.arange(len(body))
    rests = HANDS + (r - HANDS - down) * (KNEES - HANDS) / (KNEES - HANDS - down)
    source = np.where(r < HANDS + down, r - down, np.where(r < KNEES, rests.round().astype(int), r))
    moved = np.where((source >= 0)[:, None, None], body[np.clip(source, 0, None)], 0)
    moved[:HANDS + down] = px.shifted(moved[:HANDS + down], x - wasx, 0)
    steps.append(on(moved, x, y, neck))
steps = strip(*steps)
for y, x in np.argwhere(solid(steps) & (vivid(steps) < 40) & (steps[..., 0] > 200)):
    if y > 70:  # a white speck on the back of his hand
        steps[y, x] = steps[y, x - 1] if skin(steps[y, x - 1]) else steps[y, x + 1]
save(steps, 'admirer-walk')


# Half-turned and from the side he comes from the sheets, in the colours of his standing head.
own = np.unique(head[solid(head)][:, :3], axis=0)
LIGHT = 1.1
GREYS, SKINS = own[np.ptp(own, 1) < 20], own[np.ptp(own, 1) >= 20]


def drawn(sheet, left, top, wide, tall, nape):
    """A head from one of Cashus's sheets, each pixel in the nearest colour of his own hair or skin. From the row `nape`
    on there is only his neck. Light is how much brighter his face is on the standing picture than on that sheet."""
    large = np.asarray(Image.open(f'{GAME}/workshop/pictures/{sheet}.webp').convert('RGB')).astype(float)
    out = np.zeros((tall, wide, 4), int)
    for r in range(tall):
        for c in range(wide):
            x, y = left + c * CELL, top + r * CELL
            part = large[int(y + 0.6):int(y + CELL - 0.2), int(x + 0.6):int(x + CELL - 0.2)].reshape(-1, 3)
            here = part[part.min(1) <= 222]  # the paper is lighter than that
            if len(here) * 2 < len(part):
                continue
            middle = np.median(here, 0)
            fleshy = middle[0] - middle[2] > 24 and middle[0] > 50
            if not fleshy and (r >= nape or middle.sum() < 200):
                continue
            shades, middle = (SKINS, middle * LIGHT) if fleshy else (GREYS, middle)
            out[r, c] = [*shades[np.abs(shades - middle).sum(1).argmin()], 255]
    return out


# From the side, looking ahead. On the sheet he walks from, he looked up.
profile = drawn('C12-Flirty-guest-walking-and-scoffing', 962, 70, 24, 26, 18)


def ahead(body, dx, dy):
    """Somebody from the side with this profile, dx and dy from where it is on the side view."""
    out = body.copy()
    y, x = rows(body), columns(body)
    out[(skin(body) | (hair(body) & (y < 18 + dy))) & (y < 24 + dy)] = 0
    face = np.zeros_like(out)
    face[1 + dy:27 + dy, 27 + dx:51 + dx] = profile[:min(26, len(out) - dy - 1)]
    return np.where(solid(out)[..., None] & (y >= 18 + dy)[..., None], out, np.where(solid(face)[..., None], face, out))


save(ahead(load('admirer-side'), 0, 0), 'admirer-side')
HEADS = [(0, 5), (0, 3), (0, 0), (0, 1), (0, 5), (0, 3), (0, 0), (0, 1)]  # where his head is in each step
cross = load('admirer-cross')
BROAD = cross.shape[1] // 8
save(strip(*(ahead(cross[:, i * BROAD:(i + 1) * BROAD], 8 + x, y) for i, (x, y) in enumerate(HEADS))), 'admirer-cross')

# Half-turned he had black bars for eyes. Now they are as large and as dark as from the front.
quarter, left = load('admirer-quarter'), load('admirer-quarter-left')
EYES = {12: {36: 'ba836b', 37: '9a634f', 38: '5c3e33', 39: 'ba836b', 42: 'ba836b', 43: '9a634f', 44: '5c3e33'}, 13: {42: 'dba185', 43: 'c28872'}}
for y, row in EYES.items():
    for x, c in row.items():
        quarter[y, x] = left[y, WIDE - 1 - x] = colour(c)
save(quarter, 'admirer-quarter')
save(left, 'admirer-quarter-left')
