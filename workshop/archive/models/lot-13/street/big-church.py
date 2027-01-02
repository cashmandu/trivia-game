"""The Sagrada Família at the end of the avenue, as Carter sees it from the car: lit from below, with cranes on it. python3 workshop/archive/models/lot-13/street/big-church.py

It stands 470 metres past the corner and never comes closer than that, so its light is painted on and it has few parts. Heights and widths are those of the real one, in metres.
Prints the line for stage.json. x goes to the right as Carter sees it, which is east to west, because he looks south; out comes towards him."""
import math
from stage_lines import save_model, short

STONE, DARK, HAZE = (232, 186, 118), (66, 44, 30), (42, 50, 96)
parts = []
text = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, round(v)))) for v in c)
mix = lambda a, b, t: tuple(x * (1 - t) + y * t for x, y in zip(a, b))
# The floodlights stand on the ground: bright at the foot, dimmer further up, and the air takes a little of it
lit = lambda y, side=0.0, base=STONE: mix(tuple(v * (1.0 - 0.5 * min(1, y / 175)) * (1 - 0.3 * abs(side) - 0.12 * max(0, side)) for v in base), HAZE, 0.12)


def quad(a, b, c, d, color):
    """Four corners seen from the front: bottom left, bottom right, top right, top left, each (x, y, out)."""
    parts.append({'skin': [[[p[0], p[1], -p[2]] for p in (a, b)], [[p[0], p[1], -p[2]] for p in (d, c)]], 'color': text(color)})


def tower(x, out, foot, top, wide, slots=True, steps=9, belly=0.55):
    """A tower like a spindle: nearly straight for a while, then drawn in to a point. Three faces can be seen from the front."""
    half = lambda y: wide / 2 * (1 - max(0, (y - foot) / (top - foot) - 0.25) / 0.75) ** belly if y < top else 0.0
    rows = [foot + (top - foot) * i / steps for i in range(steps + 1)]
    for y0, y1 in zip(rows, rows[1:]):
        a, b = max(half(y0), 0.35), max(half(y1), 0.35)
        for l, r, side in ((-1, -0.45, -0.8), (-0.45, 0.45, 0), (0.45, 1, 0.9)):
            deep = lambda k, w: out + w * (1 - abs(k) ** 2)
            quad((x + l * a, y0, deep(l, a)), (x + r * a, y0, deep(r, a)), (x + r * b, y1, deep(r, b)), (x + l * b, y1, deep(l, b)), lit((y0 + y1) / 2, side))
    if slots:  # the tall rows of openings for the sound of the bells
        y0, y1 = foot + (top - foot) * 0.14, foot + (top - foot) * 0.74
        for k in (-0.24, 0.24):
            a, b = half(y0), half(y1); w = 0.1
            quad((x + (k - w) * a, y0, out + a + 0.6), (x + (k + w) * a, y0, out + a + 0.6), (x + (k + w) * b, y1, out + b + 0.6), (x + (k - w) * b, y1, out + b + 0.6), mix(DARK, STONE, 0.12))


def knob(x, y, out, size, color): parts.append({'ball': [size, size * 1.5, size], 'at': [x, y - size * 0.75, -out], 'color': color, 'steps': 4, 'round': 6})
def bar(points, color, thick): parts.append({'tube': [[p[0], p[1], -p[2], thick] for p in points], 'color': color, 'round': 4, 'thin': True})


# --- the nave and the gables between the towers
quad((-34, -4, 4), (34, -4, 4), (34, 44, 4), (-34, 44, 4), lit(25))
for x in range(-28, 29, 8): quad((x - 1.6, 14, 4.6), (x + 1.6, 14, 4.6), (x + 1.6, 36, 4.6), (x - 1.6, 36, 4.6), (255, 196, 104) if x % 16 else (240, 150, 90))
for x, wide, top in ((-15, 15, 62), (0, 19, 76), (15, 15, 62)):
    quad((x - wide / 2, -4, 14), (x + wide / 2, -4, 14), (x + 0.6, top, 14), (x - 0.6, top, 14), lit(top * 0.4))
    quad((x - wide * 0.2, -4, 14.6), (x + wide * 0.2, -4, 14.6), (x + 0.4, top * 0.55, 14.6), (x - 0.4, top * 0.55, 14.6), DARK)
# --- the towers, from the back to the front: the tallest with its cross, Mary's with its star, the four around them, and the four of the front
tower(0, -28, 40, 155, 21)
quad((-1.5, 153, -18), (1.5, 153, -18), (1.5, 172.5, -18), (-1.5, 172.5, -18), (255, 250, 232)); quad((-6.5, 162, -17.8), (6.5, 162, -17.8), (6.5, 165.4, -17.8), (-6.5, 165.4, -17.8), (255, 250, 232))
for x in (-16.5, 16.5): tower(x, -16, 40, 130, 13); knob(x, 134, -16, 4.4, '#ffe9ae')
for x, top in ((-25.5, 100), (-9, 112), (9, 112), (25.5, 100)): tower(x, 6, -4, top, 11.5); knob(x, top + 5, 6, 4, '#f2c85a')
# --- the cranes: a mast, an arm that reaches over the church, its short end, the ropes that hold it, and red lamps against airplanes
for x, out, high, arm, way in ((-47, -6, 158, 58, 1), (45, -34, 186, 62, -1)):
    steel = '#8d8a72'
    bar([(x, -4, out), (x, high + 9, out)], steel, 1.7)
    bar([(x - way * 17, high, out), (x + way * arm, high, out)], steel, 1.5)
    bar([(x - way * 16, high, out), (x, high + 9, out), (x + way * arm * 0.72, high, out)], '#6f6e66', 0.5)
    quad((x - way * 17 - 2.5, high - 5, out + 1), (x - way * 17 + 2.5, high - 5, out + 1), (x - way * 17 + 2.5, high, out + 1), (x - way * 17 - 2.5, high, out + 1), (86, 84, 78))
    bar([(x + way * arm * 0.55, high, out), (x + way * arm * 0.55, high - 34, out)], '#55554f', 0.4)
    for a, b in ((x, high + 11), (x + way * arm, high + 2)): knob(a, b, out + 1, 3.2, '#ff4a36')

SIZE = [140, 200, 90]
save_model('big-church', 'The Sagrada Familia from far away, at night, with cranes on it.', SIZE, parts, 2)
print('"the big church": ' + short({'label': 'Big church', 'shape': 'model', 'model': 'models/big-church.json', 'size': SIZE, 'at': [56.3, -0.2, -470], 'facing': 'north', 'color': '#c2a472', 'covers': False, 'glow': True, 'beyond': True}))
