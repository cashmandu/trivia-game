"""A small rounded European town car of the sixties, all in one, with its lights on. Same measures as suv.py."""
import sys
sys.argv = [sys.argv[0], sys.argv[1]]
from suv import *
import suv
def build(color):
    BODY = dict(color=color, shine=0.95, mirror=0.4)
    FR, BK, R, A = -1.02, 1.0, 0.27, 0.32
    NOSE, TAIL = -1.30, 1.32
    wide = curve([(-1.30, 0.60), (-1.0, 0.665), (-0.4, 0.69), (0.4, 0.695), (1.0, 0.68), (1.32, 0.62)])
    belt = curve([(-1.30, 0.66), (-1.05, 0.745), (-0.78, 0.80), (-0.4, 0.835), (0.4, 0.845), (0.9, 0.825), (1.32, 0.76)])
    swell = curve([(0.15, 0.90), (0.28, 0.965), (0.45, 1.0), (0.62, 0.99), (0.75, 0.955), (0.86, 0.90)])
    X = lambda z, y: wide(z) * swell(y + 0.84 - belt(z) if y > 0.5 else y)
    def low(z):
        y = 0.2 + 0.08 * max(0, (abs(z) - 1.1) / 0.2)
        for a in (FR, BK):
            if abs(z - a) < A: y = max(y, R + math.sqrt(A**2 - (z - a)**2))
        return y
    zs = set(span(NOSE, TAIL, 15))
    for a in (FR, BK):
        zs = {z for z in zs if abs(z - a) > A + 0.02 or abs(z-a) > 5}
        for k in range(-90, 91, 18): zs.add(a + A * 0.999 * math.sin(math.radians(k)))
        for e in (-1, 1): zs.add(max(NOSE, min(TAIL, a + e * (A + 0.004))))
    zs = sorted(zs); V = [0, 0.15, 0.32, 0.5, 0.68, 0.82, 0.93, 1]
    p = []; ad = lambda n, part: add(n, part, p)
    ad('side', both(to(LEFT, [[(X(z, mix(low(z), belt(z), v)), mix(low(z), belt(z), v), z) for z in zs] for v in V]), **BODY))
    # nose and tail: round in every direction
    SS = [-1, -0.93, -0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8, 0.93, 1]
    def end(side_z, z_at, ys):
        rows = []
        for y in ys:
            r = X(side_z, y); rows.append([(s * r, y, mix(z_at(y), side_z, abs(s) ** 3)) for s in SS])
        return rows
    fz = curve([(0.28, -1.52), (0.4, -1.585), (0.55, -1.575), (0.66, -1.50)])
    bz = curve([(0.28, 1.54), (0.42, 1.60), (0.6, 1.575), (0.76, 1.50)])
    ad('nose', skin(to(AHEAD, end(NOSE, fz, [0.28, 0.34, 0.42, 0.5, 0.58, 0.63, 0.66])), **BODY))
    ad('tail', skin(to(BEHIND, end(TAIL, bz, [0.28, 0.36, 0.45, 0.55, 0.65, 0.72, 0.76])), **BODY))
    hood = [[(s * X(NOSE, 0.66), 0.66, mix(-1.50, NOSE, abs(s) ** 3)) for s in SS]]
    for k, z in enumerate([-1.38, -1.2, -1.0, -0.86, -0.76]):
        row = []
        for s in SS:
            zz = max(z, mix(-1.48, NOSE, abs(s) ** 3)) if z < NOSE else z - 0.07 * (1 - s * s) * (1 if k == 4 else 0.4)
            e = max(NOSE, zz); row.append((s * X(e, belt(e)), belt(e) + (0.045 + 0.012 * k) * (1 - s * s), zz))
        hood.append(row)
    ad('bonnet', skin(to(UP, hood), **BODY))
    deck = [[(s * X(TAIL, 0.76), 0.76, mix(1.50, TAIL, abs(s) ** 3)) for s in SS]]
    for z, up in ((1.3, 0.085), (1.12, 0.10)):
        deck.append([(s * X(min(z, TAIL), belt(z)), belt(z) + up * (1 - s * s), z + 0.06 * (1 - s * s)) for s in SS])
    ad('engine lid', skin(to(UP, deck), **BODY))
    # the windows' part
    ry = curve([(-0.42, 1.27), (0, 1.325), (0.45, 1.31), (0.78, 1.235)]); rx = curve([(-0.42, 0.47), (0.1, 0.5), (0.78, 0.45)])
    AA = lambda v: mix(-0.76, -0.42, v); DD = lambda v: mix(1.12, 0.78, v ** 0.9)
    def H(z, v, o=0.0):
        zt = min(max(z, -0.42), 0.78); lo = X(z, belt(z)) - 0.01
        return (mix(lo, rx(zt), v ** 1.2) + 0.012 * math.sin(math.pi * v) + o, mix(belt(z), ry(zt), v), z)
    st = lambda a, b, v0, v1, n=5, m=2, o=0.0: to(LEFT, [[H(mix(a(v), b(v), u), v, o) for u in span(0, 1, m)] for v in span(v0, v1, n)])
    k_ = lambda z: (lambda v: z)
    A2 = lambda v: AA(v) + 0.05; D2 = lambda v: DD(v) - 0.17
    for n, rows in (('pillar', st(AA, A2, 0, 1)), ('pillar', st(k_(0.14), k_(0.2), 0, 0.9)), ('pillar', st(D2, DD, 0, 1, 6, 3)), ('over the windows', st(A2, D2, 0.88, 1, 2, 7))):
        ad(n, both(rows, **BODY)); ad(n + ' inside', both(to(RIGHT, [[(x - 0.02, y, z) for x, y, z in r] for r in rows]), color='#6b6459'))
    GL = dict(color='#b6c4c0', glass=0.6, shine=1)
    ad('window', both(st(A2, k_(0.14), 0, 0.88, 4, 3, -0.005), **GL)); ad('window', both(st(k_(0.2), D2, 0, 0.88, 4, 3, -0.005), **GL))
    q = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1]
    ws = lambda v, s, m=0.94: (s * H(AA(v), v)[0], H(AA(v), v)[1] + 0.03 * (1 - s*s), AA(v) - 0.075 * (1 - s*s))
    bw = lambda v, s: (s * H(DD(v), v)[0], H(DD(v), v)[1] + 0.03 * (1 - s*s), DD(v) + 0.075 * (1 - s*s))
    ad('windscreen', skin(to(AHEAD, [[ws(v, s * 0.95) for s in q] for v in span(0.04, 0.93, 4)]), **GL))
    ad('windscreen frame', skin(to(AHEAD, [[ws(v, s) for s in q] for v in (0.93, 1)]), **BODY)); ad('windscreen frame', skin(to(UP, [[ws(v, s) for s in q] for v in (0, 0.05)]), **CHROME))
    ad('back window', skin(to(BEHIND, [[bw(v, s * 0.72) for s in q] for v in span(0.3, 0.86, 4)]), color='#9fb0ae', glass=0.75, shine=1))
    ad('back window frame', skin(to(BEHIND, [[bw(v, s) for s in q] for v in (0, 0.15, 0.3)]), **BODY)); ad('back window frame', skin(to(BEHIND, [[bw(v, s) for s in q] for v in (0.86, 1)]), **BODY))
    for s in (1, -1): ad('back window side', skin(to(BEHIND, [[bw(v, s * k) for k in (0.72, 0.86, 1)] for v in span(0.3, 0.86, 4)]), **BODY))
    rf = [[(s * H(z, 1)[0], H(z, 1)[1] + 0.055 * (1 - s*s), z + (-0.075 * (1 - s*s) if z < -0.41 else 0.075 * (1 - s*s) if z > 0.77 else 0)) for s in q] for z in (-0.42, -0.2, 0.1, 0.45, 0.78)]
    rf[0] = [ws(1, s) for s in q]; rf[-1] = [bw(1, s) for s in q]
    ad('roof', skin(to(UP, rf), **BODY)); ad('roof lining', skin(to((0, -1, 0), [[(x, y - 0.025, z) for x, y, z in r] for r in rf]), color='#8a8272'))
    # trim
    F = lambda x, y, o=0.0: (x, y, mix(fz(y), NOSE, abs(x / X(NOSE, y)) ** 3) - o)
    for s in (1, -1):
        a = F(0.43, 0.575)
        ad('lamp ring', dict(ball=[0.215, 0.215, 0.12], at=[r3(s * 0.43), 0.585, r3(a[2] + 0.0)], turn=[0, r3(s * -14), 0], round=14, steps=7, **CHROME))
        ad('headlight', dict(ball=[0.2, 0.2, 0.06], at=[r3(s * 0.436), 0.585, r3(a[2] - 0.048)], turn=[0, r3(s * -14), 0], round=14, steps=6, color='#fffdf2', glow=True, lit='#fffdf2'))
        ad('indicator', dict(ball=[0.06, 0.045, 0.05], at=[r3(s * 0.44), 0.435, r3(F(0.44, 0.435)[2] - 0.01)], round=8, steps=5, color='#e88a2a', shine=0.8))
        ad('back light', dict(ball=[0.075, 0.14, 0.05], at=[r3(s * 0.46), 0.56, 1.50], round=8, steps=6, color='#ff3524', glow=True, lit='#ff3524'))
        ad('mirror', dict(ball=[0.1, 0.1, 0.05], at=[r3(s * 0.70), 0.93, -0.56], round=10, steps=5, **CHROME))
        ad('mirror arm', dict(tube=[[s * 0.64, 0.86, -0.56, 0.02], [s * 0.69, 0.92, -0.56, 0.016]], round=5, steps=1, **CHROME))
        for z in (FR, BK):
            ad('wheel well', dict(ball=[0.02, 0.6, 0.6], at=[s * 0.45, 0.34, z], round=12, steps=6, color='#0c0c0e'))
    ad('badge', dict(ball=[0.075, 0.075, 0.03], at=[r3(v) for v in F(0, 0.56, 0.005)], round=10, steps=5, **CHROME))
    for s in (1, -1): ad('whisker', dict(tube=[[r3(c) for c in F(s * x, y, 0.008)] + [0.016] for x, y in ((0.05, 0.56), (0.16, 0.55), (0.28, 0.545))], round=5, steps=1, **CHROME))
    ad('middle strip', dict(tube=[[r3(c) for c in F(0, y, 0.006)] + [0.014] for y in (0.62, 0.65)] + [[0, 0.755, -1.38, 0.014], [0, 0.835, -1.05, 0.014], [0, 0.89, -0.86, 0.014]], round=5, steps=1, **CHROME))
    for z_, sd, y in ((fz, -1, 0.35), (bz, 1, 0.38)):
        ad('bumper', dict(tube=[[r3(s * 0.66), y, r3(mix(z_(y), sd * 1.3, abs(s) ** 3) + sd * 0.045), 0.062] for s in (-1, -0.9, -0.7, -0.35, 0, 0.35, 0.7, 0.9, 1)], round=7, steps=1, flat=0.6, **CHROME))
        for s in (0.3, -0.3): ad('bumper horn', dict(ball=[0.05, 0.13, 0.05], at=[s, y + 0.01, r3(z_(y) + sd * 0.075)], round=8, steps=5, **CHROME))
    ad('number plate', dict(block=[0.36, 0.08, 0.01], at=[0, 0.39, -1.655], color='#e9e9e2')); ad('number plate', dict(block=[0.36, 0.08, 0.01], at=[0, 0.47, 1.60], color='#e9e9e2'))
    ad('side strip', dict(tube=[[r3(X(z, 0.47) + 0.004), 0.47, z, 0.016] for z in (-0.66, -0.3, 0.1, 0.64)], round=5, steps=1, mirrored=True, **CHROME))
    ad('door gap', both(to(LEFT, [[(X(z, y) + 0.002, y, z) for z in (0.165, 0.178)] for y in (0.22, 0.35, 0.5, 0.65, 0.78, belt(0.17))]), color='#1b1a18')); ad('door gap', both(to(LEFT, [[(X(z, y) + 0.002, y, z) for z in (-0.665, -0.653)] for y in (0.22, 0.35, 0.5, 0.65, 0.78)]), color='#1b1a18'))
    ad('door handle', dict(tube=[[r3(X(z, 0.72) + 0.02), 0.72, z, 0.02] for z in (-0.6, -0.46)], round=5, steps=1, mirrored=True, **CHROME))
    for y in (0.62, 0.65, 0.68, 0.71): ad('air slot', dict(block=[0.4, 0.012, 0.02], at=[0, y, r3(bz(y) - 0.004)], color='#1a1918'))
    ad('underside', dict(block=[1.0, 0.06, 2.6], at=[0, 0.16, 0], color='#0c0c0e')); ad('floor', skin(to(UP, [[(x, 0.3, z) for x in (-0.62, 0.62)] for z in (-0.8, 1.1)]), color='#2a2522'))
    ad('dashboard', skin(to(UP, [[(x, 0.84, -0.78) for x in (-0.6, 0.6)], [(x, 0.84, -0.55) for x in (-0.6, 0.6)]]), color='#3a3632'))
    for x, z in ((0.28, 0.05), (-0.28, 0.05)):
        ad('seat', dict(loft=[[0.3, 0.42, 0.42], [0.5, 0.44, 0.44]], at=[x, 0, z - 0.05], round=10, steps=2, color='#6e2b22', shine=0.2)); ad('seat back', dict(loft=[[0, 0.44, 0.14], [0.42, 0.38, 0.1]], at=[x, 0.48, z + 0.18], turn=[12, 0, 0], round=10, steps=2, color='#6e2b22', shine=0.2))
    ad('back seat', dict(block=[1.05, 0.3, 0.2], at=[0, 0.5, 0.8], turn=[14, 0, 0], color='#6e2b22', shine=0.2))
    return p
def small_wheel():
    w = []; n = 24; ring = lambda prof: [[(r * math.cos(2*math.pi*i/n), 0.27 + r * math.sin(2*math.pi*i/n), z) for i in range(n + 1)] for r, z in prof]
    add('tyre', skin(ring([(0.18, 0.07), (0.25, 0.075), (0.27, 0.05), (0.27, -0.05), (0.25, -0.075), (0.225, -0.076)]), color='#1a1b1e', shine=0.1), w)
    add('white wall', skin(to(AHEAD, ring([(0.226, -0.077), (0.185, -0.074)])), color='#d9d4c6', shine=0.2), w)
    add('rim', skin(to(AHEAD, ring([(0.186, -0.074), (0.165, -0.055), (0.12, -0.05)])), color='#b9b3a2', shine=0.5), w)
    add('hubcap', skin(to(AHEAD, ring([(0.125, -0.05), (0.11, -0.078), (0.06, -0.092), (0.0, -0.095)])), **CHROME), w)
    for k in range(6):
        a = math.pi * k / 3; add('slot', dict(ball=[0.03, 0.03, 0.01], at=[r3(0.148 * math.cos(a)), r3(0.27 + 0.148 * math.sin(a)), -0.056], round=6, steps=4, color='#26241f'), w)
    return w
def joined(parts, wheel, axles, x):
    out = list(parts)
    for axle in axles:
        for q in json.loads(json.dumps(wheel)):
            t = lambda v: [r3(x - v[2]), v[1], r3(axle + v[0])]
            if 'skin' in q: q['skin'] = [[t(v) for v in row] for row in q['skin']]
            else: k = q['ball']; q['ball'] = [k[2], k[1], k[0]]; q['at'] = t(q['at'])
            q['mirrored'] = True; out.append(q)
    return out
if __name__ == '__main__':
    S = [1.6, 1.42, 3.4]
    save('small-car-body', 'A small European town car of the sixties, its headlights on. Its wheels are things of their own.', build('#4c7d95'), S)
    save('small-car-wheel', 'A wheel of the small car, its outside at the front.', small_wheel(), [0.54, 0.54, 0.2])
    def parked(color):
        off = []
        for q in joined(build(color), small_wheel(), (-1.02, 1.0), 0.60):
            q = dict(q)
            if q.get('glow'): q.pop('glow'); q.pop('lit'); q.update(shine=1, color='#c9c4b4' if q['name'] == 'headlight' else '#7a1a14')
            if any(k in q['name'] for k in ('inside', 'seat', 'lining', 'dashboard', 'floor')): continue
            if q.pop('glass', None): q.update(color='#171c20', mirror=0.5)
            off.append(q)
        return off
    save('small-car-red', 'A parked small European town car, all in one, with its lights off.', parked('#8e2a22'), S)
    save('small-car-green', 'A parked small European town car, all in one, with its lights off.', parked('#4f6b5a'), S)
