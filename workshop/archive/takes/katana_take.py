"""The guard takes a katana out from behind his back and cuts off Carter's head in one swift swing: he steps forward while he
draws, and the drawing is the cut. This writes the take and the shine that the blade leaves in the air.

  python3 workshop/archive/takes/katana_take.py      (in the game's folder)

"draw" ends with his hand on the hilt, "cut" with the blade at Carter's neck, so whatever happens to the head begins when "cut" is
over. In "after" the blade goes on to his other side, he holds it there, lowers it and puts it away.
"""
import json
from math import cos, radians, sin

LOT = 'scenarios/lot-13'
START, CLOSE = [-18.925, 0, 4.35], [-18.05, 0, 4.12]  # where he stands before and after his step
FIST = (0.07, 1.33, -0.15)  # his raised fist from where he stands: the middle of the blade's model
REACH = 0.95  # metres from there to the point


def mix(a, b, t):
    return [round(x + (y - x) * t, 3) for x, y in zip(a, b)]


def way(u):
    """Which way the blade points, 0 at his hip and 1 at the end of the swing: degrees round, 90 straight at Carter, and up."""
    return 14 + 152 * u, -9 + 18 * min(1, u * 2) + 34 * max(0, u * 2 - 1) ** 1.3


picture, at, blades, shines, marks = [], [], [], [], {}


def add(show, step, blade=None, shine=None, times=1):
    for _ in range(times):
        picture.append(show)
        at.append(mix(START, CLOSE, step))
        blades.append(blade)
        shines.append(shine)


def part(name, first):
    marks[name] = [first, len(picture) - 1]


add(6, 0), add(7, 0, times=2), add(8, 0, times=2)  # out from behind his back
add(0, 0, times=8)  # his hand is on the hilt, and he stands quite still
part('draw', 0)
first = len(picture)
add(1, 0.3)  # half out, already on his way
add(5, 0.75, blade=0.12)
add(5, 1, blade=0.5, shine=0)
part('cut', first)
first = len(picture)
add(5, 1, blade=0.86, shine=1)
add(2, 1, shine=2)
add(2, 1, times=10)  # he holds it up there
add(5, 1, blade=0.45), add(4, 1, times=22)  # lowers it
add(1, 1, times=4), add(0, 1, times=6)  # and puts it away
part('after', first)

SHINES = [(0.0, 0.5), (0.3, 0.9), (0.72, 1.06)]  # from where to where in the swing each of them goes
empty = [0] * (len(SHINES) - 1)
take = {'framesPerSecond': 12, 'count': len(picture), 'marks': marks, 'things': {
    'guard': {'shown': [0]},
    'guard with a katana': {'at': at, 'picture': picture, 'shown': [1]},
    'katana': {
        'at': [[round(g + f, 3) for g, f in zip(spot, FIST)] for spot in at],
        'yaw': [155 if blade is None else round(way(blade)[0], 1) for blade in blades],
        'tip': [6 if blade is None else round(way(blade)[1], 1) for blade in blades],
        'shown': [int(blade is not None) for blade in blades]},
    'shine of the katana': {
        'shape': [[int(shine == i + 1) for i in range(len(empty))] for shine in shines],
        'shown': [int(shine is not None) for shine in shines]},
}}
with open(f'{LOT}/takes/off-with-his-head.json', 'w') as out:
    json.dump(take, out, separators=(',', ':'))

STEPS = 14


def sickle(begin, end, last):
    """What the blade went over in one picture: as wide as the blade is long where it is now, and only a thin line where it was first."""
    rows = []
    for i in range(STEPS + 1):
        t = i / STEPS
        round_, up = (radians(v) for v in way(begin + (end - begin) * t))
        inner = 0.3 + 0.62 * (1 - t) ** 0.6 if not last else REACH - 0.05 - 0.1 * t * (1 - t)
        middle = inner + (REACH - inner) * 0.18
        rows.append([[round(r * cos(up) * sin(round_), 4), round(r * sin(up), 4), round(r * cos(up) * cos(round_), 4)] for r in (inner, middle, REACH)])
    return rows


for number, (begin, end) in enumerate(SHINES):
    rows = sickle(begin, end, number == len(SHINES) - 1)
    # It is seen from above and from below. Its foot is a metre below his fist, so that nothing is under the floor of the model.
    lifted = [[[x, round(y + 1, 4), z] for x, y, z in row] for row in rows]
    parts = []
    for name, columns, color in (('edge of the shine', slice(0, 2), '#c3d8e8'), ('shine', slice(1, 3), '#ffffff')):
        strip = [row[columns] for row in lifted]
        parts += [{'name': name, 'skin': strip, 'color': color, 'glow': True}, {'name': name, 'skin': [row[::-1] for row in strip], 'color': color, 'glow': True}]
    model = {'about': f'The shine that a katana leaves in the air as it cuts, {number + 1} of {len(SHINES)}. The same corners in each, for "shapes". Its middle is the fist.', 'size': [2, 2, 2], 'parts': parts}
    with open(f'{LOT}/models/katana-shine-{number + 1}.json', 'w') as out:
        json.dump(model, out, separators=(',', ':'))
print(len(picture), marks, 'the shine is at', [round(CLOSE[0] + FIST[0], 3), round(FIST[1] - 1, 3), round(CLOSE[2] + FIST[2], 3)])
