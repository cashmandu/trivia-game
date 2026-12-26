"""The shot over the reception counter in Lot 13, picture by picture (12 a second). He never leaves his place behind it, and
his left hand stays on the keys. python3 takes_reception.py <folder for the takes>. Change HE or SHOTS if somebody stands
elsewhere: it prints what the scene needs. The other take is what his hands do on the counter, between the keys and the mouse."""
import json, math, sys

HE = (1.95, 11.6)                      # where he stands
SHOTS = {                              # where she stands, from the scenes
    'the shot at the counter': (1.75, 10.05),
}
ASIDE = 12                             # degrees she looks past him to her right, so that the breaking glass in the middle of the lens leaves the pistol in sight
COUNTER = (-0.4, 4.4, 10.55, 11.3, 1.05)   # west, east, south, north, height
PX = 83.333                            # pixels of his picture in a metre
GRIP, MUZZLE, PORT = (0, 0.05, 0.085), (0, 0.154, -0.157), (-0.018, 0.16, 0.03)   # in the pistol's own metres: where a hand holds it, its mouth, where the case flies out

# The pictures of concierge-acts.png, and where the fist is in them: its pixels, how far behind the picture the grip is, how far the pistol is swung aside.
LOOKS, LOWER, BEHIND, HIP, RISE, AIM, UP, KICK = range(8)
FISTS = {HIP: ((27.9, 52.2), 0.05, -12), RISE: ((28.1, 44.8), 0.05, -5), AIM: ((28.4, 38.2), 0.05, 0), UP: ((29.6, 35.2), 0.05, 1), KICK: ((29.6, 31.4), 0.06, 3)}
# A picture, and how far the pistol points down in it (less than 0 is up). Without a number it is still behind his hip.
PLAN = {'draw': [(LOWER,), (BEHIND,), (BEHIND,), (HIP, 42), (RISE, 8), (AIM, -1)],
        'shoot': [(AIM, -1), (KICK, -40), (KICK, -36), (UP, -24), (UP, -16), (UP, -9), (AIM, -4), (AIM, -1), (AIM, -1), (AIM, -1), (AIM, -1), (AIM, -1)]}

# His forearms, the pictures of concierge-hands-at-work.png. None is the everyday picture, in which he types.
REST, SETS_OFF, NEARLY, MOUSE, MOVED, LEFT = range(6)
HANDS = {'type': [None], 'rest': [REST], 'to the mouse': [SETS_OFF, NEARLY, MOUSE], 'on the mouse': [MOUSE, MOVED, MOVED, MOVED, MOUSE, MOUSE]}
# Those lie on a longer panel than the everyday one, which ends over the mouse (looks.py prints it, keys.py the other).
KEYS, OVER_THE_MOUSE = ([1.892, 1.079, 11.154], -77.3), ([1.876, 1.085, 11.025], -80.7)
def hands(pictures):
    lies = [KEYS if p is None else OVER_THE_MOUSE for p in pictures]
    return {'picture': pictures, 'at': [at for at, _ in lies], 'tip': [tip for _, tip in lies]}

r3 = lambda v: [round(x, 3) for x in v]
plus = lambda a, b: tuple(x + y for x, y in zip(a, b))
def turned(p, tip, swing=0):
    """A place on the pistol, once that points down and aside by so many degrees."""
    a, b = math.radians(tip), math.radians(swing); x, y, z = p
    y, z = y * math.cos(a) + z * math.sin(a), z * math.cos(a) - y * math.sin(a)
    return x * math.cos(b) + z * math.sin(b), y, z * math.cos(b) - x * math.sin(b)

def pistol(picture, tip):
    """Where it is, in metres to the right of his feet, up, and away from her. Its grip is in his fist."""
    (px, py), z, swing = FISTS[picture]; swing -= ASIDE
    return plus(((px - 39) / PX, (150 - py) / PX, z), [-v for v in turned(GRIP, tip, swing)]), tip, swing

def marks_of(parts):
    ends = [0]; marks = {}
    for part, some in parts.items(): marks[part] = [ends[-1], ends[-1] + len(some) - 1]; ends.append(ends[-1] + len(some))
    return marks

def shot(name, eye):
    toward = math.degrees(math.atan2(HE[0] - eye[0], HE[1] - eye[1])); yaw = round(toward + ASIDE, 1); a = math.radians(yaw); far = math.dist(eye, HE)
    world = lambda p: (HE[0] + p[0] * math.cos(a) + p[2] * math.sin(a), p[1], HE[1] - p[0] * math.sin(a) + p[2] * math.cos(a))
    pictures = sum(PLAN.values(), []); fired = len(PLAN['draw']); shown = [int(len(p) > 1) for p in pictures]
    guns = [pistol(*(p if len(p) > 1 else (HIP, 42))) for p in pictures]
    base, tip, swing = guns[fired]; mouth = plus(base, turned(MUZZLE, tip, swing))
    # the empty case: thrown out to his right, and it falls as things fall, with one small bounce on the floor behind the counter
    p, v, path = list(plus(guns[fired + 1][0], turned(PORT, guns[fired + 1][1]))), [-1.1, 1.9, 0.1], []
    for _ in range(12):
        path.append(r3(world(p)))
        for _ in range(10):
            v[1] -= 9.81 / 120; p = [x + s / 120 for x, s in zip(p, v)]
            if p[1] < 0.006 and v[1] < 0: p[1] = 0.006; v = [v[0] * .45, -v[1] * .3 if v[1] < -.6 else 0, v[2] * .45]
    # nothing may be inside the counter: the pistol from its butt to its mouth, and the case
    west, east, south, north, top = COUNTER; inside = lambda q: west < q[0] < east and south < q[2] < north and q[1] < top
    tips = [world(plus(b, turned(q, t, s))) for (b, t, s), on in zip(guns, shown) if on for q in ((0, 0, 0.13), MUZZLE)]
    assert not any(map(inside, tips + path)), name
    print(f"{name}: she looks at {r3((eye[0] + far * math.sin(a), 1.45, eye[1] + far * math.cos(a)))}, the flash is at {r3(world(plus(mouth, (0, 0, -0.1))))}, "
          f"the pistol keeps {min(q[2] for q in tips) - north:.2f} m from the counter, the case lands at {path[-3]}, no further north than {max(q[2] for q in path)}")
    return {'framesPerSecond': 12, 'count': len(pictures), 'marks': marks_of(PLAN), 'things': {
        'concierge': {'picture': [p[0] for p in pictures]},
        "concierge's hands": hands([LEFT]),
        'pistol': {'at': [r3(world(b)) for b, *_ in guns], 'yaw': [round(yaw + s, 1) for *_, s in guns], 'tip': [t for _, t, _ in guns], 'shown': shown},
        'muzzle flash': {'at': [r3(world(plus(mouth, (0, -0.2, -0.04))))], 'yaw': [yaw], 'shown': [int(i == fired) for i in range(len(pictures))]},
        'empty case': {'from': fired, 'at': [path[0], *path], 'yaw': [yaw], 'roll': [0, *(i * 137 % 360 for i in range(12))], 'shown': [0] + [1] * 12}}}

def at_the_computer():
    pictures = sum(HANDS.values(), [])
    return {'framesPerSecond': 12, 'count': len(pictures), 'marks': marks_of(HANDS), 'things': {"concierge's hands": hands(pictures)}}

for name, take in [*((name, shot(name, eye)) for name, eye in SHOTS.items()), ('hands at the computer', at_the_computer())]:
    with open(f"{sys.argv[1]}/{name.replace(' ', '-')}.json", 'w') as file: file.write(json.dumps(take, separators=(',', ':')) + '\n')
