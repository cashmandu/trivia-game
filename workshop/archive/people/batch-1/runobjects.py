import sys, os, time, json
import numpy as np
from PIL import Image
from px import load, make, UNIT
from objects import OBJECTS
def run(folder):
    os.makedirs(f'out/{folder}', exist_ok=True)
    for file, (sheet, view, tall, metres, how) in OBJECTS[folder].items():
        how = dict(how); extra = how.pop('make', {}); flip = how.pop('flip', False); t = time.time()  # flip: walkers are drawn heading right
        rgb, alpha, origin = load(sheet, view, **how)
        ys, xs = np.nonzero(alpha > 0.5)
        cell = (ys.max() + 1 - ys.min()) / tall
        at = ((xs.min() + xs.max() + 1) / 2 + origin[0], ys.max() + 1 + origin[1])
        views = {file: dict(rgb=rgb, alpha=alpha, origin=origin, anchor=at, head=None)}
        im = make(views, cell, **{**dict(colours=26, skin=0, alone=True), **extra})[file]
        if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        im.save(f'out/{folder}/{file}.png')
        density = tall / metres
        print(f'{folder}/{file}: {im.width} x {im.height}, size [{im.width/density:.2f}, {im.height/density:.2f}], cell {cell:.2f}, {time.time()-t:.0f} s', flush=True)
for f in sys.argv[1:]: run(f)
