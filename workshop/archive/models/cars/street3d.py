"""The street outside the gala, after Cashus's photo of the Gothic quarter: house fronts, a bridge
over the street, iron wall lanterns and the museum's own front, as model files.
Places are metres: x to the right as seen from the street, y up, z out of the wall is negative."""
import json, math, sys
from suv import r3, skin, to, span, mix, AHEAD, BEHIND, UP, LEFT, RIGHT
import suv
suv.OUT = sys.argv[1]
STONE = dict(color='#c2a472'); PALE = dict(color='#d0b586'); SHADE = dict(color='#8f7449')
IRON = dict(color='#1f1d1c', shine=0.35); GLASS = dict(color='#141b26', shine=0.9, mirror=0.55); WOOD = dict(color='#4e301c', shine=0.2)
LIT = dict(color='#f0bd66', glow=True); DOWN = (0, -1, 0)

class Front:
    def __init__(s): s.p = []
    def add(s, name, part): s.p.append(dict(name=name, **part))
    def box(s, name, x0, x1, y0, y1, out, back=0.0, **style):
        """A block that stands `out` from the wall."""
        s.add(name, dict(block=[r3(x1 - x0), r3(y1 - y0), r3(out - back)], at=[r3((x0 + x1) / 2), r3(y0), r3(-(out + back) / 2)], **style))
    def plate(s, name, x0, x1, y0, y1, out, **style):
        s.add(name, skin([[(x0, y0, -out), (x1, y0, -out)], [(x0, y1, -out), (x1, y1, -out)]], **style))
    def bar(s, name, a, b, thick=0.03, **style):
        s.add(name, dict(tube=[[r3(c) for c in a] + [thick], [r3(c) for c in b] + [thick]], round=4, steps=1, **style))
    def ring(s, name, line, wide, out, back=0.0, **style):
        """A moulding along a line of [x, y, nx, ny], where n points away from the opening."""
        front = [[(x + nx * o, y + ny * o, -out) for x, y, nx, ny in line] for o in (0, wide)]
        s.add(name, skin(to(AHEAD, front), **style))
        inner = [[(x, y, -d) for x, y, nx, ny in line] for d in (out, back)]
        n = line[len(line) // 2]; s.add(name + ' inside', skin(to((-n[2], -n[3], 0), inner), **SHADE))
        outer = [[(x + nx * wide, y + ny * wide, -d) for x, y, nx, ny in line] for d in (out, back)]
        s.add(name + ' outside', skin(to((n[2], n[3], 0), outer), **style))

def round_arch(cx, base, r, spring, n=12):
    up = [(cx - r, base, -1, 0), (cx - r, spring, -1, 0)]; down = [(cx + r, spring, 1, 0), (cx + r, base, 1, 0)]
    return up + [(cx - r * math.cos(math.pi * i / n), spring + r * math.sin(math.pi * i / n), -math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(1, n)] + down
def pointed(cx, base, half, spring, n=5, tall=1.0):
    """Two arcs that meet in a point."""
    R = 2 * half; L = []; R_ = []
    for i in range(n + 1):
        a = math.radians(60 * i / n); L.append((cx + half - R * math.cos(a), spring + R * math.sin(a) * tall, -math.cos(a), math.sin(a)))
    L[-1] = (cx, spring + R * math.sin(math.radians(60)) * tall, 0, 1.0)
    R_ = [(2 * cx - x, y, -nx, ny) for x, y, nx, ny in reversed(L[:-1])]
    return ([(cx - half, base, -1, 0)] if base is not None else []) + L + R_ + ([(cx + half, base, 1, 0)] if base is not None else [])
def filled(line, out, y0):
    """A flat face that fills an opening down to y0."""
    return to(AHEAD, [[(x, y0, -out) for x, *_ in line], [(x, max(y, y0), -out) for x, y, *_ in line]])

def grated(f, x, y=1.15, w=1.05, h=1.95):
    a, b = x - w / 2, x + w / 2
    f.plate('pane', a, b, y, y + h, 0.02, **GLASS)
    f.box('jamb', a - 0.2, a, y - 0.02, y + h, 0.16, **PALE); f.box('jamb', b, b + 0.2, y - 0.02, y + h, 0.16, **PALE)
    f.box('lintel', a - 0.24, b + 0.24, y + h, y + h + 0.24, 0.19, **PALE); f.box('ledge', a - 0.34, b + 0.34, y + h + 0.24, y + h + 0.33, 0.30, **STONE)
    f.add('crest', dict(loft=[[0, 0.86, 0.1], [0.1, 0.72, 0.16], [0.24, 0.4, 0.16], [0.36, 0.16, 0.12], [0.42, 0.05, 0.06]], at=[x, r3(y + h + 0.33), -0.1], round=10, steps=1, **PALE))
    f.add('boss', dict(ball=[0.2, 0.22, 0.14], at=[x, r3(y + h + 0.47), -0.2], round=8, steps=5, **STONE))
    f.box('sill', a - 0.3, b + 0.3, y - 0.16, y - 0.02, 0.3, **PALE); f.box('under the sill', a - 0.18, b + 0.18, y - 0.3, y - 0.16, 0.17, **STONE)
    for i in range(1, 6): f.bar('bar', (a + w * i / 6, y, -0.11), (a + w * i / 6, y + h, -0.11), 0.026, **IRON)
    for i in range(1, 7): f.bar('crossbar', (a, y + h * i / 7, -0.12), (b, y + h * i / 7, -0.12), 0.024, **IRON)
def door(f, x, half=0.85, spring=2.35):
    line = pointed(x, 0.0, half, spring)
    f.add('door', skin(filled(line, 0.03, 0.0), **dict(WOOD, speckle=['#4e301c', '#5b3a22', '#432816'], grain=[0.17, 3.0, 1.0])))
    f.plate('middle of the door', x - 0.015, x + 0.015, 0, spring + 1.2, 0.045, color='#1a100a')
    for y in (0.5, 1.4, 2.2): f.box('strap', x - half + 0.06, x - 0.06, y, y + 0.05, 0.055, 0.03, **IRON); f.box('strap', x + 0.06, x + half - 0.06, y, y + 0.05, 0.055, 0.03, **IRON)
    f.add('knocker', dict(ball=[0.09, 0.09, 0.06], at=[x + 0.16, 1.25, -0.06], round=8, steps=5, color='#b98a45', shine=0.8))
    f.ring('arch', line, 0.17, 0.1, **SHADE)
    f.ring('arch', [(px + nx * 0.17, py + ny * 0.17, nx, ny) for px, py, nx, ny in line], 0.17, 0.2, **PALE)
    f.ring('arch', [(px + nx * 0.34, py + ny * 0.34, nx, ny) for px, py, nx, ny in line], 0.13, 0.28, **STONE)
    for s in (-1, 1): f.box('capital', x + s * (half + 0.24) - 0.29, x + s * (half + 0.24) + 0.29, spring - 0.12, spring + 0.06, 0.32, **PALE)
    f.box('step', x - half - 0.3, x + half + 0.3, 0, 0.1, 0.4, **STONE)
def upper(f, x, y, w=1.0, h=1.65, lit=False, shutters=False):
    a, b = x - w / 2, x + w / 2
    f.plate('pane', a, b, y, y + h, 0.02, **(LIT if lit else GLASS))
    for n, x0, x1 in (('jamb', a - 0.13, a), ('jamb', b, b + 0.13)): f.box(n, x0, x1, y, y + h, 0.12, **PALE)
    f.box('lintel', a - 0.18, b + 0.18, y + h, y + h + 0.17, 0.15, **PALE); f.box('sill', a - 0.22, b + 0.22, y - 0.12, y, 0.22, **PALE)
    f.box('mullion', x - 0.025, x + 0.025, y, y + h, 0.05, 0.02, color='#2b1d13'); f.box('crosspiece', a, b, y + h * 0.66, y + h * 0.66 + 0.05, 0.05, 0.02, color='#2b1d13')
    if shutters:
        for s in (-1, 1):
            c = x + s * (w / 2 + 0.13 + 0.24); f.box('shutter', c - 0.23, c + 0.23, y + 0.01, y + h - 0.01, 0.07, color='#3d4a3c')
            for k in range(6): f.box('slat', c - 0.18, c + 0.18, y + 0.12 + k * (h - 0.2) / 6, y + 0.16 + k * (h - 0.2) / 6, 0.085, 0.07, color='#55654f')
def balcony(f, x, y, w=2.3, lit=True):
    upper(f, x, y + 0.06, 1.15, 2.1, lit)
    a, b, d = x - w / 2, x + w / 2, 0.8
    f.box('balcony floor', a - 0.05, b + 0.05, y - 0.14, y, d + 0.05, **STONE); f.box('balcony edge', a - 0.1, b + 0.1, y - 0.05, y, d + 0.1, **PALE)
    for s in (-0.75, 0, 0.75): f.add('bracket', dict(loft=[[0, 0.14, 0.12], [0.2, 0.16, 0.42], [0.36, 0.18, 0.7]], at=[x + s, r3(y - 0.5), -0.3], round=8, steps=1, **SHADE))
    for yy in (y + 0.08, y + 0.98):
        f.bar('rail', (a, yy, -d), (b, yy, -d), 0.04, **IRON)
        for xx in (a, b): f.bar('rail', (xx, yy, -d), (xx, yy, 0), 0.04, **IRON)
    n = 15
    for i in range(n + 1): f.bar('rod', (a + (b - a) * i / n, y + 0.08, -d), (a + (b - a) * i / n, y + 0.98, -d), 0.02 if i % 5 else 0.036, **IRON)
    for i in range(1, 5):
        for xx in (a, b): f.bar('rod', (xx, y + 0.08, -d * i / 5), (xx, y + 0.98, -d * i / 5), 0.02, **IRON)
def cornice(f, w, y):
    f.box('band', -w / 2, w / 2, y - 0.45, y - 0.33, 0.14, **PALE)
    n = round(w / 0.66)
    for i in range(n): c = -w / 2 + (i + 0.5) * w / n; f.box('corbel', c - 0.09, c + 0.09, y - 0.24, y, 0.36, **SHADE)
    f.box('cornice', -w / 2, w / 2, y, y + 0.13, 0.48, **PALE); f.box('cornice', -w / 2, w / 2, y + 0.13, y + 0.24, 0.6, **STONE)
    f.add('roof', skin(to(UP, [[(x, yy, zz) for x in span(-w / 2, w / 2, 8)] for yy, zz in ((y + 0.24, -0.62), (y + 0.95, 1.2))]), color='#7a4a34', speckle=['#7a4a34', '#8c5840', '#683d2b', '#744636'], grain=[0.24, 2, 0.4]))
def ledges(f, w, gaps, first=4.55):
    f.box('band', -w / 2, w / 2, first, first + 0.12, 0.13, **PALE); f.box('band', -w / 2, w / 2, first + 0.12, first + 0.2, 0.2, **STONE)
    a = -w / 2
    for g0, g1 in sorted(gaps) + [(w / 2, w / 2)]:
        if g0 > a: f.box('foot of the wall', a, g0, 0, 0.7, 0.13, **STONE)
        a = g1
def corner(f, x, h):
    f.box('corner', x - 0.22, x + 0.22, 0, h - 0.45, 0.17, **STONE)

W = 13.2
def house_a():
    f = Front(); ledges(f, W, [(-2.7, -0.1)])
    grated(f, -4.6); door(f, -1.4); grated(f, 2.0); grated(f, 4.9)
    upper(f, -4.6, 5.25, shutters=True); balcony(f, -1.4, 5.15); upper(f, 2.0, 5.25, lit=True, shutters=True); upper(f, 4.9, 5.25, shutters=True)
    for x in (-4.6, -1.4, 2.0, 4.9): upper(f, x, 7.75 if x != -1.4 else 7.85, 0.85, 0.95 if x != -1.4 else 0.85)
    cornice(f, W, 9.3); corner(f, -W / 2 + 0.22, 9.3); return f.p
def house_b():
    f = Front(); ledges(f, W, [(2.9, 5.5)])
    grated(f, -5.0); grated(f, -2.2); grated(f, 0.7); door(f, 4.2)
    for x in (-5.0, -2.2, 0.7): upper(f, x, 5.25, 1.0, 1.75, lit=x == -2.2)
    balcony(f, 4.2, 5.15, lit=False); balcony(f, -3.6, 7.9, 3.4, lit=True)
    upper(f, 0.7, 7.9, 1.0, 1.65, shutters=True); upper(f, 4.2, 7.9, 1.0, 1.65, lit=True, shutters=True)
    for x in (-5.0, -2.2, 0.7, 4.2): upper(f, x, 10.2, 0.8, 0.8)
    cornice(f, W, 11.7); corner(f, -W / 2 + 0.22, 11.7); return f.p

def house_c():
    f = Front(); w = 5.6; ledges(f, w, [(-2.35, 0.25)])
    door(f, -1.05); grated(f, 1.55); balcony(f, -1.05, 5.15); upper(f, 1.55, 5.25, lit=True, shutters=True)
    for x in (-1.05, 1.55): upper(f, x, 7.85, 0.85, 0.85)
    cornice(f, w, 9.3); return f.p

def bridge():
    """Three arches, a gallery with pointed windows and tracery, dark eaves. Seen from both sides."""
    f = Front(); D = 1.3; E = 9.75; p = []
    ST = dict(color='#c2a472', stones=dict(size=[0.72, 0.36], joint=0.02, colors=['#c2a472', '#b39562', '#cfb383', '#bb9c69'], gap='#5b4526', rough=0.3))
    main = lambda x: 3.3 + 2.45 * math.sqrt(max(0, 1 - ((x + 0.45) / 5.7) ** 2)) ** 0.9
    def side(c, h):
        def g(x):
            u = abs(x - c) / h
            return 2.3 + 1.55 * math.sqrt(max(0, 1 - ((u * h + h) / (2 * h)) ** 2)) / math.sqrt(0.75) if u < 1 else 0
        return g
    opens = [(-9.45, -7.05, side(-8.25, 1.2)), (-6.15, 5.25, main), (6.15, 9.45, side(7.8, 1.65))]
    TOP = 6.35
    for sign in (1, -1):
        way = AHEAD if sign > 0 else BEHIND; z = -D * sign
        put = lambda name, rows, **st: p.append(dict(name=name, **skin(to(way, rows), **st)))
        edges = [-E, -9.45, -7.05, -6.15, 5.25, 6.15, 9.45, E]
        for i in range(0, 8, 2): put('pier', [[(x, y, z) for x in (edges[i], edges[i + 1])] for y in (0, TOP)], **ST)
        for a, b, g in opens:
            xs = [a + (b - a) * (1 - math.cos(math.pi * i / 16)) / 2 for i in range(17)]
            put('wall over the arch', [[(x, max(g(x), 0.001), z) for x in xs], [(x, TOP, z) for x in xs]], **ST)
            put('arch stones', [[(x, max(g(x), 2.2) if b - a < 5 else g(x), z - 0.07 * sign) for x in xs], [(x, (max(g(x), 2.2) if b - a < 5 else g(x)) + 0.38, z - 0.07 * sign) for x in xs]], **PALE)
        for a, b in ((-7.05, -6.15), (5.25, 6.15)):
            c = (a + b) / 2; p.append(dict(name='foot', block=[1.15, 0.7, 0.2], at=[c, 0, z], **STONE)); p.append(dict(name='capital', block=[1.15, 0.25, 0.3], at=[c, 3.05, z], **PALE))
            p.append(dict(name='corbel', loft=[[0, 0.15, 0.15], [0.35, 0.6, 0.45], [0.6, 0.95, 0.6]], at=[c, 3.3, z], round=8, steps=1, **STONE))
        # parapet with tracery
        for y, h, o in ((TOP - 0.1, 0.16, 0.16), (7.12, 0.14, 0.14)): p.append(dict(name='band', block=[2 * E, h, 2 * D + 2 * o] if sign > 0 else [0.01, 0.01, 0.01], at=[0, y, 0], **PALE))
        put('parapet', [[(x, y, z) for x in (-E, E)] for y in (TOP, 7.15)], **SHADE)
        n = 26
        for i in range(n):
            c = -E + (i + 0.5) * 2 * E / n
            p.append(dict(name='tracery', tube=[[r3(c + 0.27 * math.cos(2 * math.pi * k / 8)), r3(6.76 + 0.27 * math.sin(2 * math.pi * k / 8)), z - 0.03 * sign, 0.055] for k in range(8)], round=4, steps=1, closed=True, **PALE))
            p.append(dict(name='tracery', ball=[0.2, 0.2, 0.08], at=[r3(c), 6.76, z - 0.03 * sign], round=6, steps=4, **PALE))
            p.append(dict(name='tracery post', block=[0.09, 0.75, 0.08], at=[r3(c - E / n), 6.4, z - 0.02 * sign], **PALE))
        # gallery
        n = 11; w = 2 * E / n
        for i in range(n):
            c = -E + (i + 0.5) * w; half = w / 2 - 0.13
            line = pointed(c, None, half, 8.25, 4, 0.62); xs = [q[0] for q in line]
            rows = [[(x, y, z) for x, y, *_ in line], [(x, 9.5, z) for x in xs]]
            put('gallery wall', rows, **STONE)
            f2 = Front(); f2.ring('gallery arch', line, 0.09, 0.06, -0.12, **PALE)
            for q in f2.p:
                q['skin'] = [[[a, b, r3((c_ - D) if sign > 0 else (D - c_))] for a, b, c_ in row] for row in q['skin']]
                if sign < 0: q['skin'] = [list(reversed(row)) for row in q['skin']]
                p.append(q)
            # a quatrefoil and two small arches fill the head of each window
            p.append(dict(name='rose', tube=[[r3(c + 0.2 * math.cos(2 * math.pi * k / 8)), r3(8.83 + 0.2 * math.sin(2 * math.pi * k / 8)), z, 0.06] for k in range(8)], round=4, steps=1, closed=True, **PALE))
            for s in (-1, 1):
                sub = pointed(c + s * half / 2, None, half / 2, 8.2, 3, 0.9)
                p.append(dict(name='tracery arch', tube=[[r3(x), r3(y), z, 0.06] for x, y, *_ in sub], round=4, steps=1, **PALE))
            p.append(dict(name='mullion', tube=[[r3(c), 7.2, z, 0.07], [r3(c), 8.6, z, 0.07]], round=5, steps=1, **PALE))
        for i in range(n + 1):
            x = -E + i * w; x = max(-E + 0.13, min(E - 0.13, x))
            p.append(dict(name='column', loft=[[7.2, 0.3, 0.3], [7.32, 0.2, 0.2], [8.1, 0.19, 0.19], [8.18, 0.3, 0.3], [8.28, 0.34, 0.34]], at=[r3(x), 0, z], round=8, steps=1, **PALE))
            p.append(dict(name='pinnacle', loft=[[9.95, 0.24, 0.24], [10.2, 0.2, 0.2], [10.5, 0.03, 0.03]], at=[r3(x), 0, z * 1.18], round=6, steps=1, **STONE))
        for i in range(27): p.append(dict(name='eaves beam', block=[0.13, 0.2, 0.55], at=[r3(-E + (i + 0.5) * 2 * E / 27), 9.42, r3(z - 0.2 * sign)], color='#3a2416'))
    for a, b, g in opens:
        xs = [a + (b - a) * (1 - math.cos(math.pi * i / 16)) / 2 for i in range(17)]
        p.append(dict(name='under the arch', **skin(to(DOWN, [[(x, max(g(x), 0) if b - a > 5 else max(g(x), 2.2), z) for x in xs] for z in (-D, D)]), **SHADE)))
        for x, way in ((a, RIGHT if False else LEFT), (b, RIGHT)):
            p.append(dict(name='side of a pier', **skin(to(way, [[(x, y, z) for z in (-D, D)] for y in (0, 3.35 if b - a > 5 else 2.4)]), **ST)))
    p.append(dict(name='back wall of the gallery', **skin(to(AHEAD, [[(x, y, 0.0) for x in (-E, E)] for y in (7.1, 9.5)]), color='#7a4030')))
    p.append(dict(name='back wall of the gallery', **skin(to(BEHIND, [[(x, y, 0.02) for x in (-E, E)] for y in (7.1, 9.5)]), color='#7a4030')))
    p.append(dict(name='gallery floor', **skin(to(UP, [[(x, 7.2, z) for x in (-E, E)] for z in (-D, D)]), **SHADE)))
    p.append(dict(name='eaves', block=[2 * E, 0.12, 2 * D + 1.1], at=[0, 9.6, 0], color='#3a2416')); p.append(dict(name='eaves', block=[2 * E, 0.22, 2 * D + 0.7], at=[0, 9.72, 0], **STONE))
    for x in (-5.3, -0.45, 4.4):
        for s in (1, -1): p.append(dict(name='gallery lamp', loft=[[8.35, 0.1, 0.1], [8.45, 0.24, 0.24], [8.75, 0.28, 0.28], [8.85, 0.08, 0.08]], at=[x, 0, s * 0.75], round=6, steps=1, facets=True, color='#ffc46a', glow=True))
    return p

def wall_lantern():
    """Hexagonal glass on a scrolled bracket. The wall is behind it, the lantern in the middle of its box."""
    p = []; add = lambda n, part: p.append(dict(name=n, **part)); B = 0.95
    add('glass', dict(loft=[[0.55, 0.22, 0.22], [1.0, 0.4, 0.4]], round=6, steps=1, facets=True, color='#ffe6b4', glow=True))
    for r0, y, r1 in ((0.0, 0.55, 0.25), (0.0, 1.0, 0.44)): add('rim', dict(tube=[[r3(r1 / 2 * math.cos(math.pi * k / 3)), y, r3(r1 / 2 * math.sin(math.pi * k / 3)), 0.03] for k in range(6)], round=4, steps=1, closed=True, **IRON))
    for k in range(6): a = math.pi * k / 3; add('rib', dict(tube=[[r3(0.115 * math.cos(a)), 0.55, r3(0.115 * math.sin(a)), 0.024], [r3(0.21 * math.cos(a)), 1.0, r3(0.21 * math.sin(a)), 0.024]], round=4, steps=1, **IRON))
    add('cap', dict(loft=[[1.0, 0.5, 0.5], [1.05, 0.46, 0.46], [1.2, 0.2, 0.2], [1.26, 0.22, 0.22], [1.34, 0.06, 0.06], [1.42, 0.02, 0.02]], round=6, steps=1, facets=True, **IRON))
    add('foot', dict(loft=[[0.38, 0.03, 0.03], [0.45, 0.1, 0.1], [0.55, 0.2, 0.2]], round=6, steps=1, **IRON))
    add('arm', dict(tube=[[0, 0.42, 0, 0.045], [0, 0.40, 0.4, 0.045], [0, 0.40, B - 0.02, 0.05]], round=5, steps=1, **IRON))
    scroll = [[0, 0.40, 0.12], [0, 0.22, 0.2], [0, 0.12, 0.42], [0, 0.18, 0.62], [0, 0.3, 0.6], [0, 0.3, 0.48], [0, 0.2, 0.46]]
    add('scroll', dict(tube=[c + [0.034] for c in scroll], round=5, steps=3, **IRON)); add('scroll', dict(tube=[c + [0.036] for c in ([0, 0.38, 0.78], [0, 0.2, 0.72], [0, 0.02, 0.8], [0, -0.0, B - 0.03])], round=5, steps=3, **IRON))
    add('wall plate', dict(block=[0.13, 0.62, 0.04], at=[0, 0.0, B - 0.02], **IRON))
    return p, B

def museum():
    """The front of the museum, after Cashus's picture of it (art/facade.png): the arched entrance, pilasters, windows, cornice."""
    f = Front(); H = 8.4; S = STONE
    # entrance: the opening is 3 wide and 3.4 high, with a half-round window over it
    fan = round_arch(0, 3.48, 1.5, 3.48, 14)
    f.add('window over the door', skin(filled([(-1.5, 3.48, 0, 0)] + fan[2:-2] + [(1.5, 3.48, 0, 0)], 0.03, 3.48), **LIT))
    f.box('beam over the door', -1.55, 1.55, 3.4, 3.56, 0.14, color='#3a2618')
    inner = [(0.78 * math.cos(math.pi * i / 10), 3.56 + 0.78 * math.sin(math.pi * i / 10)) for i in range(11)]
    f.add('window bar', dict(tube=[[r3(x), r3(y), -0.07, 0.07] for x, y in inner], round=5, steps=1, color='#3a2618'))
    for a in (45, 90, 135): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); f.bar('window bar', (0.78 * c, 3.56 + 0.78 * s, -0.07), (1.48 * c, 3.5 + 1.48 * s, -0.07), 0.06, color='#3a2618')
    f.ring('window frame', round_arch(0, 0, 1.44, 3.48, 14), 0.08, 0.1, color='#3a2618')
    f.ring('arch', round_arch(0, 0, 1.52, 3.48, 14), 0.26, 0.2, **PALE); f.ring('arch', round_arch(0, 0, 1.78, 3.48, 14), 0.2, 0.28, **S)
    f.add('keystone', dict(loft=[[0, 0.34, 0.3], [0.62, 0.52, 0.46]], at=[0, 4.98, -0.16], round=4, steps=1, turn=[0, 45, 0], facets=True, **PALE))
    def pilaster(x, w, out, top, foot=0.55, cap=True):
        f.box('pilaster', x - w / 2, x + w / 2, foot, top, out, **S); f.box('foot of a pilaster', x - w / 2 - 0.12, x + w / 2 + 0.12, 0, foot, out + 0.12, **S)
        f.box('foot of a pilaster', x - w / 2 - 0.08, x + w / 2 + 0.08, foot, foot + 0.12, out + 0.09, **PALE); f.box('foot of a pilaster', x - w / 2 - 0.04, x + w / 2 + 0.04, foot + 0.12, foot + 0.2, out + 0.05, **PALE)
        if cap:
            for y0, y1, o in ((top - 0.34, top - 0.28, 0.04), (top - 0.16, top - 0.06, 0.08), (top - 0.06, top + 0.02, 0.13)): f.box('capital', x - w / 2 - o, x + w / 2 + o, y0, y1, out + o, **PALE)
    for s in (-1, 1): pilaster(s * 2.46, 0.76, 0.32, 5.76); pilaster(s * 5.92, 0.76, 0.2, 5.66)
    # the upper floor and the cornice
    f.box('band', -3.0, 3.0, 5.78, 5.9, 0.42, **PALE); f.box('band', -6.35, 6.35, 5.68, 5.78, 0.3, **PALE)
    f.box('frieze', -2.9, 2.9, 5.9, 6.42, 0.34, **S); f.box('frieze', -6.3, 6.3, 5.78, 6.42, 0.22, **S)
    for i in range(46): x = -6.25 + (i + 0.5) * 12.5 / 46; o = 0.5 if abs(x) < 3 else 0.36; f.box('tooth', x - 0.07, x + 0.07, 6.42, 6.54, o, o - 0.16, **PALE)
    f.box('cornice', -3.2, 3.2, 6.54, 6.68, 0.62, **PALE); f.box('cornice', -3.35, 3.35, 6.68, 6.86, 0.76, **S); f.box('cornice', -6.4, 6.4, 6.54, 6.68, 0.46, **PALE); f.box('cornice', -6.45, 6.45, 6.68, 6.8, 0.58, **S)
    def rail(a, b, y, out, n):
        f.box('balustrade', a, b, y, y + 0.08, out + 0.04, out - 0.16, **PALE); f.box('balustrade', a, b, y + 0.52, y + 0.62, out + 0.05, out - 0.17, **PALE)
        for i in range(n): f.add('baluster', dict(loft=[[0.08, 0.07, 0.07], [0.2, 0.13, 0.13], [0.36, 0.05, 0.05], [0.52, 0.09, 0.09]], at=[r3(a + (i + 0.5) * (b - a) / n), y, r3(-out + 0.06)], round=6, steps=1, **PALE))
    rail(-2.05, 2.05, 6.86, 0.5, 15)
    for s in (-1, 1): f.box('post', s * 2.4 - 0.36, s * 2.4 + 0.36, 6.86, H, 0.36, **S); rail(*sorted((s * 3.45, s * 4.85)), 6.8, 0.4, 6); f.box('post', s * 5.92 - 0.38, s * 5.92 + 0.38, 6.8, H, 0.2, **S)
    for x, w in ((0, 1.05), (-1.18, 0.7), (1.18, 0.7), (-4.15, 0.9), (4.15, 0.9)):
        f.plate('pane', x - w / 2, x + w / 2, 7.0, H, 0.02, **GLASS); f.box('jamb', x - w / 2 - 0.13, x - w / 2, 6.9, H, 0.14, **PALE); f.box('jamb', x + w / 2, x + w / 2 + 0.13, 6.9, H, 0.14, **PALE); f.box('mullion', x - 0.03, x + 0.03, 7, H, 0.05, 0.02, color='#2b1d13')
    f.box('roof edge', -6.4, 6.4, H - 0.02, H + 0.2, 0.42, **PALE); f.box('roof edge', -6.5, 6.5, H + 0.2, H + 0.34, 0.54, **S)
    for s in (-1, 1): f.box('roof edge', *sorted((s * 6.5, s * 11.05)), H - 0.14, H + 0.06, 0.24, **PALE); f.box('roof edge', *sorted((s * 11.05, s * 14)), H - 0.14, H + 0.06, 0.12, -0.1, **PALE)
    # windows of the middle part, and the low wings
    def window(x, y, w, h, lit=False):
        a, b = x - w / 2, x + w / 2
        f.plate('pane', a, b, y, y + h, 0.02, **GLASS)
        for o, d, st in ((0.0, 0.1, SHADE), (0.1, 0.17, PALE)): f.box('jamb', a - o - 0.1, a - o, y - o, y + h + o, d, **st); f.box('jamb', b + o, b + o + 0.1, y - o, y + h + o, d, **st); f.box('lintel', a - o - 0.1, b + o + 0.1, y + h + o, y + h + o + 0.1, d, **st)
        f.box('sill', a - 0.28, b + 0.28, y - 0.15, y, 0.24, **PALE)
        f.box('mullion', x - 0.035, x + 0.035, y, y + h, 0.06, 0.02, color='#2b1d13')
        if h > 1.5: f.box('crosspiece', a, b, y + h * 0.75, y + h * 0.75 + 0.07, 0.06, 0.02, color='#2b1d13')
    for s in (-1, 1):
        window(s * 4.2, 0.72, 0.95, 2.1); window(s * 4.2, 4.05, 0.9, 1.15); window(s * 7.4, 0.72, 0.95, 2.05); window(s * 10.15, 0.72, 0.95, 2.05); window(s * 12.4, 0.72, 0.95, 2.05)
        f.box('band', *sorted((s * 2.84, s * 5.54)), 3.2, 3.32, 0.13, **PALE); f.box('band', *sorted((s * 2.84, s * 5.54)), 3.32, 3.5, 0.09, **S)
        f.box('foot of the wall', *sorted((s * 1.98, s * 14)), 0, 0.5, 0.16, **S)
        pilaster(s * 8.93, 0.7, 0.16, 3.45, 0.5, True); f.box('band', *sorted((s * 6.3, s * 14)), 3.28, 3.38, 0.14, **PALE); f.box('edge of the roof', *sorted((s * 6.3, s * 14)), 3.95, 4.12, 0.2, **PALE)
        f.box('brass plate', s * 2.46 - 0.27, s * 2.46 + 0.27, 1.2, 1.95, 0.35, 0.32, color='#b0813f', shine=0.9, mirror=0.4)
    return f.p

if __name__ == '__main__':
    save = suv.save
    save('house-front-a', 'A house front to put against a stone wall 9.3 m high: grated windows, a pointed doorway, a balcony, a tiled eave.', house_a(), [W, 10.3, 2.5])
    save('house-front-b', 'A taller house front to put against a stone wall 11.7 m high.', house_b(), [W, 12.7, 2.5])
    save('house-front-c', 'A narrow house front to put against a stone wall 9.3 m high.', house_c(), [5.6, 10.3, 2.5])
    save('street-bridge', 'A covered bridge over a street, in the style of the Gothic quarter of Barcelona.', bridge(), [19.5, 10.5, 3.7])
    lantern, B = wall_lantern(); save('wall-lantern', 'An iron street lantern on a bracket. The wall is 0.95 m behind it.', lantern, [0.52, 1.44, 1.9])
    save('museum-front', "The front of the museum, after Cashus's picture of it, to put against a stone wall.", museum(), [28, 8.8, 1.6])
