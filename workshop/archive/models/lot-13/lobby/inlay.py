# Makes the round inlay in the lobby's floor: rings of green marble, pale stone and brass lines around a star.
# Seen from above, 4.6 m across. Run: python3 inlay.py
import numpy as np, os
from PIL import Image
N = 368; M = 4.6
y, x = np.mgrid[0:N, 0:N]; x = (x + .5) / N * M - M / 2; y = (y + .5) / N * M - M / 2
r = np.hypot(x, y); a = np.arctan2(y, x)
green, pale, honey, brass, dark = [np.array(c) for c in ((51, 73, 62), (211, 201, 181), (196, 170, 126), (176, 138, 64), (60, 46, 36))]
out = np.zeros((N, N, 4), np.uint8)
def put(mask, colour): out[mask] = [*colour, 255]
put(r < 2.28, brass); put(r < 2.24, green); put(r < 1.86, brass); put(r < 1.82, pale)
def star(points, tip, waist, turn=0):  # a star of so many points: how far its edge is in every direction
    t = ((a - turn) / (2 * np.pi / points)) % 1; t = np.abs(t - .5) * 2  # 1 at a tip, 0 at a waist
    half = np.pi / points; A = np.array([tip, 0]); B = np.array([waist * np.cos(half), waist * np.sin(half)])
    ang = (1 - t) * half; d = B - A; return (A[0] * d[1] - A[1] * d[0]) / (np.cos(ang) * d[1] - np.sin(ang) * d[0]), ((a - turn) / (2 * np.pi / points)) % 1 < .5
edge, half = star(8, 1.62, .62, np.pi / 8); put(r < edge + .02, brass); put((r < edge - .02) & half, honey); put((r < edge - .02) & ~half, pale * .9)
edge, half = star(8, 1.82, .52); put(r < edge + .02, brass); put((r < edge - .02) & half, green); put((r < edge - .02) & ~half, pale)
put(r < .3, brass); put(r < .26, green)
Image.fromarray(out).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../../scenarios/lot-13/art/lobby-inlay.png'), optimize=True)
