"""The alley opposite the museum and the courtyard behind it: models and the stage fragment.
Run: python3 yard.py <out folder> <the scenario's stage.json before this part>"""
import json, math, sys, copy
OUT, BASE = sys.argv[1], sys.argv[2]
sys.argv = [sys.argv[0], OUT + '/models/']
sys.path.insert(0, 'WORK/escape/yard')
from street3d import Front, round_arch, pointed, filled, skin, to, r3, STONE, PALE, SHADE, IRON, GLASS, WOOD, LIT, AHEAD, BEHIND, UP, LEFT, RIGHT, DOWN
cs, sn, pi = math.cos, math.sin, math.pi
HOUSE = dict(size=[0.62, 0.31], joint=0.03, colors=['#c0a06a', '#ab8d5a', '#d0b27c', '#b69662'], gap='#58452a', rough=0.35, uneven=0.35)
YARD = dict(size=[0.7, 0.35], joint=0.028, colors=['#b5965f', '#a18350', '#c4a66f', '#aa8c57'], gap='#4b3920', rough=0.35, uneven=0.35)
ROUGH = dict(color='#c0a06a', stones=HOUSE); FINE = dict(color='#b5965f', stones=YARD)
CX = 0.035; HALF = 1.0            # the alley: its middle and half its width
N0, DEEP, N1, S1 = -19.5, 1.2, -30.0, -40.0   # street wall, how deep the arch is, the courtyard's near and far walls
W0, E0 = -4.5, 4.5
models, things, spots, walls, floors = {}, {}, {}, [], []

def save(name, about, parts, size=None):
    m = {'about': about}
    if size: m['size'] = size
    m['parts'] = parts; models[name] = m
def bounds(parts):
    """The box round the middle that keeps every part where it is."""
    P = []
    for p in parts:
        a = p.get('at', [0, 0, 0])
        if 'skin' in p: P += [v for r in p['skin'] for v in r]
        elif 'tube' in p: P += [[v[0] + s * v[3] / 2, v[1] + s * v[3] / 2, v[2] + s * v[3] / 2] for v in p['tube'] for s in (-1, 1)]
        elif 'loft' in p: P += [[a[0] + s * v[1] / 2, a[1] + v[0], a[2] + s * v[2] / 2] for v in p['loft'] for s in (-1, 1)]
        else:
            w, h, d = p.get('block') or p['ball']; lo = 0 if 'block' in p else -h / 2
            P += [[a[0] + s * w / 2, a[1] + lo + t * h, a[2] + s * d / 2] for s in (-1, 1) for t in (0, 1)]
    f = lambda k: r3(2 * max(abs(v[k]) for v in P))
    return [f(0), r3(max(v[1] for v in P)), f(2)]
def thing(name, label, model, at, facing='south', color='#c2a472', covers=False, size=None, **k):
    s = size or models[model].get('size')
    things[name] = {'label': label, 'shape': 'model', 'size': s, 'at': at, 'facing': facing, 'color': color, 'model': f'models/{model}.json', **({} if covers is None else {'covers': covers}), **k}

# ---------- the arch from the street: fills the corners of a square gap, on both faces
def arch(name, about, deep, half, spring, tall, top, ring=0.16, street=True):
    p = []; line = pointed(0, None, half, spring, 6, tall)
    for front in (True, False):
        f = Front(); z = 0.012
        f.add('corner of the arch', skin(to(AHEAD, [[(x, y, -z) for x, y, *_ in line], [(x, top, -z) for x, *_ in line]]), **(ROUGH if front and street else FINE)))
        full = pointed(0, 0, half, spring, 6, tall)
        if front and street:
            f.ring('arch', line, ring, 0.1, **PALE); f.ring('arch', [(x + nx * ring, y + ny * ring, nx, ny) for x, y, nx, ny in line], 0.13, 0.17, **STONE)
            for s in (-1, 1): f.box('capital', s * (half + 0.13) - 0.16, s * (half + 0.13) + 0.16, spring - 0.16, spring + 0.02, 0.2, **PALE)
        else:
            f.ring('arch', line, ring, 0.09, **PALE)
        for q in f.p:
            if not front:
                if 'skin' in q: q['skin'] = [[[-x, y, r3(deep - c)] for x, y, c in row] for row in q['skin']]
                else: q['at'] = [r3(-q['at'][0]), q['at'][1], r3(deep - q['at'][2])]
            p.append(q)
    p.append(dict(name='under the arch', **skin(to(DOWN, [[(x, y, z) for x, y, *_ in line] for z in (0, deep)]), **SHADE)))
    return p

SPR, TALL, TOP = 2.72, 0.8, 4.3
p = arch('street-arch', '', DEEP, HALF, SPR, TALL, TOP)
f = Front(); w = 2.0   # the bit of house over it, so the ledge and the eaves run on
f.box('band', -w/2, w/2, 4.55, 4.67, 0.13, **PALE); f.box('band', -w/2, w/2, 4.67, 4.75, 0.2, **STONE)
from street3d import upper
upper(f, 0, 5.35, 0.8, 1.5, lit=True); upper(f, 0, 7.85, 0.7, 0.8)
f.box('band', -w/2, w/2, 8.85, 8.97, 0.14, **PALE)
for c in (-0.67, 0, 0.67): f.box('corbel', c - 0.09, c + 0.09, 9.06, 9.3, 0.36, **SHADE)
f.box('cornice', -w/2, w/2, 9.3, 9.43, 0.48, **PALE); f.box('cornice', -w/2, w/2, 9.43, 9.54, 0.6, **STONE)
f.add('roof', skin(to(UP, [[(x, y, z) for x in (-1, 0, 1)] for y, z in ((9.54, -0.62), (10.25, 1.2))]), color='#7a4a34', speckle=['#7a4a34', '#8c5840', '#683d2b', '#744636'], grain=[0.24, 2, 0.4]))
p += f.p
save('alley-arch', 'A pointed archway through a house to an alley 2 m wide, with the bit of house over it. It goes in a gap in a wall 1.2 m thick.', p, bounds(p))
p = arch('yard-arch', '', 0.5, HALF, SPR, TALL, TOP, street=False)
save('yard-arch', 'A pointed archway from an alley 2 m wide to a courtyard, for a gap in a wall 0.5 m thick.', p, bounds(p))

# ---------- small things of the alley
def guard():
    prof = [(0, 0.60), (0.1, 0.60), (0.16, 0.52), (0.5, 0.44), (0.72, 0.36), (0.82, 0.24), (0.86, 0.08)]
    return [dict(name='stone', loft=[[h, d, r3(d * 1.15)] for h, d in prof], round=10, steps=1, color='#85807a', speckle=['#85807a', '#77726c', '#938e87'], grain=0.04, shine=0.15)]
save('guard-stone', 'A low stone at the side of an alley, to keep cartwheels off the wall.', guard())
f = Front()
def small_door(f, half=0.46, spring=1.75):
    line = pointed(0, 0.0, half, spring, 7, 0.8)
    f.add('door', skin(filled(line, 0.02, 0.0), **dict(WOOD, speckle=['#4e301c', '#5b3a22', '#432816'], grain=[0.13, 3.0, 1.0])))
    for y in (0.4, 1.5): f.box('strap', -half + 0.04, half - 0.1, y, y + 0.05, 0.045, 0.02, **IRON)
    f.add('ring', dict(ball=[0.07, 0.1, 0.05], at=[half - 0.13, 1.02, -0.05], round=6, steps=4, color='#b98a45', shine=0.8))
    f.ring('arch', line, 0.15, 0.07, **PALE); f.box('step', -half - 0.12, half + 0.12, 0, 0.07, 0.14, **STONE)
small_door(f); save('alley-door', 'A small arched plank door in a stone frame, to put against a wall.', f.p, bounds(f.p))
f = Front(); w, h = 0.7, 1.0
f.plate('pane', -w/2, w/2, 0, h, 0.015, **LIT); f.box('jamb', -w/2-0.13, -w/2, -0.0, h, 0.1, **PALE); f.box('jamb', w/2, w/2+0.13, 0, h, 0.1, **PALE)
f.box('lintel', -w/2-0.17, w/2+0.17, h, h+0.17, 0.12, **PALE); f.box('sill', -w/2-0.2, w/2+0.2, -0.1, 0, 0.17, **PALE)
for i in range(1, 5): f.bar('bar', (-w/2 + w*i/5, 0, -0.08), (-w/2 + w*i/5, h, -0.08), 0.022, thin=True, **IRON)
for i in range(1, 4): f.bar('crossbar', (-w/2, h*i/4, -0.085), (w/2, h*i/4, -0.085), 0.02, thin=True, **IRON)
save('barred-window', 'A small lit window with iron bars in a stone frame, to put against a wall.', f.p)
for q in f.p:   # the sill hangs below: lift everything so that the base is 0
    if 'skin' in q: q['skin'] = [[[x, r3(y + 0.1), z] for x, y, z in r] for r in q['skin']]
    elif 'tube' in q: q['tube'] = [[v[0], r3(v[1] + 0.1), *v[2:]] for v in q['tube']]
    else: q['at'][1] = r3(q['at'][1] + 0.1)
models['barred-window']['size'] = bounds(f.p)
PIPE = dict(color='#6b4a36', shine=0.3)
p = [dict(name='pipe', tube=[[0, 9.0, 0, 0.1], [0, 0.35, 0, 0.1], [0, 0.16, -0.1, 0.1]], round=7, steps=1, **PIPE)]
for y in (1.2, 3.6, 6.0, 8.3): p.append(dict(name='clamp', block=[0.17, 0.06, 0.17], at=[0, y, 0.01], **IRON))
save('drainpipe', 'A clay-red iron drainpipe, 9 m high, to put against a wall.', p, bounds(p))
def washing():
    p = [dict(name='line', tube=[[r3(-1 + i*0.25), r3(1.5 - 0.09*(1 - (i/4 - 1)**2)), 0, 0.012] for i in range(9)], round=4, steps=1, thin=True, color='#cbbfa6')]
    def cloth(x0, x1, drop, color, seed):
        n = 6; rows = []
        for k in range(5):
            row = []
            for i in range(n + 1):
                x = x0 + (x1 - x0)*i/n; top = 1.5 - 0.09*(1 - x*x)
                row.append((x + 0.02*sn(k + seed), top - drop*(1 - k/4) - (0.03*sn(i*1.1 + seed) if k == 0 else 0), 0.05*sn(i*1.9 + seed + k*0.5)*(1 - k/4)))
            rows.append(row)
        for way in (AHEAD, BEHIND): p.append(dict(name='sheet', **skin(to(way, rows), color=color)))
    cloth(-0.86, -0.1, 1.2, '#d9d6cc', 0.4); cloth(0.02, 0.42, 0.78, '#b84a3a', 2.0); cloth(0.5, 0.88, 0.95, '#cfd4da', 3.1)
    return p
save('washing-line', 'Sheets drying on a line between two walls 2 m apart.', washing(), [2, 1.6, 0.4])
def bicycle():
    p = []; R = 0.33; G = dict(color='#2f6b5a', shine=0.6); K = dict(color='#8f96a3', shine=0.7, mirror=0.3)
    bar = lambda n, a, b, t, **s: p.append(dict(name=n, tube=[[*map(r3, a), t], [*map(r3, b), t]], round=5, steps=1, **s))
    for z in (-0.52, 0.52):
        p.append(dict(name='tyre', tube=[[0, r3(R + R*0.95*sn(2*pi*k/14)), r3(z + R*0.95*cs(2*pi*k/14)), 0.035] for k in range(14)], round=5, steps=1, closed=True, color='#1b1b1e'))
        for k in range(5): a = pi*k/5; bar('spoke', (0, R - R*.9*sn(a), z - R*.9*cs(a)), (0, R + R*.9*sn(a), z + R*.9*cs(a)), 0.006, thin=True, **K)
    BB, SEAT, HEAD = (0, 0.3, 0.1), (0, 0.8, 0.24), (0, 0.8, -0.34)
    for a, b in ((BB, SEAT), (SEAT, HEAD), (BB, (0, 0.68, -0.38)), (BB, (0, R, 0.52)), (SEAT, (0, R, 0.52)), ((0, 0.95, -0.32), (0, R, -0.52))): bar('frame', a, b, 0.032, **G)
    bar('post', SEAT, (0, 0.92, 0.27), 0.025, **K); p.append(dict(name='saddle', ball=[0.15, 0.08, 0.27], at=[0, 0.94, 0.27], round=8, steps=4, color='#5a3822', shine=0.4))
    p.append(dict(name='handlebar', tube=[[-0.25, 0.98, -0.18, 0.026], [-0.2, 1.0, -0.3, 0.026], [0, 0.97, -0.33, 0.026], [0.2, 1.0, -0.3, 0.026], [0.25, 0.98, -0.18, 0.026]], round=5, steps=1, **K))
    p.append(dict(name='chainwheel', ball=[0.02, 0.18, 0.18], at=[0.04, 0.3, 0.1], round=8, steps=4, **K))
    p.append(dict(name='basket', loft=[[0, 0.24, 0.2], [0.2, 0.32, 0.26]], at=[0, 0.76, -0.52], round=8, steps=1, color='#a5793f', speckle=['#a5793f', '#8a6230', '#b98a4c'], grain=0.03))
    return p
save('bicycle', 'An old green town bicycle with a basket. It faces south.', bicycle(), [0.54, 1.02, 1.74])

# ---------- the courtyard's great wall: a gallery on columns over a door, with a stair up to it
H1 = 2.6; GZ = 1.5  # how high the gallery floor is and how far it stands out
HOLE = dict(color='#4a3626')
def disc(x, y, z, r, n=8):
    ring = [(x + r*cs(pi*k/n), y + r*sn(pi*k/n), z) for k in range(n + 1)]
    return skin(to(AHEAD, [[(a, 2*y - b, c) for a, b, c in ring], ring]), **HOLE)
def gallery():
    """Against the far wall. x to the right as seen from the courtyard, z 0 at the wall, the front at -GZ."""
    p = []; add = lambda n, part: p.append(dict(name=n, **part)); W = E0 - W0; w2 = W/2; n = 6; bay = W/n
    front = -GZ
    # floor of the gallery and its beams
    add('gallery floor', skin(to(UP, [[(x, H1, z) for x in (-w2, w2)] for z in (front, 0)]), **SHADE))
    add('under the gallery', skin(to(DOWN, [[(x, H1 - 0.3, z) for x in (-w2, w2)] for z in (front, 0)]), color='#5b3a22', speckle=['#5b3a22', '#4a2e1a', '#6a4529'], grain=[0.24, 1, 3]))
    add('ledge', dict(block=[W, 0.16, 0.16], at=[0, r3(H1 - 0.02), front], **PALE)); add('ledge', dict(block=[W, 0.12, 0.08], at=[0, r3(H1 - 0.14), front], **STONE))
    # below: two wide arches on the left, wall behind the stair on the right
    xs0, xs1 = -w2, -0.35
    def low(cx, half, spring):
        return [(x, y) for x, y, *_ in pointed(cx, None, half, spring, 5, 0.45)]
    L = low(-2.95, 1.35, 1.62)
    pts = [(-w2, 0.0), (-4.3, 0.0)]
    add('wall under the gallery', skin(to(AHEAD, [[(-w2, 0, front), (-4.3, 0, front)], [(-w2, H1, front), (-4.3, H1, front)]]), **FINE))
    add('wall under the gallery', skin(to(AHEAD, [[(x, y, front) for x, y in L], [(x, H1, front) for x, y in L]]), **FINE))
    add('wall under the gallery', skin(to(AHEAD, [[(-1.6, 0, front), (w2, 0, front)], [(-1.6, H1, front), (w2, H1, front)]]), **FINE))
    f = Front(); f.ring('low arch', pointed(-2.95, 0, 1.35, 1.62, 5, 0.45), 0.2, 0.08, -0.5, **PALE)
    for q in f.p: q['skin'] = [[[a, b, r3(c + front)] for a, b, c in r] for r in q['skin']]; p.append(q)
    # the great door, in the far wall
    d = Front(); line = round_arch(-2.95, 0, 1.0, 1.35, 10)
    d.add('door', skin(filled(line, 0.03, 0.0), **dict(WOOD, speckle=['#5e3a22', '#6d472b', '#4e301c'], grain=[0.2, 3.0, 1.0])))
    d.plate('middle of the door', -2.965, -2.935, 0, 2.33, 0.045, color='#1a100a'); d.ring('arch', line, 0.16, 0.1, **PALE)
    for y in (0.35, 1.1, 1.75):
        for a, b in ((-3.86, -3.02), (-2.88, -2.04)): d.box('strap', a, b, y, y + 0.055, 0.055, 0.03, **IRON)
    for x in (-3.12, -2.78): d.add('knocker', dict(ball=[0.1, 0.12, 0.06], at=[x, 1.2, -0.07], round=8, steps=5, color='#b98a45', shine=0.8))
    p += d.p
    # above: pointed arches on thin columns, with a pierced parapet
    spring, top = 4.35, 5.6
    for i in range(n):
        c = -w2 + (i + 0.5)*bay; half = bay/2 - 0.1; ln = pointed(c, None, half, spring, 5, 0.72)
        add('gallery wall', skin(to(AHEAD, [[(x, y, front) for x, y, *_ in ln], [(x, top, front) for x, *_ in ln]]), **FINE))
        g = Front(); g.ring('gallery arch', ln, 0.1, 0.07, -0.22, **PALE)
        for q in g.p: q['skin'] = [[[a, b, r3(z + front)] for a, b, z in r] for r in q['skin']]; p.append(q)
        for s in (-1, 1):
            sub = pointed(c + s*half/2, None, half/2, spring - 0.02, 3, 0.9)
            add('tracery', dict(tube=[[r3(x), r3(y), front, 0.05] for x, y, *_ in sub], round=4, steps=1, **PALE))
        add('rose', dict(tube=[[r3(c + 0.13*cs(2*pi*k/8)), r3(spring + 0.66 + 0.13*sn(2*pi*k/8)), front, 0.05] for k in range(8)], round=4, steps=1, closed=True, **PALE))
        add('mullion', dict(tube=[[r3(c), H1 + 0.9, front, 0.065], [r3(c), spring + 0.33, front, 0.065]], round=6, steps=1, **PALE))
    for i in range(n + 1):
        x = max(-w2 + 0.1, min(w2 - 0.1, -w2 + i*bay))
        add('column', dict(loft=[[H1 + 0.9, 0.27, 0.27], [H1 + 1.0, 0.17, 0.17], [spring - 0.2, 0.16, 0.16], [spring - 0.12, 0.27, 0.27], [spring + 0.02, 0.32, 0.32]], at=[r3(x), 0, front], round=8, steps=1, **PALE))
    gap = (-0.75, 0.75)  # where the stair comes up
    for a, b in ((-w2, gap[0]), (gap[1], w2)):
        add('parapet', dict(block=[r3(b - a), 0.76, 0.1], at=[r3((a + b)/2), H1 + 0.08, front], **PALE)); add('parapet top', dict(block=[r3(b - a), 0.1, 0.22], at=[r3((a + b)/2), H1 + 0.82, front], **PALE))
        k = round((b - a)/0.62)
        for i in range(k):
            c = a + (i + 0.5)*(b - a)/k
            add('quatrefoil', dict(tube=[[r3(c + 0.19*cs(2*pi*j/8)), r3(H1 + 0.45 + 0.19*sn(2*pi*j/8)), front - 0.055, 0.05] for j in range(8)], round=4, steps=1, closed=True, **PALE))
            add('dark of the quatrefoil', disc(c, H1 + 0.45, front - 0.054, 0.19))
    # doors and the ceiling inside the gallery, its eaves and roof
    add('back wall of the gallery', skin(to(AHEAD, [[(x, y, -0.012) for x in (-w2, 0, w2)] for y in (H1, 5.6)]), color='#80483a', speckle=['#80483a', '#764134', '#8a5040'], grain=0.12))
    add('foot of the back wall', skin(to(AHEAD, [[(x, y, -0.016) for x in (-w2, 0, w2)] for y in (H1, H1 + 0.9)]), color='#6b3a2c'))
    add('gallery ceiling', skin(to(DOWN, [[(x, top - 0.1, z) for x in (-w2, w2)] for z in (front, 0)]), color='#5b3a22', speckle=['#5b3a22', '#4a2e1a', '#6a4529'], grain=[0.24, 1, 3]))
    add('eaves', dict(block=[W, 0.12, 0.5], at=[0, top, front - 0.1], color='#3a2416')); add('eaves', dict(block=[W, 0.12, 0.62], at=[0, top + 0.12, front - 0.1], **PALE))
    for i in range(14): add('eaves beam', dict(block=[0.12, 0.14, 0.42], at=[r3(-w2 + (i + 0.5)*W/14), top - 0.13, front - 0.2], color='#3a2416'))
    add('roof', skin(to(UP, [[(x, y, z) for x in (-w2, 0, w2)] for y, z in ((top + 0.24, front - 0.42), (top + 1.0, 0))]), color='#7a4a34', speckle=['#7a4a34', '#8c5840', '#683d2b', '#744636'], grain=[0.24, 2, 0.4]))
    g = Front()
    for x in (-3.0, 2.2):
        ln = pointed(x, H1, 0.42, H1 + 1.6, 4, 0.8); g.add('lit doorway', skin(filled(ln, 0.02, H1), **LIT)); g.ring('arch', ln, 0.13, 0.08, **PALE); g.box('mullion', x - 0.02, x + 0.02, H1, H1 + 2.2, 0.05, 0.02, color='#2b1d13')
    # above the roof: two windows
    for x in (-2.2, 2.2): upper(g, x, 7.0, 0.8, 1.2, lit=x < 0, shutters=True)
    p += g.p
    return p
p = gallery(); save('courtyard-gallery', 'A stone gallery with pointed arches over a great wooden door, for the far side of a courtyard 9 m wide. The wall is behind it.', p, bounds(p))

def stair():
    """Rises from the right (x 4.4) to the left, up to the gallery. The gallery's front is at z 0, the stair stands out to -1.15."""
    p = []; add = lambda n, part: p.append(dict(name=n, **part)); D = 1.15; n = 14; x0, x1 = 4.35, 0.6; run = (x0 - x1)/n; rise = H1/n
    for i in range(n):
        a = x0 - i*run; y = (i + 1)*rise
        add('step', skin(to(RIGHT[:0] + (1, 0, 0), [[(a, y - rise, z) for z in (-D, 0)], [(a, y, z) for z in (-D, 0)]]), color='#b59a68'))
        add('step', skin(to(UP, [[(x, y, z) for x in (a - run, a)] for z in (-D, 0)]), color='#cdb485'))
    L = -0.75
    add('landing', skin(to(UP, [[(x, H1, z) for x in (L, x1)] for z in (-D, 0.1)]), color='#cdb485'))
    # the side towards us, with a round arch under the landing
    under = [(L + 0.18 + 1.0*(1 - cs(pi*i/10))/2*1.0, 0) for i in range(11)]
    c, h, sp = 0.05, 0.62, 1.15
    arch_ = [(c + h*-cs(pi*i/10), sp + h*sn(pi*i/10)) for i in range(11)]
    slope = lambda x: H1 if x <= x1 else H1*(x0 - x)/(x0 - x1)
    face = lambda rows, **s: add('side of the stair', skin(to(AHEAD, [[(x, y, -D) for x, y in r] for r in rows]), **s))
    face([[(L, 0), (c - h, 0)], [(L, H1), (c - h, H1)]], **FINE)
    face([arch_, [(x, slope(x)) for x, y in arch_]], **FINE)
    xs = [c + h + (x0 - c - h)*i/8 for i in range(9)]
    face([[(x, 0) for x in xs], [(x, max(0.001, slope(x))) for x in xs]], **FINE)
    f = Front(); f.ring('arch under the stair', round_arch(c, 0, h, sp, 10), 0.14, 0.06, -0.35, **PALE)
    for q in f.p: q['skin'] = [[[a, b, r3(z - D)] for a, b, z in r] for r in q['skin']]; p.append(q)
    add('dark under the stair', skin(to(AHEAD, [[(c - h, 0, -D + 0.34), (c + h, 0, -D + 0.34)], [(c - h, sp + h, -D + 0.34), (c + h, sp + h, -D + 0.34)]]), color='#4e301c', speckle=['#4e301c', '#5b3a22', '#432816'], grain=[0.16, 3, 1]))
    add('side of the landing', skin(to((-1, 0, 0), [[(L, 0, z) for z in (-D, 0)], [(L, H1, z) for z in (-D, 0)]]), **FINE))
    # a solid parapet that climbs with the steps, with a moulded top
    top = [(L, H1 + 0.9), (x1 - 0.05, H1 + 0.9), (x0 - 0.1, 0.9 + 0.05)]
    low = [(L, H1), (x1 - 0.05, H1), (x0 - 0.1, 0.02)]
    for way, z in ((AHEAD, -D - 0.02), (BEHIND, -D + 0.14)): add('parapet', skin(to(way, [[(x, y, z) for x, y in low], [(x, y, z) for x, y in top]]), **PALE))
    for (a, ya), (b, yb) in zip(top, top[1:]):
        for w, yy, dz in ((0.3, 0.09, 0), ):
            add('parapet top', skin(to(UP, [[(a, ya + yy, z), (b, yb + yy, z)] for z in (-D - 0.09, -D + 0.21)]), **PALE))
            add('parapet top', skin(to(AHEAD, [[(a, ya - 0.05, -D - 0.09), (b, yb - 0.05, -D - 0.09)], [(a, ya + yy, -D - 0.09), (b, yb + yy, -D - 0.09)]]), **PALE))
    add('string', skin(to(AHEAD, [[(a, b - 0.07, -D - 0.05) for a, b in low], [(a, b + 0.05, -D - 0.05) for a, b in low]]), **SHADE))
    for i in range(6):
        x = x0 - 0.45 - i*0.57; y = slope(x) + 0.47; add('dark of the quatrefoil', disc(x, y, -D - 0.026, 0.18))
        add('quatrefoil', dict(tube=[[r3(x + 0.18*cs(2*pi*j/8)), r3(y + 0.18*sn(2*pi*j/8)), -D - 0.03, 0.05] for j in range(8)], round=4, steps=1, closed=True, **PALE))
    for x in (-0.42, 0.06): add('quatrefoil', dict(tube=[[r3(x + 0.18*cs(2*pi*j/8)), r3(H1 + 0.45 + 0.18*sn(2*pi*j/8)), -D - 0.03, 0.05] for j in range(8)], round=4, steps=1, closed=True, **PALE)); add('dark of the quatrefoil', disc(x, H1 + 0.45, -D - 0.026, 0.18))
    add('newel', dict(block=[0.3, 1.08, 0.3], at=[x0 - 0.08, 0, -D + 0.06], **PALE)); add('newel', dict(ball=[0.26, 0.28, 0.26], at=[x0 - 0.08, 1.2, -D + 0.06], round=8, steps=6, **PALE))
    add('side of the landing parapet', dict(block=[0.12, 0.9, D], at=[L + 0.06, H1, -D/2], **FINE)); add('parapet top', dict(block=[0.26, 0.09, D], at=[L + 0.06, H1 + 0.9, -D/2], **PALE))
    return p
p = stair(); save('courtyard-stair', 'An outside stone stair with a carved parapet, climbing to the left up to a gallery 2.6 m high.', p, bounds(p))

RIM = 0.78
def well():
    p = []; add = lambda n, part: p.append(dict(name=n, **part)); n = 24; R, r = 0.88, 0.4
    c = lambda rad, y: [(rad*sn(2*pi*i/n), y, -rad*cs(2*pi*i/n)) for i in range(n + 1)]
    lathe = [(0.98, 0), (0.98, 0.1), (0.9, 0.16), (0.74, 0.22), (0.7, 0.3), (0.72, 0.5), (0.8, 0.6), (R, 0.66), (R, RIM - 0.02), (R - 0.02, RIM)]
    band = dict(color='#bfa273', speckle=['#bfa273', '#b19363', '#cdb184'], grain=0.06)
    def ring(name, a, b, **s):
        rows = [c(*a), c(*b)]
        mid = rows[0][n//4]; p.append(dict(name=name, **skin(rows, **s)))
    def outward(a, b, inside=False):
        rows = [c(*a), c(*b)]
        q, s_, t = rows[0][0], rows[0][1], rows[1][0]
        # to() wants a way for the whole; a ring has none, so check one piece of it
        piece = [rows[0][:2], rows[1][:2]]; (r0, y0), (r1, y1) = a, b
        way = (0.0, 0.0, 0.0); nr, ny = (y1 - y0), -(r1 - r0)
        if inside: nr, ny = -nr, -ny
        a_ = 2*pi*0.5/n; way = (nr*sn(a_), ny, -nr*cs(a_))
        return rows if to(way, piece) is piece else [list(reversed(x)) for x in rows]
    for a, b in zip(lathe, lathe[1:]): p.append(dict(name='well', **skin(outward(a, b), **(PALE if a[1] >= 0.6 else band))))
    p.append(dict(name='rim', **skin(outward((R - 0.02, RIM), (r, RIM)), color='#b39b70', speckle=['#b39b70', '#a78f64', '#bea77c'], grain=0.04)))
    p.append(dict(name='inside of the well', **skin(outward((r, 0.45), (r, RIM), True), color='#7a633e')))
    p.append(dict(name='inside of the well', **skin(outward((r, 0.0), (r, 0.45), True), color='#3f3322')))
    p.append(dict(name='water in the well', **skin(outward((r, 0.12), (0.001, 0.12)), color='#16323c', shine=1, mirror=0.4)))
    # iron: two posts, an arch with a scroll, and the hook for the lantern
    for s in (-1, 1): add('post', dict(tube=[[s*0.66, RIM, 0, 0.045], [s*0.66, 2.35, 0, 0.045]], round=6, steps=1, **IRON)); add('foot of the post', dict(loft=[[RIM, 0.13, 0.13], [RIM + 0.05, 0.1, 0.1], [RIM + 0.12, 0.05, 0.05]], at=[s*0.66, 0, 0], round=8, steps=1, **IRON)); add('knob', dict(ball=[0.09, 0.09, 0.09], at=[s*0.66, 2.38, 0], round=8, steps=5, **IRON))
    add('iron arch', dict(tube=[[r3(-0.66*cs(pi*i/8)), r3(2.35 + 0.62*sn(pi*i/8)), 0, 0.045] for i in range(9)], round=6, steps=1, **IRON))
    for s in (-1, 1): add('scroll', dict(tube=[[r3(s*x), y, 0, 0.028] for x, y in ((0.66, 2.0), (0.5, 2.22), (0.42, 2.45), (0.5, 2.55), (0.57, 2.48), (0.52, 2.4))], round=5, steps=2, **IRON))
    add('hook', dict(tube=[[0, 2.97, 0, 0.03], [0, 2.78, 0, 0.03]], round=5, steps=1, **IRON)); add('point', dict(loft=[[2.97, 0.07, 0.07], [3.05, 0.09, 0.09], [3.25, 0.01, 0.01]], round=6, steps=1, **IRON))
    return p
p = well(); save('courtyard-well', 'A round stone well with a broad flat rim 0.78 m high and an iron arch over it to hang a lantern from.', p, bounds(p))

def hanging():
    lp = json.loads(json.dumps(__import__('street3d').wall_lantern()[0]))
    keep = [q for q in lp if q['name'] in ('glass', 'rim', 'rib', 'cap', 'foot')]
    for q in keep:
        if 'loft' in q: q['loft'] = [[r3(a - 0.38), b, c] for a, b, c in q['loft']]
        if 'tube' in q: q['tube'] = [[a, r3(b - 0.38), c, d] for a, b, c, d in q['tube']]
    k = 0.62
    for q in keep:
        if 'loft' in q: q['loft'] = [[r3(v*k) for v in row] for row in q['loft']]
        else: q['tube'] = [[r3(v*k) for v in row] for row in q['tube']]
    return keep
p = hanging(); save('hanging-lantern', 'A six-sided iron lantern that hangs from a hook at its top.', p, bounds(p))

def orange():
    p = []; add = lambda n, part: p.append(dict(name=n, **part))
    CLAY = dict(color='#a8603c', speckle=['#a8603c', '#9a5535', '#b56c46'], grain=0.05)
    add('pot', dict(loft=[[0, 0.36, 0.36], [0.06, 0.4, 0.4], [0.42, 0.56, 0.56], [0.44, 0.64, 0.64], [0.54, 0.64, 0.64], [0.54, 0.54, 0.54], [0.5, 0.02, 0.02]], round=12, steps=1, **CLAY))
    add('trunk', dict(tube=[[0, 0.48, 0, 0.09], [0.02, 0.9, 0.01, 0.07], [-0.01, 1.4, 0, 0.06]], round=6, steps=1, color='#6b4c30'))
    LEAF = dict(speckle=['#2f5e2c', '#3f7a35', '#254d25', '#57933f'], grain=0.05, color='#2f5e2c')
    for x, y, z, d, hh in ((0, 1.75, 0, 1.0, 0.84), (0.22, 1.98, 0.12, 0.62, 0.5), (-0.25, 1.9, -0.1, 0.62, 0.52)): add('leaves', dict(ball=[d, hh, d], at=[x, y, z], round=10, steps=6, holes=0.12, **LEAF)); add('leaves', dict(ball=[r3(d*0.84), r3(hh*0.84), r3(d*0.84)], at=[x, y, z], round=8, steps=5, color='#1d3b1c'))
    for a, y in ((0.2, 1.62), (1.1, 1.9), (1.9, 1.55), (2.7, 1.8), (3.4, 1.6), (4.2, 1.85), (5.0, 1.58), (5.7, 1.78)): rr = 0.49*math.sqrt(max(0.1, 1 - ((y - 1.75)/0.42)**2)); add('orange', dict(ball=[0.11, 0.11, 0.11], at=[r3(rr*cs(a)), y, r3(rr*sn(a))], round=7, steps=5, color='#e8862a', shine=0.3))
    return p
p = orange(); save('orange-tree', 'A small orange tree in a clay pot.', p, bounds(p))

def ivy(w, h, seed):
    """A sheet of leaves on a wall with a ragged edge, a little thick."""
    import random; rnd = random.Random(seed); p = []; LEAF = dict(color='#2c4f2a', speckle=['#264a26', '#335f2f', '#1f3d21', '#47733a'], grain=0.06)
    n = 7; prof = [h*min(1, 0.5 + 0.16*sn(1.3*i + seed) + 0.34*sn(pi*i/n)**0.7) for i in range(n + 1)]
    rows = []
    for k, out in ((0, 0.05), (0.35, 0.16), (0.75, 0.13), (1, 0.03)): rows.append([(-w/2 + w*i/n + 0.12*sn(3*k + i), prof[i]*k, -out - 0.05*sn(i*2.1 + k*3)) for i in range(n + 1)])
    p.append(dict(name='ivy', holes=0.36, **skin(to(AHEAD, rows), **LEAF)))
    back = [[(x, y, r3(z*0.4)) for x, y, z in r] for r in rows]; p.append(dict(name='ivy', holes=0.15, **skin(to(AHEAD, back), color='#22421f', speckle=['#22421f', '#2c5228', '#1b371a'], grain=0.07)))
    for i in range(5):
        x = -w*0.4 + w*0.8*i/4 + rnd.uniform(-.1, .1); y = prof[min(n, round((x + w/2)/w*n))]; hh = rnd.uniform(0.4, 0.9)
        p.append(dict(name='shoot', holes=0.36, **skin(to(AHEAD, [[(x - 0.14, y - 0.1, -0.07), (x + 0.14, y - 0.1, -0.07)], [(x - 0.02, y + hh, -0.04), (x + 0.06, y + hh, -0.04)]]), **LEAF)))
    return p
p = ivy(2.2, 4.4, 1); save('ivy', 'Ivy that climbs a wall, to put against it.', p, bounds(p))
f = Front(); w = 1.5
f.plate('pane', -w/2, w/2, 0.12, 1.9, 0.02, **LIT)   # a Gothic window in two lights
L2 = pointed(0, 0.12, w/2, 1.5, 5, 0.7); f.p.clear(); f.add('pane', skin(filled(L2, 0.02, 0.12), **LIT)); f.ring('arch', L2, 0.17, 0.14, **PALE)
f.box('sill', -w/2 - 0.25, w/2 + 0.25, 0, 0.12, 0.24, **PALE)
for s in (-1, 1): f.add('tracery', dict(tube=[[r3(x), r3(y), -0.07, 0.07] for x, y, *_ in pointed(s*w/4, None, w/4, 1.45, 4, 0.9)], round=4, steps=1, **PALE))
f.add('rose', dict(tube=[[r3(0.16*cs(2*pi*k/8)), r3(2.0 + 0.16*sn(2*pi*k/8)), -0.07, 0.06] for k in range(8)], round=4, steps=1, closed=True, **PALE)); f.bar('mullion', (0, 0.12, -0.08), (0, 1.85, -0.08), 0.08, **PALE)
for y in (0.55, 0.98, 1.4): f.bar('lead', (-w/2, y, -0.04), (w/2, y, -0.04), 0.02, thin=True, color='#3a2618')
for x in (-0.375, 0.375): f.bar('lead', (x, 0.12, -0.04), (x, 1.8, -0.04), 0.02, thin=True, color='#3a2618')
save('gothic-window', 'A lit pointed window with stone tracery, to put against a wall.', f.p, bounds(f.p))
def bench():
    return [dict(name='seat', block=[1.5, 0.12, 0.42], at=[0, 0.36, 0], **PALE)] + [dict(name='leg', block=[0.2, 0.36, 0.34], at=[s*0.52, 0, 0], **STONE) for s in (-1, 1)]
save('stone-bench', 'A plain stone bench.', bench(), [1.5, 0.48, 0.42])
import random; rnd = random.Random(5); st = []
for i in range(60):
    x, z = rnd.uniform(-17, 17), rnd.uniform(-17, 17); s = rnd.choice([0.1, 0.1, 0.13, 0.17]); st.append(dict(name='star', glow=True, **skin(to(DOWN, [[(x - s, 0.1, z - s), (x + s, 0.1, z - s)], [(x - s, 0.1, z + s), (x + s, 0.1, z + s)]]), color=rnd.choice(['#dfe8ff', '#fff1cc', '#b9c8ee']))))
save('stars', 'A few stars, to hang high over a courtyard.', st, [36, 0.2, 36])

# ---------- the stage
base = json.load(open(BASE))['rooms']['museum']
new = copy.deepcopy(base['walls']); idx = [i for i, w in enumerate(new) if w['from'] == [6.63, -19.5] and w['to'] == [-6.56, -19.5]]
assert len(idx) == 1; gate = new[idx[0]]; gate.update(thick=DEEP, facing='north', doorways=[{'along': r3(6.63 - CX), 'width': 2*HALF, 'height': TOP}])
A, B = r3(CX - HALF), r3(CX + HALF); H = 9.33
wall = lambda a, b, h=9.0, st=YARD, **k: new.append({'from': a, 'to': b, 'height': h, 'color': '#b5965f', 'stones': st, **k})
wall([A, r3(N0 - DEEP)], [A, r3(N1 + 0.5)], H, HOUSE); wall([B, r3(N1 + 0.5)], [B, r3(N0 - DEEP)], H, HOUSE)
wall([E0, N1], [W0, N1], thick=0.5, facing='south', doorways=[{'along': r3(E0 - CX), 'width': 2*HALF, 'height': TOP}])
wall([W0, N1], [W0, S1]); wall([W0, S1], [E0, S1]); wall([E0, S1], [E0, N1])
cob = dict(size=[0.42, 0.3], joint=0.026, colors=['#8f8068', '#7f715b', '#9c8d74', '#877862'], gap='#4a3f30', rough=0.4, uneven=0.4)
floors += [{'area': [A, N1, B, N0], 'color': '#8f8068', 'stones': cob}, {'area': [W0, S1, E0, N1], 'color': '#8a8274', 'stones': dict(size=[0.7, 0.7], joint=0.024, colors=['#8a8274', '#7a7366', '#999082', '#837a6b'], gap='#3f382c', rough=0.25, uneven=0.3)}]
things['house 4'] = None
def reuse(name, label, model, size, at, facing, color='#c2a472', **k): things[name] = {'label': label, 'shape': 'model', 'size': size, 'at': at, 'facing': facing, 'color': color, 'model': f'models/{model}.json', **k}
reuse('house 4 west', 'House', 'house-front-c', [5.6, 10.3, 2.5], [-3.763, N0], 'north', covers=[5.6, 0.5]); reuse('house 4 east', 'House', 'house-front-c', [5.6, 10.3, 2.5], [3.833, N0], 'north', covers=[5.6, 0.5])
thing('alley arch', 'Archway', 'alley-arch', [CX, 0, N0], 'north')
LAMP = lambda reach, strength, up=0.8, **k: {'reach': reach, 'strength': strength, 'up': up, **k}
things['street lamp 6'] = {'at': [1.3, 3.35, -18.55]}
for s, x in (('west', A), ('east', B)): thing(f'{s} guard stone', 'Guard stone', 'guard-stone', [x + (-0.095 if s == 'west' else 0.095), 0, -23.7], color='#a89272', size=[0.6, 0.86, 0.69])
thing('alley door', 'Door', 'alley-door', [A, 0, -25.9], 'east', '#4e301c'); thing('alley door 2', 'Door', 'alley-door', [B, 0, -27.0], 'west', '#4e301c')
thing('alley window', 'Window', 'barred-window', [B, 2.15, -21.9], 'west'); thing('alley window 2', 'Window', 'barred-window', [A, 1.5, -28.3], 'east'); thing('alley window 3', 'Window', 'barred-window', [A, 4.6, -24.9], 'east'); thing('alley window 4', 'Window', 'barred-window', [B, 4.9, -27.4], 'west')
thing('alley drainpipe', 'Drainpipe', 'drainpipe', [r3(B - 0.07), 0, -24.4], 'west', '#6b4a36')
thing('washing line', 'Washing', 'washing-line', [CX, 4.9, -23.4], 'north', '#d9d6cc'); thing('washing line 2', 'Washing', 'washing-line', [CX, 5.6, -28.2], 'south', '#d9d6cc')
thing('alley bicycle', 'Bicycle', 'bicycle', [r3(A + 0.26), 0, -28.0], 'north', '#2f6b5a', tip=0, covers=[0.4, 1.6])
LS = [0.52, 1.44, 1.9]
reuse('alley lamp', 'Street lamp', 'wall-lantern', LS, [r3(A + 0.95), 3.2, -25.6], 'east', '#ffd9a0', light=LAMP(11, 0.95))
thing('courtyard arch', 'Archway', 'yard-arch', [CX, 0, N1], 'south')
thing('courtyard gallery', 'Gallery', 'courtyard-gallery', [0, 0, S1], 'north'); thing('courtyard stair', 'Stairs', 'courtyard-stair', [0, 0, r3(S1 + GZ)], 'north')
WZ = -33.1
thing('courtyard well', 'Well', 'courtyard-well', [CX, 0, WZ], 'south', '#bfa273', covers=[1.7, 1.7])
thing('well lantern', 'Lantern', 'hanging-lantern', [CX, 2.14, WZ], 'south', '#ffdfa8', light=LAMP(8, 0.62, 0.25))
thing('orange tree 1', 'Orange tree', 'orange-tree', [-3.8, 0, -33.9], color='#3f7a35', covers=[0.6, 0.6]); thing('orange tree 2', 'Orange tree', 'orange-tree', [3.8, 0, -34.0], 70, color='#3f7a35', covers=[0.6, 0.6]); thing('orange tree 3', 'Orange tree', 'orange-tree', [1.3, 0, -37.9], 140, color='#3f7a35', covers=[0.6, 0.6])
thing('ivy 1', 'Ivy', 'ivy', [W0, 0, -36.4], 'east', '#3b6b33'); thing('ivy 2', 'Ivy', 'ivy', [E0, 0, -35.8], 'west', '#3b6b33')
thing('courtyard window', 'Window', 'gothic-window', [W0, 3.0, -33.6], 'east'); thing('courtyard window 2', 'Window', 'gothic-window', [E0, 3.0, -33.6], 'west')
thing('courtyard bench', 'Bench', 'stone-bench', [r3(W0 + 0.3), 0, -32.2], 'east', covers=[1.5, 0.42]); thing('courtyard stars', 'Stars', 'stars', [0, 42, -35], color='#dfe8ff')
reuse('courtyard lamp west', 'Lamp', 'wall-lantern', LS, [r3(W0 + 0.95), 3.0, -35.4], 'east', '#ffd9a0', light=LAMP(12, 0.72)); reuse('courtyard lamp east', 'Lamp', 'wall-lantern', LS, [r3(E0 - 0.95), 3.3, -35.0], 'west', '#ffd9a0', light=LAMP(12, 0.72))
thing('gallery lantern', 'Lantern', 'hanging-lantern', [0, 4.75, r3(S1 + 0.75)], color='#ffc880', light=LAMP(6, 0.75, 0.25))
thing('door lantern', 'Lantern', 'hanging-lantern', [1.75, 1.62, r3(S1 + 0.8)], color='#ffc880', light=LAMP(4.5, 0.7, 0.25))
spots.update({'into the alley': {'at': [CX, -18.6]}, 'in the alley': {'at': [CX, -25]}, 'into the courtyard': {'at': [CX, -30.7]}, 'at the well': {'at': [CX, r3(WZ + 0.88 + 0.5)]}})
walls = new
for n, m in models.items():
    m['about'] = m['about']; open(f'{OUT}/models/{n}.json', 'w').write('{\n  "about": ' + json.dumps(m['about']) + ',\n' + (f'  "size": {json.dumps(m["size"])},\n' if m.get('size') else '') + '  "parts": [\n    ' + ',\n    '.join(json.dumps(q) for q in m['parts']) + '\n  ]\n}\n')
json.dump({'rooms': {'museum': {'walls': walls, 'floors+': floors, 'things': things, 'spots': spots}}}, open(f'{OUT}/stage.json', 'w'), indent=1)
for t in things.values():
    if t and t.get('size') is None and 'model' in t: print('no size', t)
print(len(models), 'models', sum(len(json.dumps(m)) for m in models.values()), 'bytes')
