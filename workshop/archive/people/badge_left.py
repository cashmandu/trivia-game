"""The gallery guard half-turned to the left: the picture of him half-turned to the right, flipped, with his badge back on his own
left. python3 badge_left.py <art folder> <out>"""
import sys
import numpy as np
from PIL import Image

art = np.asarray(Image.open(f'{sys.argv[1]}/gallery-guard-quarter.png').convert('RGBA')).copy()
old = art.copy(); rows, columns = np.mgrid[36:41, 57:61]
badge = old[rows, columns, 0].astype(int) - old[rows, columns, 1] < 60          # brass, not crimson
art[rows, columns] = old[rows + 6, columns]
to = rows[badge] + 2, columns[badge] - 19
art[to] = old[rows[badge], columns[badge]]
Image.fromarray(art[:, ::-1]).save(f'{sys.argv[2]}/gallery-guard-quarter-left.png')
