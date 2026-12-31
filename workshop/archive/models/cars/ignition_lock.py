"""The lock below the big screen of Carter's car, and the key in it, as he sees them before he pulls the key out.

  python3 ignition_lock.py <game folder>

Both are measured from the middle of the lock where it meets the walnut: x to the driver's side, y up, z towards the
seats. The key is as large as the one in carter-right-key.png, which takes its place as soon as his fingers have it, and
it is turned to "on". The console begins just below the lock, so the fob lies on it.
"""
import json
import sys
from math import cos, pi, radians, sin

models = f'{sys.argv[1]}/scenarios/lot-13/models'
CHROME = {'color': '#b9bec8', 'shine': 0.85, 'mirror': 0.5}
ON = radians(62)  # how far the key is turned from lying flat


def circle(radius, z, around=12):
    return [[round(radius * cos(2 * pi * i / around), 4), round(radius * sin(2 * pi * i / around), 4), z] for i in range(around + 1)]


def save(name, about, parts, foot):
    """A model stands on y = 0, so everything goes up by as much as its lowest point is below that."""
    lifted = []
    for part in parts:
        part = dict(part)
        if 'skin' in part:  # seen from the side on which its rows go up and to the right
            part['skin'] = [[[x, round(y + foot, 4), z] for x, y, z in row[::-1]] for row in part['skin']]
        if 'tube' in part:
            part['tube'] = [[x, round(y + foot, 4), z, r] for x, y, z, r in part['tube']]
        lifted.append(part)
    points = [p[:3] for part in lifted for row in (part.get('skin') or [part['tube']]) for p in row]
    size = [round(2 * max(abs(p[0]) for p in points), 4), round(max(p[1] for p in points), 4), round(2 * max(abs(p[2]) for p in points), 4)]
    print(f'"{name}": "size": {size}, and its foot is {foot} below the middle of the lock')
    with open(f'{models}/{name}.json', 'w') as out:
        out.write('{\n "about": ' + json.dumps(about) + ',\n "size": ' + json.dumps(size) + ',\n "parts": [\n  ' + ',\n  '.join(json.dumps(part) for part in lifted) + '\n ]\n}\n')


save('ignition-lock', 'The lock for the car key: a chrome ring on the walnut, a dark barrel and its slot.', [
    {'name': 'chrome ring', 'skin': [circle(0.0175, 0), circle(0.0175, 0.006), circle(0.0125, 0.009)], **CHROME},
    {'name': 'barrel', 'skin': [circle(0.0125, 0.008), circle(0.0001, 0.008)], 'color': '#1c1c20', 'shine': 0.3},
    {'name': 'slot', 'skin': [[[-0.0085, -0.002, 0.0088], [0.0085, -0.002, 0.0088]], [[-0.0085, 0.002, 0.0088], [0.0085, 0.002, 0.0088]]], 'color': '#050506'},
], 0.0175)


def turned(x, y, z):
    return [round(x * cos(ON) - y * sin(ON), 4), round(x * sin(ON) + y * cos(ON), 4), z]


# The head: a plate with round corners, seen along the lock, so its thickness and width are across it.
OUTLINE = [(-0.012, 0.014), (-0.02, 0.022), (-0.021, 0.036), (-0.015, 0.048), (0.015, 0.048), (0.021, 0.036), (0.02, 0.022), (0.012, 0.014)]
THICK = 0.0045
head = []
for side, order in ((THICK, 1), (-THICK, -1)):
    middle = turned(0, side, 0.031)
    ring = [turned(x, side, z) for x, z in OUTLINE + OUTLINE[:1]][::order]
    head.append({'name': 'key head', 'skin': [ring, [middle] * len(ring)], 'color': '#55565c', 'shine': 0.4})
rim = OUTLINE + OUTLINE[:1]
head.append({'name': 'key head edge', 'skin': [[turned(x, -THICK, z) for x, z in rim], [turned(x, THICK, z) for x, z in rim]], 'color': '#2c2d32', 'shine': 0.4})
stub = {'name': 'key blade', 'skin': [[turned(x, y, 0.006) for x, y in ((-0.006, 0.0015), (0.006, 0.0015), (0.006, -0.0015), (-0.006, -0.0015), (-0.006, 0.0015))],
                                      [turned(x, y, 0.016) for x, y in ((-0.006, 0.0015), (0.006, 0.0015), (0.006, -0.0015), (-0.006, -0.0015), (-0.006, 0.0015))]],
        'color': '#b9b3a6', 'shine': 0.75}


def console(z):
    return -0.0055 - 0.47 * z  # how high the lid of the cup holders is, with its edge, below the lock


RING = 0.0135
ring = {'name': 'ring', 'tube': [[round(0.019 + RING * 1.25 * cos(t), 4), round(-0.017 - 0.011 * cos(t) + 0.003 * sin(t), 4), round(0.0425 + RING * 0.75 * sin(t), 4), 0.002]
                                 for t in (2 * pi * i / 10 for i in range(11))], 'round': 4, 'steps': 1, 'color': '#dbb060', 'shine': 0.7}
# The fob lies on the slope, from the ring towards him and to the left, on the edge of the lid.
way, across = (0.17, 0.985), (0.985, -0.17)  # along it and across it, as x and z
start = (0.036, 0.044)
SHAPE = [(-0.008, 0), (-0.019, 0.012), (-0.021, 0.066), (-0.014, 0.074), (0.014, 0.074), (0.021, 0.066), (0.019, 0.012), (0.008, 0)]


def lies(u, v, above):
    x, z = start[0] + across[0] * u + way[0] * v, start[1] + across[1] * u + way[1] * v
    return [round(x, 4), round(console(z) + above, 4), round(z, 4)]


edge = SHAPE + SHAPE[:1]
fob = [
    {'name': 'fob edge', 'skin': [[lies(u, v, 0) for u, v in edge], [lies(u, v, 0.009) for u, v in edge]], 'color': '#c9b184', 'shine': 0.2},
    {'name': 'fob', 'skin': [[lies(u, v, 0.009) for u, v in edge], [lies(0, 0.04, 0.01)] * len(edge)], 'color': '#fff8ea', 'shine': 0.35},
    {'name': 'moon', 'tube': [[*lies(0.009 * cos(t) + 0.001, 0.045 + 0.011 * sin(t), 0.0115), r] for t, r in ((0.9, 0.0012), (1.7, 0.0024), (2.5, 0.003), (3.4, 0.003), (4.2, 0.0024), (5.1, 0.0012))], 'round': 4, 'steps': 1, 'color': '#dfae4f', 'shine': 0.5},
]
parts = [stub, *head, ring, *fob]
low = min(p[1] for part in parts for row in (part.get('skin') or [part['tube']]) for p in row)
save('key-in-the-lock', "Carter's car key in the lock, turned to on, with its ring and the leather fob that lies on the console.", parts, round(-low, 4))
