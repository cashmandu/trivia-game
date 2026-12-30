"""The sheet the paper press leaves: the original's paper (glove-prints.png), with Carter's bare hands on it, as flat as they are now.

  python3 workshop/archive/people/bare-hands/prints.py     writes scenarios/lot-13/art/hand-prints.png
"""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(__file__).split('/workshop/')[0] if '/workshop/' in os.path.abspath(__file__) else sys.argv[1]
ART = f'{ROOT}/scenarios/lot-13/art/'
CELL, PICTURE, CUFF = 116, 2, 7  # the third picture of "spread"; seven rows of the shirt cuff
paper = np.array(Image.open(f'{ROOT}/scenarios/gala/art/glove-prints.png').convert('RGBA'))
rgb = paper[..., :3].astype(int)
glove = (paper[..., 3] > 0) & ((rgb.sum(-1) < 600) | (rgb[..., 2] < rgb[..., 0] - 45))
for _ in range(3):  # the soft edge round the gloves goes too, but not the edge of the paper
    grown = glove.copy(); grown[1:] |= glove[:-1]; grown[:-1] |= glove[1:]; grown[:, 1:] |= glove[:, :-1]; grown[:, :-1] |= glove[:, 1:]; glove = grown
glove &= paper[..., 3] > 0
clean = paper[(paper[..., 3] > 0) & ~glove][:, :3]
plain = np.median(clean, 0).astype(int)
tones, times = np.unique(clean, axis=0, return_counts=True)
near = tones[np.argsort(-times)][:6]
ys, xs = np.nonzero(glove)
paper[ys, xs, :3] = near[((xs // 5 * 7 + ys // 4 * 3) % 11) % 2]  # two of the paper's own tones
def hand(side):
    strip = np.array(Image.open(f'{ART}hands/carter-{side}-spread.png').convert('RGBA'))
    one = strip[:, CELL * PICTURE:CELL * (PICTURE + 1)]
    light = one[..., :3].astype(int)
    sleeve = (light.sum(-1) < 150) & (one[..., 3] > 0)
    cuff = (light.min(-1) > 150) & (light.max(-1) - light.min(-1) < 40) & (one[..., 3] > 0)
    top = np.nonzero(cuff.sum(1) > 20)[0][0]
    one[top + CUFF:] = 0
    one[sleeve] = 0
    rows, columns = np.nonzero(one[..., 3]); one = one[rows.min():rows.max() + 1, columns.min():columns.max() + 1]
    skin = (one[..., 3] > 0) & ((one[..., :3].max(-1).astype(int) - one[..., :3].min(-1)) >= 40)
    # flat: the shading between the darkest line and the lightest knuckle becomes three tones
    palette = np.array([[142, 91, 62], [203, 149, 112], [217, 164, 128], [236, 200, 178]])
    level = one[..., :3].astype(int).sum(-1)
    flat = np.where(level < 365, 0, np.where(level < 455, 1, np.where(level < 590, 2, 3)))
    one[..., :3] = np.where(skin[..., None], palette[flat], one[..., :3])
    return one
height, width = paper.shape[:2]
for side in ('left', 'right'):
    one = hand(side); h, w = one.shape[:2]
    x = width // 4 - w // 2 + 2 if side == 'left' else width * 3 // 4 - w // 2 - 2
    y = (height - h) // 2 + 1
    part = paper[y:y + h, x:x + w]; on = one[..., 3] > 0; part[on] = one[on]; print(side, w, h, 'at', x, y)
paper[paper[..., 3] == 0] = 0
colours, index = np.unique(paper.reshape(-1, 4), axis=0, return_inverse=True)
image = Image.fromarray(index.reshape(height, width).astype('uint8'), 'P'); image.putpalette(colours[:, :3].astype('uint8').tobytes())
out = sys.argv[2] if len(sys.argv) > 2 else f'{ART}hand-prints.png'
image.save(out, optimize=True, transparency=0); print(out, len(colours), 'colours')
