"""The buyer pushing something on wheels, from his own pictures: python3 pushing.py <game folder> <figures> <out>

<figures> holds sheets 05, C22 and C23, cut out with cut.mjs and split with pixels.py split.
From the side: body, arms, head and hands are the first man of C23, who lifts his case with both hands. Without the case, and
set up straighter by TILT, his fists are where the rail of the bed is. The legs are the front leg of the walking man of 05, bent
at hip, knee and ankle for each moment of a step. A foot on the ground moves back exactly as fast as he goes forward.
From behind: the second man of C22, whose left forearm is hidden in front of him, with that arm on both sides. The legs are
those of C22 with a foot lifted and of the standing man of 05."""
import os, sys
GAME, FIGURES, OUT = sys.argv[1:4]     # and "sides" or "away" for only those
sys.path.insert(0, os.path.join(GAME, 'workshop/tools'))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.color import rgb2lab
import pixels as px

CELL = 3.34                 # pixels of the sheets in one of the game's
METRE = 150 * CELL / 1.8
TILT = 19                   # degrees the body is set up
HEIGHT = 156                # of all his pictures
STEP, DUTY = 0.88, 0.46      # metres a step covers, and how much of the time a foot is on the ground
HIP = 238                   # pixels from the ground to his hip
RAIL = 0.567                # metres from where he stands to the rail

figure = lambda sheet, n: np.asarray(Image.open(f'{FIGURES}/{sheet}-{n}.png').convert('RGBA')).astype(np.float32) / 255
def within(shape, points, grow=4):
    mask = Image.new('L', (shape[1] * grow, shape[0] * grow))
    ImageDraw.Draw(mask).polygon([(x * grow, y * grow) for x, y in points], fill=255)
    return np.asarray(mask.resize((shape[1], shape[0]), Image.BOX)).astype(np.float32) / 255
def carried_on(rgb, mask, least=0.9):
    row, column = ndi.distance_transform_edt(mask < least, return_distances=False, return_indices=True)
    return rgb[row, column]
def put(rgb, mask, centre, degrees, to, shape):
    """A piece turned forward (counterclockwise below its joint) round `centre`, with that point at `to`."""
    c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    Y, X = np.indices(shape, dtype=np.float32); dx, dy = X - to[0], Y - to[1]
    sx, sy = c * dx - s * dy + centre[0], s * dx + c * dy + centre[1]
    take = lambda a, m: ndi.map_coordinates(a, [sy, sx], order=1, mode=m)
    return np.stack([take(rgb[..., i], 'nearest') for i in range(3)], -1), take(mask, 'constant')
def over(below, above):
    k = above[1][..., None]
    return below[0] * (1 - k) + above[0] * k, np.maximum(below[1], above[1])
nothing = lambda shape: (np.zeros(shape + (3,), np.float32), np.zeros(shape, np.float32))

# ---------------------------------------------------------------- a leg that bends
walker = figure('05-Buyer', 3)
H, K, A = (101, 238), (129, 366), (160, 450)
OUTLINE = [(66, 270), (130, 270), (136, 300), (145, 335), (151, 370), (153, 384), (164, 410), (180, 446), (222, 452), (222, 470), (150, 490), (141, 470), (134, 446), (122, 402), (110, 368), (96, 336), (82, 304)]
TILTED = 12                 # degrees his shoe points up there
def leg_piece():
    rgb, alpha = walker[..., :3].copy(), walker[..., 3] * within(walker.shape[:2], OUTLINE)
    rgb = carried_on(rgb, alpha)
    top = 276               # above it his jacket hides the leg: the cloth goes on as it is just below
    for y in range(200, top):
        rgb[y] = np.roll(rgb[2 * top - y], round((y - top) * 2 * 28 / 128), 0) if 2 * top - y < len(rgb) else rgb[top]
        x0, x1 = 66 + (y - 270) * .1, 130 + (y - 270) * .12
        alpha[y] = np.clip(np.minimum(np.arange(alpha.shape[1]) - x0, x1 - np.arange(alpha.shape[1])), 0, 1) * (y > 214)
    return rgb, alpha
RGB, LEG = leg_piece()
def along(p, q):
    y, x = np.indices(LEG.shape)
    return ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / np.hypot(q[0] - p[0], q[1] - p[1])
lt, ls = np.hypot(K[0] - H[0], K[1] - H[1]), np.hypot(A[0] - K[0], A[1] - K[1])
yy, xx = np.indices(LEG.shape)
near_knee = np.hypot(xx - K[0], yy - K[1]) < 20
near_ankle = np.hypot(xx - A[0] + 3, yy - A[1]) < 19
SHOE = LEG * within(LEG.shape, [(140, 466), (150, 452), (166, 447), (180, 449), (224, 449), (224, 492), (140, 492)])
THIGH = LEG * ((along(H, K) < lt) | near_knee) * (along(K, A) < 24)
SHIN = LEG * ((along(K, A) > 0) | near_knee) * (SHOE < .5)
CUFF = near_ankle.astype(np.float32)     # so that the trousers never open at the ankle
degrees = lambda p, q: np.degrees(np.arctan2(q[0] - p[0], q[1] - p[1]))
def leg(hip, ankle, pitch, shape, shade):
    """Hip and ankle where they should be, the knee where it has to be. pitch: how far the toe points up."""
    dx, dy = ankle[0] - hip[0], ankle[1] - hip[1]; far = min(np.hypot(dx, dy), lt + ls - .5)
    way = np.degrees(np.arctan2(dx, dy))
    thigh = way + np.degrees(np.arccos((lt ** 2 + far ** 2 - ls ** 2) / (2 * lt * far)))
    knee = hip[0] + lt * np.sin(np.radians(thigh)), hip[1] + lt * np.cos(np.radians(thigh))
    shin = degrees(knee, ankle)
    foot = knee[0] + ls * np.sin(np.radians(shin)), knee[1] + ls * np.cos(np.radians(shin))
    out = nothing(shape)
    out = over(out, put(carried_on(RGB, SHOE), SHOE, A, pitch - TILTED, foot, shape))
    out = over(out, put(carried_on(RGB, SHIN * (yy < 440)), CUFF, A, shin - degrees(K, A), foot, shape))
    out = over(out, put(carried_on(RGB, SHIN), SHIN, K, shin - degrees(K, A), knee, shape))
    out = over(out, put(carried_on(RGB, THIGH), THIGH, H, thigh - degrees(H, K), hip, shape))
    return out[0] * shade, out[1]

# ---------------------------------------------------------------- a step
CYCLE = 2 * STEP * METRE    # what the ground moves by in both steps
BALL = (36, 31)             # from the ankle forward and down to the ball of the foot
def ankle_for(ball, pitch):
    c, s = np.cos(np.radians(pitch)), np.sin(np.radians(pitch))
    x, y = -BALL[0], -BALL[1]
    return ball[0] + x * c + y * s, ball[1] - x * s + y * c
LANDS = 100                 # how far ahead of his hip the ball of the foot comes down
def foot(p):
    """Where the ankle is, from the hip and from the ground, and the pitch, at a moment of the step (0 to 1)."""
    lift = lambda s: -52 * np.clip((s - .45) / .55, 0, 1) ** 1.3
    if p < DUTY:
        pitch = lift(p / DUTY)
        return (*ankle_for((LANDS - CYCLE * p, 0), pitch), pitch)
    u = (p - DUTY) / (1 - DUTY)
    a, b = ankle_for((LANDS - CYCLE * DUTY, 0), lift(1)), ankle_for((LANDS, 0), 0)
    ease = u + .13 * np.sin(2 * np.pi * u) * -1
    x = a[0] + (b[0] - a[0]) * ease
    y = a[1] + (b[1] - a[1]) * u - 62 * np.sin(np.pi * u ** .85)
    pitch = np.interp(u, [0, .25, .6, .85, 1], [-52, -66, -30, 6, 0])
    return x, y, pitch

# ---------------------------------------------------------------- the body
lifter = figure('C23-Buyer-grabbing-case', 1)
BODY = [(-5, -5), (215, -5), (215, 214), (176, 214), (174, 247), (165, 252.5), (156, 249), (151, 257), (136, 257.5), (127, 246), (122, 233), (107, 235), (101, 221), (88, 206), (76, 226), (64, 241), (52, 244.5), (36, 238), (18, 222), (3, 209), (-5, 205)]
JOINT = (50, 216)           # his hip under the jacket
def body():
    rgb, alpha = lifter[..., :3].copy(), px.fill_holes(lifter[..., 3].copy())
    return rgb, alpha * within(alpha.shape, BODY)

def flower_to_the_other_lapel(rgb, alpha):
    """For the picture heading left, before it is flipped: it is on his left lapel, which is then the one near us."""
    rgb = rgb.copy()
    y, x = np.indices(alpha.shape)
    flower = (np.hypot(x - 153.5, y - 101) < 13) & (rgb[..., 0] - rgb[..., 1] > .22) & (rgb[..., 1] < .45)
    flower = ndi.binary_closing(ndi.binary_opening(flower), iterations=2)
    square = (x > 145) & (x < 160) & (y > 113) & (y < 126) & (rgb.max(-1) < .42)
    square = ndi.binary_opening(square)
    gone = ndi.binary_dilation(flower | square, iterations=3)
    seen = [(ndi.binary_dilation(m, iterations=n), m) for m, n in ((flower, 1), (square, 2))]
    old = rgb.copy()
    good = (alpha > .9) & ~gone & (rgb.min(-1) > .62)
    row, column = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True)
    rgb[gone] = ndi.gaussian_filter(rgb[row, column], (1.5, 1.5, 0))[gone]
    for (grown, m), (dx, dy) in zip(seen, [(-42, 2), (-47, 5)]):
        rows, columns = np.nonzero(grown)
        rgb[rows + dy, columns + dx] = old[rows, columns]
    return rgb

# ---------------------------------------------------------------- into the game's pixels
own = np.concatenate([a[a[..., 3] > 0][:, :3] for a in (px.load(f'{GAME}/scenarios/lot-13/art/{n}.png') for n in ('buyer', 'buyer-leave', 'buyer-run', 'buyer-stroll', 'buyer-grip'))])
found, times = np.unique(own, axis=0, return_counts=True)
PALETTE = rgb2lab(found[times > 12][None] / 255)[0]
def small(piece, half, ground, middle, shift=(0, 0), cell=CELL):
    """One picture, `half` pixels to each side of `middle`, with the ground on the last row."""
    rgb, alpha = piece
    solid = (alpha > px.SOLID).astype(np.float32); lab = rgb2lab(np.clip(px.clean_edges(rgb, alpha), 0, 1)).astype(np.float32)
    x, y = middle + shift[0] * cell, ground + shift[1] * cell
    box = (x - half * cell, y - HEIGHT * cell, x + half * cell, y)
    s, covered = px.shrink_crisply(lab, solid, box, (2 * half, HEIGHT), cell)
    light = 50 + (s[..., 0] - 50) * px.CONTRAST; s[..., 0] = np.clip(light + px.LIFT * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
    on = px.fill_pinholes(px.tidy_outline(covered >= px.SOLID), s)
    head = np.zeros(on.shape, bool); head[:45] = True
    return px.paint(s, on, PALETTE, np.where(head, px.CALM / 2, px.CALM))
SIZE = (900, 1000); GROUND = 850; MIDDLE = 500
def best_place(piece, half):
    """Where the grid of pixels has to fall so that the face comes out clearest."""
    rgb, alpha = piece; ys, xs = np.nonzero(alpha > .5); top = ys.min(); face = np.zeros(alpha.shape, bool); face[top + 20:top + 80] = True
    face &= ndi.binary_erosion(alpha > .5, iterations=2); light = rgb2lab(rgb)[..., 0]; real = ndi.gaussian_filter(light, CELL / 3)[face]; rows, columns = np.nonzero(face); best = None
    for dy in np.arange(-.5, .5, .25):
        for dx in np.arange(-.5, .5, .25):
            box = (MIDDLE + (dx - half) * CELL, GROUND + (dy - HEIGHT) * CELL, MIDDLE + (dx + half) * CELL, GROUND + dy * CELL)
            s, _ = px.shrink_crisply(rgb2lab(rgb).astype(np.float32), (alpha > .5).astype(np.float32), box, (2 * half, HEIGHT), CELL)
            r = np.clip(((rows + .5 - box[1]) / CELL).astype(int), 0, HEIGHT - 1); c = np.clip(((columns + .5 - box[0]) / CELL).astype(int), 0, 2 * half - 1)
            q = np.corrcoef(s[r, c, 0], real)[0, 1]
            if best is None or q > best[0]: best = (q, (dx, dy))
    return best[1]

def sideways(left):
    rgb, alpha = body()
    if left: rgb = flower_to_the_other_lapel(rgb, alpha)
    fists = np.array([150, 246]) - JOINT; c, s = np.cos(np.radians(TILT)), np.sin(np.radians(TILT))
    ahead, up = fists[0] * c + fists[1] * s, fists[0] * s - fists[1] * c
    hip = MIDDLE + RAIL * METRE - ahead
    print(f'fists {(HIP + up) / METRE:.2f} m up, hip {(hip - MIDDLE) / METRE:.2f} m ahead of where he stands')
    top = put(rgb, alpha, JOINT, TILT, (hip, GROUND - HIP), SIZE)
    half = 64; flip = lambda piece: (piece[0][:, ::-1], piece[1][:, ::-1]) if left else piece
    top = flip(top)
    place = best_place(top, half)
    upper = small(top, half, GROUND, MIDDLE, place); out = []
    for i in range(8):
        p = i / 8; legs = nothing(SIZE)
        for which, shade in ((p + .5, .8), (p, 1)):
            x, y, pitch = foot(which % 1); floor = GROUND - (4 if shade < 1 else 0)
            legs = over(legs, leg((hip - (0 if shade == 1 else -4), GROUND - HIP), (hip + x, floor + y), pitch, SIZE, shade))
        below = small(flip(legs), half, GROUND, MIDDLE, place)
        out.append(np.where(upper[..., 3:] > 0, upper, below))
    return out

def from_behind():
    """His back, pushing and running. He pushes with both elbows out and both forearms in front of him: the second man of C22 with his
    left arm on both sides. He runs with one arm like that and the other hanging, as the first man of C22 has his left one.
    Legs: one foot lifted, both down, the other lifted, both down. With both down each leg is the one he stands on in one of the
    two, and the one that has just landed is a little further away."""
    one, two = (np.pad(f, ((0, 580 - f.shape[0]), (0, 290 - f.shape[1]), (0, 0))) for f in (figure('C22-Buyer-running-away-and-toward', n) for n in (1, 2))); cell, half, rows = 3.8, 58, 88      # rows: down to the hem
    wide = lambda a: np.pad(a, ((0, 0), (30, 30)) + ((0, 0),) * (a.ndim - 2), mode='edge' if a.ndim > 2 else 'constant')
    lay = lambda piece, middle, line, room=350: small((np.pad(piece[0], ((room, room), (room, room), (0, 0)), mode='edge'), np.pad(piece[1], room)), half, line + room + (HEIGHT - rows) * cell, middle + room, (0, 0), cell)
    mask = lambda man, points: wide(man[..., 3] * within(man.shape[:2], points))
    torso = wide(two[..., :3]), mask(two, [(80, -5), (160, -5), (160, 90), (196, 107), (186, 122), (184, 150), (183, 190), (179, 222), (181, 262), (192, 318), (192, 324), (40, 324), (47, 266), (57, 262), (59, 222), (55, 190), (54, 150), (51, 122), (42, 107), (80, 90)])
    bent = wide(two[..., :3]), mask(two, [(66, 96), (66, 268), (-5, 268), (-5, 100)])
    hangs = [np.roll(a, (2, -12), (0, 1)) for a in (wide(one[..., :3]), mask(one, [(78, 90), (78, 200), (52, 215), (44, 330), (-5, 330), (-5, 100)]))]
    other_side = lambda piece: tuple(np.asarray(a)[:, np.clip(241 + 60 - np.arange(a.shape[1]), 0, a.shape[1] - 1)] for a in (carried_on(*piece), piece[1]))
    def above(left, right):
        whole = over(over((carried_on(*left), left[1]), other_side(right)), (carried_on(*torso), torso[1]))
        out = lay(whole, 119 + 30, 321)
        r, g, b = (out[..., i].astype(int) for i in range(3)); cloth = out[..., 3] > 0; rowwise = np.arange(HEIGHT)[:, None]
        stain = cloth & (rowwise > 27) & (rowwise < 76) & (r - b > 48) & (r < 200)       # a little of the outline of the arm behind
        row, column = ndi.distance_transform_edt(~(cloth & ~stain), return_distances=False, return_indices=True)
        out[stain] = out[row[stain], column[stain]]
        return out
    pieces = []
    for man, middle, line, cut in ((one, 128, 318, (60, 194)), (two, 119, 321, (50, 184))):
        y, x = np.indices(man.shape[:2]); a = man[..., 3] * (y > line + 1) * (x > cut[0]) * (x < cut[1])
        c = carried_on(man[..., :3], a)
        a[line - 14:line + 2] = a[line + 2]
        legs = lay((c, a), middle, line)
        pieces.append(np.roll(legs, HEIGHT - 1 - np.flatnonzero(legs[..., 3].any(1))[-1], 0))
    left_up, right_up = pieces; side = np.arange(2 * half)[None, :, None] < half
    def both(landed):
        legs = [np.where(side, right_up, 0), np.where(side, 0, left_up)]
        legs[landed] = np.roll(legs[landed], -2, 0)
        return np.where(legs[0][..., 3:] > 0, *legs)
    legs = [left_up, both(0), right_up, both(1)]
    dress = lambda uppers: np.concatenate([np.where(u[..., 3:] > 0, u, l).astype(np.uint8) for u, l in zip(uppers, legs)], 1)
    pushes, hanging = above(bent, bent), above(hangs, hangs)
    return {'buyer-push-away': dress([pushes] * 4), 'buyer-run-away': dress([above(hangs, bent), hanging, above(bent, hangs), hanging])}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, left in (('buyer-push', False), ('buyer-push-left', True)) if 'sides' in sys.argv or len(sys.argv) == 4 else ():
        strip = sideways(left)
        px.save(np.concatenate(strip, 1), f'{OUT}/{name}.png'); print(name, strip[0].shape)
    if 'sides' not in sys.argv:
        for name, strip in from_behind().items(): px.save(strip, f'{OUT}/{name}.png'); print(name, strip.shape)
