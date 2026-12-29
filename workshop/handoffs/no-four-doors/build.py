# Builds the mockup of "no four doors" into scenarios/lot-13. Run it from the game's folder:
#   python3 workshop/handoffs/no-four-doors/build.py
# It starts from main as it was at START, because it finds walls and spotlights by number. So it OVERWRITES
# stage.json, scenario.json and models/gallery-vaults.json, and leaves out whatever was merged after START.
import json, subprocess, math, copy, re, os
START, HERE = '4ceda73', os.path.dirname(os.path.abspath(__file__))
L = 'scenarios/lot-13/'
show = lambda f: json.loads(subprocess.check_output(['git', 'show', START + ':' + L + f]))
stage, scen = show('stage.json'), show('scenario.json')
room = stage['rooms']['museum']; T = room['things']; W = room['walls']; F = room['floors']; C = room['ceilings']
SW = {'north': 'south', 'south': 'north', 'east': 'west', 'west': 'east'}
R = lambda v: round(v, 3)

class Move:
    def __init__(s, dx=0, dz=0, turn=False): s.dx, s.dz, s.turn = dx, dz, turn
    def x(s, v): return R(s.dx - v if s.turn else v + s.dx)
    def z(s, v): return R(s.dz - v if s.turn else v + s.dz)
    def p(s, a): return [s.x(a[0]), *a[1:-1], s.z(a[-1])]
    def area(s, a):
        x, z = sorted([s.x(a[0]), s.x(a[2])]), sorted([s.z(a[1]), s.z(a[3])])
        return [x[0], z[0], x[1], z[1]]
    def face(s, f):
        if not s.turn or f == 'camera': return f
        return SW[f] if isinstance(f, str) else (f + 180) % 360
nums = lambda a: isinstance(a, list) and a and all(isinstance(v, (int, float)) for v in a)

HALL = 3.5                                   # metres of hallway in front of each exhibit
picasso = Move(-0.58 - HALL, -5.2)           # to the end of the banana hallway
gogh = Move(11 + HALL - 27.42, 22, True)     # turned round, to the east wall of the museum hall
monet = Move(-HALL, 0)                       # further back, in the same corner

def thing(t, m):
    if 'on' in t: return
    if nums(t.get('at')): t['at'] = m.p(t['at'])
    if m.turn and t.get('shape') in ('model', 'box', 'panel'): t['facing'] = m.face(t.get('facing', 'south'))
    l = t.get('light')
    if l:
        if nums(l.get('aim')): l['aim'] = m.p(l['aim'])
        if 'within' in l: l['within'] = m.area(l['within'])

names = list(T)
for n in names[names.index('picasso ceiling'):]:
    t = T[n]
    if 'on' in t or not nums(t.get('at')) or n.startswith('elevator') or 'name' in n: continue
    x, z = t['at'][0], t['at'][-1]
    if n in ('left arm', 'right arm') or 'door' in n and n != 'blue doorway': continue
    if not -41.2 < x < -27.3: continue
    if 7.2 < z < 13.6: thing(t, picasso)
    elif 13.6 < z < 20: thing(t, gogh)
    elif z > 26.82: thing(t, monet)
for i in (0,): C[i]['area'] = picasso.area(C[i]['area'])
C[1]['area'] = gogh.area(C[1]['area']); C[3]['area'] = monet.area(C[3]['area'])
F[3]['area'] = picasso.area([-37, 7.2, -27.42, 13.6]); F[4]['area'] = gogh.area([-37, 13.6, -27.42, 20])
for i in (6, 8, 9, 10, 11): F[i]['area'] = monet.area(F[i]['area'])
for i, w in enumerate(W):
    m = picasso if 30 <= i <= 41 else gogh if 56 <= i <= 60 else monet if 52 <= i <= 55 else None
    if m:
        w['from'], w['to'] = m.p(w['from']), m.p(w['to'])
        if 'facing' in w: w['facing'] = m.face(w['facing'])
for w in room['water']: w['area'] = monet.area(w['area'])
s = room['shoals']['piranhas']; s['area'] = monet.area(s['area'])
for g in room['signs'][:2]: g['at'] = gogh.p(g['at']); g['facing'] = gogh.face(g['facing'])
S = room['spots']
for names_, m in ((('inside picasso', 'at the button', 'back from the bust'), picasso), (('inside van gogh', 'stand here', 'down at the petal'), gogh),
                  (('inside monet', 'foot of the bridge', 'up the bridge', 'on the bridge', 'pond'), monet)):
    for n in names_: S[n]['at'] = m.p(S[n]['at'])
for n in ('outside picasso', 'outside van gogh', 'outside dali', 'outside monet', 'doors', 'past the hallway door'): S.pop(n)

# ---- openings
MOUTH = {'width': 2.4, 'height': 3.7, 'round': True}
mz = 28.4   # Monet's hallway, in the middle of its bay
W[27]['doorways'] = [{'along': 12.8, 'width': 3.0, 'height': 3.5}, {'along': R(mz - 7.2), **MOUTH}]
W[28]['doorways'] = [{'along': 12.8, 'width': 3.0, 'height': .12}, {'along': R(mz - 7.2), 'width': 2.4, 'height': .12}]
W[15].update(doorways=[{'along': 2, 'width': 2.4, 'height': .3}])
W[16].update(doorways=[{'along': 2, 'width': 2.4, 'height': 3.4, 'round': True}])
for w in (W[15], W[16]): w.update(thick=.25, facing='east')
for i, h in ((3, .3), (4, 3.4)):
    W[i].update(doorways=[{'along': 5.2, 'width': 2.4, 'height': h, **({'round': True} if i == 4 else {})}])
for i in (3, 4, 5): W[i].update(thick=.25, facing='west')
W[22]['doorways'][0]['along'] = R(mz - 7.21); T['east window']['at'][2] = mz
if nums(T['east window']['light'].get('aim')): T['east window']['light']['aim'][2] = R(T['east window']['light']['aim'][2] - 1.2)

# the hallways themselves
def hallway(x0, x1, z, color, floor, ceiling, trim, art=None):
    a, b = z - 1.2, z + 1.2
    F.append({'area': [min(x0, x1), a, max(x0, x1), b], **floor})
    C.append({'area': [min(x0, x1), a, max(x0, x1), b], 'height': 3.7, 'color': ceiling})
    for side in (a, b):
        W.append({'from': [min(x0, x1), side], 'to': [max(x0, x1), side], 'height': 3.7, 'color': color, **({'trim': trim} if trim else {}), **(art or {})})
WHITE, BASE, NIGHT = '#dedad1', '#b9b4aa', '#121116'
oak = {k: v for k, v in F[5].items() if k != 'area'}
hallway(-28, -28 - HALL, 5.2, WHITE, oak, '#d2cec4', None)
hallway(11, 11 + HALL, 5.2, WHITE, oak, '#d2cec4', None)
hallway(-27, -27.42 - HALL, mz, WHITE, oak, '#d2cec4', None)

def lamp(name, at, color, strength, reach=7):
    T[name] = {'label': 'Lamp', 'shape': 'model', 'size': [.12, .05, 1.2], 'at': at, 'facing': 'east', 'color': color, 'model': 'models/light-strip.json',
               'light': {'color': color, 'reach': reach, 'strength': strength, 'up': -.08, 'spread': 170, 'aim': [at[0], 0, at[2]], 'bounce': .6}}
lamp('picasso hallway light', [-29.9, 3.62, 5.2], '#fff1da', .9)
lamp('van gogh hallway light', [12.8, 3.62, 5.2], '#ffe0a8', .9)
lamp('monet hallway light', [-29.2, 3.62, mz], '#eef1f0', .85)

# ---- three white rooms, each with a plan of its own
def wall(a, b, height=7, base=0, door=None):
    """White up to 4.4 m and dark above, like the Dalí gallery."""
    for y, h, c in ((base, .12 - base, BASE), (.12, 4.28, WHITE), (4.4, height - 4.4, NIGHT)):
        w = {'from': [R(v) for v in a], 'to': [R(v) for v in b], 'height': R(h), 'color': c, **({'base': y} if y else {})}
        if door and y < 4: w['doorways'] = [{'along': door, 'width': 2.4, 'height': R(h) if y <= 0 else 3.58, **({'round': True} if y > 0 else {})}]
        W.append(w)
def around(points, height, door_at, door):
    for i, a in enumerate(points): wall(a, points[(i + 1) % len(points)], height, door=door if i == door_at else None)
old_walls = [W[i] for i in [*range(30, 42), *range(52, 61)]]
frames = {'gold': ('frame-gold', 1.76, 1.36, .1, 1.504, 1.104, .128), 'tall': ('portrait-frame', 1.66, 2.06, .1, 1.5, 1.9, .08), 'wide': ('frame-panorama', 2.18, .8, .07, 2, .62, .09)}
def picture(name, kind, at, facing, color, art=None):
    m, w, h, d, pw, ph, up = frames[kind]; x, y, z = at
    ex, ez = {'north': (0, 1), 'south': (0, -1), 'east': (1, 0), 'west': (-1, 0)}[facing]
    T[name + ' frame'] = {'label': 'Frame', 'shape': 'model', 'size': [w, h, d], 'at': [R(x + ex * .06), y, R(z + ez * .06)], 'facing': facing, 'color': '#5e2f1f', 'model': f'models/{m}.json'}
    T[name] = {'label': name.upper(), 'shape': 'box', 'size': [pw, ph, .02], 'at': [R(x + ex * .03), R(y + up), R(z + ez * .03)], 'facing': facing, 'color': color, **({'sides': {'front': art}} if art else {})}
def spot(name, at, aim, strength=.8, spread=50, reach=9):
    dx, dz = aim[0] - at[0], aim[2] - at[2]
    T[name] = {**copy.deepcopy(T['exhibit spot 1']), 'at': at, 'facing': R(math.degrees(math.atan2(-dx, -dz)) % 360), 'tip': R(90 + math.degrees(math.atan2(at[1] - aim[1], math.hypot(dx, dz)))),
               'light': {'aim': aim, 'spread': spread, 'reach': reach, 'strength': strength, 'bounce': .3, 'color': '#fff4e2'}}

# Van Gogh: eight sides
x0, x1, z0, z1, c = 11 + HALL, 24.06, 2.02, 8.38, 1.75
around([[x0, z0 + c], [x0, z1 - c], [x0 + c, z1], [x1 - c, z1], [x1, z1 - c], [x1, z0 + c], [x1 - c, z0], [x0 + c, z0]], 7, 0, (z1 - z0) / 2 - c)
F[4] .clear(); F[4].update(area=[x0, z0, x1, z1], **oak); C[1]['color'] = NIGHT
for i in (1, 2):
    t = T[f'projector {i}']; t.update(size=[.15, .34, .15], model='models/black-track-spot.json', label='Spotlight', color='#1c1b20', tip=180); t['light'].update(color='#fff4e2', strength=1.0)
picture('van gogh 1', 'gold', [19.2, 1.2, z1], 'south', '#d9a021', 'art/sunflower-wall-1.png'); picture('van gogh 2', 'gold', [19.2, 1.2, z0], 'north', '#d9a021', 'art/sunflower-wall-2.png')
spot('van gogh white 1', [18.4, 5.4, 5.2], [19.2, 1.7, 8.4], .9, 60); spot('van gogh white 2', [18.4, 5.4, 5.2], [19.2, 1.7, 2], .9, 60)
picture('van gogh 3', 'gold', [12.8, 1.2, 6.4], 'south', '#3f62a6'); picture('van gogh 4', 'gold', [12.8, 1.2, 4.0], 'north', '#5f86b8')
# Picasso: no two walls square to each other
x0, x1, z0, z1 = -28 - HALL, -41.06, 2.02, 8.38
around([[x0, z1], [x0, z0], [-37.0, z0], [x1, 3.7], [x1, 6.0], [-39.4, z1]], 8, 0, (z1 - z0) / 2)
F[3].clear(); F[3].update(area=[x1, z0, x0, z1], **oak); C[0]['color'] = NIGHT; C[0]['height'] = 7.4
for n in [n for n in T if n in ('picasso ceiling', 'glass dome') or n.startswith('cove light')]: T.pop(n)
for i, z in ((1, 2.74), (2, 7.66)): T[f'picasso track {i}'] = {**copy.deepcopy(T['ceiling track 1']), 'at': [-36.2, 6.37, z]}
for i, (x, z, f, w, h) in enumerate(((-39.35, 3.55, 62, 1.5, 3.4), (-39.3, 6.9, 112, 1.9, 4.1), (-32.4, 2.6, 28, 1.0, 2.7))):
    T[f'slanted panel {i+1}'] = {'label': 'White panel', 'shape': 'model', 'size': [w, h, .22], 'at': [x, z], 'facing': f, 'color': WHITE, 'model': 'models/white-block.json'}
spot('picasso white 1', [-34, 6.54, 5.2], [-41, 2.2, 5.2], .7, 90, 12); spot('picasso white 2', [-35.6, 6.54, 5.2], [-31.6, 1.2, 5.2], .75, 130, 10)
picture('picasso 1', 'gold', [-29.8, 1.2, 6.4], 'south', '#a55a3a'); picture('picasso 2', 'gold', [-29.8, 1.2, 4.0], 'north', '#4f8f9a')
# Monet: rounded corners, and the pond let into the floor
x0, x1, z0, z1, r = -27.42 - HALL, -44.48, 26.84, 36.38, 1.9
corner = lambda cx, cz, a: [[cx + r * math.cos(math.radians(a + k * 22.5)), cz + r * math.sin(math.radians(a + k * 22.5))] for k in range(5)]
pts = [[x0, z0 + .01], *reversed(corner(x0 - r, z1 - r, 0)), ]
pts = [[x0, z0], *corner(x0 - r, z1 - r, 0), *corner(x1 + r, z1 - r, 90), *corner(x1 + r, z0 + r, 180)]
around(pts, 5.6, 0, mz - z0)
for i in (6, 8, 9, 10): a = F[i]['area']; F[i].clear(); F[i].update(area=a, **oak)
a = room['water'][0]['area']
for p, q in (([a[0], a[1]], [a[2], a[1]]), ([a[0], a[3]], [a[2], a[3]]), ([a[0], a[1]], [a[0], a[3]]), ([a[2], a[1]], [a[2], a[3]])):
    W.append({'from': p, 'to': q, 'height': 1.5, 'base': -1.5, 'color': '#b9d6cf'})
    long = abs(q[0] - p[0]) + abs(q[1] - p[1])
    flat = p[1] == q[1]
    T[f'pond edge {p[0]} {p[1]} {q[1]}'] = {'label': 'Pond edge', 'shape': 'model', 'size': [R(long + .3), .1, .3] if flat else [.3, .1, R(long + .3)], 'at': [R((p[0] + q[0]) / 2), R((p[1] + q[1]) / 2)], 'color': '#e4e2dd', 'model': 'models/white-block.json'}
for n in list(T):
    if re.match(r'(bank \d|pond bush|ivy \d|reeds)', n): T.pop(n)
T.pop('blue doorway')
for n in ('garden light 1', 'garden light 2', 'pond light 1', 'pond light 2', 'pale light'):
    if n in T: T[n]['light']['color'] = '#f4f1ea'
C[3]['color'] = NIGHT
picture('monet 1', 'tall', [-29.2, .75, mz + 1.2], 'south', '#7f9fb8'); picture('monet 2', 'tall', [-29.2, .75, mz - 1.2], 'north', '#8fae8a')
picture('monet 3', 'wide', [x1, 1.5, 30.4], 'east', '#7fa8a0'); picture('monet 4', 'wide', [x1, 1.5, 33.4], 'east', '#9a90b4')
spot('monet white 1', [-37.4, 5.12, 31], [-44.4, 2.2, 32], .8, 110, 13); spot('monet white 2', [-34, 5.12, 31], [-31, 1.8, 31], .6, 120, 9)
dead = {id(w) for w in old_walls}

# ---- the Dalí gallery, twice as wide, with its doors in the middle
F[5]['area'] = [-37, 13.6, -27, 26.4]; C[2]['area'] = [-37, 13.6, -27.0, 26.4]
for i in (49, 50, 51):
    W[i]['from'][1] = 13.6
    for d in W[i].get('doorways', []): d['along'] = 9.6
for i in (61, 62, 63, 64): W[i]['from'][1] = W[i]['to'][1] = 13.6
W[29].update({'from': [-27.415, 13.6], 'to': [-27.415, 26.4], 'doorways': [{'along': 6.4, 'width': 3.0, 'height': .12}]})
moved = set()
for n, t in T.items():
    if 'on' in t or not nums(t.get('at')) or 'gallery guard' in n: continue
    x, z = t['at'][0], t['at'][-1]
    if -37 < x < -27.4 and 20 <= z < 21.7: t['at'][-1] = R(z - 6.4); moved.add(n)
for n in ('elephant plinth', 'stilt elephant'): T[n]['at'][-1] = 20; T[n]['at'][0] = -32.4
shift = {6: -6.4, 9: -6.4, 10: -6.4}
for i, dz in shift.items(): t = T[f'exhibit spot {i}']; t['at'][2] = R(t['at'][2] + dz); t['light']['aim'][2] = R(t['light']['aim'][2] + dz)
for i in (7, 8): t = T[f'exhibit spot {i}']; t['at'][2] = R(t['at'][2] - 5.05); t['light']['aim'][2] = 20; t['light']['aim'][0] = -32.4
for i in (2, 4, 12, 13):
    t = T[f'exhibit spot {i}']; a = t['light'].get('aim')
    if nums(a) and a[2] < 20.5: t['at'][2] = R(t['at'][2] - 6.4); a[2] = R(a[2] - 6.4)
for i, z in ((1, 15.5), (2, 18.1), (3, 20)): T[f'ceiling track {i+2}'] = {**copy.deepcopy(T['ceiling track 1']), 'at': [-32, 5.2, z]}
for k, (x, z, ax, az) in enumerate([(-29.6, 20, -30, 14), (-34.4, 20, -35, 14)]):
    T[f'exhibit spot {20+k}'] = {**copy.deepcopy(T['exhibit spot 1']), 'at': [x, 5.37, z], 'light': {**T['exhibit spot 1']['light'], 'aim': [ax, 1.8, az]}}

# ---- the big room
for n in ('ornate door', 'left ornate door light', 'right ornate door light'): T.pop(n)
for k in ('picasso', 'van gogh', 'dali', 'monet'):
    for n in ('door', 'door handle', 'door frame', 'name board', 'name'): T.pop(f'{k} {n}')
T['bronze loop']['at'] = [-23.4, 11.4]; T['sculpture spot 6']['light']['aim'] = [-23.4, 1.6, 11.4]; T['sculpture spot 6']['at'][2] = 11.4; T['sculpture spot 6']['facing'] = 90
for n in (12, 13, 14): a = T[f'four-door guest {n}']['at']; a[0], a[1] = R(a[0] + 5.2), R(a[1] + 8.6)
T.pop('gallery bench 2'); T['gallery bench 1']['at'][1] = 13.0; T['gallery bench 3']['at'][1] = 25.2
T['long glass case']['at'] = [-26.2, 10.2]
T['case spot']['at'][2] = 11.2; T['case spot']['light']['aim'] = [-26.2, .8, 10.1]; T['case spot']['facing'] = 75
for k, (zs) in {'dali': (18.8, 20, 21.2), 'monet': (27.8, 28.4, 29.0)}.items():
    for i, z in enumerate(zs): T[f'{k} door spot {i+1}']['at'][2] = z
for i, z in enumerate((18.4, 20, 21.6)): T[f'dali door spot {i+1}']['light'].update(aim=[-27, 2.4, z], strength=.62, spread=46)
for i, z in enumerate((28.4, 28.4, 28.4)): T[f'monet door spot {i+1}']['light']['aim'] = [-27, 3.6 if i == 1 else 1.6, z]
for i in (1, 2, 3): T.pop(f'picasso door spot {i}')
for i, (z, a) in enumerate(((18.2, 18.7), (21.8, 21.3))):
    t = T[f'van gogh door spot {i+1}']; t['at'][2] = z; t['light'].update(aim=[-27, 4.6, a], strength=.5, spread=40)
t = T['van gogh door spot 3']; t['at'][2] = 11.8; t['light']['aim'] = [-27, 1.8, 11.6]; t['facing'] = 90
if 'ornate door spot' in T: T['ornate door spot']['light'].update(aim=[-28, 3.0, 5.2], spread=84, strength=1.9)
T['east front spot 2']['light'].update(aim=[11, 3.4, 5.2], strength=2.2, spread=96)
T['big chandelier']['at'] = [-19.2, 4.18, 20.2]

# three bays instead of four, so that no column stands where the doors go
v = show('models/gallery-vaults.json')
def bend(z):
    k = [(-13, -13), (-12.6, -12.6), (-6.6, -4.2), (6.2, 3.8), (12.6, 12.6), (13, 13)]
    for (a, p), (b, q) in zip(k, k[1:]):
        if a <= z <= b: return R(p + (z - a) / (b - a) * (q - p))
    return z
def middle(z): return R(-4.2 + (z + 6.6) / 6.4 * 8)
parts = []
for p in v['parts']:
    if 'vault' in p:
        z = p['at'][2]
        if z == 3: continue
        p['vault'][2], p['at'][2] = {-9.6: (8.4, -8.4), -3.4: (8, -.2), 9.4: (8.8, 8.2)}[z]
        parts.append(p); continue
    if 'tube' in p:
        zs = [q[2] for q in p['tube']]
        lo, hi = min(zs), max(zs)
        if abs(lo + .2) < .01 and abs(hi + .2) < .01 or (lo > -.21 and hi < 6.21 and hi - lo > .1): continue
        f = middle if (lo > -6.61 and hi < -.19 and hi - lo > .1) else bend
        for q in p['tube']: q[2] = f(q[2])
        parts.append(p); continue
    z = p['at'][2]
    if abs(z + .2) < .01 or z == 3: continue
    p['at'][2] = {-9.6: -8.4, -3.4: -.2, 9.4: 8.2, -6.6: -4.2, 6.2: 3.8}.get(z, z)
    parts.append(p)
v['parts'] = parts; v['about'] = "The gallery's vaults: three ribbed bays of off-white plaster on black-topped columns and brackets."
json.dump(v, open(L + 'models/gallery-vaults.json', 'w'), ensure_ascii=False)

# ---- new models
exec(open(os.path.join(HERE, 'models.py')).read())
size = {}
for name, make in MODELS.items():
    m, size[name] = make()
    json.dump(m, open(f'{L}models/{name}.json', 'w'), ensure_ascii=False)
def put(name, model, at, facing, color='#8d6a35', **more):
    T[name] = {'label': name.capitalize(), 'shape': 'model', 'size': size[model], 'at': at, 'facing': facing, 'color': color, 'model': f'models/{model}.json', **more}
put('dali door frame', 'grand-door-frame', [-26.98, 0, 20], 'east', covers=False)
for side, f, z, sw in (('left', 'east', 19.25, 88), ('right', 'west', 20.75, -88)):
    T[f'dali {side} door'] = {'label': 'Door', 'shape': 'panel', 'size': size['grand-door-leaf'], 'at': [-27.12, z], 'facing': f, 'swing': sw, 'color': '#70472b', 'model': 'models/grand-door-leaf.json'}
put('dali sign', 'sign-dali', [-26.9, 4.42, 20], 'east', '#191819')
put('dali sign light', 'sign-bar', [-26.84, 4.28, 20], 'east', '#fff0d2', light={'color': '#ffe9c4', 'reach': 3.2, 'strength': .9, 'aim': [-27, 6, 20], 'spread': 170, 'bounce': 0, 'up': .06})
put('monet hallway arch', 'hallway-arch', [-26.98, 0, mz], 'east', covers=False)
put('monet sign', 'sign-monet', [-26.93, 4.0, mz], 'east', '#191819')
put('picasso hallway arch', 'hallway-arch', [-27.98, 0, 5.2], 'east', covers=False)
put('picasso sign', 'sign-picasso', [-27.93, 3.98, 5.2], 'east', '#191819')
put('van gogh hallway arch', 'hallway-arch', [10.98, 0, 5.2], 'west', covers=False)
put('van gogh sign', 'sign-van-gogh', [10.93, 4.0, 5.2], 'west', '#d2a659')
put('van gogh sign light', 'sign-bar', [10.9, 3.9, 5.2], 'west', '#fff0d2', light={'color': '#ffe9c4', 'reach': 3, 'strength': .9, 'aim': [11, 6, 5.2], 'spread': 170, 'bounce': 0, 'up': .06})
T.pop('hallway lantern 1')

T['gallery guard']['at'] = [-26.1, 20]

# ---- the story
B = scen['scenes']
KEYS = ('at', 'to', 'look', 'from', 'around', 'over', 'aim', 'area')
def walkthrough(o, m):
    if isinstance(o, list): [walkthrough(x, m) for x in o]; return
    if not isinstance(o, dict): return
    for k, val in o.items():
        if k in KEYS and nums(val) and 'on' not in o: o[k] = m.p(val)
        elif k == 'via': o[k] = [m.p(x) if nums(x) else x for x in val]
        else: walkthrough(val, m)
for n, m in (('bust', picasso), ('nose to nose', picasso), ('sunflower', gogh), ('bangs', gogh), ('lilies', monet), ('clingy', monet)): walkthrough(B[n]['beats'], m)
say = lambda who, line: {'speaker': who, 'line': line}
walk = lambda to, look, **k: {'move': 'walk', 'to': to, 'look': look, 'heels': True, **k}
both = lambda *b: {'together': list(b)}
row = lambda *b: {'inOrder': list(b)}

# the admirer, then Van Gogh
d = B['dismissed']; i = next(k for k, b in enumerate(d['beats']) if 'spared' in b)
d['beats'] = d['beats'][:i]
def strip(o):   # the heart goes where it hurts: in the exhibit
    if isinstance(o, list): return [strip(x) for x in o if not (isinstance(x, dict) and 'heart' in x)]
    if isinstance(o, dict): return {k: strip(x) if k in ('together', 'inOrder') else x for k, x in o.items()}
    return o
d['beats'] = strip(d['beats']) + [
    {'move': 'face', 'face': 'worried'},
    say('carter', 'Oh my God. I could, like, die.'),
    say('director', 'It was {capital.country}, Carter. Forget him. The art is on your left.'),
    {'move': 'look', 'at': [11, 2.0, 5.2]},
    {'pause': .4},
    say('carter', 'Ooh. That hallway has flowers.'),
    both(walk([8.6, 5.2], [16, 1.5, 5.2]), row({'pause': .5}, say('director', 'Your other left. Carter. Carter?'), say('carter', 'I just need, like, a minute.'))),
]
for k in ('result', 'explainFrom'): d.pop(k, None)
d['next'] = 'sunflower'
b = B['sunflower']['beats']; b[0] = walk('inside van gogh', 'machine face')
B['sunflower']['explainFrom'] = 'the admirer'
B['bangs']['beats'][-1] = walk([8.4, 5.2], [-10, 1.6, 5.2], via=['inside van gogh'])
B['bangs']['next'] = 'on to the doors'

# the banana, then Picasso
p = B['philistine']; i = next(k for k, b in enumerate(p['beats']) if 'spared' in b)
p['beats'] = p['beats'][:i] + [
    {'move': 'face', 'face': 'worried'},
    say('director', 'Walk away, Carter. Next room, on your right.'),
    {'move': 'look', 'at': [-30, 1.9, 5.2]},
    say('carter', 'Everyone’s, like, looking at me. What’s down there?'),
    both({'move': 'walk', 'to': [-23.2, 5.2], 'via': [[-19.6, 5.4]], 'look': [-30, 1.6, 5.2], 'heels': True},
         row({'pause': .4}, say('director', 'There’s a rope, Carter. A rope means no.')),
         row({'pause': 1.6}, {'move': 'slide', 'thing': 'velvet rope 2', 'to': [-23.95, .02, 4.75], 'seconds': .5})),
    say('carter', 'It’s, like, a really small rope.'),
]
for k in ('result', 'explainFrom'): p.pop(k, None)
p['next'] = 'bust'
B['bust']['beats'][0] = walk('inside picasso', 'marble head'); B['bust']['explainFrom'] = 'the banana'
B['nose to nose']['beats'][-1] = walk([-22.6, 5.4], [-20, 1.6, 6], via=['inside picasso', [-28.5, 5.2]])
B['nose to nose']['next'] = 'through the arch'

# the couple, then Monet
c = B['she must be rich']; i = next(k for k, b in enumerate(c['beats']) if 'spared' in b)
c['beats'] = [x for x in c['beats'][:i] if 'heart' not in x] + [
    {'move': 'face', 'face': 'worried'},
    say('carter', 'I need, like, some air.'),
    say('director', 'It’s seventy and a half. Stay with them, Carter. My informant’s about to call.'),
    {'move': 'look', 'at': [-27, 2.6, 28.4]},
    say('carter', 'Ooh, Monet. That’s, like, French for money.'),
    both(walk([-24.6, 28.4], [-32, 1.4, 28.4], via=[[-16.6, 20.6], [-19.0, 26.3]]), row({'pause': .6}, say('director', 'It is not. Turn around.'), {'pause': .8}, say('director', 'Carter, that is the opposite of around.'))),
]
c['next'] = 'lilies'
b = B['lilies']['beats']; b[0] = walk('inside monet', 'pale wisteria'); B['lilies']['explainFrom'] = 'the couple'
S['inside monet']['at'] = [-32.0, 29.0]
B['clingy']['beats'][-1] = walk('by the couple', [-14, 1.5, 17], via=['inside monet', [-28, 28.4], [-19.0, 26.3], [-16.6, 20.6]])
B['clingy']['next'] = 'the informant calls'

# no more four doors
for n in ('mushy', 'all four ways', 'doors', 'third door, Carter', 'the third door'): B.pop(n)
S.pop('on their wall')
u = B['informant'] if 'informant' in B else B['the informant calls']
def lines(o):
    if isinstance(o, list): [lines(x) for x in o]
    elif isinstance(o, dict):
        if str(o.get('line', '')).startswith('I couldn’t find parking'): o['line'] = 'I couldn’t find parking. It’s behind the Dalí. Big doors, you can’t miss them. Got to go.'
        for x in o.values(): lines(x)
lines(u['beats'])
for b in u['beats']:
    if 'until' in b: b['until'] = [x for x in b['until'] if x.get('desk') != 'deliver']
u['beats'] = [b for b in u['beats'] if b.get('waitFor') != 'invitation.closed']
u['beats'][-1] = {'move': 'look', 'at': [-27, 2.3, 20]}
scen['desk']['items'].pop('invitation')
B['the informant calls']['next'] = 'the grand doors'
g = B['salon']['beats']
old = g[:14]; B['salon']['beats'] = g[14:]
B['the grand doors'] = {'beats': [
    {'move': 'face', 'face': 'calm'},
    say('carter', 'This has to be it. It’s, like, the only door with a security detail.'),
    both(walk([-24.1, 20], "gallery guard's face"), row({'pause': .6}, say('director', 'It’s the only door, Carter.'))),
    *old[:9],
    both({'move': 'slide', 'thing': 'gallery guard', 'to': [-26.15, 22.1]}, row({'pause': .2}, {'move': 'look', 'at': [-26.3, 1.5, 21.4]})),
    {'move': 'pose', 'thing': 'gallery guard', 'pose': 'reach'},
    both({'sound': 'shared/sounds/door-open.mp3'}, {'move': 'open', 'thing': 'dali left door', 'seconds': 1.8}, {'move': 'open', 'thing': 'dali right door', 'seconds': 1.8},
         row({'pause': .2}, {'move': 'look', 'at': [-32.4, 2.2, 20]})),
    {'pause': .5},
    walk([-29.2, 21.2], [-34, 1.8, 21.8], via=[[-27, 20]]),
    {'move': 'pose', 'thing': 'gallery guard', 'pose': 'stand', 'seconds': 0},
    walk('in the salon', 'dealer and study', via=[[-31.5, 22.6], [-35.5, 23.2]]),
    {'move': 'slide', 'thing': 'gallery guard', 'to': [-36.2, 24.7], 'seconds': 0},
], 'next': 'salon'}
S.pop('in front of the guard', None)
room['walls'] = [w for w in W if id(w) not in dead]
json.dump(stage, open(L + 'stage.json', 'w'), indent=1, ensure_ascii=False)
json.dump(scen, open(L + 'scenario.json', 'w'), indent=1, ensure_ascii=False)
