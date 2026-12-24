"""Works out the rehearsed scenes at the museum door, picture by picture (12 a second): the shot, and stepping aside.
python3 takes.py <scenario folder>"""
import json, math, os, sys

SPOT = (0, -1.1)                       # where he stands
DOOR = (0.55, -3.35)                   # where she stands while he steps aside
SHOT = [                               # where she stands for the shot, and what she looks at: from the scenes
    ('the shot', (0.95, -2.6)),
    ('the shot inside', (0.95, 0.75)),
]
PX = 83.333
def card(px, py, z=0): return ((px - 39) / PX, (150 - py) / PX, z)   # a pixel of his picture, in metres from his feet

GRIP = (0, 0.05, 0.085)                # where a hand holds the pistol, in the pistol's own metres
MUZZLE = (0, 0.154, -0.157)
PORT = (-0.018, 0.16, 0.03)

def tipped(p, tip):
    a = math.radians(tip); x, y, z = p
    return (x, y * math.cos(a) + z * math.sin(a), z * math.cos(a) - y * math.sin(a))

class Frame:
    """His flat picture as she sees it: right, up and away from her, in metres, to a place in the room."""
    def __init__(self, eye): self.yaw = math.degrees(math.atan2(SPOT[0] - eye[0], SPOT[1] - eye[1]))
    def world(self, p, turn=0):
        a = math.radians(self.yaw + turn); x, y, z = p
        return [SPOT[0] + x * math.cos(a) + z * math.sin(a), y, SPOT[1] - x * math.sin(a) + z * math.cos(a)]

r3 = lambda v: [round(x, 3) for x in v]

# The pictures of concierge-shot.png
STAND, DOWN, LOWER, BEHIND, HIP, MID, AIM, KICK, BACK, SETTLED, PALM = range(11)
# picture: where the fist is in it (pixels), how far the pistol points down (degrees), how far it is swung aside, how far in front of him the grip is
HOLD = {
    HIP: ((32.5, 63.5), 48, -14, 0.03), MID: ((26, 48.5), 14, 0, 0.02),
    AIM: ((20.2, 34.8), -1, 0, 0.03), KICK: ((20.2, 24.7), -40, 5, 0.05), BACK: ((20.2, 29.3), -24, 3, 0.045), SETTLED: ((20.2, 32.7), -9, 1, 0.035),
}
def pistol(frame, picture):
    (px, py), tip, swing, z = HOLD[picture]
    hand = card(px, py, z); g = tipped(GRIP, tip)
    a = math.radians(swing)
    g = (g[0] * math.cos(a) + g[2] * math.sin(a), g[1], g[2] * math.cos(a) - g[0] * math.sin(a))
    base = tuple(h - v for h, v in zip(hand, g))
    return base, tip, swing

PLAN = [('draw', [PALM, LOWER, LOWER, BEHIND, BEHIND, BEHIND, BEHIND, BEHIND, HIP, HIP, MID, AIM]),
        ('shoot', [AIM, KICK, KICK, BACK, BACK, SETTLED, SETTLED, AIM, AIM, AIM, AIM, AIM]),
        ('put it away', [MID, MID, HIP, HIP, BEHIND, BEHIND, BEHIND, BEHIND, BEHIND, LOWER, STAND, None])]

def shot(eye):
    f = Frame(eye); pictures, marks = [], {}
    for name, some in PLAN:
        marks[name] = [len(pictures), len(pictures) + len(some) - 1]; pictures += some
    fired = marks['shoot'][0]
    guns = [pistol(f, p if p in HOLD else HIP) for p in pictures]
    things = {
        'concierge': {'picture': pictures},
        'pistol': {'at': [r3(f.world(b)) for b, *_ in guns], 'yaw': [round(f.yaw + s, 1) for *_, s in guns], 'tip': [t for _, t, _ in guns], 'shown': [int(p in HOLD) for p in pictures]},
    }
    # the flash in front of the muzzle: a burst for one picture, what is left of it for one more
    base, tip, swing = guns[fired]; m = tipped(MUZZLE, tip); at = tuple(b + v for b, v in zip(base, m))
    for name, k in (('muzzle flash', 0),):
        things[name] = {'at': [r3(f.world((at[0], at[1] - 0.2, at[2] - 0.04)))], 'yaw': [round(f.yaw, 1)], 'shown': [int(i == fired + k) for i in range(len(pictures))]}
    # the empty case: thrown out to his right, and it falls as things fall, with one small bounce
    p = [b + v for b, v in zip(guns[fired + 1][0], tipped(PORT, guns[fired + 1][1]))]; v = [-1.5, 1.9, 0.25]; path = []
    for i in range(12):
        path.append(list(p))
        for _ in range(10):
            v[1] -= 9.81 / 120; p = [a + b / 120 for a, b in zip(p, v)]
            if p[1] < 0.006 and v[1] < 0: p[1] = 0.006; v = [v[0] * .45, -v[1] * .3 if v[1] < -.6 else 0, v[2] * .45]
    things['empty case'] = {'from': fired + 1, 'at': [r3(f.world(q)) for q in path], 'yaw': [round(f.yaw, 1)], 'roll': [round(i * 137 % 360) for i in range(12)], }
    things['empty case']['shown'] = [1] * 12
    return {'framesPerSecond': 12, 'count': len(pictures), 'marks': marks, 'things': things}

# ---- stepping aside
WALK = len('0123456789A')              # the first of the pictures of him walking sideways, after those of the shot
TO, STEP, SPEED = (1.7, -0.75), 0.57, 2.4   # where to, metres a step, and the usual pace of moves/pace.js
FIST = (66 - 47) / PX                  # how far in front of him the fist is, seen from the side
HELD = ('guest list', 'hand on the guest list')

def aside(yaws):
    """yaws: which way she looks at each picture, from 0 on; it stays the last one after that."""
    far = math.dist(SPOT, TO); seconds = 0.6 + far / SPEED; count = math.ceil(seconds * 12)
    ramp = 0.6 / seconds
    def along(t):                      # sets off and stops gently, as moves/ease.js does
        top = 1 / (1 - ramp); t = min(1, max(0, t))
        if t < ramp: return top * t * t / (2 * ramp)
        if t > 1 - ramp: return 1 - top * (1 - t) ** 2 / (2 * ramp)
        return top * (t - ramp / 2)
    pictures, places, boards = [STAND], [[*SPOT]], []
    for i in range(1, count + 1):
        d = along(i / count) * far; k = d / far
        places.append([SPOT[0] + (TO[0] - SPOT[0]) * k, SPOT[1] + (TO[1] - SPOT[1]) * k])
        pictures.append(WALK + int(d / (2 * STEP) * 8 + .5) % 8)
    places += [[*TO]] * 6; pictures += [STAND, STAND, STAND, LOWER, LOWER, None]
    reading = [DOWN] * 14 + [STAND] * 2; places = [[*SPOT]] * len(reading) + places; pictures = reading + pictures; turns = [0] * len(places)
    walking = [p is not None and p >= WALK for p in pictures]
    bobs = [0, 1, 4, 3, 0, 1, 4, 3]
    for i, (x, z) in enumerate(places):
        yaw = yaws[min(max(0, i - len(reading)), len(yaws) - 1)]; a = math.radians(yaw)
        p = (FIST + 0.035, 1.1 + (bobs[(pictures[i] - WALK) % 8] / PX if walking[i] else 0), 0.02)
        boards.append([x + p[0] * math.cos(a) + p[2] * math.sin(a), p[1], z - p[0] * math.sin(a) + p[2] * math.cos(a)]); turns[i] = math.degrees(math.atan2(x - DOOR[0], z - DOOR[1])) + 116
    things = {
        'concierge': {'at': [r3((x, 0, z)) for x, z in places], 'picture': pictures},
        'guest list, carried': {'at': [r3(b) for b in boards], 'yaw': [round(t, 1) for t in turns], 'shown': [int(w) for w in walking]},
        **{name: {'shown': [int(not w) for w in walking]} for name in HELD},
    }
    n = len(reading)
    return {'framesPerSecond': 12, 'count': len(pictures), 'marks': {'reading': [0, n - 1], 'walking': [n, len(pictures) - 1]}, 'things': things}

if __name__ == '__main__':
    out = sys.argv[1] + '/takes'; os.makedirs(out, exist_ok=True)
    save = lambda name, take: open(f"{out}/{name.replace(' ', '-')}.json", 'w').write(json.dumps(take, separators=(',', ':')) + '\n')
    for name, eye in SHOT: save(name, shot(eye))
    seen = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'view.json')   # which way she looks while he steps aside (view.mjs)
    save('stepping aside', aside(json.load(open(seen)) if os.path.exists(seen) else [-13.7]))
