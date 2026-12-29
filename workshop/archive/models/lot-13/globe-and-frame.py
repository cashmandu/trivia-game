# What the admirer and the couple of Lot 13 have standing about: a big globe on casters, and a picture frame that turns in a wheel.
#   python3 workshop/archive/models/lot-13/globe-and-frame.py scenarios/lot-13
import json, math, sys
BRASS, GILT, WOOD, BLACK = '#b98a45', '#b8893f', '#5b3420', '#23242a'
def rnd(o): return [rnd(x) for x in o] if isinstance(o, (list, tuple)) else round(o, 4)
def block(s, at, c, **k): return {'block': rnd(s), 'at': rnd(at), 'color': c, **k}
def tube(pts, c, r=6, **k): return {'tube': rnd(pts), 'round': r, 'steps': 1, 'color': c, **k}
def ball(s, at, c, **k): return {'ball': rnd(s if isinstance(s, (list, tuple)) else [s] * 3), 'at': rnd(at), 'color': c, 'round': k.pop('round', 8), 'steps': k.pop('steps', 5), **k}
METAL = {'shine': .7, 'mirror': .3}
ring = lambda r, y, th, n=20, x=0, z=0, a=0, b=360: [[x + r * math.cos(math.radians(a + (b - a) * i / n)), y, z + r * math.sin(math.radians(a + (b - a) * i / n)), th] for i in range(n + 1)]
upright = lambda r, y, th, n=24, z=0: [[r * math.cos(math.tau * i / n), y + r * math.sin(math.tau * i / n), z, th] for i in range(n + 1)]

def globe_stand():
    P = []; H, r = .92, .43
    P.append(tube(ring(r + .035, H, .05, 28), BRASS, 6, flat=.6, **METAL)); P.append(tube(ring(r + .075, H - .01, .035, 28), WOOD, 5, shine=.4))
    P.append(tube([[(r + .012) * math.cos(math.tau * i / 28), H + (r + .012) * math.sin(math.tau * i / 28), 0, .04] for i in range(14, 29)], BRASS, 5, **METAL))
    for i in range(4):
        a = math.tau * (i + .5) / 4; c, s = math.cos(a), math.sin(a)
        P.append(tube([[(r + .07) * c, H - .02, (r + .07) * s, .05], [(r + .1) * c, H * .62, (r + .1) * s, .06], [(r - .02) * c, H * .32, (r - .02) * s, .045], [(r + .04) * c, .1, (r + .04) * s, .05]], WOOD, 7, shine=.4))
        P.append(tube([[(r + .04) * c, .06, (r + .04) * s - .018, .07], [(r + .04) * c, .06, (r + .04) * s + .018, .07]], BRASS, 9, **METAL))
        P.append(tube([[(r - .02) * c, H * .33, (r - .02) * s, .026], [0, H * .3, 0, .03]], WOOD, 5, shine=.4))
    P.append(ball(.09, [0, H * .3 - .045, 0], BRASS, **METAL)); P.append(tube([[0, H * .3, 0, .03], [0, H - r, 0, .03]], BRASS, 6, **METAL))
    return 'A stand for a big globe: four turned legs on brass casters, a brass ring round its middle and half a one under it. The globe is another model and lies in it, so that it can come out.', [1.06, .95, 1.06], P

LAND = {  # which boxes of 10 by 10 degrees are land, from west to east: the row's middle, then runs of boxes, the first one at 180 west
    75: '6-9 12-15 27-28', 65: '1-11 13-14 16 19-35', 55: '2 5-8 10-11 17-31 33-34', 45: '5-11 17-32', 35: '6-9 17-18 21-31', 25: '6-9 16-29', 15: '8-9 16-22 25 27-28 30',
    5: '10-12 17-22 28-29', -5: '10-14 19-21 28-32', -15: '10-14 19-22 30-32', -25: '11-13 19-21 29-33', -35: '11-12 20 29 32 35', -45: '10-11 34', -55: '11', -75: '0-35', -85: '0-35'}

def globe():
    """Land and sea as patches of two skins on one ball, so that it shows how it turns."""
    r = .415; R = r * 1.014; P = [{'ball': [2 * r] * 3, 'at': [0, r, 0], 'color': '#5f7f99', 'round': 24, 'steps': 14, 'shine': .5, 'speckle': ['#5f7f99', '#66869f', '#597892'], 'grain': [.2, .05, .2]}]
    def at(lon, lat):
        lon, lat = math.radians(lon + 290), math.radians(lat)
        return [R * math.cos(lat) * math.cos(lon), r + R * math.sin(lat), R * math.cos(lat) * math.sin(lon)]
    for lat, runs in LAND.items():
        for run in runs.split():
            i, last = (int(n) for n in (run.split('-') * 2)[:2])
            while i <= last:
                k = min(last + 1, i - i % 3 + 3); step = [10 * q - 180 for q in range(i, k + 1)]
                P.append({'skin': rnd([[at(q, lat - 5) for q in step], [at(q, lat + 5) for q in step]]), 'color': '#e6e2d6' if abs(lat) > 70 else ('#c9b27c', '#a8ab74', '#bd8f63')[(i // 3 + (lat + 90) // 20) % 3], 'shine': .3})
                i = k
    return 'A globe of polished marble, 83 cm across, the land laid in it in other kinds of stone.', [2 * r, 2 * r, 2 * r], P

W, H_, B = 1.34, 2.1, .13   # the frame inside its wheel
def turning_frame():
    P = []
    for s in (-1, 1):
        for x, w, h, y in ((s * (W - B) / 2, B, H_, -H_ / 2),): P.append(block([w, h, .1], [x, y + 1.3, 0], GILT, shine=.5, mirror=.15)); P.append(block([.03, h - .1, .13], [x, y + 1.35, 0], '#d2a552', shine=.6, mirror=.2))
        P.append(block([W - 2 * B, B, .1], [0, 1.3 + s * (H_ - B) / 2 - B / 2, 0], GILT, shine=.5, mirror=.15)); P.append(block([W - .1, .03, .13], [0, 1.3 + s * (H_ - B) / 2 - .015, 0], '#d2a552', shine=.6, mirror=.2))
        for y in (.72, 1.62): P.append(block([.16, .07, .09], [s * (W / 2 - B - .06), y, -.03], BRASS, **METAL)); P.append(block([.05, .13, .12], [s * (W / 2 - B - .13), y - .03, -.03], '#6d1b22', shine=.2))
        for t in (-1, 1): P.append(ball([.17, .17, .13], [s * (W - B) / 2, 1.3 + t * (H_ - B) / 2 - .085, 0], '#d2a552', shine=.6, mirror=.2, round=8, steps=5))
    return 'A gilt picture frame without a picture, 1.34 by 2.1 m, with four padded brass clamps. It turns about its middle, 1.3 m up, inside its wheel.', [2.6, 2.6, .2], P

def wheel():
    r = math.hypot(W, H_) / 2 + .03; P = [tube(upright(r, 1.3, .07, 36), BRASS, 7, **METAL), tube(upright(r + .045, 1.3, .03, 36, .035), '#7d5a28', 5)]
    P.append(block([1.5, .06, .7], [0, 0, 0], '#2b2623', shine=.3))
    for s in (-1, 1): P.append(tube([[s * .62, .05, 0, .09], [s * .78, .32, 0, .08]], BRASS, 7, **METAL)); P.append(tube([[s * .62, .1, -.1, .1], [s * .62, .1, .1, .1]], BLACK, 9))
    P += [block([.22, .24, .2], [0, .05, .16], '#2b2623', shine=.3)]
    return 'The brass wheel that a picture frame turns in, 2.5 m across, on a black base with a motor.', [2.7, 2.62, .72], P

def switch():
    P = [block([.3, .04, .3], [0, 0, 0], '#2b2623', shine=.3), tube([[0, .03, 0, .05], [0, .98, 0, .05]], BRASS, 7, **METAL), block([.2, .05, .2], [0, .98, 0], BRASS, **METAL), tube([[0, 1.02, 0, .024], [0, 1.13, -.035, .024]], BRASS, 5, **METAL), ball(.05, [0, 1.11, -.037], '#a3161d', shine=.6)]
    return 'A brass switch on a post, with a red knob.', [.3, 1.17, .3], P

MODELS = {'floor-globe-stand': globe_stand, 'floor-globe': globe, 'turning-frame': turning_frame, 'turning-frame-wheel': wheel, 'turning-frame-switch': switch}
for name, make in MODELS.items():
    about, size, parts = make()
    json.dump({'about': about, 'size': size, 'parts': parts}, open(f'{sys.argv[1]}/models/{name}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(name, size)
