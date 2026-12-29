"""The street in front of the museum in Lot 13: asphalt, curbs, sidewalks and markings, and the narrow street across from the elevator.

python3 workshop/archive/models/lot-13/street/asphalt.py, from any folder, as often as you like. It needs numpy and Pillow.
beyond.py makes the city that the street runs on into, avenue.py the avenue that Carter comes from, and stage_lines.py writes the files."""
import json, math
import numpy as np
from PIL import Image, ImageDraw
import avenue, beyond
from stage_lines import LOT, Room, save_art, save_model, short

DROP = 0.13                                # how much lower the road is than the sidewalk
NORTH, SOUTH, WALL = -4.45, -16.1, -19.5   # the two curbs, and the houses across
WIDE = round(NORTH - SOUTH, 2)
TAR, PAINT, YELLOW, GUTTER = '#474b54', '#e2e0d8', '#d8a62a', '#7c7d80'
SIDEWALK = {'color': '#7f8084', 'stones': {'size': [0.9, 0.6], 'joint': 0.012, 'colors': ['#7f8084', '#777a80', '#888889', '#83817f'], 'gap': '#3f4147', 'rough': 0.12, 'uneven': 0}}
DARKER = {'color': '#5d5f66', 'stones': {'size': [0.6, 0.6], 'joint': 0.012, 'colors': ['#5d5f66', '#8a8a8c', '#666870', '#94928f'], 'gap': '#35373d', 'rough': 0.1, 'uneven': 0, 'even': True}}
CURB = {'color': '#96979a', 'stones': {'size': [1, 0.5], 'joint': 0.016, 'colors': ['#96979a', '#8d8f94', '#a0a0a1'], 'gap': '#4a4842', 'rough': 0.14, 'uneven': 0, 'even': True}}
random = np.random.default_rng(22)
hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def blur(shape, wide):
    """Noise that joins up with itself on every side."""
    fy, fx = np.fft.fftfreq(shape[0]), np.fft.rfftfreq(shape[1]); o = np.fft.irfft2(np.fft.rfft2(random.standard_normal(shape)) * np.exp(-2 * (math.pi * wide) ** 2 * (fy[:, None] ** 2 + fx[None] ** 2)), shape); return o / o.std()


floors = []
def floor(x0, z0, x1, z1, up=0, **more): floors.append({'area': [round(v, 3) for v in (x0, z0, x1, z1)], **({'height': round(up, 3)} if up else {}), **more})


# --- the road, one piece that repeats every 10 m: dark where wheels run and where cars drip
ppm = 44; h, w = round(WIDE * ppm), 10 * ppm; v = (np.arange(h) + 0.5) / ppm; dark = np.zeros(h)
for lane in (4.0, 7.5):
    for wheel in (-0.78, 0.78): dark -= 0.13 * np.exp(-((v - lane - wheel) / 0.24) ** 2)
    dark -= 0.07 * np.exp(-((v - lane) / 0.3) ** 2)
for bay in (1.2, 10.5): dark -= 0.10 * np.exp(-((v - bay) / 0.45) ** 2)
for edge in (0, WIDE): dark -= 0.16 * np.exp(-((v - edge) / 0.55) ** 2)
road = hexa(TAR) * (1 + 0.065 * blur((h, w), 0.6) + 0.03 * blur((h, w), 3) + 0.035 * blur((h, w), 14) + dark[:, None])[..., None]
for y0, y1 in ((0, round(0.3 * ppm)), (h - round(0.3 * ppm), h)):
    road[y0:y1] = hexa(GUTTER) * (1 + 0.05 * blur((y1 - y0, w), 0.8) + 0.05 * blur((y1 - y0, w), 6))[..., None]; road[y0:y1, ::round(ppm * 0.4)] *= 0.62
road[0] *= 0.5
floor(-46, SOUTH, 46, NORTH, -DROP, color=TAR, art=save_art('street-road', road, 14), repeat=[10, WIDE])

# --- markings, each a small picture with holes that repeats, so that they stay sharp. Dashes come 4 m apart or more: at 12 pictures a
# second a car at 65 km/h goes 1.5 m between two of them, and dashes closer than twice that would seem to stand still or run backwards
def worn(wide, tall, marks, share, ppm=50):
    """White paint in the places in marks, each [x0, x1, y0, y1] in metres, with a little of it gone."""
    a = np.zeros((round(tall * ppm), round(wide * ppm)), bool)
    for x0, x1, y0, y1 in marks: a[round(y0 * ppm):round(y1 * ppm), round(x0 * ppm):round(x1 * ppm)] = True
    grit = blur(a.shape, 1) + 0.8 * blur(a.shape, 4); return hexa(PAINT) * (1 + 0.03 * blur(a.shape, 2))[..., None], a & (grit > np.quantile(grit, share))
UP = 0.006 - DROP
picture, solid = worn(5, 0.12, [[0.4, 2.4, 0, 0.12]], 0.03); centre = save_art('street-line', picture, 3, solid)
picture, solid = worn(4, 0.12, [[1, 3, 0, 0.12]], 0.03); dashes = save_art('street-dashes', picture, 3, solid)
CROSSING = (-12.3, -4.7)
for x0, x1 in ((-46, CROSSING[0]), (CROSSING[1], 46)):
    floor(x0, NORTH - 5.82, x1, NORTH - 5.70, UP, color=PAINT, art=centre, repeat=[5, 0.12])
    for v0 in (2.2, WIDE - 2.3): floor(x0, NORTH - v0 - 0.12, x1, NORTH - v0, UP, color=PAINT, art=dashes, repeat=[4, 0.12])
stripes = [[1.4, 5.4, 0.42 + k, 0.92 + k] for k in range(11)] + [[6.3, 6.7, 2.35, 5.66], [0.1, 0.5, 5.86, WIDE - 2.35]]  # and a line to stop at on each side
picture, solid = worn(7.6, WIDE, stripes, 0.04, 36); floor(CROSSING[0], SOUTH, CROSSING[1], NORTH, UP, color=PAINT, art=save_art('street-crossing', picture, 3, solid))

# --- iron: covers and drains in the road, lids in the sidewalk
def iron(name, wide, tall, draw):
    q = 4; w, h = round(wide * 90), round(tall * 90); image = Image.new('RGBA', (w * q, h * q)); draw(ImageDraw.Draw(image), w * q, h * q, q); a = np.asarray(image.resize((w, h), Image.BOX)).astype(float); full = a[..., 3:] / 255
    return save_art(name, a[..., :3] / np.maximum(full, 0.01), 10, full[..., 0] > 0.5)
def cover(d, w, h, q):
    d.ellipse((0, 0, w - 1, h - 1), '#2c2d31'); d.ellipse((3 * q, 3 * q, w - 3 * q, h - 3 * q), '#6a6660'); d.ellipse((5 * q, 5 * q, w - 5 * q, h - 5 * q), '#55534f')
    for i in range(9):
        for j in range(9):
            x, y = w * (0.14 + 0.09 * i), h * (0.14 + 0.09 * j)
            if (x - w / 2) ** 2 + (y - h / 2) ** 2 < (w * 0.38) ** 2: d.rectangle((x - 1.5 * q, y - 1.5 * q, x + 1.5 * q, y + 1.5 * q), '#7d7870' if (i + j) % 2 else '#403f3d')
def drain(d, w, h, q):
    d.rectangle((0, 0, w, h), '#2b2c30'); d.rectangle((2 * q, 2 * q, w - 2 * q, h - 2 * q), '#65625d')
    for i in range(11): d.rectangle((w * (0.07 + i * 0.081), h * 0.18, w * (0.07 + i * 0.081) + 3.2 * q, h * 0.82), '#17181b')
def lid(d, w, h, q):
    d.rectangle((0, 0, w, h), '#3a3a3c'); d.rectangle((2 * q, 2 * q, w - 2 * q, h - 2 * q), '#77736b')
    for i in range(1, 6): d.line((0, h * i / 6, w, h * i / 6), '#4f4d4a', q * 2); d.line((w * i / 6, 0, w * i / 6, h), '#4f4d4a', q * 2)
COVER, DRAIN, LID = iron('street-cover', 0.7, 0.7, cover), iron('street-drain', 0.8, 0.32, drain), iron('street-lid', 0.6, 0.6, lid)
lay = lambda art, x, z, w, h, up: floor(x, z, x + w, z + h, up, color='#55534f', art=art, shine=0.3)
for x, z in ((27.2, -9.1), (12.4, -10.9), (5.3, -9.3), (-3.4, -8.3), (-16.4, -11.6), (-29, -9)): lay(COVER, x, z, 0.7, 0.7, 0.008 - DROP)
for x in (33, 15.5, -1.6, -13.4, -27): lay(DRAIN, x, NORTH - 0.33, 0.8, 0.32, 0.008 - DROP)
for x in (24, 6.4, -5.2, -19): lay(DRAIN, x, SOUTH + 0.02, 0.8, 0.32, 0.008 - DROP)

# --- the sidewalks, with darker stone in front of the museum
for z0, z1 in ((NORTH + 0.25, 0), (WALL, SOUTH - 0.25)): floor(-46, z0, 46, z1, **SIDEWALK)
for z0, z1 in ((NORTH, NORTH + 0.25), (SOUTH - 0.25, SOUTH)): floor(-46, z0, 46, z1, **CURB)
floor(-9, -4, 9, -0.2, 0.002, **DARKER)
for x, z in ((13.5, -2.2), (-7.4, -3.2), (2.6, -3.6), (-1.5, -18), (18, -17.9)): lay(LID, x, z, 0.6, 0.6, 0.005)

# --- the faces of the curbs, in pieces, because one that reaches behind Carter is drawn without its stones; and a bollard
middle, faces = (NORTH + SOUTH) / 2, []
face = lambda a, b, z: faces.append({'skin': [[[a, 0, z - middle], [b, 0, z - middle]], [[a, DROP, z - middle], [b, DROP, z - middle]]], **CURB})
for x in range(-46, 46, 4): face(x, min(46, x + 4), NORTH); face(min(46, x + 4), x, SOUTH)
save_model('street-curbs', 'The faces of the curbs in front of the museum.', [92, DROP, 19.5], faces, 3)
rings = [[0, 0.16, 0.16], [0.08, 0.15, 0.15], [0.1, 0.1, 0.1], [0.78, 0.09, 0.09], [0.8, 0.13, 0.13], [0.84, 0.13, 0.13], [0.9, 0.1, 0.1], [0.95, 0.02, 0.02]]
save_model('street-bollard', 'An iron bollard beside a crosswalk.', [0.16, 0.95, 0.16], [{'loft': rings, 'round': 8, 'color': '#2f3338', 'shine': 0.5}])

# --- the narrow street across from the elevator: one way, the same asphalt, 14 m north of its own middle
parts, IN, OUT, T = [], 2.9, 7.1, 0.25
flat = lambda x0, x1, z0, z1, up, **more: parts.append({'skin': [[[x0, up, z0 - 14], [x1, up, z0 - 14]], [[x0, up, z1 - 14], [x1, up, z1 - 14]]], **more})
shade = lambda c, k: '#%02x%02x%02x' % tuple(int(min(255, one * k)) for one in hexa(c))
for x in range(-24, 24, 4):
    for z0, z1, up, how in ((1.4, IN - T, 0, SIDEWALK), (IN - T, IN, 0, CURB), (OUT, OUT + T, 0, CURB), (OUT + T, 9, 0, SIDEWALK), (9, 27, 0, SIDEWALK), (IN, IN + 0.3, -DROP, {'color': GUTTER}), (OUT - 0.3, OUT, -DROP, {'color': GUTTER}), (IN + 0.3, OUT - 0.3, -DROP, {'color': TAR, 'speckle': [shade(TAR, k) for k in (0.92, 1, 1.08, 0.97, 1.03)], 'grain': 0.035})): flat(x, x + 4, z0, z1, up, **how)
    parts.append({'skin': [[[x, -DROP, OUT - 14], [x + 4, -DROP, OUT - 14]], [[x, 0, OUT - 14], [x + 4, 0, OUT - 14]]], **CURB})
for off in (0.4, 0.62): flat(-24, 24, OUT - off - 0.08, OUT - off, 0.006 - DROP, color=YELLOW)
for k in range(3): flat(1.2, 4.2, IN + 0.45 + k, IN + 0.95 + k, 0.007 - DROP, color=PAINT)
save_model('elevator-street-ground', 'Outside the elevator: the asphalt and the sidewalks of the street below.', json.loads((LOT / 'models/elevator-street-ground.json').read_text())['size'], parts, 3)

# --- into stage.json
room = Room('lobby'); (city, ground), (more, further, mixes) = beyond.west(TAR, SIDEWALK['color']), avenue.build(TAR, SIDEWALK['color']); city, ground = {**city, **more}, ground + further
room.floors(floors + ground, lambda one: one['area'][3] <= 0.3 and one['area'][1] <= -4.45 or one.get('art', '').startswith(('art/street-', 'art/avenue-')) or abs(one['area'][0]) == 46 or one['color'] == DARKER['color'])
room.walls([], lambda one: abs(one['from'][0]) == 46 and one['from'][0] == one['to'][0])
room.swap('      "puddles": [{"at":[1.9,-7.15],"size":[1.5,1],"turn":25}],', None)
gone = [name for name in room.get() if name.startswith(('west lot', 'east lot', 'avenue ', 'corner ', 'city block', 'east lamp')) or name in ('house 14', 'house 15', 'east end of the street, near') or name.startswith('parked car') and room.get(name)['at'][0] > 46]
for name in gone: room.thing(name, None)
for name, one in mixes.items(): room.mix(name, one)
cars = room.all()['mixes']['parked cars']['kinds']; room.mix('traffic', {'kinds': [one for one in cars if 'gone' not in one and 'scooters' not in one['model']]})
start, end, middle = avenue.START, avenue.START + avenue.RING, round(avenue.MIDDLE, 3); room.endless({'from': [middle, start], 'to': [middle, end], 'every': avenue.EVERY})
after = 'street bridge'
for name, definition in {'street curbs': {'label': 'Curb', 'shape': 'model', 'size': [92, DROP, 19.5], 'at': [0, -DROP, round((NORTH + SOUTH) / 2, 3)], 'color': CURB['color'], 'model': 'models/street-curbs.json', 'covers': False}, **{f'bollard {i + 1}': {'label': 'Bollard', 'shape': 'model', 'size': [0.16, 0.95, 0.16], 'at': [x, 0, NORTH + 0.5], 'color': '#2f3338', 'model': 'models/street-bollard.json'} for i, x in enumerate((-6.3, -12.7))}, **city}.items(): room.thing(name, definition, after); after = name
for name in ('suv', 'small car'): x, *_, z = room.get(name)['at']; room.change(name, at=[x, -DROP, z])
for name in ('street lamp post', 'street lamp', 'street lamp post 3', 'street lamp 3'): x, y, _ = room.get(name)['at']; room.change(name, at=[x, y, -3.85])
for name, x in (('street lamp 11', -41), ('street lamp 12', 40)):  # they hung on the walls that closed the street; now they stand on the south sidewalk
    room.thing(name, {**room.get('street lamp'), 'at': [x, 4.4, -16.9]}); room.thing(f'street lamp post {name[-2:]}', {**room.get('street lamp post'), 'at': [x, 0, -16.9]}, name)
after = 'arriving guest 6'
for i, (who, x, z, facing) in enumerate((('man-3', -32, -2, 60), ('woman-12', -32.7, -2.9, 240), ('man-19', -39.4, -17.9, 300), ('woman-20', -40.2, -17.4, 110), ('woman-17', -43.6, -2.4, 270), ('man-30', 34, -17.8, 90), ('woman-24', 33.3, -17.3, 250))):  # a few people farther off, from pictures the game has
    w, h = Image.open(LOT / f'art/guest-{who}.png').size; art = lambda view: f'art/guest-{who}-{view}.png'
    room.thing(f'passer-by {i + 1}', {'label': 'Passer-by', 'size': [round(w / 83, 2), round(h / 83, 2)], 'at': [x, z], 'color': '#25503d', 'art': f'art/guest-{who}.png', 'facing': facing, 'views': {'quarter': art('quarter'), 'side': art('side'), 'quarterBack': art('quarter-back'), 'back': art('back')}, 'idle': True}, after); after = f'passer-by {i + 1}'
room.save(); print(len(floors) + len(ground), 'floors')
