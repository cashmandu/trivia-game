"""Flat pieces of the rooms: walls, floors and ceilings that repeat to fit any size, and what hangs on them.

Every wall comes in layers from the floor up: a low piece with the skirting, a middle that repeats upward, and a top.
"""
import sys, time
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from special import plate, flat, flattened, save, cutout, polygon, UNIT
import special

PPM = 83.33
JOBS = {}


def job(f):
    JOBS[f.__name__] = f
    return f


def even(rgb, spread, strength=1.0, light=None):
    """Takes out pools of light and shade: what is left is the material, evenly lit."""
    grey = rgb.mean(2)
    slow = ndi.gaussian_filter(grey, spread, mode='nearest')
    goal = np.median(grey) if light is None else light
    return np.clip(rgb * ((goal / np.maximum(slow, 0.02)) ** strength)[..., None], 0, 1).astype(np.float32)


def one_colour(rgb, spread, strength=1.0):
    """The same for colour casts, such as cold daylight on one side."""
    return np.stack([even(rgb[..., [i] * 3], spread, strength)[..., 0] for i in range(3)], -1)


def grab(num, box):
    """A straight piece of a plate, in its own pixels."""
    l, t, r, b = box
    return plate(num)[t:b, l:r].copy()


def sized(rgb, metres, ppm=PPM):
    return round(metres[0] * ppm), round(metres[1] * ppm)


def tile(folder, name, rgb, metres, colours=20, **how):
    save(folder, name, flat(rgb, sized(rgb, metres), colours, **{**dict(contrast=1.0, accents=3, calm=0.8), **how}), metres[1])


def fit(piece, h, w):
    return np.clip(np.stack([np.asarray(Image.fromarray(piece[..., i]).resize((w, h), Image.BICUBIC)) for i in range(3)], -1), 0, 1)


def bond(blocks, w, h, across):
    """Blocks of one size laid like bricks, each row half a block along from the last."""
    rows = []
    for i in range(0, len(blocks), across):
        row = np.concatenate([fit(b, h, w) for b in blocks[i:i + across]], 1)
        rows.append(np.roll(row, w // 2 if (i // across) % 2 else 0, 1))
    return np.concatenate(rows, 0)


def ground(num, mid, horizon, f, eye, x0, x1, z0, z1, ppm):
    """Floor seen from above: x0 to x1 across and z0 to z1 away, in metres."""
    rgb = plate(num); w, h = round((x1 - x0) * ppm), round((z1 - z0) * ppm)
    u, v = np.meshgrid(x0 + (np.arange(w) + .5) / ppm, z1 - (np.arange(h) + .5) / ppm)
    spots = [horizon + f * eye / v, mid + f * u / v]
    return np.stack([ndi.map_coordinates(rgb[..., c], spots, order=1, mode='nearest') for c in range(3)], -1).astype(np.float32)


def level(blocks, keep=0.35):
    """The same stone in different light: bring every block close to the same brightness."""
    goal = np.median([np.median(b.mean(2)) for b in blocks])
    return [np.clip(even(b, 40, 0.8) * (goal / np.median(b.mean(2))) ** (1 - keep), 0, 1) for b in blocks]


@job
def stone():
    """17: eight blocks of the wall around the opening."""
    blocks = []
    for y in (36, 207, 378, 550):
        blocks += [grab('17', (0, y, 133, y + 86)), grab('17', (1209, y, 1344, y + 86))]
    tile('rooms', 'stone', bond(level(blocks), 138, 86, 2), (2.2, 2.74), 18)
    base = np.concatenate([grab('17', (1167, 637, 1344, 720)), grab('17', (1167, 637, 1344, 720))[:, ::-1]], 1)
    tile('rooms', 'stone-base', even(base, 60), (2.8, 0.66), 14)


@job
def hall_trim():
    """15: the wooden skirting between the doors, and the moulding under the skylight."""
    piece = grab('15', (606, 603, 739, 641))
    tile('rooms', 'skirting', even(np.concatenate([piece, piece[:, ::-1]], 1), 40), (2.08, 0.3), 12)
    piece = grab('15', (400, 68, 940, 136))
    low = np.median(piece[:, 100:440], axis=1, keepdims=True)
    piece = np.clip(low + (piece - ndi.gaussian_filter(piece, (0, 60, 0)))[:, :266], 0, 1)
    tile('rooms', 'cornice', np.concatenate([piece, piece[:, ::-1]], 1), (4.16, 0.53), 16)


@job
def walnut():
    """17: the two side panels of the back wall."""
    def pair(y1, y2, spread, flip=False):
        a, b = grab('17', (425, y1, 563, y2)), grab('17', (781, y1, 919, y2))
        both = np.concatenate([a, b], 1)
        if flip:
            both = np.concatenate([both, both[::-1]], 0)
        return even(both, spread, 0.85, 0.24)
    tile('rooms', 'walnut-low', pair(470, 545, 60), (2.94, 0.8), 22, contrast=1.05)
    tile('rooms', 'walnut', pair(250, 470, 60, True), (2.94, 4.68), 22, contrast=1.05)
    tile('rooms', 'walnut-top', pair(224, 250, 60), (2.94, 0.28), 18, contrast=1.05)


@job
def panelling():
    """19: the carved wall on the right, straightened. 2.7 metres of it, 3.2 high."""
    big = flattened(plate('19'), [(1096, 181), (1208, 97), (1204, 648), (1099, 580)], (540, 640))[:, 16:414]
    whole = even(big, 90, 0.8)
    tile('rooms', 'panelling', whole, (2.0, 3.2), 26, contrast=1.05)
    rail = round(640 * 0.725)
    tile('rooms', 'wainscot', whole[rail:], (2.0, 3.2 * (640 - rail) / 640), 22, contrast=1.05)


@job
def cream():
    """20: the gold-lined panels either side of the stage."""
    def piece(y1, y2, flip=False):
        a = grab('20', (884, y1, 958, y2))
        both = np.concatenate([a, a[:, ::-1]], 1)
        return even(np.concatenate([both, both[::-1]], 0) if flip else both, 50, 0.7, 0.55)
    tile('rooms', 'cream-low', piece(398, 443), (1.98, 0.6), 18)
    tile('rooms', 'cream', piece(205, 398, True), (1.98, 5.14), 18)
    tile('rooms', 'cream-top', piece(110, 205), (1.98, 1.27), 20)
    front = grab('20', (806, 474, 834, 530))


@job
def parquet():
    """16: the herringbone floor, seen from above."""
    big = ground('16', 672, 392, 780, 1.5, -1.6, 1.6, 3.25, 6.0, 250)
    part = one_colour(big, 45)
    grey = part.mean(2) - ndi.gaussian_filter(part.mean(2), 20)
    def alike(shift, axis):
        a = grey[430:688, 385:520]
        return np.corrcoef(a[shift:].ravel(), a[:-shift].ravel())[0, 1]
    best = max(range(22, 60), key=lambda s: alike(s, 0))
    print('   step', best, round(alike(best, 0), 2))
    rows = best * round(330 / best)
    top = 688 - rows
    piece = part[top:688, 160:640]
    # the last two centimetres fade into the row they meet
    tile('rooms', 'parquet', piece, (1.92, rows / 250), 18, contrast=1.05)


@job
def checker():
    """15: the marble floor, seen from above: 2 by 2 diamonds."""
    from skimage.transform import ProjectiveTransform, warp
    seen = {(-4, 0): 399, (-2, 0): 535, (0, 0): 672, (2, 0): 809, (4, 0): 945, (-3, 1): 478, (-1, 1): 608, (1, 1): 736, (3, 1): 866, (5, 1): 994, (-2, 2): 548, (0, 2): 672, (2, 2): 795, (4, 2): 918, (-3, 3): 496, (-1, 3): 612, (1, 3): 731, (3, 3): 847}
    rows = {0: 745.6, 1: 728.4, 2: 714, 3: 700.4}
    turn = ProjectiveTransform.from_estimate(np.array(list(seen), float), np.array([(x, rows[v]) for (u, v), x in seen.items()], float))
    n = 120
    v, u = np.mgrid[0:2 * n, 0:2 * n]
    spots = turn(np.stack([(u.ravel() + .5) / n * 2 - 2, 3.6 - (v.ravel() + .5) / n * 2 * 0.9 * 2 / 2], 1)) if False else turn(np.stack([(u.ravel() + .5) / n * 2 - 2, 4 - (v.ravel() + .5) / n * 2], 1))
    rgb = plate('15')
    big = np.stack([ndi.map_coordinates(rgb[..., c], [spots[:, 1], spots[:, 0]], order=1).reshape(2 * n, 2 * n) for c in range(3)], -1).astype(np.float32)
    # light and dark stones are evened apart, so that the pattern stays
    vv, uu = (v + .5) / n * 2, (u + .5) / n * 2
    pale = (np.floor((uu + vv) / 2) + np.floor((uu - vv) / 2)) % 2 == 0
    grey = big.mean(2); light = pale if grey[pale].mean() > grey[~pale].mean() else ~pale
    for which in (light, ~light):
        share = ndi.gaussian_filter(which.astype(np.float32), 25)
        slow = ndi.gaussian_filter(grey * which, 25) / np.maximum(share, 1e-3)
        big[which] = np.clip(big[which] * (np.median(grey[which]) / slow[which])[:, None], 0, 1)
    tile('rooms', 'marble-floor', one_colour(big, 60, 0.6), (1.44, 1.44), 18)


@job
def slabs():
    """19: eight stones of the salon floor."""
    at = lambda *p: [(100 + x / 1.5, 560 + (y - 741) / 1.5) for x, y in p]
    quads = [at((872, 911), (1100, 921), (1106, 980), (846, 969)), at((1100, 921), (1338, 930), (1376, 991), (1106, 980)), at((793, 864), (993, 870), (985, 915), (761, 908)),
             at((993, 870), (1201, 877), (1218, 923), (985, 915)), at((1201, 877), (1415, 885), (1460, 932), (1218, 923)), at((602, 858), (793, 864), (761, 908), (547, 900)),
             at((436, 897), (652, 904), (597, 959), (357, 948)), at((652, 904), (872, 911), (846, 969), (597, 959))]
    rgb = plate('19')
    blocks = [flattened(rgb, q, (216, 144)) for q in quads]
    blocks[-1] = blocks[0][::-1, ::-1]     # this one has a lamp reflected in it
    tile('rooms', 'slabs', bond(level(blocks), 216, 144, 2), (1.8, 2.4), 16)


@job
def curtain():
    piece = even(grab('19', (856, 272, 960, 496)), 60, 0.7, 0.16)
    save('rooms', 'curtain', flat(piece, (133, 225), 20, contrast=1.05, lift=8), 2.7)
    # the stage's are taller: the same folds, drawn out
    save('rooms', 'stage-curtain', flat(fit(piece[:, 3:-3], 1020, 270), (150, 567), 20, contrast=1.05, lift=8), 6.8)


@job
def plaster():
    """17: the plain middle of the ceiling."""
    piece = even(grab('17', (470, 98, 870, 168)), 30)
    piece = np.concatenate([piece, piece[::-1]], 0); piece = np.concatenate([piece, piece[:, ::-1]], 1)
    tile('rooms', 'plaster', piece, (8, 1.4 * 2), 5, accents=0, calm=2.0)


@job
def fittings():
    rgb = plate('15')
    box = (652, 330, 692, 410)
    part = np.clip(fit(rgb[box[1]:box[3], box[0]:box[2]], 640, 320), 0, 1)
    shape = [(662.5, 339), (664, 338), (681, 338), (682, 339), (682, 356.5), (684, 357), (684, 383), (682, 384), (682, 400), (680.5, 401.3), (664, 401.3), (662.5, 400), (662.5, 384), (660.3, 383), (660.3, 357), (662.5, 356.5)]
    from PIL import ImageDraw
    mask = Image.new('L', (320, 640), 0); ImageDraw.Draw(mask).polygon([((x - box[0]) * 8, (y - box[1]) * 8) for x, y in shape], fill=255)
    save('rooms', 'wall-light', cutout(part, np.asarray(mask).astype(np.float32) / 255, 52, colours=14, accents=0), 0.5)
    window = flattened(plate('20'), [(107, 9), (189, 54), (189, 291), (107, 267)], (330, 690))
    save('rooms', 'window', flat(window, (92, 192), 22), 2.3)


@job
def facade():
    """14: the front of the museum, without its sky. 21 metres wide and 8.4 high."""
    rgb = plate('14')[2:540]
    lab = special.rgb2lab(rgb)
    sky = (lab[..., 2] < -3) & (lab[..., 0] < 32)
    parts, n = ndi.label(sky)
    keep = [i for i in range(1, n + 1) if (parts[0] == i).any() and ((parts == i)[:, :3].any() or (parts == i)[:, -3:].any())]
    sky = np.isin(parts, keep)
    print('   sky', sky.mean())
    yy, xx = np.mgrid[:538, :1344]
    sky |= ((xx < 268) & (yy < 283)) | ((xx > 1074) & (yy < 283)) | (((xx < 240) | (xx > 1104)) & (yy < 283))
    solid = ~sky
    lit = even(rgb, 110, 0.55)
    from px import shrink_crisply
    small, covered = shrink_crisply(special.rgb2lab(lit).astype(np.float32), np.maximum(solid.astype(np.float32), 1e-3), (0, 0, 1344, 538), (1344, 538), 1.0)
    im = special.paint(small, covered > 0.5, 40, contrast=1.05)
    save('rooms', 'facade', im, 8.4)


def mirrored(piece, across=True, down=True):
    """A piece beside its own reflection, so that its edges meet."""
    if across:
        piece = np.concatenate([piece, piece[:, ::-1]], 1)
    return np.concatenate([piece, piece[::-1]], 0) if down else piece


def dry(rgb, most=1.12):
    """Without the lamps mirrored in the wet: nothing much brighter than the stone around it."""
    grey = rgb.mean(2); roof = np.median(grey) * most
    return np.clip(rgb * np.minimum(1, (roof / np.maximum(grey, 0.02)) ** 0.8)[..., None], 0, 1)


@job
def outside():
    """14: the pavement and the wet street, seen from above."""
    big = ground('14', 672, 500, 900, 1.6, -6, 6, 5.71, 17.7, 100)
    row = lambda y: round((y - 603) / 60 * 104)     # measured on a smaller print of the same view
    at = lambda x1, y1, x2, y2: np.rot90(big[row(y1):row(y2), round(x1 * 1.732):round(x2 * 1.732)])
    slabs = [dry(one_colour(p, 60, 0.7)) for p in (at(170, 698, 221, 775), at(233, 745, 272, 860), at(416, 690, 460, 795), at(470, 692, 519, 832))]
    slabs = [np.clip(p * (0.42 / p.mean()), 0, 1) for p in slabs]
    line = lambda p: np.where(np.pad(np.zeros((116, 236, 1)), ((0, 4), (4, 0), (0, 0)), constant_values=1) > 0, p * 0.62, p)
    laid = [line(fit(p, 120, 240)) for p in slabs + [slabs[2][::-1], slabs[3][:, ::-1], slabs[1][::-1, ::-1], slabs[0][:, ::-1]]]
    tile('rooms', 'pavement', bond(laid, 240, 120, 2), (2.4, 2.4), 16)
    near = big[row(1075):row(1150), 185:360]
    tile('rooms', 'street', mirrored(dry(one_colour(near, 40, 0.9))), (3.5, near.shape[0] / 50), 16)


@job
def pond():
    """18: the dark water between the lilies and the wall."""
    big = ground('18', 672, 410, 900, 1.6, -3.5, 3.5, 5.2, 9, 100)
    tile('rooms', 'pond', mirrored(one_colour(big[0:195, 92:205], 40, 0.7)), (2.4, 3.9), 14)


@job
def hall():
    """20: the runner down the aisle, and the steps up to the stage."""
    runner = flattened(plate('20'), [(607, 540), (737, 540), (856, 754), (492, 754)], (320, 420))
    tile('rooms', 'runner', np.rot90(mirrored(one_colour(runner, 70, 0.9), False)), (4.2, 1.6), 12)
    steps = grab('20', (608, 491, 736, 531))
    tile('rooms', 'steps', steps, (1.6, 0.6), 14)


def straight(num, corners, wide, tall):
    """A flat face seen at an angle, corners in the 896 x 504 units, top left first."""
    return flattened(plate(num), [(x * UNIT, y * UNIT) for x, y in corners], (wide, tall))


@job
def cloakroom():
    """21: green tiles, the wall of coats and one panel of the counter."""
    four = straight('21', [(326, 133), (378.7, 139.6), (378.7, 203.8), (326, 201.6)], 240, 240)
    goal = np.median(four, (0, 1)) * 1.8
    for y in range(4):
        for x in range(4):
            t = four[y * 60:y * 60 + 60, x * 60:x * 60 + 60]; mid = np.median(t, (0, 1))
            t *= (goal / mid) ** 0.8 * 1.15
    tile('rooms', 'green-tiles', np.clip(four, 0, 1), (0.48, 0.48), 16)
    coats = straight('21', [(1, 79), (498, 141), (498, 363), (1, 417)], 1260, 750)
    save('rooms', 'coats', flat(np.clip(coats * 1.15, 0, 1), (350, 208), 36, contrast=1.05, lift=8), 2.5)
    save('rooms', 'counter', flat(straight('21', [(588, 392), (755, 371), (755, 489), (588, 503)], 480, 320), (120, 80), 18, contrast=1.05), 0.96)

@job
def stairs():
    """22: one step, its front and its top, 2.8 m wide, with the red runner."""
    save('rooms', 'step-front', flat(np.clip(straight('22', [(494, 455.5), (849, 455.5), (849, 473), (493, 473)], 932, 56) * 1.7, 0, 1), (233, 14), 14, contrast=1.05), 0.17)
    save('rooms', 'step-top', flat(straight('22', [(500, 441), (843, 441), (849, 454.5), (494, 454.5)], 932, 100), (233, 25), 14, contrast=1.05), 0.3)

@job
def port():
    """23 and 24: the harbour far off, and the gate before and after."""
    view = plate('23')[:round(262 * UNIT)]
    save('rooms', 'harbour', flat(view, (448, 131), 40, contrast=1.1, lift=8))
    for name, top, bottom in (('gate-shut', 0, 250), ('gate-broken', 253, 503)):
        piece = plate('24')[round(top * UNIT):round(bottom * UNIT)]
        save('rooms', name, flat(piece, (640, 179), 36, contrast=1.1, lift=8))

@job
def car():
    """25: the inside of the car over the whole feed, clear where the glass and the mirror are."""
    glass = [(40, 76), (46, 64), (60, 58), (110, 55), (250, 53), (346, 52), (356, 59), (372, 61.5), (421, 61.5), (423, 80), (380, 81), (358, 85), (350, 100), (349, 128), (356, 137), (420, 141), (430, 149), (468, 149), (480, 142), (540, 138), (550, 130), (552, 92), (546, 83), (526, 80), (526, 62), (540, 57), (552, 52), (660, 55), (820, 57), (855, 62), (866, 72), (864, 90), (840, 140), (800, 200), (770, 250), (748, 278), (725, 290), (700, 290), (560, 284), (446, 280), (380, 281), (300, 283), (250, 277), (225, 272), (190, 270), (172, 274), (160, 281), (150, 268), (100, 180), (60, 115)]
    mirror = [(368, 87), (450, 84), (536, 85), (543, 92), (541, 126), (530, 133), (446, 136), (366, 134), (356, 127), (358, 95)]
    rgb = plate('25'); whole = rgb.shape[:2]
    clear = np.maximum(polygon(whole, glass), polygon(whole, mirror))
    dark = rgb * (1 - clear[..., None])          # so no street mixes into the frame round the glass
    a = np.asarray(flat(np.clip(dark * 1.1, 0, 1), (320, 180), 30, contrast=1.05, lift=8).convert('RGBA')).copy()
    a[np.asarray(Image.fromarray((clear * 255).astype(np.uint8)).resize((320, 180), Image.BOX)) > 127] = 0
    save('rooms', 'car-inside', Image.fromarray(a))

if __name__ == '__main__':
    for name in sys.argv[1:] or JOBS:
        t = time.time(); JOBS[name](); print(f'   {name} took {time.time() - t:.0f} s', flush=True)
