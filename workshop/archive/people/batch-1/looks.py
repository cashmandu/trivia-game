"""New looks for the guests and bidders: the same pictures with other clothes, hair and skin.

Nothing is drawn. Every pixel stays where it is, only its colour changes, part by part."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import rgb2lab, lab2rgb

def read(path):
    a = np.asarray(Image.open(path).convert('RGBA')); return a, rgb2lab(a[..., :3] / 255), a[..., 3] > 0

def box(shape, *boxes):
    """x1, y1, x2, y2 in the picture's own pixels."""
    m = np.zeros(shape, bool)
    for l, t, r, b in boxes: m[t:b, l:r] = True
    return m

def parts(name):
    a, lab, on = read(f'out/{name}.png'); L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    y, x = np.indices(on.shape); p = {}
    warm = (A > 4) & (B > 7)
    if name.startswith('guests/man'):
        chat = name.endswith('chatting')
        skin = on & warm & (L > 43) & (((y < 26)) | ((y > 50) & (y < 92))) & ~((B > 26) & (A < 9))
        skin |= on & warm & (L > 33) & (y > 11) & (y < 24) & ndi.binary_dilation(skin, iterations=2)
        hair = on & (y < 22) & ~skin & (L < 48) & ~((y > 10) & ndi.binary_erosion(ndi.binary_closing(skin | (~on & False), iterations=3), iterations=1))
        cloth = on & (y > 20) & ~skin & (L < 34) & (B < 2)
        bow = on & box(on.shape, *([(21, 25, 32, 32)] if chat else [(20, 24, 31, 32)])) & (L < 30) & (B > -8)
        lapel = on & (y > 26) & (y < 60) & (L > 20) & (L < 45) & (B > -4) & (A < 4) & ~bow
        lab_, n_ = ndi.label(lapel); size = ndi.sum(lapel, lab_, range(1, n_ + 1)); lapel = np.isin(lab_, np.flatnonzero(size > 14) + 1)
        cloth |= on & (y > 26) & (y < 70) & ~lapel & ~skin & ~bow & (L < 45) & (B < 4)
        cloth &= ~bow & ~lapel
        shoes = y >= 139
        p = dict(skin=skin, hair=hair, jacket=cloth & (y < 83) , trousers=cloth & (y >= 83) & ~shoes, bow=bow)
        # between the open jacket's tails the trousers show
    elif name.startswith('guests/woman'):
        dress = on & (A > 30)
        skin = on & ~dress & warm & (L > 40) & (y > 7) & ~((B > 26) & (A < 9)) & ~((L > 88))
        hair = on & (y < 24) & ~skin & ~dress & (L < 50)
        bun = box(on.shape, (17, 0, 40, 23)) if name.endswith('chatting') else box(on.shape, (0, 0, 60, 7))
        inner = on & bun & skin & ndi.binary_closing(hair, iterations=3); skin &= ~inner; hair |= inner
        p = dict(skin=skin, hair=hair, top=dress & (y < 61), skirt=dress & (y >= 61))
        p['gloves'] = skin & (box(on.shape, (0, 49, 11, 62), (0, 52, 18, 62)) if name.endswith('chatting') else box(on.shape, (0, 55, 10, 92), (32, 55, 52, 92)))
    elif name.startswith('bidders'):
        n = int(name[-1]); head = {1: 21, 2: 33, 3: 23, 4: 18, 5: 33, 6: 19}[n]
        paddle = box(on.shape, (33, 0, 60, 26)) if n in (2, 5) else np.zeros(on.shape, bool)
        gold = on & (A > 3) & (B > 18) & (B > A * 2.0) & (y > {1: 36, 2: 51, 3: 39, 4: 38, 5: 52, 6: 37}[n])
        skin = on & ~gold & ~paddle & (A > 7) & (B > 7) & (B < A * (3.4 if n in (1, 5) and True else 2.4)) & (L > (38 if n != 3 else 28)) & (y < {3: 62, 5: 54}.get(n, 40))
        face = {1: (20, 10, 28, 24), 2: (24, 15, 40, 34), 3: (0, 21, 48, 60), 4: (0, 15, 48, 22), 5: (27, 26, 31, 34), 6: (14, 2, 23, 20)}[n]
        hair = on & (y < head) & ~paddle & ~(skin & box(on.shape, face)) & (y > (13 if n in (2, 5) else -1)) & (x < {2: 32, 5: 32}.get(n, 60))
        skin &= ~hair
        if n == 3: skin |= on & box(on.shape, (0, 30, 7, 58), (41, 30, 48, 59)) & (A > 2)
        if n == 5: skin |= on & box(on.shape, (4, 38, 10, 76)) & (A > 4) & (L > 30)
        cloth = on & ~gold & ~skin & ~hair & ~paddle & (y > head) & (y < {1: 105, 2: 114, 3: 108, 4: 104, 5: 114, 6: 104}[n]) & (L < 45)
        cloth &= ~((B > 9) & (L > 16) & (A < B))
        p = dict(skin=skin, hair=hair, jacket=cloth)
    return a, lab, on, p

EVERY = {}
def shift(lab, m, to, spread=1.0, floor=6):
    """Move a part to a new middle colour, keeping its light and shade."""
    out = lab.copy()
    if not m.any(): return out
    mid = np.median(lab[m], 0); d = lab[m] - mid
    new = np.empty_like(d)
    new[:, 0] = to[0] + d[:, 0] * spread
    new[:, 0] = np.clip(new[:, 0], floor, 96)
    k = np.clip(new[:, 0] / max(to[0], 1), 0.55, 1.35)[:, None]      # darker folds are less colourful
    new[:, 1:] = np.array(to[1:]) * k + d[:, 1:] * 0.25
    out[m] = new
    return out


# Colours as (light, green to red, blue to yellow)
SKIN = dict(pale=(77, 11, 17), light=None, olive=(70, 11, 23), tan=(61, 14, 25), brown=(46, 15, 22), dark=(33, 12, 15))
HAIR = dict(brown=None, black=(13, 1, 0), blond=(64, 7, 30), auburn=(33, 20, 24), grey=(56, 1, 3), white=(84, 0, 3), chestnut=(27, 9, 13), sand=(50, 6, 20))
CLOTH = dict(navy=None, red=None, black=(12, 0, 0), charcoal=(24, 0, -2), grey=(45, 0, -3), silver=(72, 0, -2), forest=(27, -17, 7), emerald=(40, -36, 16), olive=(36, -5, 20), plum=(24, 20, -12), violet=(36, 34, -36), royal=(30, 14, -44), sky=(63, -8, -22), teal=(43, -24, -8), brown=(27, 9, 14), gold=(66, 8, 46), bronze=(44, 14, 32), rose=(68, 24, 6), magenta=(43, 48, -6), wine=(24, 28, 9), lilac=(68, 13, -16), cream=(86, 1, 12), slate=(36, -3, -13), peach=(76, 16, 24))

# jacket, trousers, bow tie, hair, skin
MEN = [('navy', 'navy', 'black', 'brown', 'light'), ('pine', 'black', 'black', 'grey', 'pale'), ('black', 'black', 'black', 'blond', 'pale'), ('aubergine', 'black', 'black', 'black', 'dark'),
       ('grey', 'grey', 'wine', 'black', 'olive'), ('ink', 'black', 'black', 'auburn', 'pale'), ('antique', 'black', 'black', 'black', 'brown'), ('brown', 'brown', 'antique', 'white', 'light'),
       ('ash', 'charcoal', 'black', 'black', 'dark'), ('petrol', 'black', 'black', 'sand', 'light'), ('wine', 'black', 'black', 'chestnut', 'tan'), ('moss', 'moss', 'cream', 'black', 'tan'),
       ('charcoal', 'charcoal', 'silver', 'white', 'brown'), ('mauve', 'charcoal', 'plum', 'chestnut', 'olive'),
       ('ink', 'ink', 'silver', 'black', 'dark'), ('black', 'black', 'wine', 'grey', 'tan'), ('pine', 'pine', 'antique', 'chestnut', 'light'), ('slate', 'charcoal', 'black', 'blond', 'light'),
       ('antique', 'brown', 'brown', 'grey', 'olive'), ('aubergine', 'aubergine', 'silver', 'white', 'pale'), ('petrol', 'black', 'gold', 'black', 'brown'), ('wine', 'wine', 'black', 'black', 'dark')]
# bodice, skirt, gloves or None, hair, skin
WOMEN = [('red', 'red', None, 'brown', 'light'), ('emerald', 'emerald', None, 'auburn', 'pale'), ('gold', 'gold', None, 'black', 'dark'), ('royal', 'royal', 'cream', 'blond', 'pale'),
         ('black', 'silver', 'black', 'white', 'light'), ('violet', 'violet', None, 'black', 'tan'), ('rose', 'rose', None, 'chestnut', 'olive'), ('teal', 'teal', 'teal', 'grey', 'light'),
         ('cream', 'bronze', None, 'black', 'brown'), ('magenta', 'magenta', None, 'black', 'dark'), ('sky', 'sky', None, 'sand', 'light'), ('forest', 'forest', 'gold', 'black', 'olive'),
         ('peach', 'peach', None, 'black', 'brown'), ('lilac', 'plum', 'lilac', 'grey', 'tan'),
         ('wine', 'wine', None, 'blond', 'pale'), ('silver', 'silver', None, 'black', 'dark'), ('ink', 'ink', 'silver', 'auburn', 'pale'), ('cream', 'forest', None, 'brown', 'light'),
         ('olive', 'olive', None, 'chestnut', 'tan'), ('plum', 'plum', None, 'white', 'pale'), ('black', 'magenta', None, 'black', 'olive'), ('gold', 'wine', 'wine', 'black', 'tan')]
# clothes, hair, skin for each of the six seen from behind
BIDDERS = {1: [(None, None, None), ('plum', 'black', 'brown'), ('silver', 'white', None), ('teal', 'auburn', None), ('magenta', 'black', 'dark')],
           2: [(None, None, None), ('pine', 'grey', 'tan')], 5: [(None, None, None), ('ink', 'black', 'brown'), ('emerald', 'auburn', None)],
           3: [(None, None, None), ('gold', 'blond', 'pale'), ('red2', 'black', 'tan'), ('royal', 'auburn', 'pale'), ('rose', None, 'dark'), ('violet', 'grey', 'pale')],
           4: [(None, None, None), ('navy2', 'black', 'dark'), ('pine', 'chestnut', None), ('brown', None, 'tan'), ('grey', 'black', 'olive')],
           6: [(None, None, None), ('ink', 'blond', 'pale'), ('slate', 'auburn', 'pale'), ('moss', None, 'dark'), ('wine', 'grey', None)]}
CLOTH.update(royal=(28, 9, -36), emerald=(36, -28, 11), violet=(33, 25, -28), magenta=(39, 38, -5), gold=(62, 7, 38), rose=(64, 19, 6), sky=(60, -7, -17), teal=(38, -18, -7), wine=(21, 23, 8), peach=(72, 13, 20),
             ink=(22, 3, -24), petrol=(26, -11, -8), antique=(42, 8, 26), ash=(54, 0, -2), mauve=(38, 13, 1), moss=(30, -4, 15), aubergine=(20, 14, -9), pine=(23, -13, 5), red2=(38, 50, 34), navy2=(18, 2, -14))

def wear(lab, p, part, colour, table, spread=1.0):
    to = table.get(colour) if colour else None
    if to is None or part not in p: return lab
    return shift(lab, p[part], to, spread * (1.25 if to[0] > 60 else 0.8 if to[0] < 20 else 1.0))

def picture(name, **looks):
    a, lab, on, p = parts(name)
    for part, colour in looks.items():
        table = SKIN if part == 'skin' else HAIR if part == 'hair' else CLOTH
        spread = 0.9 if part == 'skin' else 1.0
        lab = wear(lab, p, part, colour, table, spread)
    out = np.zeros_like(a); out[on, 3] = 255
    out[on, :3] = np.round(np.clip(lab2rgb(lab[None])[0], 0, 1) * 255).astype(np.uint8)[on]
    same = np.all(np.abs(out[..., :3].astype(int) - a[..., :3]) <= 1, -1); out[same & on] = a[same & on]
    return Image.fromarray(out)

# The views we have besides the front: view -> end of the file name. The sheets G1 and G2 will add side and back.
GUEST_VIEWS = {'man': {'quarter': 'quarter'}, 'woman': {'quarterBack': 'quarter-back'}}

def all_looks():
    """name -> picture. The first look of each is the image as it came."""
    out = {}
    for i, (jacket, trousers, bow, hair, skin) in enumerate(MEN, 1):
        for view, made in (('', 'man'), ('-quarter', 'man-chatting')):
            out[f'guest-man-{i}{view}'] = picture(f'guests/{made}', jacket=jacket, trousers=trousers, bow=bow, hair=hair, skin=skin)
    for i, (top, skirt, gloves, hair, skin) in enumerate(WOMEN, 1):
        for view, made in (('', 'woman'), ('-quarter-back', 'woman-chatting')):
            im = picture(f'guests/{made}', top=top, skirt=skirt, hair=hair, skin=skin, **({'gloves': gloves} if gloves else {}))
            out[f'guest-woman-{i}{view}'] = flip(im) if view else im        # she was painted heading left
    for n, some in BIDDERS.items():
        for i, (jacket, hair, skin) in enumerate(some):
            out[f'bidder-{n}' + (f'-{"abcdef"[i - 1]}' if i else '')] = picture(f'bidders/bidder-{n}', jacket=jacket, hair=hair, skin=skin)
    return out

def compact(im):
    """The same picture with its colours in a list, which makes a smaller file. Clear is the first colour."""
    dots = np.asarray(im)
    flat = np.where(dots[..., 3] > 0, dots[..., 0].astype(np.uint32) << 16 | dots[..., 1].astype(np.uint32) << 8 | dots[..., 2] | 1 << 24, 0)
    colours, which = np.unique(flat, return_inverse=True)
    if colours[0] != 0:
        colours, which = np.concatenate([[0], colours]), which + 1
    assert len(colours) <= 256 and set(np.unique(dots[..., 3])) <= {0, 255}
    small = Image.fromarray(which.reshape(flat.shape).astype(np.uint8), 'P')
    small.putpalette(sum(([int(c) >> 16 & 255, int(c) >> 8 & 255, int(c) & 255] for c in colours), []))
    small.info['transparency'] = 0
    assert (np.asarray(small.convert('RGBA'))[dots[..., 3] > 0] == dots[dots[..., 3] > 0]).all()
    return small

def flip(im): return im.transpose(Image.FLIP_LEFT_RIGHT)

if __name__ == '__main__':
    os.makedirs('out/looks', exist_ok=True)
    done = all_looks()
    for n, im in done.items(): im.save(f'out/looks/{n}.png')
    o = Image.new('RGB', (1900, 2000), (110, 110, 120)); x = y = 0
    for kind, tall in (('guest-man', 306), ('guest-woman', 306), ('bidder', 254)):
        for n, im in done.items():
            if not n.startswith(kind): continue
            j = im.resize((im.width * 2, im.height * 2), 0)
            if x + j.width > 1900: x = 0; y += tall + 4
            o.paste(j, (x, y + tall - j.height), j); x += j.width + (30 if kind == 'guest-man' and 0 else 6)
        x = 0; y += tall + 4
    o.crop((0, 0, 1900, min(y, 2000))).save('look/z.png'); print(len(done), y)
