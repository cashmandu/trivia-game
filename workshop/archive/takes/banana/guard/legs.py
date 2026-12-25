"""Legs and shoes that bend, seen half from the side. Taken from ../../../people/slantwise.py."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

SEEN = np.cos(np.radians(45))   # of a step along the way they walk, how much goes to the side in the picture
HEEL, BALL, ANKLE = -0.05, 0.13, 0.085    # behind and in front of the ankle, and how high it is

def within(shape, points, grow=4):
    mask = Image.new('L', (shape[1] * grow, shape[0] * grow))
    ImageDraw.Draw(mask).polygon([(x * grow, y * grow) for x, y in points], fill=255)
    return np.asarray(mask.resize((shape[1], shape[0]), Image.BOX)).astype(np.float32) / 255

def carried_on(rgb, mask, least=0.95):
    row, column = ndi.distance_transform_edt(mask < least, return_distances=False, return_indices=True)
    return rgb[row, column]

def over(below, above):
    k = above[1][..., None]
    return below[0] * (1 - k) + above[0] * k, np.maximum(below[1], above[1])

# ---------------------------------------------------------------- a leg that bends

class Leg:
    """A leg of the figure. `joints` are hip, knee and ankle, in the middle of the cloth. `cloth` is its outline down to the
    cuff. Above `top` the jacket hides it, and the cloth goes on as it is just below."""
    def __init__(self, man, cloth, joints, top):
        self.joints = [np.array(j, float) for j in joints]
        rgb = man[..., :3]; mask = man[..., 3] * within(man.shape[:2], cloth)
        self.rgb = carried_on(rgb, mask * (np.indices(mask.shape)[0] > top + 5))
        y = np.indices(mask.shape)[0]
        clear = top + 6
        for row in range(max(0, clear - 90), clear):
            mask[row] = mask[clear]; self.rgb[row] = self.rgb[min(2 * clear - row, len(mask) - 1)]
        mask[:max(0, clear - 90)] = 0
        self.mask = mask

    def bent(self, joints, shape):
        """The cloth along the joints where they are now. Each point keeps its distance from the middle of the leg."""
        Y, X = np.indices(shape, dtype=np.float32); nearest = None
        for i in range(2):
            (p, q), (a, b) = joints[i:i + 2], self.joints[i:i + 2]
            long, was = np.hypot(*(q - p)), np.hypot(*(b - a)); d, e = (q - p) / long, (b - a) / was
            along = (X - p[0]) * d[0] + (Y - p[1]) * d[1]; aside = (X - p[0]) * -d[1] + (Y - p[1]) * d[0]
            low, high = (-1e4, long) if i == 0 else (0, 1e4)
            beyond = np.where(along < low, low - along, np.where(along > high, along - high, 0))
            far = np.hypot(aside, beyond); aside = np.sign(aside) * far; t = np.clip(along, low, high)
            t = np.where((t > 0) & (t < long), t * was / long, np.where(t >= long, t - long + was, t))
            sx, sy = a[0] + e[0] * t - e[1] * aside, a[1] + e[1] * t + e[0] * aside
            if nearest is None: nearest = far, sx, sy
            else:
                closer = far < nearest[0]
                nearest = tuple(np.where(closer, n, o) for n, o in zip((far, sx, sy), nearest))
        _, sx, sy = nearest
        take = lambda a, m: ndi.map_coordinates(a, [sy, sx], order=1, mode=m)
        return np.stack([take(self.rgb[..., i], 'nearest') for i in range(3)], -1), take(self.mask, 'constant')

class Shoe:
    def __init__(self, man, outline, ankle, down):
        self.mask = man[..., 3] * within(man.shape[:2], outline); self.rgb = carried_on(man[..., :3], self.mask); self.ankle, self.down = ankle, down

    def pitched(self, degrees, at, shape):
        """Turned round the ankle along the way they walk. degrees: how far the toe points up."""
        c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
        seen = np.array([[SEEN, 0], [self.down, -1]])               # from forward and up to the picture
        turn = seen @ np.array([[c, -s], [s, c]]) @ np.linalg.inv(seen); back = np.linalg.inv(turn)
        Y, X = np.indices(shape, dtype=np.float32); dx, dy = X - at[0], Y - at[1]
        sx, sy = back[0, 0] * dx + back[0, 1] * dy + self.ankle[0], back[1, 0] * dx + back[1, 1] * dy + self.ankle[1]
        take = lambda a, m: ndi.map_coordinates(a, [sy, sx], order=1, mode=m)
        return np.stack([take(self.rgb[..., i], 'nearest') for i in range(3)], -1), take(self.mask, 'constant')

def knee_between(hip, ankle, thigh, shin):
    """In metres from the side. The knee bends forward. A leg that is a little too short is stretched."""
    d = ankle - hip; far = np.hypot(*d); whole = thigh + shin
    if far > whole * .999: return hip + d * thigh / whole
    along = (thigh ** 2 - shin ** 2 + far ** 2) / (2 * far); out = np.sqrt(max(thigh ** 2 - along ** 2, 0)); e = d / far
    ahead = np.array([-e[1], e[0]]);  ahead = ahead if ahead[0] > 0 else -ahead
    return hip + e * along + ahead * out

