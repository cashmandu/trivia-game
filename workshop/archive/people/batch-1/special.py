"""Pictures that need more than a cut-out: flat textures, effects, strips of debris, and parts put together."""
import os, sys, glob, time
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.color import rgb2lab, lab2rgb
from sklearn.cluster import KMeans
from px import load, make, settle, shrink_crisply, tidy_outline, with_accents, fill_pinholes, UNIT, open_gaps

PLATES = '/tmp/zipin/x/plates/'
JOBS = {}


def job(f):
    JOBS[f.__name__] = f
    return f


def plate(num):
    return np.asarray(Image.open(glob.glob(f'{PLATES}{num}-*.png')[0]).convert('RGB')).astype(np.float32) / 255


def cut(rgb, box):
    """A piece of a plate, box in the 896 x 504 units (fractions allowed)."""
    l, t, r, b = [v * UNIT for v in box]
    size = (round(r - l), round(b - t))
    channels = [np.asarray(Image.fromarray(rgb[..., i]).resize(size, Image.BICUBIC, box=(l, t, r, b))) for i in range(3)]
    return np.clip(np.stack(channels, -1), 0, 1)


def polygon(shape, points, origin=(0, 0)):
    """1 inside. Points in units."""
    mask = Image.new('L', (shape[1] * 4, shape[0] * 4), 0)
    ImageDraw.Draw(mask).polygon([((x * UNIT - origin[0]) * 4, (y * UNIT - origin[1]) * 4) for x, y in points], fill=255)
    return np.asarray(mask.resize((shape[1], shape[0]), Image.BOX)).astype(np.float32) / 255


def paint(small, solid, colours, calm=1.0, accents=6, contrast=1.08, lift=6):
    """Shrunken Lab picture to palette colours."""
    small = small.copy()
    light = 50 + (small[..., 0] - 50) * contrast
    small[..., 0] = np.clip(light + lift * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
    pixels = small[solid]
    count = min(colours, len(np.unique(pixels.round(1), axis=0)))
    palette = KMeans(count, n_init=4, random_state=3).fit(pixels).cluster_centers_
    palette = with_accents(palette, pixels, accents)
    chosen = settle(small, solid, palette, np.full(solid.shape, calm, np.float32), np.zeros(solid.shape, bool), 0, len(palette))
    rgb = np.round(np.clip(lab2rgb(palette[None])[0], 0, 1) * 255).astype(np.uint8)
    art = np.zeros(solid.shape + (4,), np.uint8)
    art[solid] = np.concatenate([rgb[chosen[solid]], np.full((solid.sum(), 1), 255, np.uint8)], 1)
    return Image.fromarray(art)


def flat(rgb, size, colours=30, focus=None, crisp=1.0, **how):
    """A picture with no holes, at exactly this size. focus: a box (0 to 1) whose detail decides where the grid falls."""
    w, h = size
    cell = rgb.shape[0] / h
    wide = round(w * cell)
    if wide != rgb.shape[1]:
        rgb = np.clip(np.stack([np.asarray(Image.fromarray(rgb[..., i]).resize((wide, rgb.shape[0]), Image.BICUBIC)) for i in range(3)], -1), 0, 1)
    lab = rgb2lab(rgb).astype(np.float32)
    solid = np.ones(rgb.shape[:2], np.float32)
    best = None
    steps = [0] if not focus else np.linspace(-0.5, 0.5, 7)
    for dy in steps:
        for dx in steps:
            pad = int(np.ceil(cell)) if focus else 0
            big = np.pad(lab, ((pad, pad), (pad, pad), (0, 0)), mode='edge') if pad else lab
            whole = np.pad(solid, pad, mode='edge') if pad else solid
            box = (pad + dx * cell, pad + dy * cell, pad + dx * cell + wide, pad + dy * cell + rgb.shape[0])
            small, _ = shrink_crisply(big, whole, box, (w, h), cell, crisp)
            if not focus:
                best = (1, small)
                break
            x1, y1, x2, y2 = [round(v) for v in (focus[0] * wide, focus[1] * rgb.shape[0], focus[2] * wide, focus[3] * rgb.shape[0])]
            yy, xx = np.mgrid[y1:y2, x1:x2]
            real = ndi.gaussian_filter(lab[..., 0], cell / 4)[y1:y2, x1:x2]
            near = small[..., 0][np.clip(((yy - dy * cell) / cell).astype(int), 0, h - 1), np.clip(((xx - dx * cell) / cell).astype(int), 0, w - 1)]
            like = np.corrcoef(real.ravel(), near.ravel())[0, 1]
            if best is None or like > best[0]:
                best = (like, small)
    return paint(best[1], np.ones((h, w), bool), colours, **how)


def cutout(rgb, alpha, tall, **how):
    """A cut-out made somewhere other than the sheets of views."""
    ys, xs = np.nonzero(alpha > 0.5)
    cell = (ys.max() + 1 - ys.min()) / tall
    view = dict(rgb=rgb, alpha=alpha, origin=(0, 0), anchor=((xs.min() + xs.max() + 1) / 2, ys.max() + 1), head=None)
    return make({'one': view}, cell, **{**dict(colours=26, skin=0, alone=True), **how})['one']


def save(folder, name, im, metres=None):
    os.makedirs(f'out/{folder}', exist_ok=True)
    im.save(f'out/{folder}/{name}.png')
    size = ''
    if metres:
        size = f', size [{im.width * metres / im.height:.2f}, {metres:.2f}]'
    print(f'{folder}/{name}: {im.width} x {im.height}{size}', flush=True)


@job
def door():
    rgb = plate('27')
    cell = 387 * UNIT / 333            # 2.6 m of door at 128 pixels a metre
    leaf = cut(rgb, (188.6, 68.6, 351.4, 455.6))
    save('door', 'door', flat(leaf, (round(leaf.shape[1] / cell), 333), 26), 2.6)
    outer, hole = (168.2, 50.4, 368.8, 460.2), (187.6, 69.4, 350.6, 470)
    piece = cut(rgb, outer)
    alpha = np.ones(piece.shape[:2], np.float32)
    x1, y1, x2 = [round((v - o) * UNIT) for v, o in ((hole[0], outer[0]), (hole[1], outer[1]), (hole[2], outer[0]))]
    alpha[y1:, x1:x2] = 0
    tall = round(piece.shape[0] / cell)
    save('door', 'door-frame', cutout(piece, alpha, tall, search=False), 2.6 * tall / 333)


@job
def marble():
    neck = [(150, 180), (183, 180), (185.7, 190.5), (189.5, 198.7), (199, 200.3), (213, 201.2), (240, 200.9), (250, 199), (257, 195.8), (260, 189), (263.3, 180), (300, 180), (300, 250), (150, 250)]
    rgb, alpha, origin = load('28', 'front', erase=[neck], gaps=False)
    ys, xs = np.nonzero(alpha > 0.5)
    save('marble-head', 'head', cutout(rgb, alpha, 240), 1.4)
    face = cut(plate('28'), (166.6, 206.6, 280.8, 232.8))
    save('marble-head', 'block', flat(face, (75, 17), 16), 0.206)


@job
def dashboards():
    """Steering wheel and ignition: cropped to where the paint is whole, so they fill the feed edge to edge."""
    rgb = plate('13')
    solid = np.asarray(Image.open('sheet/13.png').convert('RGBA'))[..., 3].astype(np.float32) / 255
    for name, (left, right, bottom) in {'wheel': (624, 845, 184), 'ignition': (338, 556, 203)}.items():
        tall = (right - left) * 180 / 320
        box = (left, bottom - tall, right, bottom)
        piece = cut(rgb, box)
        l, t, r, b = [v * UNIT for v in box]
        alpha = np.asarray(Image.fromarray(solid).resize((piece.shape[1], piece.shape[0]), Image.BICUBIC, box=(l, t, r, b)))
        np.save(f'/tmp/art2/{name}-alpha.npy', alpha)
        lab = rgb2lab(piece).astype(np.float32)
        cell = piece.shape[0] / 180
        small, covered = shrink_crisply(lab, np.maximum(alpha, 1e-3), (0, 0, piece.shape[1], piece.shape[0]), (320, 180), cell)
        mask = tidy_outline(covered > 0.5, 12)
        save('hands', name, paint(small, mask, 28, calm=1.0, lift=8))


@job
def easel():
    rgb, alpha, origin = load('31', 'easel', gaps=False)
    photo = Image.open(f'{PLATES}31-Mona-Lisa-Louvre.jpg').convert('RGB')
    from easel_crop import BOX
    x1, y1, x2, y2 = [round(v * UNIT - o) for v, o in zip((194.4, 126.6, 306.7, 286.6), origin * 2)]
    picture = photo.crop(BOX).resize((x2 - x1, y2 - y1), Image.LANCZOS)
    rgb = rgb.copy(); rgb[y1:y2, x1:x2] = np.asarray(picture).astype(np.float32) / 255
    # one corner of the inner gold lip is bleached: give it the gold from just below
    c1, c2, r1, r2 = [round(v * UNIT - o) for v, o in ((306.6, origin[0]), (308.8, origin[0]), (125.0, origin[1]), (130.0, origin[1]))]
    rgb[r1:r2, c1:c2] = rgb[r2 + 6:r2 + 7, c1:c2]
    alpha = alpha.copy(); alpha[y1:y2, x1:x2] = 1
    save('easel', 'easel', cutout(rgb, alpha, 234, colours=40, accents=0), 1.9)
    l, t, r, b = [round(v * UNIT - o) for v, o in zip((184.3, 116.9, 316.2, 294.4), origin * 2)]
    framed = rgb[t:b, l:r]
    # the bar that holds the painting on the easel hides the middle of the top rail: carry the rail across
    clean = framed.copy()
    x1, x2 = [round((v - 184.3) * UNIT) for v in (227, 273)]
    rows = round(4.2 * UNIT)
    clean[:rows, x1:x2] = framed[:rows, x1 - 6:x1 - 5]
    face = (0.38, 0.17, 0.62, 0.36)
    save('easel', 'mona-lisa', flat(clean, (126, 170), 44, focus=face, crisp=1.3, calm=0.7, lift=9), 1.0)


@job
def pedestal():
    """The stone block under the marble head, as the top of a pedestal made of the same stone."""
    rgb = plate('28')
    top = cut(rgb, (167.2, 206.8, 280.2, 232.4))
    plain = cut(rgb, (169.5, 214, 278, 230))
    plain = np.asarray(Image.fromarray((plain * 255).astype(np.uint8)).resize((top.shape[1], plain.shape[0]), Image.BICUBIC)).astype(np.float32) / 255
    for name, metres in (('pedestal', 1.3), ('pedestal-low', 1.0)):
        rows, k = [top], 0
        while sum(len(r) for r in rows) < metres / 0.9 * top.shape[1]:
            rows.append([plain[:, ::-1], plain[::-1], plain[::-1, ::-1], plain][k % 4]); k += 1
        whole = np.concatenate(rows, 0)[:round(metres / 0.9 * top.shape[1])]
        save('marble-head', name, flat(whole, (75, round(metres * 83.33)), 16, contrast=1.0), metres)


@job
def stem():
    rgb, alpha, origin = load('29', 'stem', gaps=False)
    turn = lambda a, back: np.asarray(Image.fromarray(a.astype(np.float32)).rotate(73.3, Image.BICUBIC, expand=True, fillcolor=back))
    solid = np.clip(turn(alpha, 0), 0, 1)
    from px import clean_edges
    rgb = clean_edges(rgb, alpha)
    colour = np.clip(np.stack([turn(rgb[..., i], 0.5) for i in range(3)], -1), 0, 1)
    save('sunflower', 'stem', cutout(colour, solid, 200, colours=22), 1.65)


@job
def bridge():
    rgb = plate('30')
    # the rail nearest to us, and the edge of the deck under it
    top = lambda x: np.interp(x, [66, 88, 197, 250, 320, 341], [53.3, 53.3, 53.3, 53.0, 52.9, 53.3])
    parts = [
        [(66.4, 54.5), (67.5, 53.3)] + [(x, top(x)) for x in (88, 197, 250, 320, 341)] + [(341, 59.8), (320, 59.8), (250, 60.1), (197, 60), (88, 60.4), (68, 60.4), (66.2, 58.5)],
        [(86, 77), (197, 76.8), (208, 77.1), (250, 77), (341, 77), (341, 84), (320, 83.6), (250, 83.8), (208, 84), (197, 83.6), (88, 84), (86, 84)],
        [(66, 104.6), (341, 104.6), (341, 122.4), (66, 122.4)],
        [(76.9, 51.8), (78.6, 49.5), (86.6, 49.5), (88.2, 51.6), (88.7, 100), (89, 124.4), (77.9, 124.4), (77.7, 100)],
        [(197.2, 51.5), (199, 49.6), (206.6, 49.6), (207.9, 51.6), (208.2, 100), (208.6, 124.4), (198, 124.4), (197.6, 100)],
        [(321.3, 51.8), (323, 49.9), (329.6, 49.9), (331, 51.8), (331.2, 100), (331.4, 124.4), (321.6, 124.4), (321.4, 100)],
    ]
    alpha = np.max([polygon(rgb.shape, p) for p in parts], 0)
    save('bridge', 'rail', cutout(rgb, alpha, 105, search=False, colours=20), 1.26)
    # the deck from above: every board no post stands in front of, laid side by side
    lines = lambda pairs: [((a, 49.1 + 0.893 * a), (b, 49.1 + 0.893 * b)) for a, b in zip(pairs, pairs[1:])]
    boards = lines([100.7, 116.7, 131.5, 146.7, 162.2]) + lines([220.4, 235.6, 251.2, 266.4, 281.9, 296.4])
    order = [0, 4, 2, 7, 5, 1, 8, 3, 6, 0, 7, 4, 1, 5, 2]
    wide, deep = 102, 268
    pieces = []
    for i in order:
        (f1, b1), (f2, b2) = boards[i]
        v, u = np.mgrid[0:deep, 0:wide]
        u, v = (u + 0.5) / wide, (v + 0.5) / deep       # v runs from the far edge to the near one
        y = 90.4 + v * (103.9 - 90.4)
        t = (104.9 - y) / (104.9 - 90)                    # 0 on the near edge, 1 on the far one
        x = t * (b1 + u * (b2 - b1)) + (1 - t) * (f1 + u * (f2 - f1))
        pieces.append(np.stack([ndi.map_coordinates(rgb[..., c], [y * UNIT - 0.5, x * UNIT - 0.5], order=1) for c in range(3)], -1))
    deck = np.concatenate(pieces, 1)
    save('bridge', 'deck', flat(deck, (383, 67), 18), 0.8)


def quarter(num, column, row):
    return plate(num)[row * 378:(row + 1) * 378, column * 672:(column + 1) * 672]


@job
def cracks():
    rgb = quarter('44', 0, 0)
    w, h = 320, 180
    cx, cy, cell = 338, 189, 1.8
    left, top = cx - w * cell / 2, cy - h * cell / 2
    lab = rgb2lab(rgb).astype(np.float32)
    behind = np.stack([ndi.median_filter(lab[..., i], 41) for i in range(3)], -1)
    odd = np.sqrt(((lab - behind) ** 2 * [1, 1.5, 1.5]).sum(2))
    small = np.zeros((h, w, 3), np.float32); solid = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            y1, y2 = max(0, int(top + y * cell)), min(378, int(np.ceil(top + (y + 1) * cell)))
            x1, x2 = max(0, int(left + x * cell)), min(672, int(np.ceil(left + (x + 1) * cell)))
            if y2 <= y1 or x2 <= x1:
                continue
            spot = odd[y1:y2, x1:x2]
            light = (lab - behind)[y1:y2, x1:x2, 0]
            i = np.unravel_index((light if light.max() > 7 else spot).argmax(), spot.shape)
            small[y, x] = lab[y1:y2, x1:x2][i]
            solid[y, x] = np.sort(spot.ravel())[-2:].mean() > 13
    parts, n = ndi.label(solid, np.ones((3, 3)))
    size = ndi.sum(solid, parts, range(1, n + 1))
    solid = np.isin(parts, 1 + np.flatnonzero(size >= 14))
    solid = fill_pinholes(solid, small, 2)
    save('lens', 'cracks', paint(small, solid, 14, calm=0.6, accents=3, contrast=1.25, lift=0))


@job
def blood():
    rgb = quarter('44', 1, 0)
    lab = rgb2lab(rgb).astype(np.float32)
    red = (lab[..., 1] > 11).astype(np.float32)
    small, covered = shrink_crisply(lab, np.maximum(red, 1e-3), (0, 0, 672, 378), (320, 180), 2.1)
    solid = tidy_outline(covered > 0.5, 2)
    solid = fill_pinholes(solid, small, 8)
    save('lens', 'blood', paint(small, solid, 14, accents=3))


@job
def water():
    save('lens', 'water', flat(quarter('44', 0, 1), (320, 180), 30, calm=1.4))


@job
def fire():
    rgb = quarter('44', 1, 1)
    lab = rgb2lab(rgb).astype(np.float32)
    grey = np.median(lab[120:260, 250:450, 0])
    hot = np.hypot(lab[..., 1], lab[..., 2]) > 22
    smoke = lab[..., 0] < grey - 15
    mask = (hot | smoke).astype(np.float32)
    small, covered = shrink_crisply(lab, np.maximum(mask, 1e-3), (0, 0, 672, 378), (320, 180), 2.1)
    solid = tidy_outline(covered > 0.5, 10)
    solid = fill_pinholes(solid, small, 12)
    save('lens', 'fire', paint(small, solid, 26))


@job
def blast():
    rgb = plate('43')
    for i, top in enumerate((0, 252, 504), 1):
        y1, y2 = top + (3 if i > 1 else 0), top + 250
        tall = y2 - y1
        wide = tall * 320 / 180
        left = 674 - wide / 2
        save('windshield', f'blast-{i}', flat(rgb[y1:y2, round(left):round(left + wide)], (320, 180), 40))


@job
def crate_inside():
    rgb = plate('41')[:, 676:]
    save('shipping-crate', 'inside', flat(rgb[30:30 + round(rgb.shape[1] * 180 / 320)], (320, 180), 30))


@job
def portrait():
    rgb = plate('01')
    x, y, side = 410, 40, 540
    face = ((530 - x) / side, (255 - y) / side, (745 - x) / side, (470 - y) / side)
    save('carter', 'portrait', flat(rgb[y:y + side, x:x + side], (26, 26), 24, focus=face, crisp=1.6, calm=0.3, contrast=1.12, lift=4))


@job
def invitation():
    rgb = plate('49')
    save('invitation', 'melting-watch', flat(rgb[:, 160:160 + round(756 * 148 / 110)], (148, 110), 36))


def strip(pieces, tall, **how):
    """Pieces side by side in equal frames, each in the middle of its frame, one palette."""
    views = {}
    biggest = max((np.nonzero(a > 0.5)[0].max() + 1 - np.nonzero(a > 0.5)[0].min()) for _, a in pieces)
    for i, (rgb, alpha) in enumerate(pieces):
        ys, xs = np.nonzero(alpha > 0.5)
        views[i] = dict(rgb=rgb, alpha=alpha, origin=(0, 0), anchor=((xs.min() + xs.max() + 1) / 2, ys.max() + 1), head=None)
    art = make(views, biggest / tall, **{**dict(colours=16, skin=0, alone=True, search=False, accents=0, least=4), **how})
    w, h = max(im.width for im in art.values()), max(im.height for im in art.values())
    out = Image.new('RGBA', (w * len(art), h))
    for i, im in art.items():
        out.paste(im, (i * w + (w - im.width) // 2, (h - im.height) // 2))
    return out


def separate(num, view, least=150, **how):
    """Every loose piece of a view on its own."""
    rgb, alpha, _ = load(num, view, gaps=False, **how)
    parts, n = ndi.label(alpha > 0.5, np.ones((3, 3)))
    found = []
    for i, box in enumerate(ndi.find_objects(parts), 1):
        mask = parts[box] == i
        if mask.sum() < least:
            continue
        grown = tuple(slice(max(0, s.start - 4), s.stop + 4) for s in box)
        found.append((rgb[grown], np.where(ndi.binary_dilation(parts[grown] == i, iterations=2), alpha[grown], 0)))
    return found


@job
def debris():
    for name, tall in (('marble', 26), ('splinters', 34), ('crystals', 26), ('paper', 22), ('brass', 34)):
        pieces = separate('45', name)
        im = strip(pieces, tall)
        save('debris', name, im)
        print('   frames', len(pieces), 'each', im.width // len(pieces), 'x', im.height)


@job
def piano_keys():
    """The loose keys beside the piano, as a strip of flying pieces. They stand on plain grey, so grey joined to the edge is the background."""
    whole = plate('35')
    pieces = []
    for box, corners in (
        ((562, 366, 650, 452), [(562, 366), (650, 366), (650, 384), (622, 412), (621, 430), (606, 452), (562, 452)]),
        ((618, 370, 660, 460), [(645, 370), (660, 370), (660, 384), (648, 425), (647, 440), (640, 460), (618, 460), (618, 425), (622.5, 412), (632, 394)]),
        ((640, 372, 672, 464), [(658, 372), (672, 372), (672, 400), (664, 464), (642, 464), (642, 437.5), (649, 437), (652, 400), (656, 385)]),
        ((668, 370, 726, 462), [(668, 370), (690, 370), (706, 418), (726, 440), (726, 462), (690, 462), (668, 440)]),
        ((694, 364, 810, 452), [(694, 364), (752, 364), (810, 420), (810, 440), (745, 452), (738, 452), (716, 432), (716, 415), (722, 414), (694, 385)]),
    ):
        part = cut(whole, box)
        inside = polygon(part.shape, corners, (box[0] * UNIT, box[1] * UNIT))
        spread = part.max(-1) - part.min(-1)
        plain = ((spread < 0.045) & (part.min(-1) > 0.55)) | (inside < 0.5)
        plain = np.pad(plain, 1, constant_values=True)
        groups, _ = ndi.label(plain)
        back = (groups == groups[0, 0])[1:-1, 1:-1]
        solid = ndi.binary_opening(~back, iterations=1)
        groups, n = ndi.label(solid)
        solid = groups == 1 + np.argmax(ndi.sum(solid, groups, range(1, n + 1)))
        pieces.append((part, ndi.gaussian_filter(solid.astype(np.float32), 0.7)))
    im = strip(pieces, 34)
    save('debris', 'piano-keys', im)
    save('piano', 'key', cutout(*pieces[2], 80, colours=14, accents=0), 0.5)
    print('   frames', len(pieces), 'each', im.width // len(pieces), 'x', im.height)


@job
def roller():
    """One roller of the canvas machine on its own, and a plain stretch of its canvas."""
    rgb = plate('32')
    box = (120, 88, 190, 392)
    part = cut(rgb, box)
    outline = [(148.5, 88), (160, 88), (160, 98), (180, 99.5), (181, 107), (170, 113.5), (170, 120), (174.3, 121), (173.6, 356), (168, 359), (168, 364), (181.5, 365.5), (181, 373.5), (160, 380), (159.5, 392), (149.5, 392), (149.5, 380), (128.5, 374), (128, 366), (141, 362), (141, 358), (135.6, 355), (134.6, 121), (140.5, 120), (140.5, 114), (128, 107.5), (128, 100), (148.5, 97.5)]
    save('rollers', 'roller', cutout(part, polygon(part.shape, outline, (box[0] * UNIT, box[1] * UNIT)), 220), 2.2)
    sheet = cut(rgb, (200, 146, 317, 326))
    save('rollers', 'canvas', flat(sheet, (109, 168), 14, contrast=1.0), 2.0)


def stacked(piece, times):
    """A taller surface of the same stuff: the piece again and again, every other one upside down, so that the rows meet."""
    return np.concatenate([piece[::-1] if i % 2 else piece for i in range(times)], 0)


@job
def salon_parts():
    """Surfaces for the boxes in the salon's disasters: the inside of the bell and the iron of the press."""
    rgb = plate('34')
    # The bell from below, unrolled: a quarter of the way round, from its lip up to the dark.
    middle, lip, dark = (489.5 * UNIT, 256 * UNIT), 146 * UNIT, 52 * UNIT
    wide, tall = 600, 1150
    turn, up = np.meshgrid(np.radians(np.linspace(190, 280, wide)), np.linspace(1, 0, tall) ** 1.3)
    far = lip + (dark - lip) * up
    spots = [middle[1] + far * np.sin(turn), middle[0] + far * np.cos(turn)]
    wall = np.stack([ndi.map_coordinates(rgb[..., i], spots, order=1) for i in range(3)], -1)
    save('bell', 'wall', flat(wall, (150, 288), 24, contrast=1.0), 2.3)
    rgb = plate('33')
    left, right, top, slope, tall = 192, 292, 412, 0.158, 21
    rows = [cut(rgb, (x, top - (x - left) * slope, x + 2, top - (x - left) * slope + tall)) for x in range(left, right, 2)]
    edge = np.concatenate(rows, 1)
    save('press', 'edge', flat(edge, (88, 20), 18, contrast=1.0), 0.2)
    face = edge[5:-1]
    save('press', 'face', flat(np.concatenate([face[:, ::(-1) ** (i // 2)][::(-1) ** i] for i in range(7)], 0)[:face.shape[1]], (88, 88), 18, contrast=1.0), 0.88)
    post = cut(rgb, (107.4, 316, 129.4, 380))
    save('press', 'post', flat(stacked(post, 8)[:round(post.shape[1] * 23)], (10, 230), 10, contrast=1.0), 2.3)


def flattened(rgb, corners, size):
    """A flat face seen at an angle, straightened: corners in plate pixels, top left first, going round clockwise."""
    from skimage.transform import ProjectiveTransform, warp
    w, h = size
    turn = ProjectiveTransform()
    turn.estimate(np.array([(0, 0), (w, 0), (w, h), (0, h)], float), np.array(corners, float))
    return warp(rgb, turn, output_shape=(h, w), order=1).astype(np.float32)


@job
def crate():
    """The crocodile's crate, face by face. 1.8 x 1.3 x 1.2 metres."""
    rgb = plate('37')
    for name, corners, metres, colours in (
        ('crate-front', [(97, 112), (536, 170), (532, 345), (100, 262)], (1.8, 1.3), 24),
        ('crate-end', [(537, 170), (606, 127), (603, 289), (533, 345)], (1.2, 1.3), 24),
        ('crate-top', [(205, 74), (606, 120), (538, 163), (97, 110)], (1.8, 1.2), 22),
        ('crate-inside', [(764, 119), (1184, 171), (1180, 340), (768, 261)], (1.8, 1.3), 26),
    ):
        big = flattened(rgb, corners, (round(metres[0] * 400), round(metres[1] * 400)))
        save('crocodile', name, flat(big, (round(metres[0] * 100), round(metres[1] * 100)), colours), metres[1])


@job
def hanging():
    """The chandelier and the piano without what holds them up, which stays behind when they fall."""
    body = np.asarray(Image.open('out/chandelier/chandelier.png').convert('RGBA'))
    save('chandelier', 'body', Image.fromarray(body[26:]), 144 / 81)
    piano = np.asarray(Image.open('out/piano/piano.png').convert('RGBA')).copy()
    for a, b in ((52, 60), (124, 131)):
        piano[:16, a:b] = piano[17, a:b]
    save('piano', 'strapped', Image.fromarray(piano), 2.1)


def chain(metres):
    """Chain and ceiling rose, any length: its own links again and again."""
    body = np.asarray(Image.open('out/chandelier/chandelier.png').convert('RGBA'))
    rows = max(12, round(metres * 81))
    out = np.zeros((rows, body.shape[1], 4), np.uint8)
    for r in range(rows):
        out[rows - 1 - r] = body[18 + (7 - r) % 8]
    out[:10] = body[:10]
    used = np.flatnonzero(out[..., 3].any(0)); middle = body.shape[1] // 2
    half = max(middle - used[0], used[-1] + 1 - middle)
    return Image.fromarray(out[:, middle - half:middle + half])


def straps(metres):
    """The piano's four straps, carried on upward."""
    piano = np.asarray(Image.open('out/piano/strapped.png').convert('RGBA'))
    return Image.fromarray(np.repeat(piano[2:3], max(1, round(metres * piano.shape[0] / 2.1)), 0))


@job
def seat_row():
    """Six of the red chairs side by side, from behind: 3.4 metres."""
    chair = Image.open('out/auction/chair-back.png').convert('RGBA')
    page = Image.new('RGBA', (312, chair.height), (0, 0, 0, 0))
    for i in range(6):
        page.paste(chair, (round(i * 52 + (52 - chair.width) / 2), 0))
    save('auction', 'seat-row', page, 1.0)


if __name__ == '__main__':
    for name in sys.argv[1:] or JOBS:
        t = time.time(); JOBS[name](); print(f'   {name} took {time.time() - t:.0f} s', flush=True)
