"""The valet in a chauffeur's outfit: black suit, white shirt, narrow black tie, black peaked cap, bare hands. Cashus's photo,
30 December 2026.

Nothing is painted by a machine. Everything is put together from Cashus's own pictures, in the game's own pixels:

  his face, hair and neck      the valet himself (sheets 07, C10 and C27)
  the suit, in every view      the dealer's black one. His gloves become hands in the valet's skin, and his bow tie a long one
  the arm that takes the keys  the valet's own, with its sleeve in the suit's black
  the cap                      the two guards' red caps in black, without badge and gold

  python3 valet_suit.py <the art folder to write to>

It reads the pictures as they were before, straight from Git, so it can be run again at any time.
"""
import io
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

out = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
BEFORE = '4a3e80d'  # the last version with the orange uniform
WIDTH, HEIGHT = 76, 155  # his pictures. The dealer's are 152 high, so his feet stand 3 rows lower here
DOWN = 3


def load(name):
    file = subprocess.run(['git', 'show', f'{BEFORE}:scenarios/lot-13/art/{name}.png'], cwd=ROOT, capture_output=True, check=True).stdout
    return np.array(Image.open(io.BytesIO(file)).convert('RGBA'))


def save(name, frames):
    """Side by side and as a palette, with every pixel exactly as it is."""
    picture = np.concatenate(frames, axis=1)
    picture = np.where(picture[..., 3:] > 0, picture, 0).astype(np.uint8)
    colours, which = np.unique(picture.reshape(-1, 4), axis=0, return_inverse=True)
    image = Image.fromarray(which.reshape(picture.shape[:2]).astype(np.uint8), 'P')
    image.putpalette(colours[:, :3].tobytes())
    image.save(f'{out}/{name}.png', transparency=bytes(colours[:, 3]), optimize=True)


rgb = lambda code: tuple(bytes.fromhex(code))
table = lambda text: {rgb(a): rgb(b) for a, b in (pair.split(':') for pair in text.split())}


def recolour(picture, colours, where=None):
    result = picture.copy()
    for old, new in colours.items():
        spot = (picture[..., :3] == old).all(-1) & (picture[..., 3] > 0)
        if where is not None: spot &= where
        result[spot, :3] = new
    return result


# The dealer's velvet is a little shinier than a driver's suit.
SUIT = table('161616:121214 1c1c1d:161618 212222:1a1b1d 212227:1b1c20 262729:1f2024 282a2f:222328 2d2e2f:26272a 313438:292a2f 5d544e:3a3a3e '
             '353637:2b2c30 3c3634:2f2c2c 3c3e41:313237 46494d:38393f 54575a:42444a 65676b:505258')
SHIRT = table('faf4e6:f4f4f2 f3ece2:ecebea e1d7c6:d9d8d8 bdb4aa:b9b8ba 9a8e83:97969a 7a7068:77767b')
HANDS = table('f4f4f2:eab9a3 d4d3cf:d5a087 bab4ad:c68e78 bdb4aa:c68e78 faf4e6:f4c7b0 f3ece2:eab9a3 e1d7c6:d5a087 a09b95:b07c67 9a8e83:976350 817e7a:976350 7a7068:875d4a')
SKIN = {rgb(c) for c in '6c493b 8f6653 ab7c67 c8967c deac90 f0c6ad'.split()}  # the dealer's
SLEEVE = table('62271c:121214 7e2d1e:161618 753c29:1a1b1d 923421:1a1b1d 943824:1b1c20 a53c24:1f2024 a14f3a:1f2024 a35c43:222328 b94528:222328 '
               'c24a2c:26272b cb4e2c:2a2b30 dc5a33:2f3036 c5784c:2f3036 a27542:2a2b30 e1683f:38393f e3693f:38393f cf7f51:42444a e2a368:38393f')
RED = table('3a0611:0f0f12 5a0a1a:141418 6a0d1f:17171b 7b0f24:1a1a1f 8b1229:1d1d22 9b152d:202126 a9192f:25262b b71e37:2a2b31 cf3549:3b3c43')
CROWN = table('714d42:1a1a1f 895b4c:1a1a1f b47c66:25262b cb9278:25262b dda78a:2a2b31 eebb9b:2a2b31 bf947a:25262b d29b80:202126 6b5530:1a1a1f 9a7c45:202126 c9a765:25262b ecd397:2a2b31 5d5539:1a1a1f 9b9470:202126 ceb075:25262b f7dd9e:2a2b31 '
              '826151:202126 9f6d5a:202126 7f5747:202126 80766b:25262b 7a776a:25262b')
STRAP = table('6b5530:2a2b31 9a7c45:3b3c43 c9a765:55575f ecd397:6e7079 826151:3b3c43 b47c66:3b3c43 cb9278:55575f dda78a:55575f d29b80:3b3c43 '
              'bf947a:3b3c43 eebb9b:6e7079 45322e:1d1d23 714d42:2a2b31 895b4c:2a2b31 5b423b:2a2b31 d8d0c6:55575f aba196:3b3c43 9f6d5a:3b3c43')
VISOR = table('1b2120:17181b 272d29:1f2024 363737:2f3035 545653:4c4e55 80766b:6e7079 af9f91:8b8d95 b2aea6:8b8d95 6e493c:1f2024')


def put(canvas, picture, x, y):
    """Lays a picture on another, whatever sticks out is left away."""
    high, wide = picture.shape[:2]
    y0, x0, y1, x1 = max(0, y), max(0, x), min(canvas.shape[0], y + high), min(canvas.shape[1], x + wide)
    part = picture[y0 - y:y1 - y, x0 - x:x1 - x]
    seen = part[..., 3] > 0
    canvas[y0:y1, x0:x1][seen] = part[seen]


def cap(name, rows, strap):
    """A guard's cap in black: from every row of his picture the columns that belong to it, as {row: (from, to) or more of them}.
    From row `strap` on, gold is the strap over the visor. Higher up it was the badge, and becomes cap."""
    guard = load(name)
    cut = np.zeros_like(guard)
    for row, spans in rows.items():
        for a, b in spans if isinstance(spans, list) else [spans]: cut[row, a:b + 1] = guard[row, a:b + 1]
    line = np.arange(len(cut))[:, None]
    for colours, where in ((CROWN, line < strap), (STRAP, line >= strap), (VISOR, line >= 0), (RED, line >= 0)): cut = recolour(cut, colours, where)
    return cut


LOW = {row: (0, 77) for row in range(11)}
CAPS = {
    'front': cap('museum-guard', LOW, 7),
    'quarter': cap('gallery-guard-quarter', {**LOW, 11: (36, 56), 12: (36, 56), 13: (37, 54), 14: [(38, 41), (55, 57)], 15: (39, 39)}, 10),
    'side': cap('gallery-guard-side', {**LOW, 11: (36, 57), 12: (35, 59), 13: [(36, 45), (57, 59)], 14: (38, 42), 15: (39, 40)}, 9),
    'quarter-back': cap('gallery-guard-quarter-back', {**LOW, 11: (39, 55), 12: (40, 57), 13: (40, 57)}, 99),
    'back': recolour(cap('gallery-guard-leave', {**LOW, 11: (40, 55), 12: (40, 55)}, 99)[:, :94], table('3b3c43:2d2e34')),
}


def is_cloth(picture):
    """The orange uniform and its gold, without skin and hair."""
    r, g, b = (picture[..., i].astype(float) + 1 for i in range(3))
    return (picture[..., 3] > 0) & ((g / r < 0.52) | ((b / r < 0.48) & (r > 150)))


def head(name, view, rows, x, y, tuft=None):
    """The valet's own head, as many `rows` of him as the cap and the collar leave free, with the new cap `x`, `y` away from where
    the guard wears it. A `tuft` of hair that stood up in front of the old cap goes: a row, and the column it begins at."""
    valet = load(name)[:, :WIDTH].copy()
    valet[:rows[0]] = valet[rows[1]:] = 0
    cloth = is_cloth(valet)
    cloth[11:22] = False  # his lips are as red as the uniform
    valet[cloth] = 0
    if tuft: valet[tuft[0], tuft[1]:] = 0
    canvas = np.zeros((40, WIDTH, 4), np.uint8)  # row 0 of the valet is row 8 here
    put(canvas, valet, 0, 8)
    put(canvas, CAPS[view], x, y + 8)
    return canvas


INK = dict(w=rgb('f4f4f2'), v=rgb('d9d8d8'), s=rgb('b9b8ba'), g=rgb('97969a'), t=rgb('17171b'), T=rgb('2a2b31'), k=rgb('0f0f12'),
           # the keys: gold and its shade, leather and its shade, the black grip, steel and its shade
           y=rgb('d9b36a'), d=rgb('8a6534'), l=rgb('e9e2cf'), i=rgb('b9b09b'), n=rgb('55534f'), e=rgb('cfc8b8'), z=rgb('8f8a7e'))


def drawn(picture, column, row, lines):
    """Pixels set by hand: a letter is a colour of INK, '-' nothing, and '.' leaves what is there."""
    result = picture.copy()
    for y, line in enumerate(lines.split(), row):
        for x, letter in enumerate(line, column):
            if letter == '-': result[y, x] = 0
            elif letter != '.': result[y, x] = (*INK[letter], 255)
    return result


def tie(picture, columns):
    """His tie below the knot, as (first row, last row, first column, width): lighter down its middle."""
    result = picture.copy()
    for first, last, column, width in columns:
        for i in range(width): result[first:last + 1, column + i] = (*INK['T' if i == width // 2 else 't'], 255)
    return result


def body(picture, x, collar, skin, hands=(66, 104)):
    """The dealer from the neck down, in the driver's clothes. Above row `collar` nothing of him stays, and down to row `skin` no
    skin."""
    him = picture.copy()
    him[:collar] = 0
    bare = np.zeros(him.shape[:2], bool)
    for colour in SKIN: bare |= (him[..., :3] == colour).all(-1)
    bare[skin:] = False
    him[bare] = 0
    row = np.arange(len(him))[:, None]
    him = recolour(him, HANDS, (row >= hands[0]) & (row < hands[1]))
    him = recolour(him, SHIRT, row < hands[0])
    him = recolour(him, SUIT)
    canvas = np.zeros((HEIGHT, max(WIDTH, picture.shape[1]), 4), np.uint8)
    put(canvas, him, x, DOWN)
    return canvas


def dressed(below, above, x=0, y=1):
    """The body over the neck, so that the collar goes round it."""
    canvas = np.zeros_like(below)
    put(canvas, above, x, y - 8)
    put(canvas, below, 0, 0)
    # A gap of a few pixels between neck and collar is in the shadow of his chin.
    full, gap = canvas[..., 3] > 0, np.zeros(canvas.shape[:2], bool)
    for y in range(18, 31):
        for x in range(26, 46):
            gap[y, x] = not full[y, x] and full[y, x - 4:x].any() and full[y, x + 1:x + 5].any()
    canvas[gap] = (*rgb('976350'), 255)
    return canvas


def front_suit():
    """The dealer from the front, with the collar and the long tie of a driver."""
    him = tie(load('dealer'), [(31, 38, 34, 3), (39, 47, 34, 2), (48, 51, 34, 2)])
    return drawn(him, 29, 22, """
        .ww-------w.
        .www-----ww.
        .wwww---www.
        .vwwwgtgwww.
        .vwwwtTtwwv.
        .swwwtTtwwv.
        .svwgtttgws.
        .wsgwkTkwgw.
        .vwwwtTtwww.""")


def quarter_suit():
    him = tie(load('dealer-quarter'), [(31, 33, 36, 3), (34, 38, 37, 3), (39, 42, 38, 2), (43, 49, 38, 2)])
    return drawn(him, 29, 21, """
        ww-.........
        www------w..
        vwwww----ww..
        .wwwwwgtgww.
        .wwwwwtTtwwv.
        .swwwwtTtwv.
        ..swwwtTtws.
        ..vswgtttgw.
        ..vwgwkTkwws
        ...wwwwtTtwv""")


def side_suit(picture, row, column):
    """From the side: the knot stands where the bow tie began, at `row` and `column`."""
    him = drawn(picture, column - 2, row, """
        wwtt--
        .wtt--
        .wtt--
        ..wt--
        ..wt..""")
    return him


def without_arm(him, waist):
    """The standing driver without the arm on the right of the picture, down to the hem of his jacket and his hand. His `waist` is the
    first column that is gone there."""
    him = him.copy()
    him[33:48, max(53, waist):] = 0
    him[48:62, waist:] = 0
    him[62:86, 53:] = 0
    him[81:86, 51:53] = him[81:86, 49:51]
    him[86:98, 51:] = 0
    return him


def with_arm(him, name, outline):
    """The valet's own arm from an older picture, in the suit's black."""
    valet = load(name)
    mask = Image.new('L', (valet.shape[1], valet.shape[0]))
    ImageDraw.Draw(mask).polygon(outline, fill=255)
    valet[np.array(mask) == 0] = 0
    result = him.copy()
    put(result, recolour(valet, SLEEVE), 2, HEIGHT - len(valet))
    return result


# His mouth, as in valet_keys.py. Closed it is the one of the standing picture.
MOUTH = (35, 20)
SAYS = {
    'half': 'f4c7b0 d5a087 b07c67 b07c67 d5a087 d5a087 / f4c7b0 a35c43 604131 604131 a35c43 b07c67 / d5a087 d5a087 b07c67 b07c67 b07c67 b07c67',
    'open': 'f4c7b0 b07c67 b07c67 b07c67 b07c67 b07c67 / d5a087 604131 422a1e 422a1e 604131 b07c67 / d5a087 b07c67 a35c43 a35c43 b07c67 b07c67',
}


def says(how, him):
    him = him.copy()
    for y, row in enumerate(SAYS[how].split(' / '), MOUTH[1]):
        for x, colour in enumerate(row.split(), MOUTH[0]): him[y, x, :3] = rgb(colour)
    return him


def eyes_shut(him):
    him = him.copy()
    him[12:17, 32:44] = load('valet-blink')[11:16, 32:44]
    return him


if __name__ == '__main__':
    front = dressed(body(front_suit(), 3, 22, 26), head('valet', 'front', (7, 28), -2, 0))
    save('valet', [front])
    save('valet-blink', [eyes_shut(front)])
    save('valet-greets', [front, says('half', front), says('open', front), eyes_shut(front)])

    save('valet-hand-out', [with_arm(without_arm(front, 52), 'valet-hand-out', [(51, 26), (75, 26), (75, 61), (53, 61), (53, 47), (51, 46)])])
    keys = with_arm(without_arm(front, 54), 'valet-keys', [(37, 51), (44, 50.5), (47, 50), (51, 46), (51, 30), (52, 25), (70, 25), (70, 57.6), (50, 57.6),
                                         (47, 59.5), (37, 59.5)])
    # Carter's keys hang out of his fist: the ring, the leather tag with the gold moon, and the key.
    keys = drawn(keys, 43, 61, """
        ..dy.d..
        .lly.nn.
        llyi.nnn
        llii.zez
        lii...ze
        .i.....e""")
    save('valet-keys', [keys])
    save('valet-keys-talk', [keys, says('half', keys), says('open', keys), eyes_shut(keys)])

    save('valet-quarter', [dressed(body(quarter_suit(), 2, 19, 26), head('valet-quarter', 'quarter', (9, 27), -10, -3))])
    from_the_side = head('valet-side', 'side', (9, 27), -11, -1, (9, 45))
    save('valet-side', [dressed(body(side_suit(load('dealer-side'), 26, 38), 1, 21, 27), from_the_side)])
    save('valet-quarter-back', [dressed(body(load('dealer-quarter-back'), 1, 20, 24), head('valet-quarter-back', 'quarter-back', (10, 23), -11, -2, (10, 47)))])

    # The walks. The dealer's steps, with the valet's head going up and down as the dealer's does.
    walk, frames = load('dealer-cross'), []
    for i, bob in enumerate((0, -1, -1, 0, -1, -1)):
        him = side_suit(walk[:, 80 * i:80 * i + 80], 27 + bob, 39 if i == 3 else 38)
        frames.append(dressed(body(him, 0, 21 + bob, 27 + bob), from_the_side, 1, 1 + bob))
    save('valet-cross', frames)

    walk, frames, from_behind = load('dealer-leave'), [], head('valet-leave', 'back', (9, 19), -9, -2)
    for i, (aside, bob) in enumerate(((0, 0), (0, 1), (-1, 2), (-2, 1), (-2, 0), (-2, 1), (-1, 2), (0, 1))):
        frames.append(dressed(body(walk[:, 70 * i:70 * i + 70], 3, 18 + bob, 0), from_behind, 1 + aside, 1 + bob))
    save('valet-leave', frames)
