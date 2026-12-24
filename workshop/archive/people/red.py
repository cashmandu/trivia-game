"""Turns the gallery guard's charcoal uniform crimson, and nothing else.

    python3 red.py <repo> [folder to save in, or straight into the repo]

Run it once, on the charcoal pictures. His uniform is six charcoal shades, but
his black tie, shoes, visor, hair and moustache use some of the same ones, so
those are found first and left alone. Seen from the side and from behind he is,
pixel for pixel, the captain, whose pictures keep black things and blue cloth
apart. From the front, the tie and shoes are the darkest pixels joined to greys
that cloth never has, and the visor is the bottom of the cap."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

W, H = 94, 156
RAMP = {'141418': '3a0611', '1d1d23': '5a0a1a', '27272f': '7b0f24', '33333c': '9b152d', '41414b': 'b71e37', '50505b': 'cf3549'}
GREY = {'2d2e2e': '27272f', '363636': '33333c', '363737': '27272f', '424140': '41414b'}  # greys that are cloth when they are not a black thing
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
YS, XS = np.arange(H)[:, None], np.arange(W)[None]


def of(a, *colours):
    """Where a picture has one of these colours."""
    m = np.zeros(a.shape[:2], bool)
    for c in colours: m |= (a[..., :3] == rgb(c)).all(-1)
    return m & (a[..., 3] > 0)


def grow(seed, allowed):
    """The seed, and every allowed pixel joined to it by its sides."""
    m = seed
    while True:
        n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
        n = m | (n & allowed)
        if (n == m).all(): return m
        m = n


def specks(cloth, zone, most):
    """Bits of cloth colour in a zone that are cut off from the rest: folds in a shoe or a tie."""
    out = np.zeros_like(cloth); left = cloth & zone
    while left.any():
        one = np.zeros_like(cloth); one[tuple(np.argwhere(left)[0])] = True
        whole = grow(one, cloth); left &= ~whole
        if whole.sum() <= most and not (whole & ~zone).any(): out |= whole
    return out


def find(a, cap):
    """Where the cap is in a picture from the front."""
    best = (0, 0, 0)
    for y in range(14):
        for x in range(30, 45):
            best = max(best, ((a[y:y + 8, x:x + 21] == cap).all(-1).mean(), y, x))
    return best[1:]


def front(a, cap):
    y, x = find(a, cap); mid = x + 11
    tie = (YS >= y + 24) & (YS <= y + 44) & (XS >= mid - 3) & (XS <= mid + 2)
    feet = YS >= H - 1 - np.argmax((a[..., 3] > 0).any(1)[::-1]) - 26
    cloth = of(a, *RAMP)
    black = grow(of(a, '363737', '545653') & (tie | feet), of(a, '141418') & (tie | feet))
    black |= grow(black & tie, of(a, '1d1d23') & tie)
    black |= cloth & (YS >= y + 8) & (YS <= y + 22) & (XS >= x - 2) & (XS <= x + 23)  # visor, and hair beside the face
    return black | specks(cloth & ~black, tie, 12) | specks(cloth & ~black, feet, 40)


def olive(a, out, cap):
    """He was made from the banana's guard, whose green coat still shows in a few olive pixels. On
    crimson they stand out, so they turn to brass on the buttons, and to cloth between the fingers of
    the raised hand and where that hand left bits on his chest on its way up."""
    out[of(a, '5d5539'), :3] = rgb('77521f')
    y, x = find(a, cap)
    chest = (YS >= y + 33) & (YS <= y + 47) & (XS <= x + 4)
    skin = (a[..., 3] > 0) & ~of(a, *RAMP, '5d5539', '7a776a', '545653', 'af9f91')
    beside = np.zeros_like(skin); beside[1:] |= skin[:-1]; beside[:-1] |= skin[1:]; beside[:, 1:] |= skin[:, :-1]; beside[:, :-1] |= skin[:, 1:]
    out[chest & of(a, '5d5539', '545653'), :3] = rgb(RAMP['1d1d23'])
    out[chest & of(a, '7a776a'), :3] = rgb(RAMP['27272f'])
    out[chest & of(a, 'af9f91') & ~beside, :3] = rgb(RAMP['33333c'])
    return out


def captain(art, view, i):
    """The captain's picture that this one was made from, laid where the guard stands."""
    w, dx = {'cross': (84, 5), 'leave': (68, 13)}[view]
    s = np.array(Image.open(art / f'captain-{view}.png').convert('RGBA'))[:, w * i:w * i + w]
    out = np.zeros((H, W, 4), np.uint8); out[1:1 + s.shape[0], dx:dx + w] = s
    return out


def side(a, s, view):
    top = np.argmax((a[..., 3] > 0).any(1)); foot = H - 1 - np.argmax((a[..., 3] > 0).any(1)[::-1])
    head, tie, feet = YS <= top + 19, (YS > top + 19) & (YS <= top + 38) & (XS >= 40), YS >= foot - 30
    if view == 'leave': tie = tie & False
    cloth = of(a, *RAMP)
    greys = of(s, '2d2e2e', '363636', '424140', '5c5958', '5f5956', '827d79') & (head | tie | feet)
    # A cuff's shadow is grey as well, so only greys joined to a shoe count down there.
    greys &= ~feet | (YS >= foot - 26)
    black = greys | grow(greys, of(s, '16181a') & (head | tie | feet))
    hair = (YS >= top + (14 if view == 'leave' else 12)) & (YS <= top + 18)
    visor = (YS >= top + 6) & (YS <= top + 12) & (XS >= 49) & of(s, '16181a', '202329', '1f242d') if view == 'cross' else hair & False
    black |= cloth & (hair | visor)
    return black | specks(cloth & ~black, feet, 60) | specks(cloth & ~black, head | tie, 6)


def crimson(a, black):
    out = a.copy()
    for old, new in RAMP.items(): out[of(a, old) & ~black, :3] = rgb(new)
    for old, like in GREY.items(): out[of(a, old) & ~black, :3] = rgb(RAMP[like])
    return out


def recolour(art):
    done = {}; cap = np.array(Image.open(art / 'gallery-guard.png'))[0:8, 37:58]
    for f in sorted(art.glob('gallery-guard*.png')):
        a = np.array(Image.open(f)); out = a.copy(); view = f.stem.rpartition('-')[2]
        for i in range(a.shape[1] // W):
            box = np.s_[:, W * i:W * i + W]; one = a[box]
            if view in ('cross', 'leave'): out[box] = crimson(one, side(one, captain(art, view, i), view))
            else: out[box] = olive(one, crimson(one, front(one, cap)), cap)
        done[f] = out
    return done


if __name__ == '__main__':
    to = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    for f, a in recolour(Path(sys.argv[1]) / 'scenarios/gala/art').items(): Image.fromarray(a).save(to / f.name if to else f)
