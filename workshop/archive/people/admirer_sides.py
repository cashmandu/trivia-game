"""The purple suit's sides that no sheet has: python3 admirer_sides.py <game folder> <out>
From the side he stands on the leg he stands on as he walks. Half-turned to his right he is the picture of him half-turned to his
left, flipped, with his pocket square back on his own left. From behind he stands as in the step of his walk in which both feet are down."""
import sys
import numpy as np
sys.path.insert(0, f'{sys.argv[1]}/workshop/tools')
import pixels as px
ART, OUT = f'{sys.argv[1]}/scenarios/lot-13/art', sys.argv[2]

def side():
    step = px.load(f'{ART}/admirer-cross.png')[:, 2 * 92:3 * 92].copy(); y, x = np.indices(step.shape[:2])
    edge = np.interp(np.arange(len(step)), [84, 86, 100, 114, 124, 135, 143], [57, 56, 53, 51, 49, 47, 46])[:, None]
    far_shoe = (y > 134) & (y < 144) & (x > 45); legs = (y > 83) & (y < 144)
    out = step.copy(); out[legs & (x > edge)] = 0
    shoe = px.shifted(step * far_shoe[..., None], 0, 4)
    out = np.where(out[..., 3:] > 0, out, shoe)
    out = np.where(out[..., 3:] > 0, out, 0)[:, 8:84]
    behind = np.s_[71:80]                                               # a black patch at the back of his jacket
    out[behind][:, 23] = 0; out[behind][:, 24, :3] = 68, 41, 58; out[behind][:, 25, :3] = 79, 48, 67
    return out

def quarter_left():
    art = px.load(f'{ART}/admirer-quarter.png').copy(); y, x = np.indices(art.shape[:2])
    square = (y > 36) & (y < 41) & (x > 47) & (x < 53) & (art[..., :3].min(-1) >= 119); rows, columns = np.nonzero(square); old = art.copy()
    for r, c in zip(rows, columns): art[r, c] = art[r + 4, c]           # cloth where it was
    middle = 42.5                                                       # of his shirt, at that height
    for r, c in zip(rows, columns): art[r + 1, int(round(2 * middle - c)) - 7] = old[r, c]
    print('square', len(rows), 'pixels, now at', [int(round(2 * middle - c)) - 7 for c in columns][:6])
    return art[:, ::-1]

def back():
    return px.shifted(px.load(f'{ART}/admirer-leave.png')[:, 2 * 76:3 * 76], 0, 1)      # on the floor, and no taller than in the steps around it

px.save(side(), f'{OUT}/admirer-side.png'); px.save(quarter_left(), f'{OUT}/admirer-quarter-left.png'); px.save(back(), f'{OUT}/admirer-back.png')
