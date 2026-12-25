# Makes the pale marble of the counter's top, 4.8 x 0.75 m at 80 pixels to a metre, in a few flat tones with thin veins.
#   python3 marble_top.py <out.png>
import sys
import numpy as np
from PIL import Image

W, H, METRE = 384, 60, 80
rng = np.random.default_rng(5)
y, x = np.mgrid[0:H, 0:W] / METRE


def noise(cell):  # soft noise in cells of so many metres
    across, down = int(4.8 / cell) + 3, int(0.75 / cell) + 3
    grid = rng.random((down, across))
    u, v = x / cell, y / cell
    i, j = u.astype(int), v.astype(int)
    s, t = (f * f * (3 - 2 * f) for f in (u - i, v - j))
    return (grid[j, i] * (1 - s) + grid[j, i + 1] * s) * (1 - t) + (grid[j + 1, i] * (1 - s) + grid[j + 1, i + 1] * s) * t


def cloud(cell, steps=3):
    return sum(noise(cell / 2 ** k) / 2 ** k for k in range(steps)) / sum(1 / 2 ** k for k in range(steps))


tones = np.array([(142, 133, 120), (149, 140, 127), (156, 147, 134)])
out = tones[np.clip(((cloud(0.7) - 0.3) / 0.4 * 3).astype(int), 0, 2)]
for slope, apart, warp, wide, colour in [(0.5, 1.3, 0.8, 0.011, (118, 108, 94)), (-0.9, 1.9, 1.0, 0.008, (138, 114, 78))]:
    along = x + slope * y + warp * cloud(0.6, 3)  # veins that wander across the slab, and stop here and there
    down, right = np.gradient(along, 1 / METRE)
    far = np.abs(along % apart - apart / 2) / np.hypot(down, right)  # metres from the middle of the nearest vein
    out[(far < wide) & (cloud(0.5, 1) > 0.36)] = colour
Image.fromarray(out.astype(np.uint8)).quantize(8).save(sys.argv[1], optimize=True)
