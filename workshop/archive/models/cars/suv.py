"""The black SUV: body, driver's door, wheels and steering wheel, as model files.
Places are metres: x to the driver's side (left), y up, z towards the back. The nose is at -z."""
import json, math, sys
import numpy as np
OUT = sys.argv[1]
PAINT = dict(color='#23272f', shine=1, mirror=0.8)
BLACK = dict(color='#15171b', shine=0.3)
TRIM = dict(color='#1b1c20', shine=0.12)
CHROME = dict(color='#9ba1ab', shine=0.8, mirror=0.6)
LINING = dict(color='#4a4642')
LEATHER = dict(color='#5a4636', shine=0.3)
DASH = dict(color='#2c2b2d', shine=0.25)
RUBBER = dict(color='#17181a')
r3 = lambda v: round(float(v) + 0.0, 3)
def skin(rows, **style): return dict(skin=[[[r3(c) for c in p] for p in row] for row in rows], **style)
def flip(rows): return [list(reversed(row)) for row in rows]
def to(way, rows):
    """The same surface, turned so that it shows from the side that `way` points to."""
    total = np.zeros(3)
    for a, b in zip(rows, rows[1:]):
        for i in range(len(a) - 1):
            p, q, r, t = (np.array(v, float) for v in (a[i], a[i+1], b[i], b[i+1]))
            total += np.cross(t - p, q - r)
    return rows if total @ np.array(way, float) > 0 else flip(rows)
LEFT, RIGHT, UP, AHEAD, BEHIND = (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, 0, -1), (0, 0, 1)
def curve(points):
    """A smooth line through [at, value] points that never overshoots."""
    x = np.array([p[0] for p in points], float); y = np.array([p[1] for p in points], float)
    h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x))
    for i in range(1, len(x) - 1):
        if d[i-1] * d[i] > 0:
            a, b = 2*h[i] + h[i-1], h[i] + 2*h[i-1]; m[i] = (a + b) / (a / d[i-1] + b / d[i])
    m[0], m[-1] = d[0], d[-1]
    def f(v):
        v = min(max(v, x[0]), x[-1]); i = min(int(np.searchsorted(x, v, 'right')) - 1, len(h) - 1); t = (v - x[i]) / h[i]
        return (1+2*t)*(1-t)**2*y[i] + t*(1-t)**2*h[i]*m[i] + t*t*(3-2*t)*y[i+1] + t*t*(t-1)*h[i]*m[i+1]
    return f
mix = lambda a, b, t: a + (b - a) * t
span = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]

# ---- the shape
WHEEL_Y, WHEEL_R, ARCH = 0.375, 0.375, 0.44
FRONT, BACK = -1.5, 1.48           # axles
NOSE, TAIL = -2.12, 2.14           # where the sides turn into the front and back
wide = curve([(-2.12, 0.915), (-1.5, 0.965), (-0.6, 0.955), (0.5, 0.96), (1.48, 0.975), (2.14, 0.91)])
belt = curve([(-2.12, 0.845), (-1.7, 0.945), (-1.15, 1.035), (-0.5, 1.08), (0.6, 1.115), (1.6, 1.15), (2.14, 1.155)])
swell = curve([(0.2, 0.935), (0.36, 0.975), (0.5, 0.982), (0.7, 0.995), (0.86, 1.0), (0.93, 0.985), (1.02, 0.95), (1.12, 0.925)])
def side_x(z, y):
    lift = belt(z) - 1.06
    return wide(z) * swell(y - lift * min(1, max(0, (y - 0.5) / 0.5)))
def low(z):
    y = 0.27 + 0.05 * max(0, (abs(z) - 1.9) / 0.24)
    for axle in (FRONT, BACK):
        if abs(z - axle) < ARCH: y = max(y, WHEEL_Y + math.sqrt(ARCH**2 - (z - axle)**2))
    return y
def arch_z(a, b, n):
    zs = set(span(a, b, n))
    for axle in (FRONT, BACK):
        for k in range(-90, 91, 18):
            z = axle + ARCH * 0.9999 * math.sin(math.radians(k))
            if a < z < b: zs.add(z)
        for e in (-1, 1):
            z = axle + e * (ARCH + 0.004)
            if a < z < b: zs.add(z)
        zs = {z for z in zs if not any(abs(z - o) < 0.02 and z != o and abs(abs(o - axle) - ARCH) < 0.01 for o in zs)}
    return sorted(zs)
RISE = [0, 0.14, 0.3, 0.46, 0.62, 0.76, 0.87, 0.95, 1]
def panel(a, b, n=7, sill=low):
    zs = arch_z(a, b, n)
    return [[(side_x(z, mix(sill(z), belt(z), v)), mix(sill(z), belt(z), v), z) for z in zs] for v in RISE]
def both(rows, **style): return dict(skin(rows, **style), mirrored=True)
outer = lambda rows: to(LEFT, rows)

# ---- the windows' part. A place on it by how far back (z) and up (v, 0 the belt to 1 the roof)
ROOF_Y = curve([(-0.42, 1.58), (0.1, 1.63), (0.8, 1.635), (1.6, 1.585), (1.98, 1.525)])
top_x = curve([(-0.42, 0.625), (0.3, 0.655), (1.3, 0.65), (1.98, 0.61)])
PILLAR_A = lambda v: mix(-1.14, -0.42, v)
PILLAR_D = lambda v: mix(2.16, 1.93, v)
def house(z, v, out=0.0):
    zt = min(max(z, -0.42), 1.98)
    lo = side_x(z, belt(z)) - 0.012; y0 = belt(z)
    x = mix(lo, top_x(zt), v ** 1.12) + 0.012 * math.sin(math.pi * v) + out
    return (x, mix(y0, ROOF_Y(zt), v), z)
def strip(front, back, v0, v1, n=6, m=2, out=0.0):
    vs = span(v0, v1, n)
    return to(LEFT, [[house(mix(front(v), back(v), u), v, out) for u in span(0, 1, m)] for v in vs])
at = lambda z: (lambda v: z)
TOP = 0.9
DOOR_A, DOOR_B = -1.0, 0.16
AF = lambda v: PILLAR_A(v) + 0.055        # behind the windscreen pillar
AG = lambda v: PILLAR_A(v) + 0.055 + 0.05 # and behind the door's own frame

def across(line, xs):
    return [line(s) for s in xs]
S = [-1, -0.92, -0.78, -0.55, -0.28, 0, 0.28, 0.55, 0.78, 0.92, 1]
def nose_plan(s, reach, z0, z1, deep):
    """From the side round the corner to the middle: s -1 to 1."""
    a = abs(s); x = reach * (a if a < 0.78 else 0.78 + (a - 0.78) * 1.0) ; k = a ** 4.2
    return math.copysign(x, s), mix(z0, z1, k)
def fascia(ys, z_at, side_z, sign, xs=S):
    rows = []
    for y in ys:
        reach = side_x(side_z, y); row = []
        for s in xs:
            x, z = nose_plan(s, reach, z_at(y), side_z, 0); row.append((x, y + (0.0), z))
        rows.append(row)
    return rows if sign < 0 else flip(rows)
front_z = curve([(0.27, -2.35), (0.38, -2.42), (0.55, -2.445), (0.7, -2.44), (0.79, -2.41), (0.845, -2.35)])
back_z = curve([(0.3, 2.36), (0.42, 2.43), (0.6, 2.44), (0.8, 2.40), (0.98, 2.355), (1.155, 2.29)])

parts = []
add = lambda name, part, bucket=parts: bucket.append(dict(name=name, **part))
# front
fy = [0.27, 0.33, 0.4, 0.48, 0.56, 0.64, 0.71, 0.77, 0.81, 0.845]
add('front', skin(to(AHEAD, fascia(fy, front_z, NOSE, -1)), **PAINT))
# bonnet: from the nose up to the windscreen, between the tops of the wings
hood = []
for i, z in enumerate([None, -2.3, -2.12, -1.9, -1.6, -1.35, -1.16]):
    row = []
    for s in S:
        if z is None:
            x, zz = nose_plan(s, side_x(NOSE, 0.845), front_z(0.845), NOSE, 0); row.append((x, 0.845, zz)); continue
        zz = max(z, nose_plan(s, 1, front_z(0.845), NOSE, 0)[1] + 0.012 * i) if z < NOSE + 0.01 else z
        zz -= (0.05 * (1 - s * s)) * max(0, (z + 1.6) / 0.44) if z > -1.6 else 0
        edge = side_x(max(zz, NOSE), belt(max(zz, NOSE))); y = belt(max(zz, NOSE))
        bulge = 0.055 * (1 - abs(s) ** 2.4) + (0.012 if abs(abs(s) - 0.55) < 0.01 else 0)
        row.append((s * edge, y + bulge * min(1, i / 2), zz))
    hood.append(row)
add('bonnet', skin(to(UP, hood), **PAINT))
# wings, back doors, back wings
add('front wing', both(panel(NOSE, DOOR_A, 9), **PAINT))
add('back door', both(panel(DOOR_B + 0.008, 1.02, 7), **PAINT))
add('back wing', both(panel(1.028, TAIL, 9), **PAINT))
add('passenger door', skin([[(-x, y, z) for x, y, z in reversed(row)] for row in panel(DOOR_A + 0.008, DOOR_B, 9)], **PAINT))
# dark gaps behind the joins
for z in (DOOR_A + 0.004, DOOR_B + 0.004, 1.024):
    add('gap', both(outer([[(side_x(z, mix(low(z), belt(z), v)) - 0.004, mix(low(z), belt(z), v), zz) for zz in (z - 0.012, z + 0.012)] for v in RISE]), color='#08090b'))
# rocker, arches
add('sill', both(outer([[(side_x(z, 0.3) - 0.03, 0.2, z) for z in span(-1.05, 1.03, 5)], [(side_x(z, 0.3) + 0.012, 0.235, z) for z in span(-1.05, 1.03, 5)], [(side_x(z, 0.3) + 0.014, 0.3, z) for z in span(-1.05, 1.03, 5)], [(side_x(z, 0.3) - 0.004, 0.345, z) for z in span(-1.05, 1.03, 5)]]), **TRIM))
add('chrome strip', both(outer([[(side_x(z, y) + 0.012, y, z) for z in span(-0.9, 0.98, 5)] for y in (0.40, 0.425)]), **CHROME))
for axle in (FRONT, BACK):
    ring = []
    for k in range(-96, 97, 16):
        a = math.radians(k); ring.append((axle + math.sin(a), WHEEL_Y + math.cos(a)))
    lip = [[(side_x(max(NOSE, min(TAIL, axle + ARCH * math.sin(math.radians(k)))), max(0.28, WHEEL_Y + ARCH * math.cos(math.radians(k)))) + o, max(0.24, WHEEL_Y + r * math.cos(math.radians(k))), axle + r * math.sin(math.radians(k))) for k in range(-100, 101, 20)] for r, o in ((ARCH + 0.05, 0.004), (ARCH + 0.03, 0.016), (ARCH - 0.012, 0.012), (ARCH - 0.02, -0.03))]
    add('arch lip', both(to(LEFT, lip), **TRIM))
    well = [[(x, WHEEL_Y + ARCH * math.cos(math.radians(k)), axle + ARCH * math.sin(math.radians(k))) for k in range(-100, 101, 20)] for x in (0.55, 0.93)]
    add('wheel well', both(to((0, -1, 0), well), color='#0b0c0e'))
    add('inside of the wheel well', both(outer([[(0.6, y, axle - 0.46), (0.6, y, axle + 0.46)] for y in (WHEEL_Y - 0.1, WHEEL_Y + 0.47)]), color='#0b0c0e'))
add('underside', dict(block=[1.5, 0.08, 4.3], at=[0, 0.2, 0], color='#0b0c0e'))
# front details
def on_front(x, y, out=0.0):
    reach = side_x(NOSE, y); s = max(-1, min(1, x / reach)); return (x, y, nose_plan(s, reach, front_z(y), NOSE, 0)[1] - out)
def patch(x0, x1, lo, hi, n=5, m=3, out=0.006, **style):
    """On the nose, seen from ahead. lo and hi are the lower and upper edge, each (at x0, at x1)."""
    return skin(to(AHEAD, [[on_front(mix(x0, x1, u), mix(mix(lo[0], lo[1], u), mix(hi[0], hi[1], u), v), out) for u in span(0, 1, n)] for v in span(0, 1, m)]), **style)
G = [(0.30, 0.43), (0.42, 0.53), (0.42, 0.66), (0.34, 0.775)]
outline = [on_front(x, y, 0.02) for x, y in G] + [on_front(-x, y, 0.02) for x, y in reversed(G)]
def grille_half(y): return np.interp(y, [0.43, 0.53, 0.66, 0.775], [0.30, 0.42, 0.42, 0.34])
add('grille', skin(to(AHEAD, [[on_front(s * grille_half(y), y, 0.004) for s in span(-1, 1, 7)] for y in (0.43, 0.53, 0.66, 0.775)]), color='#090a0c'))
for y in (0.485, 0.545, 0.605, 0.665, 0.725):
    add('slat', dict(tube=[[r3(c) for c in on_front(s * (grille_half(y) - 0.01), y, 0.012)] + [0.017] for s in (-1, -0.5, 0, 0.5, 1)], round=4, steps=1, **CHROME))
add('grille frame', dict(tube=[[r3(c) for c in p] + [0.034] for p in outline], round=6, steps=1, closed=True, **CHROME))
add('badge', dict(ball=[0.09, 0.09, 0.03], at=[r3(c) for c in on_front(0, 0.605, 0.03)], round=10, steps=5, **CHROME))
for s in (1, -1):
    a, b = (0.45, 0.86) if s > 0 else (-0.86, -0.45); fl = (lambda p: p) if s > 0 else (lambda p: (p[1], p[0]))
    add('headlight housing', patch(a, b, fl((0.655, 0.715)), fl((0.775, 0.815)), out=0.006, color='#14171c', shine=0.8))
    add('headlight', patch(*( (0.50, 0.80) if s > 0 else (-0.80, -0.50)), fl((0.695, 0.735)), fl((0.748, 0.785)), out=0.014, color='#fff4d8', glow=True))
    add('daytime light', patch(*( (0.47, 0.86) if s > 0 else (-0.86, -0.47)), fl((0.665, 0.722)), fl((0.677, 0.732)), out=0.016, color='#ffffff', glow=True))
    add('air inlet', patch(*( (0.5, 0.84) if s > 0 else (-0.84, -0.5)), fl((0.40, 0.43)), fl((0.52, 0.56)), out=0.004, color='#0b0c0e'))
    add('fog light', patch(*( (0.56, 0.74) if s > 0 else (-0.74, -0.56)), fl((0.455, 0.465)), fl((0.475, 0.485)), out=0.012, **CHROME))
add('lower grille', patch(-0.42, 0.42, (0.31, 0.31), (0.385, 0.385), out=0.004, color='#0b0c0e'))
add('skid plate', patch(-0.5, 0.5, (0.272, 0.272), (0.3, 0.3), out=0.02, **CHROME))
add('number plate', dict(block=[0.5, 0.105, 0.015], at=[0, 0.465, r3(front_z(0.5) - 0.035)], color='#e9e9e2'))
# back
by = [0.3, 0.37, 0.45, 0.55, 0.66, 0.78, 0.9, 1.0, 1.08, 1.155]
BX = [-1, -0.92, -0.78, -0.45, 0, 0.45, 0.78, 0.92, 1]
add('back', skin(to(BEHIND, fascia(by, back_z, TAIL, 1, BX)), **PAINT))
def on_back(x, y, out=0.0):
    reach = side_x(TAIL, y); s = max(-1, min(1, x / reach)); return (x, y, nose_plan(s, reach, back_z(y), TAIL, 0)[1] + out)
def back_patch(x0, x1, y0, y1, n=5, out=0.008, **style):
    return skin(to(BEHIND, [[on_back(mix(x1, x0, u), y, out) for u in span(0, 1, n)] for y in (y0, (y0 + y1) / 2, y1)]), **style)
for a, b in ((0.42, 0.885), (-0.885, -0.42)):
    add('back light', back_patch(a, b, 0.86, 0.995, color='#6a0d14', shine=0.8))
    add('back light glow', back_patch(a + 0.03, b - 0.03, 0.905, 0.935, out=0.014, color='#ff3a30', glow=True))
    add('reflector', back_patch(a, b, 0.485, 0.51, out=0.012, color='#8a141a', shine=0.7))
    add('exhaust', back_patch(a + 0.08, b - 0.12, 0.345, 0.4, out=0.016, **CHROME))
    add('exhaust hole', back_patch(a + 0.105, b - 0.145, 0.357, 0.388, out=0.02, color='#050506'))
add('chrome strip', back_patch(-0.42, 0.42, 0.955, 0.975, out=0.012, **CHROME))
add('back bumper', back_patch(-0.86, 0.86, 0.305, 0.44, n=9, out=0.01, **TRIM))
add('number plate', dict(block=[0.5, 0.11, 0.015], at=[0, 0.7, r3(back_z(0.75) + 0.02)], color='#e9e9e2'))
# windscreen and roof
XS = [-1, -0.8, -0.5, 0, 0.5, 0.8, 1]
def screen(v, s, out=0.0):
    x, y, z = house(PILLAR_A(v), v); k = 1 - s * s
    return (s * x, y + 0.045 * k * v + 0.035 * k * (1 - v) + out, z - 0.12 * k * (1 - 0.35 * v) - out)
add('windscreen', skin(to(AHEAD, [[screen(v, s * 0.955) for s in XS] for v in span(0.02, 0.985, 6)]), color='#c8d6d0', glass=0.4, shine=1))
add('windscreen foot', skin(to(UP, [[(screen(0, s)[0], screen(0, s)[1] - 0.012, screen(0, s)[2] - 0.05) for s in XS], [screen(0.03, s, 0.003) for s in XS]]), **BLACK))
def hatch(v, s):
    x, y, z = house(PILLAR_D(v), v); k = 1 - s * s
    return (s * x, y + 0.035 * k * v, z + 0.13 * k * (1 - 0.3 * v))
ROOF_Z = [-0.42, -0.1, 0.35, 0.9, 1.45, 1.93]
def roof(z, s, down=0.0):
    x, y, _ = house(z, 1); f = 0 if z > -0.41 else 1; b = 1 if z > 1.9 else 0; k = 1 - abs(s) ** 2.2
    zz = z - (0.12 * 0.65 * (1 - s * s)) * f + (0.13 * 0.7 * (1 - s * s)) * b
    return (s * x, y + (0.045 + 0.02 * (1 - f) * (1 - b)) * k * (1 if not f and not b else (1 - s * s) / max(k, 1e-6) * 0.045 / 0.045 if k else 1) - down, zz)
RS = [-1, -0.93, -0.75, -0.4, 0, 0.4, 0.75, 0.93, 1]
add('roof', skin(to(UP, [[roof(z, s) for s in RS] for z in ROOF_Z]), **PAINT))
add('roof lining', skin(to((0, -1, 0), [[roof(z, s * 0.985, 0.03) for s in RS] for z in ROOF_Z]), **LINING))
add('sunroof', skin(to(UP, [[tuple(np.add(roof(z, s), (0, 0.004, 0))) for s in (-0.7, -0.35, 0, 0.35, 0.7)] for z in (0.0, 0.35, 0.8)]), color='#0e1014', shine=1, mirror=0.4))
add('roof rail', dict(tube=[[r3(house(z, 1)[0] - 0.03), r3(house(z, 1)[1] + d), z, 0.032] for z, d in ((-0.2, 0.01), (-0.08, 0.055), (0.8, 0.06), (1.65, 0.055), (1.78, 0.01))], round=6, steps=2, mirrored=True, **CHROME))
add('back window', skin(to(BEHIND, [[hatch(v, s * 0.93) for s in XS] for v in span(0.1, 0.93, 5)]), color='#aab4b4', glass=0.88, shine=1))
for v0, v1 in ((0, 0.1), (0.93, 1)):
    rows = [[hatch(v, s) for s in XS] for v in (v0, v1)]; add('back window frame', skin(to(BEHIND, rows), **PAINT)); add('back window frame inside', skin(to(AHEAD, [[(x, y, z - 0.02) for x, y, z in row] for row in rows]), **LINING))
for s in (1, -1):
    rows = [[hatch(v, k * s) for k in (0.93, 1)] for v in span(0.1, 0.93, 4)]; add('back window side', skin(to(BEHIND, rows), **PAINT))
add('spoiler', skin(to(UP, [[tuple(np.add(hatch(0.93, s * 0.97), (0, -0.01, 0.07))) for s in XS], [tuple(np.add(hatch(0.955, s * 0.97), (0, 0.004, 0.06))) for s in XS], [tuple(np.add(hatch(1, s * 0.99), (0, 0.008, 0))) for s in XS]]), **PAINT))
# the sides of the windows' part
def double(name, rows, bucket=parts, mirrored=True, inset=0.025, **style):
    add(name, dict(skin(rows, **style), mirrored=mirrored), bucket)
    add(name + ' inside', dict(skin(flip([[(x - inset, y, z) for x, y, z in row] for row in rows]), **LINING), mirrored=mirrored), bucket)
double('windscreen pillar', strip(lambda v: PILLAR_A(v) - 0.004, AF, 0, 1, 7), **PAINT)
double('door pillar', strip(at(DOOR_B + 0.008), at(0.235), 0, TOP, 6), **BLACK)
double('back pillar', strip(at(1.03), at(1.13), 0, TOP, 6), **BLACK)
double('last pillar', strip(lambda v: PILLAR_D(v) - 0.17 - 0.1 * v, PILLAR_D, 0, 1, 7, 3), **PAINT)
double('over the windows', strip(AF, lambda v: PILLAR_D(v) - 0.17 - 0.1 * v, TOP, 1, 2, 9), **PAINT)
add('back door window', both(strip(at(0.235), at(1.03), 0.0, TOP, 5, 4, -0.006), color='#aab4b4', glass=0.85, shine=1))
add('back side window', both(strip(at(1.13), lambda v: PILLAR_D(v) - 0.17 - 0.1 * v, 0.0, TOP, 5, 4, -0.006), color='#aab4b4', glass=0.85, shine=1))
add('window line', dict(tube=[[r3(c) for c in house(z, 0.0, 0.012)] + [0.02] for z in (DOOR_B + 0.01, 0.6, 1.1, 1.6, 1.95)], round=5, steps=1, mirrored=True, **CHROME))
add('window line', dict(tube=[[r3(c) for c in house(z, TOP, 0.008)] + [0.016] for z in (DOOR_B + 0.01, 0.6, 1.1, 1.67)], round=5, steps=1, mirrored=True, **CHROME))
for z in (0.86,): add('door handle', dict(tube=[[r3(side_x(z + d, 0.93) + o), 0.93, z + d, 0.028] for d, o in ((0, 0.0), (0.02, 0.03), (0.17, 0.03), (0.19, 0.0))], round=5, steps=1, mirrored=True, **PAINT))

# ---- the driver's door, and the passenger's, which stays shut
def door(bucket, s=1, shut=False):
    m = (lambda rows: rows) if s > 0 else (lambda rows: [[(-x, y, z) for x, y, z in reversed(row)] for row in rows])
    put = lambda name, rows, **style: add(name, skin(m(rows), **style), bucket)
    zs = (DOOR_A + 0.008, DOOR_B)
    if s > 0: put('outside', panel(*zs, 9), **PAINT)
    frame = [('frame', strip(AF, AG, 0.0, 1, 7)), ('frame', strip(at(0.10), at(DOOR_B), 0, TOP, 6)), ('frame', strip(AG, at(DOOR_B), TOP, 1, 2, 5))]
    for name, rows in frame:
        put(name, rows, **(BLACK if rows[0][0][2] > 0 else PAINT)); put(name + ' inside', flip([[(x - 0.025, y, z) for x, y, z in row] for row in rows]), **LINING)
    put('window', strip(AG, at(0.10), 0.0, TOP, 6, 4, -0.006), color='#b9c4c0', glass=0.72, shine=1)
    # inside
    card = lambda z, v, d=0.0: (side_x(z, mix(0.32, belt(z), v)) - (0.10 if v < 0.99 else 0.06) - d, mix(0.32, belt(z), v), z)
    zz = span(DOOR_A + 0.02, DOOR_B - 0.01, 6)
    put('door card', to(RIGHT, [[card(z, v) for z in zz] for v in (0, 0.3, 0.55, 0.8, 0.94, 1)]), **LEATHER)
    put('top of the door', to(UP, [[card(z, 1) for z in zz], [(side_x(z, belt(z)) - 0.015, belt(z) + 0.004, z) for z in zz]]), **DASH)
    edge = [[(side_x(DOOR_B, mix(0.28, belt(DOOR_B), v)) - d, mix(0.28, belt(DOOR_B), v), DOOR_B) for d in (0.0, 0.10)] for v in RISE]
    put('door edge', to(BEHIND, edge), color='#24262b', shine=0.4)
    e2 = [[(side_x(DOOR_A, mix(0.28, belt(DOOR_A), v)) - d, mix(0.28, belt(DOOR_A), v), DOOR_A + 0.01) for d in (0.10, 0.0)] for v in RISE]
    put('door front edge', to(AHEAD, e2), color='#24262b', shine=0.4)
    x = s * (side_x(-0.3, 0.75) - 0.15)
    add('armrest', dict(block=[0.12, 0.05, 0.62], at=[r3(x), 0.735, -0.27], **DASH), bucket)
    add('inside handle', dict(tube=[[r3(s * (side_x(-0.6, 0.9) - 0.115)), 0.9, -0.62, 0.02], [r3(s * (side_x(-0.6, 0.9) - 0.135)), 0.9, -0.58, 0.02], [r3(s * (side_x(-0.6, 0.9) - 0.13)), 0.895, -0.46, 0.02]], round=5, steps=2, **CHROME), bucket)
    add('speaker', dict(ball=[0.03, 0.16, 0.16], at=[r3(s * (side_x(-0.75, 0.5) - 0.1)), 0.47, -0.72], round=10, steps=5, color='#1d1b1a'), bucket)
    add('wood strip', skin(m(to(RIGHT, [[(card(z, v, 0.008)) for z in zz] for v in (0.66, 0.7)])), color='#7a4a26', shine=0.6), bucket)
    hx = [[r3(s * (side_x(-0.08 + d, 0.93) + o)), 0.93, r3(-0.08 + d), 0.028] for d, o in ((0, 0.0), (0.02, 0.03), (0.17, 0.03), (0.19, 0.0))]
    add('handle', dict(tube=hx, round=5, steps=1, **PAINT), bucket)
    add('window line', dict(tube=[[r3(s * house(z, 0, 0.012)[0]), r3(house(z, 0)[1]), r3(z), 0.02] for z in (-1.0, -0.6, -0.2, DOOR_B)], round=5, steps=1, **CHROME), bucket)
    add('window line', dict(tube=[[r3(s * house(z, v, 0.008)[0]), r3(house(z, v)[1]), r3(z), 0.016] for z, v in ((-0.9, 0.2), (-0.62, 0.6), (-0.4, 0.88), (-0.2, 0.91), (DOOR_B, TOP))], round=5, steps=1, **CHROME), bucket)
    # mirror
    mx, mz = side_x(-0.78, 1.06), -0.80
    add('mirror arm', dict(tube=[[r3(s * (mx - 0.02)), 1.06, mz, 0.05], [r3(s * (mx + 0.1)), 1.09, mz - 0.01, 0.045]], round=6, steps=1, **BLACK), bucket)
    add('mirror shell', dict(ball=[0.25, 0.17, 0.15], at=[r3(s * (mx + 0.17)), 1.14, mz - 0.015], round=12, steps=7, **PAINT), bucket)
    add('mirror glass', dict(ball=[0.205, 0.13, 0.03], at=[r3(s * (mx + 0.17)), 1.14, mz + 0.056], round=12, steps=6, color='#6f7f98', shine=1, mirror=0.7), bucket)
passenger = []; door(passenger, -1); parts += passenger
driver = []; door(driver, 1)

# ---- inside
inside = []
put = lambda name, part: add(name, part, inside)
zs = span(-1.12, 2.1, 5)
put('carpet', skin(to(UP, [[(x, 0.33, z) for x in (-0.86, 0, 0.86)] for z in zs]), color='#262322'))
put('firewall', skin(to(BEHIND, [[(x, y, -1.08) for x in (0.86, 0, -0.86)] for y in (0.33, 1.0)]), color='#1d1b1b'))
put('back trim', both(to(RIGHT, [[(side_x(z, mix(0.33, belt(z), v)) - 0.05, mix(0.33, belt(z), v), z) for z in span(DOOR_B + 0.01, 2.1, 6)] for v in (0, 0.5, 1)]), **LEATHER))
put('back of the car', skin(to(AHEAD, [[(x, y, 2.2) for x in (-0.86, 0.86)] for y in (0.33, 1.1)]), **LINING))
put('front pillar foot', both(to(RIGHT, [[(side_x(z, y) - 0.05, y, z) for z in (-1.12, DOOR_A + 0.02)] for y in (0.33, 0.7, 1.03)]), **LINING))
# dashboard: a long smooth shelf, seen from the seats
DX = [-0.87, -0.6, -0.3, 0, 0.3, 0.6, 0.87]
prof = [(-1.17, 1.02), (-1.0, 1.06), (-0.8, 1.075), (-0.68, 1.055), (-0.625, 0.99), (-0.61, 0.9)]
put('top of the dashboard', skin(to(UP, [[(x, y - 0.03 * abs(x / 0.87) ** 3, z - 0.10 * (1 - (x / 0.87) ** 2) * (1 if z < -1.1 else 0.0) - 0.03 * abs(x / 0.87) ** 2 * (1 if z > -0.9 else 0)) for x in DX] for z, y in prof]), **DASH))
put('wood along the dashboard', skin(to(BEHIND, [[(x, y, z - 0.03 * abs(x / 0.87) ** 2) for x in DX] for z, y in ((-0.606, 0.905), (-0.6, 0.855))]), color='#8a5a30', shine=0.7))
put('front of the dashboard', skin(to(BEHIND, [[(x, y, z - 0.03 * abs(x / 0.87) ** 2) for x in DX] for z, y in ((-0.605, 0.86), (-0.66, 0.7), (-0.75, 0.55))]), **LEATHER))
for x in (-0.76, -0.2, 0.2, 0.76):
    put('vent', dict(block=[0.17, 0.055, 0.02], at=[x, 0.945, -0.625], color='#0e0e10'))
    put('vent slat', dict(block=[0.17, 0.008, 0.03], at=[x, 0.968, -0.62], **CHROME))
# instruments behind the wheel
W = 0.38
put('instrument hood', dict(tube=[[W + 0.21 * math.cos(math.radians(a)), 1.03 + 0.13 * math.sin(math.radians(a)), -0.70, 0.05] for a in range(0, 181, 20)], round=6, steps=1, **DASH))
put('instrument hood top', skin(to(UP, [[(W + 0.215 * math.cos(math.radians(a)), 1.03 + 0.14 * math.sin(math.radians(a)), z) for a in range(180, -1, -20)] for z in (-0.95, -0.69)]), **DASH))
put('instrument face', skin(to(BEHIND, [[(W + u, y, -0.735) for u in (0.2, 0.1, 0, -0.1, -0.2)] for y in (1.0, 1.06, 1.12)]), color='#07080b'))
for d in (-0.1, 0.1):
    put('dial', dict(tube=[[W + d + 0.062 * math.cos(math.radians(a)), 1.065 + 0.055 * math.sin(math.radians(a)), -0.728, 0.01] for a in range(-40, 221, 20)], round=4, steps=1, color='#d9e6ff', glow=True))
    put('needle', dict(tube=[[W + d, 1.055, -0.727, 0.009], [W + d - 0.03, 1.095, -0.727, 0.005]], round=4, steps=1, color='#ff5a3a', glow=True))
put('dial screen', skin(to(BEHIND, [[(W + u, y, -0.729) for u in (0.028, -0.028)] for y in (1.075, 1.035)]), color='#7fb2ff', glow=True))
# middle: screen, knobs, gear lever
put('screen frame', dict(block=[0.30, 0.17, 0.025], at=[0, 1.0, -0.66], turn=[0, 0, 0], color='#0a0b0d', shine=0.8))
put('screen', skin(to(BEHIND, [[(x, y, -0.645) for x in (-0.13, 0.13)] for y in (1.15, 1.02)]), color='#24476e', glow=True))
for i, (x0, x1, y0, y1, c) in enumerate(((-0.115, -0.02, 1.035, 1.135, '#2f6d8c'), (0.0, 0.115, 1.095, 1.135, '#5c93c4'), (0.0, 0.07, 1.045, 1.06, '#c9d8ea'), (0.0, 0.1, 1.07, 1.082, '#8fb4d8'), (-0.09, -0.075, 1.035, 1.135, '#e6c66a'))):
    put('screen part', skin(to(BEHIND, [[(x, y, -0.6435) for x in (x0, x1)] for y in (y1, y0)]), color=c, glow=True))
put('console', skin(to(UP, [[(-0.15, y, z), (0.15, y, z)] for z, y in ((-0.61, 0.86), (-0.56, 0.72), (-0.4, 0.64), (0.0, 0.64), (0.02, 0.76), (0.45, 0.76))]), **DASH))
put('console side', both(to(LEFT, [[(0.15, 0.33, z) for z in (-0.72, -0.45, 0.0, 0.45)], [(0.15, y, z) for z, y in ((-0.61, 0.8), (-0.45, 0.65), (0.0, 0.66), (0.45, 0.76))]]), **LEATHER))
put('gear lever', dict(loft=[[0.64, 0.05, 0.05], [0.7, 0.03, 0.03], [0.74, 0.055, 0.07], [0.77, 0.05, 0.065]], at=[0.0, 0, -0.3], round=8, steps=2, **CHROME))
for x in (-0.06, 0.06): put('knob', dict(ball=[0.045, 0.045, 0.03], at=[x, 0.8, -0.6], round=8, steps=4, **CHROME))
put('steering column', dict(tube=[[W, 0.98, -0.56, 0.1], [W, 0.9, -0.78, 0.13]], round=8, steps=1, **DASH))
for s in (1, -1): put('stalk', dict(tube=[[W, 1.02, -0.55, 0.018], [W + s * 0.15, 1.04, -0.54, 0.014]], round=5, steps=1, color='#101113', shine=0.3))
def seat(x, z, w=0.52):
    put('seat', dict(loft=[[0.36, w - 0.06, 0.5], [0.44, w, 0.54], [0.56, w, 0.56], [0.6, w - 0.08, 0.5]], at=[x, 0, z], round=14, steps=2, **LEATHER))
    put('seat back', dict(loft=[[0, w - 0.04, 0.18], [0.12, w, 0.2], [0.4, w, 0.17], [0.6, w - 0.1, 0.13], [0.64, w - 0.2, 0.08]], at=[x, 0.55, z + 0.25], turn=[14, 0, 0], round=14, steps=2, **LEATHER))
    put('headrest', dict(ball=[0.27, 0.19, 0.11], at=[x, 1.29, z + 0.435], round=10, steps=6, **LEATHER))
seat(0.38, 0.12); seat(-0.38, 0.12); seat(0.42, 1.0); seat(-0.42, 1.0)
# rear-view mirror and sun visors
put('mirror foot', dict(tube=[[0, 1.60, -0.50, 0.03], [0, 1.545, -0.47, 0.025]], round=6, steps=1, **BLACK))
put('mirror', dict(ball=[0.25, 0.085, 0.05], at=[0, 1.52, -0.46], turn=[0, -14, 0], round=12, steps=6, **BLACK))
put('mirror glass', dict(ball=[0.225, 0.068, 0.02], at=[0, 1.52, -0.438], turn=[0, -14, 0], round=12, steps=5, color='#6d7a90', shine=1, mirror=0.6))
for s in (1, -1): put('sun visor', dict(block=[0.4, 0.012, 0.16], at=[s * 0.36, 1.555, -0.27], turn=[-6, 0, 0], color='#57524c'))
put('ceiling lamp', dict(block=[0.16, 0.012, 0.09], at=[0, 1.612, -0.22], color='#ffe9c0', glow=True))

# ---- the wheels: seen from outside, their axle along z
def wheel():
    w = []; ring = lambda r, z: [r * 1.0, z]
    prof = [(0.255, 0.115), (0.33, 0.12), (0.362, 0.105), (0.375, 0.07), (0.375, -0.07), (0.362, -0.105), (0.33, -0.12), (0.255, -0.115)]
    n = 28
    rows = [[(r * math.cos(2 * math.pi * i / n), 0.375 + r * math.sin(2 * math.pi * i / n), z) for i in range(n + 1)] for r, z in prof]
    add('tyre', skin(rows, color='#1c1d20', shine=0.12), w)
    rim = [(0.262, -0.118), (0.245, -0.112), (0.232, -0.07), (0.232, 0.1)]
    circle_rows = [[(r * math.cos(2 * math.pi * i / n), 0.375 + r * math.sin(2 * math.pi * i / n), z) for i in range(n + 1)] for r, z in rim]
    add('rim', skin(circle_rows, **CHROME), w)
    add('brake disc', skin(to(AHEAD, [[(r * math.cos(2 * math.pi * i / 16), 0.375 + r * math.sin(2 * math.pi * i / 16), -0.02) for i in range(17)] for r in (0.235, 0.0)]), color='#33363c', shine=0.5), w)
    for k in range(10):
        a = 2 * math.pi * k / 10; c, s_ = math.cos(a), math.sin(a)
        p = lambda r, o, z: (r * c - o * s_, 0.375 + r * s_ + o * c, z)
        add('spoke', skin(to(AHEAD, [[p(0.045, o, -0.09), p(0.15, o * 0.86, -0.1), p(0.245, o * 1.18, -0.11)] for o in (-0.022, 0.022)]), color='#aeb4bf', shine=0.9, mirror=0.35), w)
        for q in (-1, 1): add('spoke side', skin(to((-q * s_, q * c, 0), [[p(0.05, q * 0.022, -0.09), p(0.245, q * 0.026, -0.11)], [p(0.05, q * 0.016, -0.05), p(0.245, q * 0.02, -0.06)]]), color='#5c626d', shine=0.5), w)
    add('hub', dict(ball=[0.12, 0.12, 0.05], at=[0, 0.375, -0.09], round=12, steps=5, **CHROME), w)
    return w

# ---- the steering wheel: its face at the front, its middle at half its height
def steering():
    w = []; R = 0.18; C = 0.2
    add('rim', dict(tube=[[r3(R * math.cos(2 * math.pi * i / 28)), r3(C + R * math.sin(2 * math.pi * i / 28)), 0, 0.034] for i in range(28)], round=8, steps=1, closed=True, color='#26262a', shine=0.45), w)
    for a in (0, 180):
        c = math.cos(math.radians(a))
        add('spoke', dict(tube=[[r3(0.05 * c), C - 0.012, 0.018, 0.05], [r3(0.12 * c), C - 0.006, 0.012, 0.042], [r3(0.172 * c), C, 0.0, 0.034]], round=8, steps=2, flat=0.4, color='#3a3b40', shine=0.5), w)
        add('buttons', dict(block=[0.045, 0.028, 0.012], at=[r3(0.095 * c), C - 0.02, -0.002], **CHROME), w)
    for a in (250, 290):
        add('lower spoke', dict(tube=[[r3(0.05 * math.cos(math.radians(a))), r3(C + 0.05 * math.sin(math.radians(a))), 0.016, 0.034], [r3(0.17 * math.cos(math.radians(a))), r3(C + 0.17 * math.sin(math.radians(a))), 0.0, 0.026]], round=6, steps=2, flat=0.5, **CHROME), w)
    add('middle', dict(ball=[0.155, 0.135, 0.06], at=[0, C - 0.005, 0.012], round=16, steps=8, color='#2a2a2e', shine=0.35), w)
    add('badge', dict(ball=[0.04, 0.04, 0.016], at=[0, C, -0.018], round=12, steps=5, **CHROME), w)
    add('mark at the top', dict(tube=[[r3((R) * math.cos(math.radians(d))), r3(C + R * math.sin(math.radians(d))), 0, 0.0365] for d in (86, 90, 94)], round=8, steps=1, color='#8a8f99', shine=0.5), w)
    return w

def save(name, about, parts, size, shift=(0, 0, 0)):
    moved = json.loads(json.dumps(parts))
    if any(shift):
        for p in moved:
            if 'skin' in p: p['skin'] = [[[r3(c + d) for c, d in zip(q, shift)] for q in row] for row in p['skin']]
            elif 'tube' in p: p['tube'] = [[r3(q[0] + shift[0]), r3(q[1] + shift[1]), r3(q[2] + shift[2])] + q[3:] for q in p['tube']]
            else: p['at'] = [r3(c + d) for c, d in zip(p.get('at', [0, 0, 0]), shift)]
    for p in moved:
        for k in ('tube', 'loft'): 
            if k in p: p[k] = [[r3(c) for c in q] for q in p[k]]
        if p.get('mirrored') is False: del p['mirrored']
    lines = ',\n'.join('    ' + json.dumps(p) for p in moved)
    head = f'  "about": {json.dumps(about)},\n' + (f'  "size": {json.dumps(size)},\n' if size else '')
    open(f'{OUT}/{name}.json', 'w').write('{\n' + head + '  "parts": [\n' + lines + '\n  ]\n}\n')
    print(name, len(moved), 'parts', sum(len(p['skin']) * len(p['skin'][0]) for p in moved if 'skin' in p), 'skin points')

def turned_out(parts, hinge):
    """The door as a thing of its own that faces the driver's side: its hinge at the left edge."""
    hx, hz = hinge; out = []
    for p in json.loads(json.dumps(parts)):
        t = lambda q: [r3(q[2] - hz), r3(q[1]), r3(-(q[0] - hx))]   # back becomes right, out becomes front
        if 'skin' in p: p['skin'] = [[t(q) for q in row] for row in p['skin']]
        elif 'tube' in p: p['tube'] = [t(q) + q[3:] for q in p['tube']]
        elif 'ball' in p or 'block' in p:
            k = 'ball' if 'ball' in p else 'block'; w, h, d = p[k]; p[k] = [d, h, w]; p['at'] = t(p['at'])
        out.append(p)
    return out

if __name__ == '__main__':
    SIZE = [2.3, 1.76, 4.95]
    save('suv-body', 'A black SUV without its wheels, its steering wheel and the door on the driver\'s side, which are things of their own. Its nose is at the front. Built after Cashus\'s pictures of one.', parts + inside, SIZE)
    D = 2.4 # twice from the hinge to the edge of its box, so the hinge is at the left edge
    HX, HZ = side_x(DOOR_A, 0.7) - 0.05, DOOR_A
    door_parts = turned_out(driver, (HX, HZ))
    save('suv-door', 'The door on the driver\'s side of the SUV. Its hinge is at the left edge.', door_parts, [1.3, 1.76, 0.5], (-0.65, 0, 0))
    print('door on the car at', [r3(HX), 0, r3(HZ + 0.65)], 'facing east')
    save('suv-wheel', 'A wheel of the SUV, its outside at the front.', wheel(), [0.75, 0.75, 0.24])
    save('suv-steering-wheel', 'The steering wheel of the SUV, its face at the front.', steering(), [0.4, 0.4, 0.1])
    # parked: everything in one, without an inside, behind dark glass
    plain = []
    for p in parts + driver:
        if any(k in p['name'] for k in ('inside', 'lining', 'door card', 'armrest', 'speaker', 'wood', 'top of the door', 'edge')): continue
        p = dict(p)
        if p.get('glass'): p.pop('glass'); p.update(color='#14181d', shine=1, mirror=0.55)
        plain.append(p)
    rolled = []
    for axle in (FRONT, BACK):
        for q in wheel():
            q = json.loads(json.dumps(q))
            t = lambda v: [r3(0.83 - v[2]), v[1], r3(axle + v[0])]
            if 'skin' in q: q['skin'] = [[t(v) for v in row] for row in q['skin']]
            else: k = q['ball']; q['ball'] = [k[2], k[1], k[0]]; q['at'] = t(q['at'])
            q['mirrored'] = True; rolled.append(q)
    save('suv', 'A parked black SUV, all in one, with glass too dark to look through.', plain + rolled, SIZE)
