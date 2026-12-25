# Makes the dark green marble behind the reception and around the elevators: a slab with pale veins, 3.4 x 4.25 m
# at 60 pixels to a metre, in a few flat tones. The left and right edges fit together. Run: python3 marble.py
import numpy as np, os
from PIL import Image
W, H = 204, 256; rng = np.random.default_rng(13)
def noise(cx, cy):  # soft noise with so many cells across and up, joining up with itself
    g = rng.random((cy, cx)); y, x = np.mgrid[0:H, 0:W]; u = x / W * cx; v = y / H * cy
    i, j = u.astype(int), v.astype(int); s, t = u - i, v - j; s, t = s * s * (3 - 2 * s), t * t * (3 - 2 * t)
    at = lambda a, b: g[b % cy, a % cx]
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
def cloud(cx, cy, steps=4): return sum(noise(cx << k, cy << k) / 2 ** k for k in range(steps)) / sum(1 / 2 ** k for k in range(steps))
y, x = np.mgrid[0:H, 0:W]
base = cloud(3, 4)
tones = np.array([(33, 58, 47), (38, 66, 53), (43, 74, 59), (49, 83, 66)])
out = tones[np.clip(((base - .3) / .4 * 4).astype(int), 0, 3)].copy()
def vein(warp, slope, count, wide, colour):  # thin lines that wander across the slab
    f = (x / W * count + slope * y / H + warp * (cloud(2, 3, 5) - .5)) % 1; near = np.abs(f - .5)
    out[(near < wide) & (cloud(5, 6, 2) > .42)] = colour
vein(3.2, 2, 1, .016, (88, 124, 101)); vein(4, -1, 1, .010, (112, 146, 120)); vein(2.6, 3, 2, .008, (70, 104, 84)); vein(3.6, 1, 1, .007, (150, 172, 143))
Image.fromarray(out.astype(np.uint8)).quantize(16).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../../scenarios/lot-13/art/lobby-marble.png'), optimize=True)
