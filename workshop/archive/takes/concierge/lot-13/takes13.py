"""The shot at the museum door in Lot 13, picture by picture (12 a second). He stands beside the door all the time.
python3 takes13.py <scenario folder>"""
import json, os, sys
import takes as T
from takes import *
T.SPOT = SPOT = (1.35, -0.8)
SHOT = [('the shot', (0.1, -1.9)), ('the shot inside', (-0.1, 0.9))]   # where she stands, from the scenes
ASIDE = 12   # degrees she looks past him to her right, so that the breaking glass in the middle of the lens leaves the gun in sight
STAND, PALM, LOWER, BEHIND, HIP, RISE, AIM, UP, KICK = range(9)
# picture: where the fist is in it (pixels), how far in front of him the grip is, how far it is swung aside
FISTS = {HIP: ((27.9, 52.2), 0.05, -12), RISE: ((28.1, 44.8), 0.05, -5), AIM: ((28.4, 38.2), 0.05, 0), UP: ((29.6, 35.2), 0.05, 1), KICK: ((29.6, 31.4), 0.06, 3)}
PLAN = [('draw', [(PALM,), (LOWER,), (LOWER,), (BEHIND,), (BEHIND,), (BEHIND,), (BEHIND,), (BEHIND,), (HIP, 42), (HIP, 24), (RISE, 8), (AIM, -1)]),
        ('shoot', [(AIM, -1), (KICK, -40), (KICK, -36), (UP, -24), (UP, -16), (UP, -9), (AIM, -4), (AIM, -1), (AIM, -1), (AIM, -1), (AIM, -1), (AIM, -1)])]

def pistol(f, picture, tip):
    (px, py), z, swing = FISTS[picture]; swing -= ASIDE; hand = card(px, py, z); g = tipped(GRIP, tip); a = math.radians(swing)
    g = (g[0] * math.cos(a) + g[2] * math.sin(a), g[1], g[2] * math.cos(a) - g[0] * math.sin(a))
    return tuple(h - v for h, v in zip(hand, g)), tip, swing

def name_of(eye): return next(name for name, at in SHOT if at == eye)

def shot(eye):
    f = Frame(eye); f.yaw = math.degrees(math.atan2(SPOT[0] - eye[0], SPOT[1] - eye[1])) + ASIDE; pictures, marks = [], {}
    far, a = math.dist(eye, SPOT), math.radians(f.yaw); print(name_of(eye), 'she looks at', r3((eye[0] + far * math.sin(a), 1.45, eye[1] + far * math.cos(a))))
    for name, some in PLAN: marks[name] = [len(pictures), len(pictures) + len(some) - 1]; pictures += some
    fired = marks['shoot'][0]; guns = [pistol(f, *(p if len(p) > 1 else (HIP, 42))) for p in pictures]
    things = {
        'concierge': {'picture': [p[0] for p in pictures]},
        'pistol': {'at': [r3(f.world(b)) for b, *_ in guns], 'yaw': [round(f.yaw + s, 1) for *_, s in guns], 'tip': [t for _, t, _ in guns], 'shown': [int(len(p) > 1) for p in pictures]},
    }
    base, tip, swing = guns[fired]; m = tipped(MUZZLE, tip); a = math.radians(swing); m = (m[0] * math.cos(a) + m[2] * math.sin(a), m[1], m[2] * math.cos(a) - m[0] * math.sin(a)); at = tuple(b + v for b, v in zip(base, m))
    things['muzzle flash'] = {'at': [r3(f.world((at[0], at[1] - 0.2, at[2] - 0.04)))], 'yaw': [round(f.yaw, 1)], 'shown': [int(i == fired) for i in range(len(pictures))]}
    print('light of the flash at', r3(f.world((at[0], at[1], at[2] - 0.1))), 'yaw', round(f.yaw, 1))
    # the empty case: thrown out to his right, and it falls as things fall, with one small bounce
    p = [b + v for b, v in zip(guns[fired + 1][0], tipped(PORT, guns[fired + 1][1]))]; v = [-1.5, 1.9, 0.25]; path = []
    for i in range(12):
        path.append(list(p))
        for _ in range(10):
            v[1] -= 9.81 / 120; p = [a + b / 120 for a, b in zip(p, v)]
            if p[1] < 0.006 and v[1] < 0: p[1] = 0.006; v = [v[0] * .45, -v[1] * .3 if v[1] < -.6 else 0, v[2] * .45]
    things['empty case'] = {'from': fired + 1, 'at': [r3(f.world(q)) for q in path], 'yaw': [round(f.yaw, 1)], 'roll': [round(i * 137 % 360) for i in range(12)], 'shown': [1] * 12}
    return {'framesPerSecond': 12, 'count': len(pictures), 'marks': marks, 'things': things}

if __name__ == '__main__':
    for name, eye in SHOT: open(f"{sys.argv[1]}/takes/{name.replace(' ', '-')}.json", 'w').write(json.dumps(shot(eye), separators=(',', ':')) + '\n')
