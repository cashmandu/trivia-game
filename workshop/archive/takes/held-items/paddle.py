"""Carter's right hand round her auction paddle, flat, once for each number on it.

Hand and paddle are the first figure of Cashus's picture 13, turned so that the forearm stands upright like in every
other picture of her hands. The hand is cut out by banana/eating/paint.py, which took the very same figure for the
banana. Only the number is new: the pen strokes of the 3D numbers that used to be on the paddle (numbers.json).

  python3 paddle.py <game folder> <out.png>
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'banana' / 'eating'))
import layers
import paint

game, out = Path(sys.argv[1]), sys.argv[2]
S = layers.S  # how many times as large everything is worked out
WIDE, TALL = 156, 200  # pixels of one picture: wider than a hand, and more above it
MORE = TALL - 144  # rows above those of the other hands
WRIST = (WIDE / 2, 106 + MORE)
BOARD, RADIUS = (241, 118.5), 73.5  # in picture 13: the middle of the round board, and how far its cream goes
NUMBERS = json.loads((HERE / 'numbers.json').read_text())
PEN = np.array([29, 42, 99.0])
EDGE, BROWN = 2.1, np.array([122, 90, 58.0])  # pixels of brown along the edge, or it is lost in front of a cream curtain

# Picture 13, turned and enlarged like the hand.
yy, xx = np.mgrid[:TALL * S, :WIDE * S]
x, y = (xx + 0.5) / S - WRIST[0], (yy + 0.5) / S - WRIST[1]
sx = layers.SRC[0] + (x * layers.ca + y * layers.sa) / layers.SC
sy = layers.SRC[1] + (-x * layers.sa + y * layers.ca) / layers.SC
picture = np.asarray(Image.open(game / 'workshop/pictures/13-Carter-hands-with-objects.webp').convert('RGB')).astype(float)
whole = layers.sample(picture, sx, sy).clip(0, 255)

# The hand, where it is in there.
glove = np.zeros((TALL * S, WIDE * S), bool)
colors = np.zeros((TALL * S, WIDE * S, 3))
left, top = (WIDE - layers.W) // 2 * S, (MORE - layers.MORE) * S
glove[top:, left:left + layers.W * S] = paint.dark
colors[top:, left:left + layers.W * S] = paint.c

# The paddle is cream inside a brown line, on a grey ground without any colour.
near = (sx > 150) & (sx < 372) & (sy > 30) & (sy < 330)
warm = near & (whole[..., 0] - whole[..., 2] > 9) & ~glove
labels, count = ndi.label(warm)
sizes = ndi.sum(warm, labels, range(1, count + 1))
paddle = ndi.binary_fill_holes(labels == 1 + int(np.argmax(sizes)))
paddle = ndi.binary_closing(paddle, iterations=6) & ~glove
gold = paddle & (yy > (WRIST[1] - 6) * S)  # the bracelet belongs to the hand
paddle &= ~gold


def strokes(points):
    """How far each pixel is from a line drawn with a pen, in metres on the board."""
    a = (sx - BOARD[0]) / RADIUS * 0.083
    b = (BOARD[1] - sy) / RADIUS * 0.083
    far = np.full(a.shape, 1.0)
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((a - x0) * dx + (b - y0) * dy) / (dx * dx + dy * dy), 0, 1)
        far = np.minimum(far, np.hypot(a - x0 - t * dx, b - y0 - t * dy))
    return far


frames = []
open_hand = paint.OPENHAND
for lines in NUMBERS.values():
    shown = np.where(paddle[..., None], whole, colors)
    ink = np.zeros(paddle.shape, bool)
    for points in lines['lines']:
        ink |= strokes(points) < lines['thick'] / 2
    shown[ink & paddle] = PEN
    shown[paddle & (ndi.distance_transform_edt(paddle | glove) <= EDGE * S)] = BROWN
    on = paddle | glove
    counted = on.reshape(TALL, S, WIDE, S)
    share = counted.mean((1, 3))
    small = (shown * on[..., None]).reshape(TALL, S, WIDE, S, 3).sum((1, 3)) / np.maximum(counted.sum((1, 3)), 1)[..., None]
    frame = np.zeros((TALL, WIDE, 4), np.uint8)
    frame[..., :3] = np.clip(small + 0.5, 0, 255)
    frame[..., 3] = (share >= 0.5) * 255
    frame[share < 0.5] = 0
    # Below the wrist it is the very same picture as the open hand, bracelet and cuff included.
    side = (WIDE - layers.W) // 2
    hand = frame[MORE - layers.MORE:, side:side + layers.W].copy()
    frame[MORE - layers.MORE:, side:side + layers.W] = paint.cuffed(hand)
    frames.append(frame)

sheet = np.concatenate(frames, 1)
on = sheet[..., 3] > 0
bright = on & ((sheet[..., :3].astype(int).max(2) - sheet[..., :3].astype(int).min(2) > 24) | (sheet[..., :3].max(2) > 150))
bracelet = bright & (np.arange(TALL)[:, None] > WRIST[1] - 8)
for mask, count in ((on & ~bright, 24), (bracelet, 8), (bright & ~bracelet, 24)):
    few = Image.fromarray(sheet[mask][:, :3].reshape(1, -1, 3)).quantize(count, method=Image.Quantize.MEDIANCUT, dither=0)
    colours = np.array(few.getpalette()[:3 * count], np.uint8).reshape(-1, 3)
    sheet[mask, :3] = colours[np.asarray(few)[0]]
sheet[~on] = 0
keys, index = np.unique(sheet.reshape(-1, 4), axis=0, return_inverse=True)
done = Image.fromarray(index.reshape(sheet.shape[:2]).astype(np.uint8), 'P')
done.putpalette(keys[:, :3].astype(np.uint8).tobytes())
done.save(out, transparency=bytes(keys[:, 3].astype(np.uint8).tolist()), optimize=True)
rows, columns = np.nonzero(frames[0][..., 3])
print(done.size, len(keys), 'colours; painted from', columns.min(), rows.min(), 'to', columns.max(), rows.max())
