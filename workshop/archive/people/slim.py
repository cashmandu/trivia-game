"""Makes the Dalí room's guard as slim from the side as he is from the front. Takes single pixels out of his jacket, one in each
row, along the line where nobody misses them, so every pixel that stays is one of his own. python3 slim.py <art folder from main> <out folder>"""
import sys, numpy as np
from PIL import Image

W = 94
def lab(a): return a[..., :3].astype(float) @ np.diag([.5, .9, .4])

def seam(a, y0, y1, middle, reach):
    """The line down his jacket, at most one pixel aside in each row, whose loss shows least."""
    c = lab(a); solid = a[..., 3] > 0; h, w = solid.shape; cost = np.full((h, w), 1e6)
    for y in range(y0, y1):
        for x in range(1, w - 1):
            if solid[y, x - 1:x + 2].all() and abs(x - middle) <= reach: cost[y, x] = np.abs(c[y, x - 1] - c[y, x + 1]).sum() + np.abs(c[y, x] - c[y, x - 1]).sum() * .5 + 1
            elif solid[y, x] and abs(x - middle) <= reach: cost[y, x] = 400
    total = cost[y0].copy(); back = []
    for y in range(y0 + 1, y1):
        three = np.stack([np.r_[1e9, total[:-1]], total, np.r_[total[1:], 1e9]]); three[[0, 2]] += 6
        k = three.argmin(0); back.append(k); total = three.min(0) + cost[y]
    x = int(total.argmin()); path = [x]
    for k in back[::-1]: x += k[x] - 1; path.append(x)
    return path[::-1]

def without(a, y0, path, from_back):
    a = a.copy()
    for i, x in enumerate(path):
        r = a[y0 + i]
        if from_back: r[1:x + 1] = r[:x].copy(); r[0] = 0
        else: r[x:-1] = r[x + 1:].copy(); r[-1] = 0
    return a

def slim(a, plan, middle, reach=8):
    for (y0, y1, from_back) in plan: a = without(a, y0, seam(a, y0, y1, middle, reach), from_back)
    return a

def width(a, y): x = np.nonzero(a[y, :, 3])[0]; return x[-1] - x[0] + 1

SIDE = [(30, 100, True), (34, 92, False)]
STEP = [(29, 102, True), (31, 97, False), (34, 94, True), (38, 90, False)]
if __name__ == '__main__':
    src, out = sys.argv[1:]
    load = lambda n: np.asarray(Image.open(f'{src}/gallery-guard-{n}.png').convert('RGBA')).copy()
    side = load('side'); Image.fromarray(slim(side, SIDE, 47)).save(f'{out}/gallery-guard-side.png')
    for name, turned in (('cross', False), ('cross-left', True)):
        a = load(name); made = []
        for i in range(6):
            one = a[:, i * W:(i + 1) * W]; one = one[:, ::-1] if turned else one
            two = slim(one, STEP, 47); made.append(two[:, ::-1] if turned else two)
            print(name, i, [(width(one, y), width(two, y)) for y in (36, 45, 54, 62, 70, 78, 84, 96)])
        Image.fromarray(np.concatenate(made, 1)).save(f'{out}/gallery-guard-{name}.png')
