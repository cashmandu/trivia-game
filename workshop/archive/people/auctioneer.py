"""The auctioneer in his open jacket in every pose, from his own pictures: python3 auctioneer.py <game folder> <figures> <out>

His body is the one with the gavel raised, the only picture in which no arm covers his right side. Each pose gets the right arm
of the picture that has it: the outstretched one of sweep, flipped and as bright as his right side is, the throwing one, and the
two with the gavel on its way down and on the desk. When his right hand is busy, the gavel is in his left. Faces and mouths are
those of the raised gavel. Everything is moved by whole pixels, nothing is turned or scaled.

The sources are the pictures of the original in scenarios/gala/art, which still have the buttoned jacket.
<figures> holds the first and third man of sheet M6, made with
  pixels.py convert <figures> M6-Auctioneer-turns-1.png M6-Auctioneer-turns-3.png --tall 147 --like auctioneer.png --colours-from auctioneer.png auctioneer-raise.png auctioneer-leave.png
Both have empty hands there. The gavel comes from the two pictures in which it hangs at his side."""
import os, sys
GAME, FIGURES, OUT = sys.argv[1:4]
sys.path.insert(0, os.path.join(GAME, 'workshop/tools'))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.color import rgb2lab
import pixels as px

W, H = 84, 157
ART, LOT = f'{GAME}/scenarios/gala/art', f'{GAME}/scenarios/lot-13/art'
strip = lambda name, art=ART: np.stack(np.split(px.load(f'{art}/{name}.png'), px.load(f'{art}/{name}.png').shape[1] // W, 1))
one = lambda name: strip(name)[0].copy()
Y, X = np.indices((H, W))

def within(points):
    mask = Image.new('1', (W, H)); ImageDraw.Draw(mask).polygon(points, fill=1, outline=1)
    return np.asarray(mask)
def moved(picture, dx, dy):
    out = np.zeros_like(picture)
    ys, xs = np.nonzero(picture[..., 3]); keep = (ys + dy >= 0) & (ys + dy < H) & (xs + dx >= 0) & (xs + dx < W)
    out[ys[keep] + dy, xs[keep] + dx] = picture[ys[keep], xs[keep]]
    return out
def over(below, above):
    return np.where(above[..., 3:] > 0, above, below)
def only(picture, mask):
    out = picture.copy(); out[~mask] = 0
    return out
def skin(p):   # hands and faces, not the gavel
    r, g, b = (p[..., i].astype(int) for i in range(3)); return (p[..., 3] > 0) & (r > g + 14) & (r > 95)

def spotless(p):
    """Single brown pixels on his jacket, left over from the gavel, get the colour beside them."""
    for y, x in zip(*np.nonzero((p[..., 3] > 0) & (X > 25) & (X < 39) & (Y > 55) & (Y < 71) & (p[..., 0] + 8 > p[..., 2]) & (p[..., 0] > 60))):
        p[y, x] = p[y, x - 2]
    return p

body = spotless(one('auctioneer-raise'))
"""What is under his raised arm: nothing beside him, and at the armhole the cloth next to it."""
arm = (X < 24) & (Y < 60) | (X < 32) & (Y < 22) | (X < 26) & (Y > 39) & (Y < 57)
bare = body.copy(); bare[arm] = 0
"""The shade of the raised arm on his chest goes: there the cloth is as beside it."""
for y in range(40, 56):
    for x in range(24, 29):
        if bare[y, x, 3]: bare[y, x] = body[y, 29 + (28 - x) % 3]

teal = np.unique(body[(body[..., 3] > 0) & (body[..., 2].astype(int) > body[..., 0].astype(int) + 8)], axis=0)
TEAL = rgb2lab(teal[None, :, :3] / 255)[0]
def lit(picture, more):
    """Cloth on his other side is in the shade. Brighter by `more`, in the colours his jacket has."""
    lab = rgb2lab(picture[..., :3] / 255); out = picture.copy()
    cloth = (picture[..., 3] > 0) & (picture[..., 2].astype(int) > picture[..., 0].astype(int) + 8)
    want = lab[cloth]; want[:, 0] += more * np.clip((want[:, 0] - 8) / 12, 0, 1)
    out[cloth] = teal[((want[:, None] - TEAL[None]) ** 2).sum(-1).argmin(1)]
    return out

FACES = {'auctioneer-raise-talk': strip('auctioneer-raise-talk')}

def outstretched():
    from_sweep = strip('auctioneer-sweep-talk', LOT)[0]
    piece = only(from_sweep, (X >= 62) & (Y >= 34) & (Y <= 70))
    return moved(lit(piece, 8)[:, ::-1], 88 - 83, 1)

def thrown():
    """From the shoulder to the open hand toward us."""
    p = one('auctioneer-throw')
    sleeve = within([(22, 41), (25, 35), (30, 33), (34, 36), (35, 44), (30, 50), (30, 58), (22, 58)])
    hand = (X > 29) & (X < 44) & (Y > 40) & (Y < 60) & (skin(p) | (p[..., :3].min(-1) > 130))
    return only(p, sleeve | hand)

wood = lambda p: (p[..., 3] > 0) & (p[..., 0].astype(int) > p[..., 2].astype(int) + 24)   # hands and the gavel, not the shirt
white = lambda p: p[..., :3].min(-1) > 130

def striking():
    """The gavel on its way down in front of him."""
    p = one('auctioneer-swing')
    sleeve = within([(16, 48), (17, 40), (20, 36), (27, 34), (31, 38), (32, 48), (38, 48), (37, 58), (20, 60)])
    cuff = (X > 36) & (X < 41) & (Y > 48) & (Y < 59) & (p[..., 3] > 0) & (white(p) | wood(p))
    hand = (X > 38) & (X < 53) & (Y > 45) & (Y < 57) & wood(p)
    gavel = (X > 49) & (Y > 33) & (Y < 52) & (wood(p) | white(p)) & within([(49, 51), (55, 41), (53, 34), (66, 34), (66, 46), (57, 46), (53, 51)])
    return moved(only(p, sleeve | cuff | hand | gavel), 5, -1)

def tapping():
    """The gavel on the desk beside him."""
    p = one('auctioneer-reach')
    sleeve = within([(21, 60), (21, 42), (25, 36), (30, 34), (33, 40), (33, 57), (43, 63), (42, 73), (36, 73), (24, 66)])
    hand = (X > 40) & (X < 57) & (Y > 62) & (Y < 73)
    gavel = (X > 54) & (X < 72) & (Y > 57) & (Y < 71)
    cuff = (X > 40) & (X < 46) & (Y > 63) & (Y < 73) & (p[..., :3].min(-1) > 100) & ~(X > 44)
    return moved(only(p, sleeve | cuff | (hand | gavel) & wood(p)), 3, 0)

def behind(piece):
    """His body with the left hand gone behind the right one, so that the two don't look like one."""
    out = bare.copy()
    for y, x in zip(*np.nonzero(wood(bare) & (X > 49) & (X < 64) & (Y > 61) & (Y < 76))): out[y, x] = bare[76, 56]
    return over(out, piece)

def talking(picture, faces):
    """The picture with each of the faces of a strip that has the same body."""
    face = (Y < 30) & (X > 34) & (X < 56)
    return np.concatenate([np.where(face[..., None], f, picture) for f in faces], 1)

def gavel_in_the_left(p):
    """The hand that holds it before his chest in sweep, flipped, where his left hand is."""
    held = strip('auctioneer-sweep-talk', LOT)[0]
    hand = (X > 25) & (X < 48) & (Y > 49) & (Y < 74) & (wood(held) | (X < 30) & (Y > 62) & white(held))
    out = p.copy()
    for y, x in zip(*np.nonzero(wood(p) & (X > 49) & (X < 64) & (Y > 61) & (Y < 76))): out[y, x] = p[76, 56]
    return over(out, moved(only(held, hand)[:, ::-1], 88 - 83, 0))

def gavel_at_his_side(p, hand, dx, dy, source):
    """Instead of an empty hand, the part of a picture that `hand` marks, as (left, top, right, bottom)."""
    left, top, right, bottom = hand
    out = p.copy(); out[wood(p) & (X >= left) & (X <= right) & (Y >= top) & (Y <= bottom)] = 0
    return closed(over(out, moved(source, dx, dy)))

def closed(p):
    """Small gaps that one could see through get the colour beside them."""
    outside, _ = ndi.label(np.pad(p[..., 3] == 0, 1, constant_values=True)); outside = outside[1:-1, 1:-1] == outside[0, 0]
    parts, n = ndi.label((p[..., 3] == 0) & ~outside)
    row, column = ndi.distance_transform_edt(p[..., 3] == 0, return_distances=False, return_indices=True)
    for i in range(1, n + 1):
        if (parts == i).sum() <= 12: p[parts == i] = p[row, column][parts == i]
    return p

def hanging(name, left, top, right, bottom):
    p = one(name)
    return only(p, wood(p) & (X >= left) & (X <= right) & (Y >= top) & (Y <= bottom))

def turned(n):
    p = px.load(f'{FIGURES}/M6-Auctioneer-turns-{n}.png'); wide = p.shape[1]
    out = np.zeros((H, W, 4), np.uint8); out[:, (W - wide) // 2:(W - wide) // 2 + wide] = p
    for y, x in zip(*np.nonzero((Y > 78) & (Y < 100) & (out[..., 3] > 0) & (out[..., 0] > 75) & ~wood(out))):   # crumbs of the background at his cuffs and fingers
        if (x < 17 or x > 55): out[y, x] = 0 if y < 84 else out[y, x - 1]
    return out

def to_the_left(p):
    """Turned to the other side: flipped, the light still from the left and the pocket square still on his left."""
    out = p[:, ::-1].copy()
    square = (X > 26) & (X < 32) & (Y > 42) & (Y < 48) & ~((out[..., 2].astype(int) > out[..., 0].astype(int) + 8))
    for y, x in zip(*np.nonzero(square)): out[y, x] = out[y + 4, x]
    far = X < 37
    out = np.where((far & (Y > 28))[..., None], lit(out, 7), np.where((Y > 28)[..., None], lit(out, -5), out))
    own = one('auctioneer-raise'); white_square = only(own, (X > 55) & (X < 62) & (Y > 43) & (Y < 51) & (own[..., :3].min(-1) > 90))
    return over(out, moved(white_square, -2, -1))

def quiet(p):
    """Without single pixels that stick out, or that one can see through."""
    solid = p[..., 3] > 0; near = sum(np.roll(solid, d, axis) for d in (1, -1) for axis in (0, 1))
    p[solid & (near < 2) & (Y < 100)] = 0
    for y, x in zip(*np.nonzero(~solid & (near == 4))): p[y, x] = p[y, x + 1]
    return p

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    faces = FACES['auctioneer-raise-talk']
    poses = dict(reach=gavel_in_the_left(over(bare, outstretched())), throw=gavel_in_the_left(over(bare, thrown())), swing=over(bare, striking()), tap=behind(tapping()))
    for name, picture in poses.items():
        quiet(picture); px.save(picture, f'{OUT}/auctioneer-{name}.png')
        if name != 'swing': px.save(talking(picture, faces), f'{OUT}/auctioneer-{name}-talk.png')
    px.save(spotless(one('auctioneer-raise')), f'{OUT}/auctioneer-raise.png')
    px.save(np.concatenate([spotless(f.copy()) for f in faces], 1), f'{OUT}/auctioneer-raise-talk.png')

    low, side = hanging('auctioneer-laugh', 16, 80, 31, 102), hanging('auctioneer-throw', 60, 79, 75, 100)
    quarter = turned(1)
    px.save(gavel_at_his_side(quarter, (16, 80, 27, 98), 0, 4, low), f'{OUT}/auctioneer-quarter.png')
    px.save(gavel_at_his_side(to_the_left(quarter), (19, 80, 28, 96), 3, 1, low), f'{OUT}/auctioneer-quarter-left.png')
    px.save(gavel_at_his_side(turned(3), (54, 84, 64, 98), -6, 6, side), f'{OUT}/auctioneer-quarter-back.png')
    away = []
    for p in strip('auctioneer-leave'):
        hand = np.nonzero(wood(p) & (X > 55) & (Y > 80) & (Y < 97))
        away.append(gavel_at_his_side(p, (55, 80, 70, 97), hand[1].min() - 60, hand[0].min() - 80, side))
    px.save(np.concatenate(away, 1), f'{OUT}/auctioneer-leave.png')
