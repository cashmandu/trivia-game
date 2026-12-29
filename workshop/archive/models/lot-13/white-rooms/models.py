# The shapes of the new wall: the arches, their doors and boards, frames, the statue and the reading room.
import math
WAL, DARK, GOLD, BRASS, BLACK = '#70472b', '#4e2f1c', '#c39a4c', '#b98a45', '#191819'
def rnd(o): return [rnd(x) for x in o] if isinstance(o, (list, tuple)) else round(o, 4)
def block(s, at, c, **k): return {'block': rnd(s), 'at': rnd(at), 'color': c, **k}
def tube(pts, c, r=6, **k): return {'tube': rnd(pts), 'round': r, 'steps': 1, 'color': c, 'shine': .7, 'mirror': .25, **k}
def ball(s, at, c, **k): return {'ball': rnd(s), 'at': rnd(at), 'color': c, 'shine': .7, 'mirror': .25, **k}
def loft(rows, at, c, **k): return {'loft': rnd(rows), 'at': rnd(at), 'color': c, **k}
R_, SPRING, TOP = 1.2, 2.5, 3.7

def arch():
    P = []; w, h = 1.2, 3.7; r = w
    line = [[-w, 0]] + [[-w, y] for y in (.8, 1.6, 2.5)] + [[-r * math.cos(a * math.pi / 14), h - r + r * math.sin(a * math.pi / 14)] for a in range(1, 14)] + [[w, y] for y in (2.5, 1.6, .8, 0)]
    out = lambda d: [[x * (1 + d / w), y + (d * (y - 2.5) / 1.2 if y > 2.5 else 0)] for x, y in line]
    a, b = out(0), out(.16)
    P.append({'skin': rnd([[[x, y, -.06] for x, y in a], [[x, y, -.06] for x, y in b]]), 'color': '#c9c3b6', 'shine': .15})
    P.append({'skin': rnd([[[x, y, -.06] for x, y in b], [[x, y, 0] for x, y in b]]), 'color': '#c9c3b6'})
    P.append(tube([[x, y, -.06, .03] for x, y in out(.02)], BRASS, 5)); P.append(tube([[x, y, -.06, .03] for x, y in out(.15)], BRASS, 5))
    return {'about': 'A slim stone surround with two brass lines, for a round-topped opening 2.4 m wide and 3.7 m high.', 'size': [2.8, 4.0, .4], 'parts': P}, [2.8, 4.0, .4]

def leaf():
    """One of two plain doors that fill the arch. Hinges on the left, the same from both sides."""
    w, t = 1.19, .03; P = []
    top = lambda x: SPRING + math.sqrt(max(0, R_ * R_ - (R_ - .005 - (x + w / 2)) ** 2)) - .012   # x from the hinge at -w/2 to the middle at w/2
    cut = [0, .3, .6, .9, w]
    tones = ['#70472b', '#7a4f31', '#6b4329', '#754b2d']
    for i in range(4):
        n = 5 if i == 0 else 3
        xs = [cut[i] + (cut[i + 1] - cut[i]) * (k / n) ** (1.6 if i == 0 else 1) - w / 2 for k in range(n + 1)]
        for s in (-1, 1):
            q = xs if s < 0 else xs[::-1]
            P.append({'name': 'front' if s < 0 else 'back', 'skin': rnd([[[x, 0, s * t] for x in q], [[x, 1.25, s * t] for x in q], [[x, SPRING, s * t] for x in q], [[x, top(x), s * t] for x in q]]),
                      'color': tones[i], 'shine': .3, 'speckle': [tones[i], '#7f5434', '#633e25'], 'grain': [.03, 1.6, .03]})
    xs = [-w / 2 + w * (k / 10) ** 1.6 for k in range(11)]
    P.append({'name': 'edge', 'skin': rnd([[[w / 2, 0, -t], [w / 2, 0, t]], [[w / 2, top(w / 2), -t], [w / 2, top(w / 2), t]]]), 'color': DARK})
    P.append({'name': 'edge', 'skin': rnd([[[x, top(x), -t] for x in xs], [[x, top(x), t] for x in xs]]), 'color': DARK})
    for s in (-1, 1):
        for i in (1, 2, 3): P.append(block([.012, SPRING + .55, .006], [cut[i] - w / 2, .02, s * (t + .002)], '#3a2213', thin=True))
        P.append(block([w - .04, .22, .012], [0, .03, s * (t + .006)], BRASS, shine=.6, mirror=.2))
        x = w / 2 - .12
        P.append(tube([[x, 1.0, s * (t + .07), .034], [x, 1.62, s * (t + .07), .034]], BRASS, 8))
        for y in (1.05, 1.57): P.append(tube([[x, y, s * t, .026], [x, y, s * (t + .07), .026]], BRASS, 6))
    return {'about': 'One of a pair of plain walnut doors that fill a round-topped opening 2.4 m wide and 3.7 m high, the same from both sides. Hinges on the left.', 'size': [1.2, 3.7, .24], 'parts': P}, [1.2, 3.7, .24]

def board():
    P = [block([1.6, .54, .035], [0, 0, 0], '#221d1b', shine=.2)]
    for s in (-1, 1):
        a, b, z = .77, .025, s * .02
        P.append(tube([[-a, b, z, .022], [a, b, z, .022], [a, 0.515, z, .022], [-a, 0.515, z, .022], [-a, b, z, .022]], BRASS, 4))
    for x in (-.55, .55): P.append(tube([[x, .54, 0, .022], [x, 1.0, 0, .022]], '#2b2726', 4, thin=True))
    return {'about': 'A black board with a brass line, on two chains, for the name of a door. Hangs in a round-topped opening.', 'size': [1.62, 1.0, .1], 'parts': P}, [1.62, 1.0, .1]

arc = lambda cx, cy, rx, ry, a, b, n=10: [[cx + rx * math.cos(math.radians(a + (b - a) * k / n)), cy + ry * math.sin(math.radians(a + (b - a) * k / n))] for k in range(n + 1)]
GLYPH = {
 'D': (.7, [[[0, 0], [0, 1]], [[0, 1], [.25, 1], *arc(.25, .5, .45, .5, 90, -90), [0, 0]]]),
 'A': (.78, [[[0, 0], [.39, 1], [.78, 0]], [[.14, .34], [.64, .34]]]), 'L': (.52, [[[0, 1], [0, 0], [.52, 0]]]), 'K': (.66, [[[0, 0], [0, 1]], [[.62, 1], [0, .42]], [[.2, .6], [.66, 0]]]),
 'Í': (.06, [[[.03, 0], [.03, 1]], [[-.02, 1.14], [.14, 1.3]]]), 'I': (.06, [[[.03, 0], [.03, 1]]]),
 'M': (.86, [[[0, 0], [.06, 1], [.43, .2], [.8, 1], [.86, 0]]]), 'O': (.96, [arc(.48, .5, .48, .5, 0, 360, 20)]), 'N': (.7, [[[0, 0], [0, 1], [.7, 0], [.7, 1]]]),
 'E': (.52, [[[.52, 1], [0, 1], [0, 0], [.52, 0]], [[0, .52], [.44, .52]]]), 'T': (.64, [[[0, 1], [.64, 1]], [[.32, 1], [.32, 0]]]),
 'P': (.55, [[[0, 0], [0, 1], [.28, 1], *arc(.28, .74, .27, .26, 90, -90), [0, .48]]]), 'C': (.86, [arc(.48, .5, .48, .5, 48, 312, 14)]),
 'S': (.52, [arc(.26, .75, .25, .25, 40, 250, 9) + arc(.26, .25, .26, .25, 70, -140, 9)]), 'V': (.76, [[[0, 1], [.38, 0], [.76, 1]]]),
 'G': (.9, [arc(.48, .5, .48, .5, 45, 340, 14) + [[.93, .46], [.6, .46]]]), 'H': (.68, [[[0, 0], [0, 1]], [[.68, 0], [.68, 1]], [[0, .52], [.68, .52]]]), ' ': (.35, []),
}
def sign(text, high, thick, gap, color):
    P, x = [], 0
    for ch in text:
        w, strokes = GLYPH[ch]
        for s in strokes: P.append([[q[0] * high + x, q[1] * high] for q in s])
        x += w * high + gap
    x -= gap
    parts = [tube([[a - x / 2, b, 0, thick] for a, b in s], color, 6, mirror=.1) for s in P]
    s = [round(x + .3, 3), round(high * 1.35, 3), .2]
    return {'about': f'Slim metal letters that stand off the wall: {text}.', 'size': s, 'parts': parts}, s
def lit(d):
    for p in d[0]['parts']: p['glow'] = True
    return d
def bar():
    return {'about': 'A slim bar of light under a sign.', 'size': [2.6, .06, .08], 'parts': [{**block([2.6, .03, .05], [0, 0, 0], '#fff0d2'), 'glow': True}, block([2.62, .02, .07], [0, -.02, 0], BLACK)]}, [2.6, .06, .08]

def frame(w, h, c, lip, kind):
    m = .09
    P = [block([w + 2 * m, m, .08], [0, 0, 0], c, shine=.45), block([w + 2 * m, m, .08], [0, h + m, 0], c, shine=.45), block([m, h, .08], [-(w + m) / 2, m, 0], c, shine=.45), block([m, h, .08], [(w + m) / 2, m, 0], c, shine=.45)]
    a, b, y0, y1, z = (w + .02) / 2, (h + .02) / 2, m - .01, h + m + .01, -.045
    P.append(tube([[-a, y0, z, .026], [a, y0, z, .026], [a, y1, z, .026], [-a, y1, z, .026], [-a, y0, z, .026]], lip, 4))
    return {'about': f'A slim {kind} picture frame.', 'parts': P}, None

def statue():
    """Three sunflowers as one sculpture: gilded petals, dark seeds, stems of green bronze, on a round white base."""
    P = [loft([[0, 1.7, 1.7], [.03, 1.74, 1.74], [.34, 1.74, 1.74], [.37, 1.7, 1.7]], [0, 0, 0], '#cfcabd', round=22, shine=.15), loft([[.37, .62, .5], [.41, .56, .44], [.45, .3, .24]], [0, 0, 0], '#4a3a22', round=14, shine=.5, mirror=.2)]
    B = '#55694a'
    def star(cx, cy, z, r0, r1, n, c, turn, back=0, cup=.0):
        rows = [[], [], []]
        for k in range(2 * n + 1):
            a = math.radians(turn) + k * math.pi / n; tip = k % 2 == 0
            for row, (r, d) in enumerate([(r0, 0), ((r0 + r1) * (.54 if tip else .43), -.09 if tip else .02), (r1 if tip else (r0 + r1) * .445, cup if tip else .03)]):
                rows[row].append([cx + r * math.sin(a), cy + r * math.cos(a), z + d])
        P.append({'name': 'petals', 'skin': rnd(rows[::-1] if not back else rows), 'color': c, 'shine': .55, 'mirror': .12, 'facets': True})
    def flower(cx, cy, cz, r, foot, turn):
        P.append(tube([[foot, .4, 0, .11], [foot + (cx - foot) * .35, .4 + (cy - .4) * .45, cz * .3 + .1, .095], [foot + (cx - foot) * .8, .4 + (cy - .4) * .82, cz + .24, .08], [cx, cy, cz + .12, .07]], B, 7, mirror=.12))
        star(cx, cy, cz + .06, r * .4, r * 1.0, 13, '#a8741f', turn + 14, back=0, cup=.1)
        star(cx, cy, cz + .08, r * .3, r * .98, 13, '#8a6a2a', turn, back=1, cup=.1)
        star(cx, cy, cz, r * .38, r * .92, 13, '#dba52e', turn, cup=.02)
        P.append(loft([[0, r * .92, r * .92], [.05, r * .86, r * .86], [.11, r * .5, r * .5], [.12, r * .1, r * .1]], [cx, cy, cz], '#43290f', turn=[-90, 0, 0], round=18, shine=.35, speckle=['#3a2410', '#4d3014', '#2c1a0a'], grain=.03))
    def leafy(x, y, z, s, side):
        for f in (1, -1):
            rows = [[[x, y, z]] * 3, [[x + side * s * .45, y + .1 * s, z - .02], [x + side * s * .5, y + .22 * s, z + .05], [x + side * s * .4, y + .4 * s, z - .02]], [[x + side * s, y + .16 * s, z - .06]] * 3]
            P.append({'name': 'leaf', 'skin': rnd(rows if f * side > 0 else rows[::-1]), 'color': '#63795a' if f > 0 else '#3f5038', 'shine': .5, 'mirror': .1})
    flower(0, 2.5, -.1, .95, 0, 0); flower(-.82, 1.72, -.25, .58, -.12, 9); flower(.8, 1.32, -.3, .5, .12, 5)
    leafy(.03, 1.2, .1, .75, 1); leafy(-.03, 1.0, .1, .8, -1); leafy(.0, 1.6, .15, .6, 1)
    return {'about': 'Three sunflowers as one sculpture: gilded petals and stems of green bronze on a round white base. The front faces south.', 'size': [3.0, 3.6, 1.8], 'parts': P}, [3.0, 3.6, 1.8]

def opal(lit_):
    k = {'glow': True} if lit_ else {}
    s = 1 if lit_ else .985
    return {'about': 'A round lamp of milk glass under a ceiling' + ('.' if lit_ else ', off.'), 'size': [.56, .2, .56], 'parts': [loft([[.0, .12 * s, .12 * s], [.02, .3 * s, .3 * s], [.06, .44 * s, .44 * s], [.12, .5 * s, .5 * s], [.15, .5 * s, .5 * s]], [0, 0, 0], '#fff1d8' if lit_ else '#8c8980', round=18, shine=.3, **k),
            loft([[.15, .54, .54], [.2, .54, .54]], [0, 0, 0], BRASS, round=18, shine=.6, mirror=.2)]}, [.56, .2, .56]

def coat_stand():
    P = [loft([[0, .44, .44], [.03, .44, .44], [.05, .1, .1]], [0, 0, 0], '#3a2516', round=14, shine=.4), tube([[0, .03, 0, .045], [0, 1.9, 0, .045]], '#4a2f1c', 8, mirror=0, shine=.4), ball([.08, .08, .08], [0, 1.93, 0], '#4a2f1c', mirror=0)]
    for a in (20, 110, 200, 290):
        x, z = math.cos(math.radians(a)), math.sin(math.radians(a))
        P.append(tube([[0, 1.72, 0, .024], [.16 * x, 1.7, .16 * z, .022], [.2 * x, 1.8, .2 * z, .02]], '#4a2f1c', 5, mirror=0, shine=.4))
    G = '#4c4a4e'
    P.append(loft([[.52, .5, .3], [.9, .46, .28], [1.25, .44, .26], [1.5, .48, .25], [1.62, .4, .2], [1.7, .16, .12]], [-.02, 0, -.1], G, round=16, folds=[7, .03]))
    for s in (-1, 1): P.append(tube([[s * .2, 1.56, -.1, .13], [s * .27, 1.2, -.12, .12], [s * .26, .86, -.14, .11]], G, 8, shine=0, mirror=0))
    P.append(loft([[1.92, .36, .36], [1.935, .36, .36], [1.94, .22, .24], [2.04, .2, .22], [2.05, .1, .1]], [0, 0, 0], '#2c2a2d', round=16))
    return {'about': 'A wooden coat stand with a grey coat and a hat.', 'size': [.6, 2.1, .6], 'parts': P}, [.6, 2.1, .6]

def cooler():
    P = [block([.34, .98, .34], [0, 0, 0], '#cfcdc6', shine=.25), block([.24, .2, .02], [0, .62, -.175], '#8e8c86'), block([.03, .05, .05], [-.05, .74, -.2], '#3f6fae'), block([.03, .05, .05], [.05, .74, -.2], '#b2453c'),
         loft([[.98, .12, .12], [1.04, .13, .13], [1.09, .27, .27], [1.38, .27, .27], [1.41, .2, .2]], [0, 0, 0], '#8db7cf', round=14, shine=.7, mirror=.2)]
    return {'about': 'A water cooler with a blue bottle.', 'size': [.4, 1.44, .44], 'parts': P}, [.4, 1.44, .44]

MODELS = {'hallway-arch': arch, 'arch-door-leaf': leaf, 'door-board': board, 'sign-bar': bar, 'sunflower-statue': statue, 'opal-lamp': lambda: opal(True), 'opal-lamp-off': lambda: opal(False),
  'coat-stand': coat_stand, 'water-cooler': cooler,
  'frame-slim-gold': lambda: frame(1.45, 1.145, '#a9803a', '#dcb866', 'gilded'), 'frame-slim-gold-tall': lambda: frame(1.145, 1.446, '#a9803a', '#dcb866', 'gilded'),
  'frame-slim-pale': lambda: frame(1.5, 1.13, '#b9ad98', '#e6dfd0', 'pale oak'), 'frame-slim-pale-tall': lambda: frame(1.2, 1.65, '#b9ad98', '#e6dfd0', 'pale oak'), 'frame-slim-pale-wide': lambda: frame(2.6, 1.3, '#b9ad98', '#e6dfd0', 'pale oak'),
  'frame-slim-black': lambda: frame(1.4, 1.1, '#1d1b1c', '#4a4644', 'black'), 'frame-slim-black-tall': lambda: frame(1.1, 1.5, '#1d1b1c', '#4a4644', 'black'),
  'sign-dali': lambda: sign('DALÍ', .34, .06, .13, BLACK), 'sign-klimt': lambda: sign('KLIMT', .34, .06, .13, BLACK), 'sign-monet': lambda: sign('MONET', .34, .06, .13, BLACK),
  'sign-picasso': lambda: sign('PICASSO', .3, .055, .11, BLACK), 'sign-van-gogh': lambda: lit(sign('VAN GOGH', .36, .07, .14, '#ffe6b8'))}
