"""Carter's right hand with the car key between thumb and finger, for the moment he pulls it out of the lock.

The hand is the last picture of carter-right-pinch.png, the keys are Cashus's (keys-in-hand.png, from keys.py). They are
taken apart into key, ring and fob, so that the fingers hold the head of the key, the blade points away from him and the
fob hangs from the ring. The thumb lies on top.

  python3 key_from_the_lock.py <game folder> <out.png>

The pictures, from the left: 0 to 2 the key turns in the lock, 3 and 4 it comes out, 5 to 7 it is out and the fob swings.
"""
import sys

import numpy as np
from PIL import Image

game, out = sys.argv[1:3]
WIDE, TALL, ABOVE = 116, 144, 20  # a hand’s picture, and how much taller it is here, for the blade
SMALL = 0.56  # of the size the keys are painted in: a quarter larger than real ones, or nobody sees them
HEAD = (52.0, 21.0)  # where the middle of the key's head is in the picture of the hand
LEANS = -9  # degrees, clockwise
RING, ROUND = (40.4, 31.0), 5.8  # its middle, and how large it is
TURNED = [0.5, 0.78, 1, 1, 1, 1, 1, 1]  # how much of the width of its head shows
BLADE = [0, 0, 0, 0.36, 0.72, 1, 1, 1]  # how much of the blade is out of the lock
SWINGS = [30, 30, 30, 27, 24, 12, 27, 20]  # degrees that the fob hangs to the left of straight down the picture
THUMB = (43, 22, 62)  # its first column, its highest row and the lowest that something can be behind

hands = f'{game}/scenarios/lot-13/art/hands'
hand = np.array(Image.open(f'{hands}/carter-right-pinch.png').convert('RGBA'))[:, -WIDE:]
keys = np.array(Image.open(f'{game}/scenarios/lot-13/art/keys-in-hand.png').convert('RGBA')).astype(float)
rows, columns = np.mgrid[:keys.shape[0], :keys.shape[1]]
red, green, blue, solid = (keys[..., i] for i in range(4))
gold = (red - blue > 45) & (solid > 0)
fob = (solid > 0) & (columns < 66) & ~(gold & (rows < 21)) & ~((columns > 62) & (rows > 27) & (rows < 35))
key = (solid > 0) & (columns > 67) & ~gold
AXIS = np.degrees(np.arctan2(31, 56))  # how far the key leans in that picture

# The hole of its head, which shows the ring there, is filled in with the head's own grey.
filled = keys.copy()
hole = (columns > 69) & (columns < 104) & (rows > 17) & (rows < 46) & (solid > 0) & (gold | (red > 120))
filled[hole, :3] = [97, 97, 95]
key |= hole


def laid(canvas, picture, mask, pivot, to, turn, scale, wide=1.0, keep=None):
    """Lay a part of a picture on the canvas: its spot `pivot` comes to `to`, turned clockwise, each pixel the mean of 25."""
    angle, fine = np.radians(turn), 5
    tall, across = canvas.shape[:2]
    y, x = np.mgrid[:tall * fine, :across * fine]
    dx, dy = (x + 0.5) / fine - to[0], (y + 0.5) / fine - to[1]
    u = (dx * np.cos(angle) + dy * np.sin(angle)) / (scale * wide)
    v = (-dx * np.sin(angle) + dy * np.cos(angle)) / scale
    if keep is not None:
        inside = keep(u, v)
    else:
        inside = np.ones_like(u, bool)
    # u and v are measured in the painting, from the pivot, along the axes it is turned to first
    px, py = pivot[2](u, v)
    column, row = np.floor(px).astype(int), np.floor(py).astype(int)
    ok = inside & (column >= 0) & (row >= 0) & (column < mask.shape[1]) & (row < mask.shape[0])
    ok[ok] = mask[row[ok], column[ok]]
    paint = np.zeros((*u.shape, 3))
    paint[ok] = picture[row[ok], column[ok], :3]
    share = ok.reshape(tall, fine, across, fine).sum((1, 3))
    total = paint.reshape(tall, fine, across, fine, 3).sum((1, 3))
    lay = share * 2 >= fine * fine
    canvas[lay, :3] = total[lay] / share[lay][:, None]
    canvas[lay, 3] = 255


def about(x, y, turn):
    """Coordinates in the painting for some along axes that are turned clockwise by `turn` there."""
    a = np.radians(turn)
    return (x, y, lambda u, v: (x + u * np.cos(a) - v * np.sin(a), y + u * np.sin(a) + v * np.cos(a)))


def ring(canvas, middle, radius):
    """The ring, seen a little from the side: two pixels wide, light at the upper left."""
    y, x = np.mgrid[:canvas.shape[0] * 5, :canvas.shape[1] * 5]
    dx, dy = (x + 0.5) / 5 - middle[0], ((y + 0.5) / 5 - middle[1]) / 1.12
    far = np.hypot(dx, dy)
    on = (np.abs(far - radius) < 1.25).reshape(canvas.shape[0], 5, canvas.shape[1], 5).sum((1, 3)) >= 11
    row, column = np.nonzero(on)
    light = -((column - middle[0]) + (row - middle[1])) / (radius * 1.4)
    for r, c, bright in zip(row, column, light):
        canvas[r, c] = (*((255, 242, 193) if bright > 0.45 else (219, 184, 124) if bright > -0.4 else (150, 112, 62)), 255)


frames = []
for turned, blade, swing in zip(TURNED, BLADE, SWINGS):
    canvas = np.zeros((TALL + ABOVE, WIDE, 4))
    canvas[ABOVE:] = hand
    down = np.radians(swing)
    middle = (RING[0], RING[1] + ABOVE)
    hangs = (middle[0] - np.sin(down) * ROUND, middle[1] + np.cos(down) * ROUND)
    # The strap of the fob is at (61, 24) in the painting, and the fob hangs 37 degrees aside there.
    laid(canvas, keys, fob, about(60, 25, 0), hangs, swing - 37, SMALL)
    ring(canvas, middle, ROUND)
    # In the painting the blade points down and to the right. Here it points up.
    turn = 180 - AXIS * -1
    end = 20 + 42 * blade  # how far from the middle of the head the key can be seen, in pixels of the painting
    laid(canvas, filled, key, about(88, 35, -AXIS), (HEAD[0], HEAD[1] + ABOVE), 180 + LEANS, SMALL, turned, lambda u, v: v < end)
    column, top, bottom = THUMB
    thumb = np.zeros(canvas.shape[:2], bool)
    thumb[ABOVE + top:ABOVE + bottom, column:54] = hand[top:bottom, column:54, 3] > 127
    canvas[thumb] = np.vstack([np.zeros((ABOVE, WIDE, 4)), hand])[thumb]
    frames.append(canvas)
strip = np.concatenate(frames, 1).round().astype(np.uint8)
Image.fromarray(strip).quantize(96, method=Image.Quantize.FASTOCTREE, dither=0).save(out, optimize=True)
print(strip.shape)
