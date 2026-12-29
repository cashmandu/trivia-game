import math
WAL, DARK, GOLD, BRASS, BLACK = '#70472b', '#4e2f1c', '#c39a4c', '#b98a45', '#191819'
def rnd(o): return [rnd(x) for x in o] if isinstance(o, (list, tuple)) else round(o, 4)
def block(s, at, c, **k): return {'block': rnd(s), 'at': rnd(at), 'color': c, **k}
def tube(pts, c, r=6, **k): return {'tube': rnd(pts), 'round': r, 'steps': 1, 'color': c, 'shine': .7, 'mirror': .25, **k}
def ball(s, at, c, **k): return {'ball': rnd(s), 'at': rnd(at), 'color': c, 'shine': .7, 'mirror': .25, **k}
def wood(s, at, c=WAL): return block(s, at, c, shine=.35, speckle=[c, '#7a4f31', '#653f25'] if c == WAL else [c, '#573622', '#452917'], grain=[.03, .4, .03])
def ring(cx, cy, r, z, t, c, n=24, ry=None): return tube([[cx + r * math.cos(a * 2 * math.pi / n), cy + (ry or r) * math.sin(a * 2 * math.pi / n), z, t] for a in range(n + 1)], c)

def leaf():
    """One of two: carved walnut and gilt, the same from both sides."""
    w, h = 1.5, 3.5; P = [wood([w, h, .06], [0, 0, 0], DARK)]
    for s in (-1, 1):
        z = lambda d: s * (.03 + d)
        for x in (-.67, .67): P.append(wood([.16, h, .04], [x, 0, z(.02)]))
        for y, t in ((0, .24), (.98, .16), (2.62, .16), (3.34, .16)): P.append(wood([1.2, t, .04], [0, y, z(.02)]))
        for y0, y1 in ((.24, .98), (1.14, 2.62), (2.78, 3.34)):
            a, b = y0 + .035, y1 - .035; x = .555
            P.append(tube([[-x, a, z(.045), .032], [x, a, z(.045), .032], [x, b, z(.045), .032], [-x, b, z(.045), .032], [-x, a, z(.045), .032]], GOLD, 5))
            P.append(wood([.9, y1 - y0 - .24, .03], [0, y0 + .12, z(.015)]))
        # the sun in the tall panel, with wavy rays, and an egg in each of the others
        cy = 1.88
        P.append(ball([.26, .26, .1], [0, cy, z(.05)], GOLD)); P.append(ring(0, cy, .19, z(.05), .028, BRASS))
        for k in range(12):
            a = k * math.pi / 6; r1 = .44 if k % 2 == 0 else .36
            if abs(math.sin(a)) > .7: r1 += .16
            pts = []
            for q in range(5):
                r = .2 + (r1 - .2) * q / 4; off = .025 * math.sin(q * math.pi / 2)
                pts.append([r * math.cos(a) - off * math.sin(a), cy + r * math.sin(a) + off * math.cos(a), z(.04), .038 - .005 * q])
            P.append(tube(pts, GOLD, 5))
        for y in (.61, 3.06):
            P.append(ball([.2, .27, .1], [0, y, z(.045)], GOLD))
            for sx in (-1, 1): P.append(tube([[sx * .14, y, z(.04), .03], [sx * .24, y + .09, z(.04), .028], [sx * .34, y + .04, z(.04), .026], [sx * .34, y - .05, z(.04), .024], [sx * .27, y - .05, z(.04), .02]], GOLD, 5))
        P.append(tube([[.67, 1.2, z(.1), .034], [.67, 1.95, z(.1), .034]], BRASS, 8))
        for y in (1.22, 1.93): P.append(tube([[.67, y, z(.03), .03], [.67, y, z(.1), .03]], BRASS, 6))
        for y in (1.18, 1.97): P.append(ball([.07, .07, .07], [.67, y, z(.1)], BRASS))
    return {'about': 'One of a pair of carved walnut doors with a gilded sun, the same from both sides. Its handle is on the right.', 'size': [1.5, 3.5, .3], 'parts': P}, [1.5, 3.5, .3]

def frame():
    """Gilded columns, a beam and a low arch with an egg on each side."""
    P = []; F = -.12
    for s in (-1, 1):
        P.append(wood([.62, 3.5, .14], [s * 1.81, 0, -.05], DARK))
        P.append(block([.03, 3.5, .06], [s * 1.515, 0, -.13], GOLD, shine=.7, mirror=.25))
        P.append(wood([.03, 3.5, .5], [s * 1.5, 0, .25], DARK))
        x = s * 1.82
        P.append(wood([.5, .42, .34], [x, 0, -.2])); P.append(block([.53, .05, .37], [x, .42, -.21], GOLD, shine=.7, mirror=.25))
        P.append({'loft': [[.47, .4, .4], [.56, .4, .4], [.62, .3, .3], [2.0, .29, .29], [2.95, .25, .25]], 'at': [x, 0, -.21], 'round': 14, 'color': WAL, 'shine': .5})
        for k in range(7):
            a = math.pi * (k + .0) / 6
            P.append(tube([[x + .15 * math.cos(a), .66, -.21 - .15 * math.sin(a), .024], [x + .13 * math.cos(a), 2.92, -.21 - .13 * math.sin(a), .022]], GOLD, 4))
        P.append({'loft': [[2.95, .28, .28], [3.02, .32, .32], [3.05, .28, .28], [3.2, .36, .36], [3.36, .5, .5], [3.4, .5, .5]], 'at': [x, 0, -.21], 'round': 14, 'color': GOLD, 'shine': .7, 'mirror': .3})
        P.append(wood([.54, .1, .38], [x, 3.4, -.2]))
        # an egg on a stand above each column
        P.append(block([.34, .08, .28], [x, 4.02, -.18], GOLD, shine=.7, mirror=.25))
        P.append({'loft': [[0, .2, .2], [.05, .1, .1], [.1, .16, .16]], 'at': [x, 4.1, -.18], 'round': 12, 'color': GOLD, 'shine': .7, 'mirror': .3})
        P.append({'loft': [[0, .08, .08], [.05, .22, .22], [.14, .31, .31], [.24, .31, .31], [.34, .22, .22], [.41, .08, .08]], 'at': [x, 4.17, -.18], 'round': 14, 'color': '#e6dcc6', 'shine': .5})
    P.append(wood([4.24, .3, .3], [0, 3.5, -.12])); P.append(block([4.3, .05, .36], [0, 3.5, -.14], GOLD, shine=.7, mirror=.25))
    P.append(block([4.34, .06, .4], [0, 3.8, -.16], GOLD, shine=.7, mirror=.25)); P.append(wood([4.44, .12, .46], [0, 3.86, -.19])); P.append(block([4.48, .04, .48], [0, 3.98, -.2], GOLD, shine=.7, mirror=.25))
    for k in range(-9, 10):
        if abs(k) > 1: P.append(block([.09, .12, .05], [k * .215, 3.62, -.28], GOLD, shine=.6))
    # a melted cartouche over the middle, that runs down over the beam
    P.append({'loft': [[3.36, .05, .05], [3.42, .11, .09], [3.52, .16, .1], [3.62, .5, .12], [3.76, .64, .14], [3.9, .66, .14], [4.0, .56, .12], [4.05, .3, .08]], 'at': [0, 0, -.32], 'round': 16, 'color': GOLD, 'shine': .8, 'mirror': .35})
    P.append(ball([.44, .24, .06], [0, 3.83, -.4], '#e6dcc6', mirror=0))
    P.append(tube([[0, 3.83, -.435, .022], [0, 3.92, -.435, .02]], BLACK, 4)); P.append(tube([[0, 3.83, -.435, .022], [.13, 3.79, -.43, .02]], BLACK, 4))
    return {'about': 'The grand frame of the Dalí exhibit: walnut and gilded columns, a beam with a clock face that melts over it, and an egg on each side, as on the roof of his museum.', 'size': [4.5, 4.6, 1.0], 'parts': P}, [4.5, 4.6, 1.0]

def arch():
    P = []; w, h = 1.2, 3.7; r = w
    line = [[-w, 0]] + [[-w, y] for y in (.8, 1.6, 2.5)] + [[-r * math.cos(a * math.pi / 14), h - r + r * math.sin(a * math.pi / 14)] for a in range(1, 14)] + [[w, y] for y in (2.5, 1.6, .8, 0)]
    out = lambda d: [[x * (1 + d / w), y + (d * (y - 2.5) / 1.2 if y > 2.5 else 0)] for x, y in line]
    a, b = out(0), out(.16)
    P.append({'skin': rnd([[[x, y, -.06] for x, y in a], [[x, y, -.06] for x, y in b]]), 'color': '#c9c3b6', 'shine': .15})
    P.append({'skin': rnd([[[x, y, -.06] for x, y in b], [[x, y, 0] for x, y in b]]), 'color': '#c9c3b6'})
    P.append(tube([[x, y, -.06, .03] for x, y in out(.02)], BRASS, 5)); P.append(tube([[x, y, -.06, .03] for x, y in out(.15)], BRASS, 5))
    return {'about': 'A slim stone surround with two brass lines, for an open round-topped hallway 2.4 m wide and 3.7 m high.', 'size': [2.8, 4.0, .4], 'parts': P}, [2.8, 4.0, .4]

arc = lambda cx, cy, rx, ry, a, b, n=10: [[cx + rx * math.cos(math.radians(a + (b - a) * k / n)), cy + ry * math.sin(math.radians(a + (b - a) * k / n))] for k in range(n + 1)]
GLYPH = {
 'D': (.7, [[[0, 0], [0, 1]], [[0, 1], [.25, 1], *arc(.25, .5, .45, .5, 90, -90), [0, 0]]]),
 'A': (.78, [[[0, 0], [.39, 1], [.78, 0]], [[.14, .34], [.64, .34]]]), 'L': (.52, [[[0, 1], [0, 0], [.52, 0]]]),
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
        for s in strokes:
            P.append([[q[0] * high + x, q[1] * high] for q in s])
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
MODELS = {'grand-door-leaf': leaf, 'grand-door-frame': frame, 'hallway-arch': arch, 'sign-bar': bar,
  'sign-dali': lambda: sign('DALÍ', .62, .1, .3, BLACK), 'sign-monet': lambda: sign('MONET', .34, .06, .13, BLACK),
  'sign-picasso': lambda: sign('PICASSO', .3, .055, .11, BLACK), 'sign-van-gogh': lambda: lit(sign('VAN GOGH', .36, .07, .14, '#ffe6b8'))}
