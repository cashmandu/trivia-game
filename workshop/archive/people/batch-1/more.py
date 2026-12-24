"""The images that came later, one view each: new/<number>.png with its cut-out new/<number>-cut.png (from cutall.mjs)."""
import sys, os
import numpy as np
from PIL import Image
from px import make, settle_alpha, open_gaps, UNIT
DENSITY = 150 / 1.8
# number: folder, name, height in metres, head and hand boxes in the image's own pixels, colours, canvas it must fit (None: as wide as it is)
MORE = {
    '05B': ('buyer', 'surrender', 1.86, [(356, 97, 474, 281), (137, 180, 250, 335), (586, 180, 693, 335)], 28, (104, 156)),
    '11B': ('delegations', 'norway', 1.86, [(307, 52, 402, 181), (523, 117, 627, 225), (756, 64, 843, 181)], 48, None),
    '11C': ('delegations', 'sweden-leaving', 1.87, [(242, 69, 345, 181), (527, 98, 622, 190), (812, 69, 907, 164)], 48, None),
}
for n in sys.argv[1:] or MORE:
    folder, name, tall, boxes, colours, canvas = MORE[n]
    rgb = np.asarray(Image.open(f'new/{n}.png').convert('RGB')).astype(np.float32) / 255
    alpha = np.asarray(Image.open(f'new/{n}-cut.png').convert('RGBA'))[..., 3].astype(np.float32) / 255
    alpha = open_gaps(settle_alpha(alpha, 'auto', rgb, None), rgb)
    ys, xs = np.nonzero(alpha > 0.5)
    cell = (ys.max() + 1 - ys.min()) / (tall * DENSITY)
    view = dict(rgb=rgb, alpha=alpha, origin=(0, 0), anchor=((xs.min() + xs.max() + 1) / 2, ys.max() + 1), head=[tuple(v / UNIT for v in b) for b in boxes])
    im = make({name: view}, cell, colours=colours, skin=0.4, alone=True)[name]
    if canvas:                                       # same picture size as this person's other views, feet in the middle of the bottom row
        a = np.asarray(im)[..., 3] > 0; low = np.flatnonzero(a[-5:].any(0)); middle = (low[0] + low[-1] + 1) / 2
        page = Image.new('RGBA', canvas); page.paste(im, (round(canvas[0] / 2 - middle), canvas[1] - im.height)); im = page
    im.save(f'out/{folder}/{name}.png'); print(name, im.size, f'[{im.width / DENSITY:.2f}, {im.height / DENSITY:.2f}]')
