"""The desk: images 46 to 48, 50 and 52, at the sizes in scenarios/README.md."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from special import plate, cut, flat, cutout, save, polygon, UNIT, job, JOBS
STAND = [(380.5, 356.3), (415, 355.5), (480, 355.5), (515.3, 356.3), (525.8, 372), (526, 376.5), (524, 379), (372, 379), (370, 377), (370, 373.3)]
NECK = (424, 336, 472, 362)                # of the main screen's stand
K = 3                                      # pieces are put together at three times the size

def big(num): return Image.fromarray((plate(num) * 255).round().astype(np.uint8))
def piece(im, l, t, r, b, w, h):           # box in units, size in screen pixels
    return im.resize((round(w * K), round(h * K)), Image.LANCZOS, box=[v * UNIT for v in (l, t, r, b)])
def sheet(num, box):
    rgb = cut(plate(num), box); return rgb
def away(rgb, level=0.10):                 # clear of its plain light background
    from scipy import ndimage as ndi
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]); back = np.median(edge, 0)
    d = np.abs(rgb - back).max(-1)
    return d

@job
def desk():
    im = big('46'); s = 0.607
    left = 448 - 240 / s; top = 350.5 - 210 / s
    room = piece(im, left, top, left + 480 / s, top + 270 / s, 480, 270)
    px = lambda u: (u - left) * s; py = lambda u: (u - top) * s
    # wall behind the side monitors, from the strip of wall under them
    strip = room.crop((0, round(py(320) * K), 480 * K, round(py(348) * K)))
    y = round(py(320) * K) - strip.height; up = True
    while y > py(232) * K - strip.height:
        part = strip.transpose(Image.FLIP_TOP_BOTTOM) if up else strip
        for x0, x1 in ((0, 82), (398, 480)): room.paste(part.crop((x0 * K, 0, x1 * K, part.height)), (x0 * K, y))
        y -= strip.height; up = not up
    # plain desk where the arms stood
    row0, row1 = round(209.5 * K), round(py(366) * K)
    for x0, frm in ((80, 36), (355, 399)): room.paste(room.crop((frm * K, row0, (frm + 45) * K, row1)), (x0 * K, row0))
    def screen(x, y, w, h):                # a monitor whose glass is this big, from the main one, corners kept
        m = 6; F = dict(l=257.5, t=103.3, r=638.5, b=327)
        out = Image.new('RGB', ((w + 2 * m) * K, (h + 2 * m) * K)); c = 14; u = c / 0.78
        W, H = w + 2 * m, h + 2 * m
        xs = [(F['l'], F['l'] + u, 0, c), (F['l'] + u, F['r'] - u, c, W - c), (F['r'] - u, F['r'], W - c, W)]
        ys = [(F['t'], F['t'] + u, 0, c), (F['t'] + u, F['b'] - u, c, H - c), (F['b'] - u, F['b'], H - c, H)]
        for a, b, p, q in xs:
            for d, e, r, t in ys: out.paste(piece(im, a, d, b, e, q - p, t - r), (p * K, r * K))
        room.paste(out, ((x - m) * K, (y - m) * K))
    def stand(cx, bottom, size):           # its neck goes up behind the screen
        l, t, r, b = 369, 354.5, 527, 380
        base = piece(im, l, t, r, b, (r - l) * size, (b - t) * size)
        mask = Image.new('L', base.size, 0); q = lambda X, Y: ((X - l) * size * K, (Y - t) * size * K)
        ImageDraw.Draw(mask).polygon([q(*p) for p in STAND], fill=255)
        neck = piece(im, *NECK, (NECK[2] - NECK[0]) * size, 80)
        room.paste(base, (round((cx - (r - l) * size / 2) * K), round((bottom - (b - t) * size) * K)), mask)
        room.paste(neck, (round((cx - (NECK[2] - NECK[0]) * size / 2) * K), round((bottom - (b - NECK[3]) * size) * K) - neck.height))
    stand(38, 221, 0.42); stand(442, 221, 0.42)
    screen(80, 24, 320, 180); screen(6, 44, 64, 96); screen(410, 44, 64, 96)
    room.save('look/desk3x.png')
    a = flat(np.asarray(room).astype(np.float32) / 255, (480, 270), colours=44, contrast=1.1, lift=3)
    save('desk', 'desk', a)

def units(num, x, y, w, h, row, column):  # a box as read off the overview of these images, 882 wide
    k = 896 / 882; l = (x - column * 886) * k; t = (y - row * 500) * k
    return (l, t, l + w * k, t + h * k)

def solid(rgb, least=0.16, biggest=1500):
    """Colourful or dark things on plain light grey. Small holes are filled."""
    from scipy import ndimage as ndi
    span = rgb.max(-1) - rgb.min(-1); a = (span > least) | (rgb.max(-1) < 0.36)
    lab, n = ndi.label(a); size = ndi.sum(a, lab, range(1, n + 1)); a = np.isin(lab, np.flatnonzero(size > 200) + 1)
    lab, n = ndi.label(~a); size = ndi.sum(~a, lab, range(1, n + 1)); a |= np.isin(lab, np.flatnonzero(size < biggest) + 1)
    return a.astype(np.float32)

@job
def phone():
    from px import make
    views = {}
    foot = {}
    for name, box, middle in (('resting', (915, 145, 275, 215), 1051), ('answered', (1190, 145, 240, 215), 1331)):
        b = units('47', *box, 0, 1); rgb = cut(plate('47'), b); a = solid(rgb); a[(rgb.max(-1) - rgb.min(-1) < 0.05) & (rgb.max(-1) > 0.2) & (np.arange(len(rgb))[:, None] > len(rgb) * 0.88)] = 0
        rgb = np.clip(rgb.mean(-1, keepdims=True) + (rgb - rgb.mean(-1, keepdims=True)) * 1.12, 0, 1) ** 1.3
        ys, xs = np.nonzero(a > 0.5); k = 896 / 882 * UNIT
        views[name] = dict(rgb=rgb, alpha=a, origin=(0, 0), anchor=((middle - box[0]) * k, ys.max() + 1), head=None)
    cell = 202 * 896 / 882 * UNIT / 36
    got = make(views, cell, colours=22, skin=0, contrast=1.1, lift=2, crisp=1.0)
    a, b = np.asarray(got['resting']), np.asarray(got['answered'])
    print(a.shape)
    # ringing: the handset hops off its hooks and back
    hop = b.copy(); rows = a.shape[0]
    im = Image.new('L', (a.shape[1], rows)); f = lambda X, Y: ((X - 1051) * 896 / 882 * UNIT / cell + a.shape[1] / 2, rows - (353 - Y) * 896 / 882 * UNIT / cell)
    ImageDraw.Draw(im).polygon([f(*p) for p in ((966, 228), (966, 180), (990, 152), (1160, 152), (1186, 180), (1186, 232), (1140, 232), (1124, 196), (1032, 196), (1010, 232))], fill=255)
    m = (np.asarray(im) > 128) & (a[..., 3] > 0)
    up = np.roll(m, -1, 0); hop[up] = np.roll(a, -1, 0)[up]
    top = np.zeros((1,) + a.shape[1:], np.uint8)
    strip = np.concatenate([a, hop], 1)
    save('desk', 'phone', got['resting']); save('desk', 'phone-off', got['answered']); save('desk', 'phone-ringing', Image.fromarray(strip))

def paper(num, box, least=0.035, shade=False):
    from scipy import ndimage as ndi
    rgb = cut(plate(num), box); span = rgb.max(-1) - rgb.min(-1); a = (rgb[..., 0] - rgb[..., 2] > least) & (shade | (rgb.max(-1) > 0.78) | (span > 0.17))
    a = ndi.binary_opening(ndi.binary_closing(a, iterations=3), iterations=3); lab, n = ndi.label(a)
    a = ndi.binary_fill_holes(lab == 1 + np.argmax(ndi.sum(a, lab, range(1, n + 1))))
    return rgb, a.astype(np.float32)

@job
def letters():
    for name, box, tall in (('letter', (40, 690, 260, 195), 36), ('letter-read', (585, 690, 258, 192), 35), ('card', (585, 690, 258, 192), 176)):
        rgb, a = paper('48', units('48', *box, 1, 0))
        save('desk', name, cutout(rgb, a, tall, colours=18, contrast=1.1, lift=0))

@job
def catalogue():
    import subprocess, json
    b = units('50', 925, 570, 552, 360, 1, 1); rgb, a = paper('50', b)
    save('desk', 'catalogue', cutout(rgb, a, 33, colours=24, contrast=1.15, lift=0))
    page = cut(plate('50'), units('50', 936, 579, 263, 341, 1, 1))
    page = flat(page, (136, 176), colours=22, contrast=1.1, lift=0).convert('RGBA')
    rgb, a = paper('50', units('50', 1512, 762, 200, 156, 1, 1), shade=True)
    note = cutout(rgb, a, 54, colours=12, contrast=1.3, lift=0)
    page.alpha_composite(note, ((136 - note.width) // 2, 106)); save('desk', 'catalogue-page', page)
    # the entry: the gold frame, its lot number in the game's lettering, and the red circle round it
    rgb, a = paper('50', units('50', 1224, 619, 198, 260, 1, 1)); a[:] = 1
    frame = flat(cut(plate('50'), units('50', 1226.5, 622, 193, 253.5, 1, 1)), (66, 87), colours=20, contrast=1.1, lift=0).convert('RGBA')
    ring = cut(plate('50'), units('50', 1530, 588, 162, 138, 1, 1)); red = ((ring[..., 0] - ring[..., 1]) > 0.18).astype(np.float32)
    from scipy import ndimage as ndi
    red = ndi.binary_dilation(red, iterations=2).astype(np.float32)
    circle = cutout(ring, red, 26, colours=4, accents=0, contrast=1.3, lift=0, least=1, holes=0, solid_at=0.35)
    words = json.loads(subprocess.run(['node', 'letters.mjs', 'LOT', 'XLIV'], capture_output=True, text=True).stdout)
    entry = Image.new('RGBA', (66, 112)); entry.alpha_composite(frame, (0, 9)); d = entry.load()
    for word, y in (('LOT', 30), ('XLIV', 52)):
        rows = words[word]; x0 = (66 - len(rows[0])) // 2
        for j, row in enumerate(rows):
            for i, v in enumerate(row):
                if v: d[x0 + i, y + j - 1] = (43, 32, 30, 255)
    entry.alpha_composite(circle, ((66 - circle.width) // 2, 55 - circle.height // 2)); save('desk', 'catalogue-picture', entry)

@job
def monitors():
    for name, x in (('monitor-target', 1000), ('monitor-map', 1385)):
        rgb = cut(plate('52'), units('52', x, 1003, 322, 483, 2, 1))
        save('desk', name, flat(rgb, (64, 96), colours=20, contrast=1.15, lift=8))

if __name__ == '__main__':
    for name in sys.argv[1:]: JOBS[name]()
