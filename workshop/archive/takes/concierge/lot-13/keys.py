"""The concierge types: both hands on the keys of his keyboard, on the counter between him and Carter.

A person is a flat picture that stands behind the counter, and hands in that picture can never lie on something in front
of it. So he has two pictures, both made of his own sleeves and gloves:

  concierge-list-types    him from the front, with his arms bent, and without his forearms
  concierge-hands         his forearms and hands, four pictures: still, one hand down, the other hand down, both a bit in
  concierge-list-to-types on the way from standing to typing, three pictures

The hands lie in the room the way forearms do, as a panel that leans back from the keys to his elbows ("concierge's
hands" in stage.json). It is drawn so that both fit together from where Carter stands at the counter, and because it lies
where the arms would be, they also do from anywhere else. His computer hides most of the hands from her: she sees one
forearm go behind it, and the edge of a glove.

  ART=<the original's art folder> PLATES=<Cashus's pictures as png> python3 keys.py <the art folder of Lot 13>

It prints what stage.json needs. If he, Carter or the keyboard moves, change HE, EYE, KEYS or SIDE and run it again.
"""
import math
from c19 import *

HE, EYE = (1.95, 11.6), (1.75, 1.6, 10.05)     # where he stands, and her eye: east, (up,) north
KEYS = 0.45, 1.079                             # where the tips of his fingers are: metres in front of him, and how high
SIDE = 0.14                                    # metres that they are to the right of him, as she sees him, because his keyboard is
ELBOWS = 0.0, 1.18                             # the same for his elbows
WIDE, ACROSS = 0.66, 112                       # metres of the panel, and its pixels in a metre: as large on the screen as his own
PX = 1 / 83.333                                # metres of one of his pixels

# his left arm in C19, bent in front of him, and its hand
SLEEVE = [(218,181),(228,182),(231,190),(234,205),(237,220),(240,237),(243,252),(246,267),(248,281),(250.5,287),(250.5,294),(249,300),(245,309),(240,315),(230,323),(220,331),(212,336),(206,340),(199,345),(195,345.5),(190,343),(187,337),
          (197,333),(196,325),(193,317),(190,310),(186,307.5),(181,307),(190,301),(200,297),(206,294),(208,290),(208,275),(208,262),(209,245),(211,225),(214,205)]
GLOVE = [(144,313),(148,310),(156,307),(166,305),(176,306.5),(184,307.5),(189,310),(193,317),(196,325),(197.5,332),(192,335),(186,336),(180,340),(172,343.5),(164,343),(160,339),(156,335),(153,329),(151,325),(147,324),(145,320),(148,317.5),(145,316)]
ELBOW, FROM, TO = (236, 290), (238, 285), (222, 303)   # what it bends about, and between which places it eases in
DOWN, NEARER = -33, 0.17                       # degrees that the forearm goes down to the keys, and how much larger it gets on the way to us
WRIST = (190, 322)
GOES_ALONG = 0.3                               # how much of a hand's turn its forearm makes as well
MIDDLE = 147.5                                 # his middle, where the other arm is mirrored

def eased(piece, degrees=DOWN, grows=NEARER, part=None):
    """The arm with its forearm turned down and coming towards us. part: only what lies further along it than that, 0 to 1, or less far if below 0."""
    rgb, solid = piece; ax, ay = ELBOW[0] + PAD, ELBOW[1] + PAD
    s, e = np.array(FROM, float) + PAD, np.array(TO, float) + PAD; d = e - s; length = (d ** 2).sum()
    Y, X = np.mgrid[:SHAPE[0], :SHAPE[1]].astype(np.float32); px, py = X.copy(), Y.copy()
    for _ in range(16):
        w = np.clip(((px - s[0]) * d[0] + (py - s[1]) * d[1]) / length, 0, 1); w = w * w * (3 - 2 * w)
        t = -np.radians(degrees) * w; c, n, k = np.cos(t), np.sin(t), 1 / (1 + grows * w)
        px, py = (ax + ((X - ax) * c - (Y - ay) * n) * k).astype(np.float32), (ay + ((X - ax) * n + (Y - ay) * c) * k).astype(np.float32)
    f = lambda a: cv2.remap(a, px, py, cv2.INTER_LINEAR, borderValue=0)
    k = f(solid); out = np.where(k[..., None] > 0.001, f(rgb * solid[..., None]) / np.maximum(k, 0.001)[..., None], 0).astype(np.float32)
    if part is not None: k = k * (np.clip((w - part) * 8, 0, 1) if part >= 0 else np.clip((-part - w) * 8, 0, 1))
    return out, k.astype(np.float32)

def tapping(tap, slide=0):
    """A hand that turns down at the wrist, in degrees, and lies further in."""
    return warp(his(GLOVE), move(slide, 0, turn=-tap, about=WRIST))

his = lambda points: (STANDING[0], STANDING[1] * poly(points))     # out of him standing, where no backdrop is left between arm and coat
mirrored = lambda piece: warp(piece, move(0, 0, about=(MIDDLE, 0), flip=True))

# ---- where things are
to_her = math.atan2(HE[0] - EYE[0], HE[1] - EYE[2])                   # a card faces her, and the panel lies along with it
ahead, right = (math.sin(to_her), math.cos(to_her)), (math.cos(to_her), -math.sin(to_her))
def on_panel(u, v):
    """The place in the room, u metres to the right of the middle of the panel and v along it from the keys."""
    (near, low), (far, high) = KEYS, ELBOWS; k = v / math.hypot(near - far, high - low); out = near + (far - near) * k
    return HE[0] - ahead[0] * out + right[0] * u, low + (high - low) * k, HE[1] - ahead[1] * out + right[1] * u
def seen(p):
    """The pixel of his plate that is behind a place in the room, from her eye."""
    way = [p[i] - EYE[i] for i in range(3)]; far = lambda x, z: x * ahead[0] + z * ahead[1]
    k = far(HE[0] - EYE[0], HE[1] - EYE[2]) / far(way[0], way[2]); q = [EYE[i] + way[i] * k for i in range(3)]
    side = (q[0] - HE[0]) * right[0] + (q[2] - HE[1]) * right[1]
    return X0 + (39 + side / PX) * CELL, Y0 + (150 - q[1] / PX) * CELL
LONG = math.hypot(KEYS[0] - ELBOWS[0], ELBOWS[1] - KEYS[1])
UP = abs(seen(on_panel(0, 0.15))[1] - seen(on_panel(0, 0.05))[1]) / 0.1 / CELL     # his pixels in a metre along the panel, at the hands
COLUMNS, ROWS = round(WIDE * ACROSS), round(LONG * UP)

CORNERS = [(0, 0), (1, 0), (1, 1), (0, 1)]     # of the panel, from the elbows down to the keys
def at_keys(x, y):
    """The pixel of his plate for a place on the panel. The elbows stay where they are, and the hands lie SIDE further along the keyboard."""
    return seen(on_panel((x - 0.5) * WIDE - SIDE * y, (1 - y) * LONG))

def laid(piece, cell=4, there=[at_keys(x, y) for x, y in CORNERS], rows=ROWS):
    """A picture as she sees it, as the picture on the panel, in the game's pixels. there: the pixels of his plate for its corners."""
    size = (COLUMNS * cell, rows * cell); corner = [(x * size[0], y * size[1]) for x, y in CORNERS]
    M = cv2.getPerspectiveTransform(np.float32(corner), np.float32(there))
    f = lambda a: cv2.warpPerspective(a, M, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderValue=0)
    s = f(piece[1]); rgb = np.where(s[..., None] > 0.001, f(piece[0] * piece[1][..., None]) / np.maximum(s, 0.001)[..., None], 0)
    lab = rgb2lab(np.clip(rgb, 0, 1)).astype(np.float32)
    small, covered = crisp(lab, (s > 0.5).astype(np.float32), (0, 0, *size), (COLUMNS, rows), cell)
    full = covered >= 0.5; some = np.array([i for i in range(len(LAB)) if i not in SKINNY]); chosen = some[settle(small, full, LAB[some])]
    out = np.zeros((rows, COLUMNS, 4), np.uint8); out[full] = np.concatenate([PALETTE[chosen[full]], np.full((full.sum(), 1), 255)], 1)
    return out

def paletted(a):
    found, which = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    image = Image.fromarray(which.reshape(a.shape[:2]).astype(np.uint8), 'P'); image.putpalette(found[:, :3].tobytes()); image.info['alpha'] = bytes(found[:, 3]); return image

def looking_down(figure):
    """His head as he reads, on any of these."""
    head = feather([(108,50),(192,50),(192,150),(182,158),(150,172),(118,158),(108,150)], 1.0)
    return lay(warp(c19([(500,40),(630,40),(630,735),(500,735)]), move(-415, -1)), head, figure)

def with_arms(degrees, grows, part=None):
    """Him from the front with both arms bent alike, one the mirror image of the other."""
    arm = over(eased(his(SLEEVE), degrees, grows, part), *([] if part else [eased(his(GLOVE), degrees, grows)])); other = mirrored(arm)
    return looking_down(over(shade(other, shade(arm, without_arms(True, True)[:2])), other, arm))

if __name__ == '__main__':
    out = sys.argv[1]; put = lambda figure: pixels(figure, STANDING, STAND)
    body = put(with_arms(DOWN, NEARER, -0.6))
    # on the way there: his free hand comes up from behind the counter, and both go down to the keys
    on_the_way = [put(looking_down(over(arms()['lower'], bare()))), put(with_arms(-6, 0)), put(with_arms(-20, 0.08))]
    # with a finger down, the whole forearm goes along a little: that is what shows beside the computer
    fore = lambda tap, slide=0: over(eased(his(SLEEVE), DOWN - tap * GOES_ALONG, part=0.15), eased(tapping(tap, slide), DOWN - tap * GOES_ALONG))
    both = lambda left, right, slide=0: over(mirrored(fore(right, slide)), fore(left, slide))
    hands = [laid(p) for p in (both(0, 0), both(9, -5), both(-5, 9), both(3, 3, -5))]
    for name, a in (('list-types', body), ('list-to-types', np.hstack(on_the_way)), ('hands', np.hstack(hands))):
        image = paletted(a); image.save(f'{out}/concierge-{name}.png', transparency=image.info['alpha'], optimize=True)
    print('"at":', [round(v, 3) for v in on_panel(0, 0)], '"size":', [round(WIDE, 3), round(LONG, 3)], '"facing":', round(math.degrees(to_her), 1),
          '"tip":', -round(math.degrees(math.atan2(KEYS[0] - ELBOWS[0], ELBOWS[1] - KEYS[1])), 1), 'pixels', COLUMNS, ROWS)
