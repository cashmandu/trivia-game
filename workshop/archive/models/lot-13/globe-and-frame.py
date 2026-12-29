# What the admirer and the couple of Lot 13 have standing about: a big globe on casters, and a picture frame that turns in a wheel.
#   python3 workshop/archive/models/lot-13/globe-and-frame.py scenarios/lot-13
import json, math, sys
SIDE = 1   # which way is back in these models: north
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

# Where land begins and ends, degrees of longitude for every 2.5 degrees of latitude: read from Natural Earth's coastlines, which are in the public domain.
COAST = '''
-89.8 -180:180; -87 -180:180; -84 -180:180; -81 -180:180; -80 -180:180; -77.5 -156:-56 -28:172; -75 -136:-108 -104:-56 -16:172; -72.5 -68:-56 -12:172; -70 -72:-56 32:72 76:160; -67.5 -64:-56 52:68 84:148; -65 -60:-56; -55
-71:-65; -52.5 -74:-70; -50 -76:-68; -47.5 -75:-66; -45 -75:-66 167:171; -42.5 -74:-64 145:148 171:174; -40 -74:-62; -37.5 -74:-57 140:150; -35 -72:-58 137:151; -32.5
-71:-52 18:29 116:126 134:152; -30 -71:-50 17:31 115:153; -27.5 -71:-49 15:33 114:153; -25 -71:-48 15:34 44:47 114:153; -22.5 -70:-42 14:36 43:48 114:151; -20 -70:-40
13:35 44:49 119:148; -17.5 -71:-39 12:38 44:49 122:146; -15 -76:-39 12:41 47:50 125:135 142:145; -12.5 -77:-38 13:41 131:137; -10 -78:-36 13:40 148:150; -7.5 -80:-35
13:39 107:113 138:147; -5 -81:-37 12:39 104:106 119:123 137:146; -2.5 -81:-43 10:41 101:106 110:117 119:122 133:140; 0 -80:-50 9:43 99:104 109:117; 2.5 -79:-51 10:46
98:104 111:118; 5 -77:-52 -9:-6 -3:-1 5:48 95:98 100:103 115:119; 7.5 -81:-59 -13:50 80:82 122:127; 10 -86:-83 -76:-62 -14:51 76:79 105:107; 12.5 -87:-83 -17:43 75:80
98:109; 15 -93:-83 -17:40 43:51 74:80 98:109; 17.5 -101:-88 -16:39 42:55 73:83 94:107 120:122; 20 -106:-97 -91:-87 -78:-75 -16:37 40:58 73:86 93:106; 22.5 -106:-98
-84:-78 -16:36 39:60 70:115; 25 -108:-98 -15:35 37:52 67:119; 27.5 -115:-97 -83:-80 -13:33 36:49 53:121; 30 -116:-89 -86:-81 -10:122; 32.5 -117:-80 -9:15 21:23 35:121; 35
-121:-76 -6:11 32:119 126:129 132:140; 37.5 -123:-76 -9:-1 13:15 27:122 126:129 138:141; 40 -124:-74 -9:0 15:24 27:128; 42.5 -124:-71 -9:3 9:14 18:28 42:131 140:144; 45
-124:-67 -65:-62 -1:30 34:137; 47.5 -124:-65 -56:-53 -3:139; 50 -128:-67 1:144; 52.5 -128:-82 -79:-56 -9:-7 -4:2 4:143; 55 -131:-82 -79:-58 -8:-1 8:12 21:136 156:162;
57.5 -158:-152 -134:-93 -77:-62 -6:-2 10:17 22:140 157:163; 60 -167:-148 -144:-95 -77:-70 5:19 29:155 161:167; 62.5 -165:-92 -50:-43 6:18 21:179; 65 -167:-84 -78:-67
-52:-40 -23:-14 11:21 25:35 40:180; 67.5 -164:-81 -73:-64 -54:-33 14:41 48:184; 70 -163:-143 -117:-101 -98:-92 -85:-68 -55:-23 20:30 67:160; 72.5 -125:-105 -102:-94
-90:-81 -55:-22 81:129 139:145; 75 -113:-106 -101:-80 -58:-20 87:113 138:144; 77.5 -88:-78 -69:-19; 80 -97:-71 -67:-18 16:27; 82.5 -86:-62 -47:-22
'''

def continents():
    """The land as strips from south to north, each with its west and its east coast, cut in two where a sea begins. Rows that lie on the way between their neighbours are left out."""
    rows = [(float(w[0]), [[int(n) for n in run.split(':')] for run in w[1:]]) for w in (row.split() for row in COAST.split(';'))]
    done, open_ = [], []   # a strip is a list of [latitude, west, east]
    for (lat, below), (up, above) in zip(rows, rows[1:]):
        pairs = [(i, k) for i, a in enumerate(below) for k, b in enumerate(above) if up - lat < 4 and min(a[1], b[1]) - max(a[0], b[0]) > 0]
        def share(run, others, me):   # the part of a run that belongs to one of several it touches
            others = sorted(others); j = others.index(me)
            return [run[0] if j == 0 else (others[j - 1][1] + me[0]) / 2, run[1] if j == len(others) - 1 else (me[1] + others[j + 1][0]) / 2]
        going = []
        for i, k in pairs:
            low = share(below[i], [above[q] for p, q in pairs if p == i], above[k]); high = share(above[k], [below[p] for p, q in pairs if q == k], below[i])
            old = next((s for s in open_ if s[-1] == [lat, *low]), None)
            if old: open_.remove(old)
            strip = old or [[lat, *low]]; strip.append([up, *high]); going.append(strip)
        done += open_; open_ = going
    done += open_
    def thin(s):
        if len(s) < 3: return s
        (a, w0, e0), (b, w1, e1) = s[0], s[-1]
        off = [max(abs(w - w0 - (w1 - w0) * (l - a) / (b - a)), abs(e - e0 - (e1 - e0) * (l - a) / (b - a))) * math.cos(math.radians(l)) for l, w, e in s]
        k = off.index(max(off))
        if off[k] < 1.6:
            if b - a <= 10: return [s[0], s[-1]]
            k = len(s) // 2
        return thin(s[:k + 1]) + thin(s[k:])[1:]
    return [thin(s) for s in done]

def stone(lon, lat):
    """Every continent in a stone of its own."""
    if lat < -60 or lat > 58 and -60 < lon < -10: return '#e9e5da'
    if lon < -30: return '#b8916a' if lat > 9 else '#a5745c'
    if lat < -10 and lon > 100: return '#a5745c'
    return '#cfbd94' if lat < 36 and lon < (52 if lat < 12 else 37) else '#9c9d78'

def globe():
    """The continents as skins on a ball, so that it shows which way it turns and where one is."""
    r = .415; R = r * 1.012; P = [{'ball': [2 * r] * 3, 'at': [0, r, 0], 'color': '#4f7593', 'round': 28, 'steps': 16, 'shine': .5, 'speckle': ['#4f7593', '#527896', '#4d7290'], 'grain': [.03, .03, .03]}]
    def at(lon, lat):
        lon, lat = math.radians(lon + 315), math.radians(lat)
        return [R * math.cos(lat) * math.cos(lon), r + R * math.sin(lat), R * math.cos(lat) * math.sin(lon)]
    for strip in continents():
        first, last = min(w for _, w, _ in strip), max(e for _, _, e in strip)
        between = range(math.floor(first / 10) * 10 + 10, math.ceil(last), 10)   # the same for every strip, so that they meet without a step
        lat, w, e = strip[len(strip) // 2]
        strip = [[strip[0][0] - .4, *strip[0][1:]], *strip[1:]]   # a little under the one south of it, or the sea shows through as specks
        P.append({'skin': rnd([[at(max(w, min(e, lon)), lat) for lon in (w, *between, e)] for lat, w, e in strip]), 'color': stone((w + e) / 2, lat), 'shine': .3})
    return 'A globe of polished marble, 83 cm across, the continents laid in it in other kinds of stone.', [2 * r, 2 * r, 2 * r], P

def pushed(parts, north):
    """The same parts further north, so that the middle of the model is the middle of its size."""
    for p in parts:
        if 'tube' in p: p['tube'] = rnd([[x, y, z + north, thick] for x, y, z, thick in p['tube']])
        else: p['at'] = rnd([p['at'][0], p['at'][1], p['at'][2] + north])
    return parts

W, H_, B, DEEP = 1.2, 2.1, .13, .85   # the frame inside its wheel, and how deep the box behind it is
def turning_frame():
    """A box to stand in, open at the front, with a gilt frame round the opening: whoever stands in it sees the frame round everything."""
    P = []; w, h = W / 2 - B, H_ / 2 - B; RED, DARK = '#7d1f28', '#5f161e'
    for s in (-1, 1):
        P.append(block([B, H_, .1], [s * (W - B) / 2, 1.3 - H_ / 2, 0], GILT, shine=.5, mirror=.15)); P.append(block([.03, H_ - .1, .13], [s * (W - B) / 2, 1.35 - H_ / 2, 0], '#d2a552', shine=.6, mirror=.2))
        P.append(block([W - 2 * B, B, .1], [0, 1.3 + s * (H_ - B) / 2 - B / 2, 0], GILT, shine=.5, mirror=.15)); P.append(block([W - .1, .03, .13], [0, 1.3 + s * (H_ - B) / 2 - .015, 0], '#d2a552', shine=.6, mirror=.2))
        P.append(block([.04, 2 * h + .06, DEEP - .06], [s * (w + .02), 1.27 - h, SIDE * (DEEP / 2 + .03)], RED, shine=.1)); P.append(block([2 * w, .04, DEEP - .06], [0, 1.3 + s * (h + .02) - .02, SIDE * (DEEP / 2 + .03)], DARK, shine=.1))
        P.append(block([.02, 2 * h, .125], [s * w, 1.3 - h, 0], '#ecc46c', shine=.6, mirror=.2))
        for y in (.8, 1.55): P.append(tube([[s * w, y, SIDE * .5, .05], [s * (w - .1), y, SIDE * .46, .05]], BRASS, 7, **METAL)); P.append(block([.05, .16, .16], [s * (w - .12), y - .08, SIDE * .46], '#2b2623', shine=.2))
        for t in (-1, 1): P.append(ball([.17, .17, .13], [s * (W - B) / 2, 1.3 + t * (H_ - B) / 2 - .085, 0], '#d2a552', shine=.6, mirror=.2, round=8, steps=5))
    P.append(block([2 * w + .08, 2 * h + .06, .04], [0, 1.27 - h, SIDE * DEEP], RED, shine=.1))
    for x in (-1, 0, 1):
        for y in range(4): P.append(ball([.035, .035, .02], [x * .28, .62 + y * .43, SIDE * (DEEP - .025)], BRASS, round=6, steps=3, **METAL))
    return f'A box of red velvet to stand in, 1.2 by 2.1 m and {DEEP * 100:.0f} cm deep, with a gilt picture frame round its opening and four padded clamps. It turns about its middle, 1.3 m up, inside its wheel.', [2.6, 2.6, .93], pushed(P, -.405 * SIDE)

def wheel():
    r = math.hypot(W, H_) / 2 + .03; P = [tube(upright(r, 1.3, .07, 36), BRASS, 7, **METAL), tube(upright(r + .045, 1.3, .03, 36, -SIDE * .035), '#7d5a28', 5)]
    P.append(block([1.5, .06, 1.0], [0, 0, SIDE * .3], '#2b2623', shine=.3))
    for s in (-1, 1): P.append(tube([[s * .62, .05, 0, .09], [s * .78, .32, 0, .08]], BRASS, 7, **METAL)); P.append(tube([[s * .62, .1, -.1, .1], [s * .62, .1, .1, .1]], BLACK, 9))
    return 'The brass wheel that a picture frame turns in, 2.5 m across, on a black base with a motor.', [2.7, 2.62, 1.0], pushed(P, -.3 * SIDE)

def switch():
    P = [block([.3, .04, .3], [0, 0, 0], '#2b2623', shine=.3), tube([[0, .03, 0, .05], [0, .98, 0, .05]], BRASS, 7, **METAL), block([.2, .05, .2], [0, .98, 0], BRASS, **METAL), tube([[0, 1.02, 0, .024], [0, 1.13, -.035, .024]], BRASS, 5, **METAL), ball(.05, [0, 1.11, -.037], '#a3161d', shine=.6)]
    return 'A brass switch on a post, with a red knob.', [.3, 1.17, .3], P

MODELS = {'floor-globe-stand': globe_stand, 'floor-globe': globe, 'turning-frame': turning_frame, 'turning-frame-wheel': wheel, 'turning-frame-switch': switch}
for name, make in MODELS.items():
    about, size, parts = make()
    json.dump({'about': about, 'size': size, 'parts': parts}, open(f'{sys.argv[1]}/models/{name}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(name, size)
