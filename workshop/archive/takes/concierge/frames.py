"""Puts his arms on him and makes the game's pixels of it. Every pixel that no arm touches is copied from concierge.png."""
import sys
from parts import *

ART = os.environ['ART']  # scenarios/gala/art of a copy of the game
CELL, X0, Y0 = 4.36, 37.46, 122.5  # how his plate lies on the pixels of concierge.png (fit.py)
SIZE = (78, 150)
BOX = (X0, Y0, X0 + SIZE[0] * CELL, Y0 + SIZE[1] * CELL)
base = np.asarray(Image.open(f'{ART}/concierge.png').convert('RGBA'))
PALETTE = colours(Image.open(f'{ART}/concierge.png'))
LAB = rgb2lab(PALETTE[None] / 255.)[0]
HIM = (P['me'], cutout('me', FIGURE))

def shade(piece, on, strength=0.30, drop=(-3, 9), soft=5):
    """What an arm in front takes away of the light on his coat."""
    s = ndi.shift(ndi.gaussian_filter(piece[1], soft), (drop[1], drop[0]), order=1)
    rgb, solid = on
    return rgb * (1 - strength * s * (1 - piece[1]))[..., None], solid

def pixels(figure, before=HIM, was=base, allowed=None):
    """A figure in the game's pixels. was is the picture of before, and only what differs from it is made anew."""
    rgb, solid = figure
    lab = rgb2lab(np.clip(rgb, 0, 1)).astype(np.float32)
    small, covered = crisp(lab, (solid > 0.5).astype(np.float32), BOX, SIZE, CELL)
    full = covered >= 0.5
    differs = np.maximum(np.abs(rgb * solid[..., None] - before[0] * before[1][..., None]).max(2), np.abs(solid - before[1])) > 0.03
    new = shrink(differs, BOX, SIZE) > 0.12
    beside = ndi.convolve(full.astype(int), [[0, 1, 0], [1, 0, 1], [0, 1, 0]], mode='constant')
    full = np.where(new, np.where(full, beside >= 1, beside >= 4), was[..., 3] > 0)
    # settle the colours with the old pixels round it held as they are
    some = np.arange(len(LAB)) if allowed is None else np.array(allowed)
    chosen = some[settle(small, full, LAB[some])]
    out = was.copy()
    out[new] = 0
    put = new & full
    out[put] = np.concatenate([PALETTE[chosen[put]], np.full((put.sum(), 1), 255)], 1)
    for _ in range(3):  # single pixels of sleeve that stick out of the outline
        beside = ndi.convolve((out[..., 3] > 0).astype(int), [[0, 1, 0], [1, 0, 1], [0, 1, 0]], mode='constant')
        out[put & (out[..., 3] > 0) & (beside <= 1) & (out[..., 0] > 2 * out[..., 1].astype(int))] = 0
    return out

def mouths(shut):
    """Him talking: shut, half open, open, and shut with a blink. Only mouth and eyes differ."""
    talk = np.asarray(Image.open(f'{ART}/concierge-talk.png').convert('RGBA')); w = talk.shape[1] // 4
    blink = np.asarray(Image.open(f'{ART}/concierge-blink.png').convert('RGBA'))
    side = (w - SIZE[0]) // 2
    still = talk[:, side:side + SIZE[0]]
    out = [shut]
    for i in (1, 2):
        now = talk[:, i * w + side:i * w + side + SIZE[0]]; one = shut.copy()
        other = (now != still).any(2); one[other] = now[other]; out.append(one)
    one = shut.copy(); other = (blink != base).any(2); one[other] = blink[other]; out.append(one)
    return out

def strip(pictures): return Image.fromarray(np.concatenate(pictures, 1))

WIDE = 94  # how wide the pictures of him from the side are

def aside(A):
    """Him walking sideways, from the pictures there are, with the far arm held out in front to carry the clipboard."""
    was = np.asarray(Image.open(f'{ART}/concierge-cross.png').convert('RGBA')); frames = [was[:, i * WIDE:(i + 1) * WIDE] for i in range(8)]
    nobody = (np.zeros(SHAPE + (3,), np.float32), np.zeros(SHAPE, np.float32))
    arm = widened(pixels(A['far'], nobody, np.zeros((SIZE[1], SIZE[0], 4), np.uint8)))
    rows, columns = np.mgrid[:SIZE[1], :WIDE]
    out = []
    for f in frames:
        bob = min(range(9), key=lambda d: (np.roll(f, d, 0)[8:20, 30:60] != frames[0][8:20, 30:60]).any(2).sum())  # how much higher he is than in the first
        y = rows + bob
        front = np.interp(y, [40, 56, 75, 93], [54, 55, 56, 58.5])  # the front edge of his coat; past it is only his far arm
        clear = (columns > front) & (y > 44) & (y < 93)
        one = f.copy(); one[clear] = 0
        light = (one[..., :3].min(2) > 88) & (one[..., 3] > 0) & (columns > front - 5) & (y > 68) & (y < 93)  # what still shows of the hanging hand
        for r, c in zip(*np.nonzero(light)):
            if c > front[r, c] - 1.5: one[r, c] = 0
            else: one[r, c] = one[r, np.flatnonzero(~light[r, :c])[-1]]
        a = np.roll(arm, -bob, 0); put = clear & (a[..., 3] > 0); one[put] = a[put]
        out.append(one)
    return out

def widened(picture): return np.pad(picture, ((0, 0), ((WIDE - SIZE[0]) // 2,) * 2, (0, 0)))

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    A = arms(); body, own = without_arms(True, True)[:2], without_arms(False, True)[:2]
    def him(arm, under=False, fist=False):
        if arm == 'down': b = own
        elif under: b = over(A[arm], body)
        else: b = over(shade(A[arm], body), A[arm])
        b = over(shade(A['list sleeve'], b), A['list sleeve'])
        return pixels(over(b, A['list fist']) if fist else b)
    stand = him('down'); save = lambda name, im: (im if isinstance(im, Image.Image) else Image.fromarray(im)).save(f'{out}/{name}.png')
    talk = mouths(stand)
    save('concierge-list', stand); save('concierge-list-talk', strip(talk)); save('concierge-list-blink', talk[3])
    palm = him('palm'); save('concierge-list-palm', palm); save('concierge-list-palm-talk', strip(mouths(palm)))
    save('concierge-list-reach', him('reach', True))
    # the shot, picture by picture: eyes down, arm leaving his side, behind his hip, by the hip, raised, aimed, and the kick
    shot = [stand, talk[3], him('lower', True), him('behind', True), him('hip'), him('mid'), him('aim'), him('kick'), him('back'), him('settled'), palm]
    save('concierge-acts', strip([widened(one) for one in shot] + aside(A)))
    # the glove that holds the clipboard, a card of its own in front of it
    with_fist = him('down', fist=True); only = np.where((with_fist != stand).any(2)[..., None], with_fist, 0).astype(np.uint8)
    only[only[..., :3].min(2) < 84] = 0  # just the glove, not the edge of the sleeve
    ys, xs = np.nonzero(only[..., 3]); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); save('concierge-grip', Image.fromarray(only).crop(box))
    print('grip', box, 'size', [(box[2] - box[0]) / 83.333, (box[3] - box[1]) / 83.333], 'at', [((box[0] + box[2]) / 2 - 39) / 83.333, (150 - box[3]) / 83.333])
