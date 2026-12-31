# The couple's table in Lot 13: the Titanic, carved out of ice, over a bed of ice and shrimp.
#   python3 workshop/archive/models/lot-13/ice-titanic.py scenarios/lot-13
import json, math, random, sys
def rnd(o): return [rnd(x) for x in o] if isinstance(o, (list, tuple)) else round(o, 4)
LONG, WIDE = 1.7, .23            # metres. The real one is nine times as long as wide; this one is a little fatter, so that its deck shows
DARK, LINE, WHITE, EDGE, FUNNEL, SOOT, BRIGHT = '#3c6d85', '#cfe4ea', '#94bccb', '#c9e0e7', '#74a7ba', '#437890', '#b4d1da'   # no paler: what glows dazzles
ICE = {'glow': True}   # ice carries the light through itself: with the light of the room alone, the side away from the lamps looks like steel
def block(s, at, c, **k): return {'block': rnd(s), 'at': rnd(at), 'color': c, **k}
def tube(pts, c, r=6, **k): return {'tube': rnd(pts), 'round': r, 'steps': 1, 'color': c, **k}

def half(s):
    """How wide the ship is to one side, for 0 at the bow to 1 at the stern."""
    front = min(1, s / .3); back = min(1, (1 - s) / .2)
    return WIDE / 2 * math.sin(front * math.pi / 2) ** .8 * (.62 + .38 * math.sin(back * math.pi / 2))
def deck(s): return .2 + .05 * max(0, 1 - s / .28) ** 1.6 + .025 * max(0, (s - .8) / .2) ** 1.5   # higher at both ends
def along(s, y=1.): return (s - .5) * LONG + (.05 * (1 - y) if s < .02 else 0) - (.05 * (1 - y) if s > .98 else 0)

def ice(level, facet):
    """Light at the waterline, where it stands on lit ice, and deeper blue further up."""
    low, high = [(0x92, 0xbd, 0xcb), (0x62, 0x98, 0xae), (0x48, 0x80, 0x98)][level], (0xc6, 0xde, 0xe6)
    return '#' + ''.join(f'{round(a + (b - a) * [0, .45, .2][int(facet)]):02x}' for a, b in zip(low, high))

def ship():
    n = 18; stations = [i / n for i in range(n + 1)]; P = []
    LEVELS = [(0, .5), (.3, .86), (.62, .97), (.8, 1), (.88, 1), (1, 1.02)]   # share of the way up, share of the width
    row = lambda side, up, wide, ss: [[side * half(s) * wide, up * deck(s), along(s, up)] for s in ss]
    for side in (-1, 1):
        ss = stations if side > 0 else stations[::-1]   # from left to right as seen from outside
        for i, c in ((3, LINE), (4, WHITE)): P.append({'name': 'hull', 'skin': rnd([row(side, *LEVELS[j], ss) for j in (i, i + 1)]), 'color': c, **ICE})
        for i in range(3):   # cut in facets, each of which carries a little more or less light
            for k in range(0, n, 2):
                P.append({'name': 'hull', 'skin': rnd([row(side, *LEVELS[j], ss[k:k + 3]) for j in (i, i + 1)]), 'color': ice(i, (k / 2 + i) % 3), **ICE})
    P.append({'name': 'deck', 'skin': rnd([[[x * half(s) * .98, deck(s) - .012, along(s)] for x in (-1, 1)] for s in stations]), 'color': BRIGHT, **ICE})
    P.append({'name': 'stern', 'skin': rnd([[[-x * half(1) * w, u * deck(1), along(1, u)] for x in (-1, 1)] for u, w in LEVELS]), 'color': BRIGHT, **ICE})
    z = lambda s: (s - .5) * LONG
    # the white decks on top, each a little smaller than the one below, and the bridge in front
    for w, h, a, b, y in ((.17, .035, .27, .8, .185), (.15, .03, .29, .76, .22), (.13, .02, .3, .7, .25)):
        P.append(block([w, h, (b - a) * LONG], [0, y, z((a + b) / 2)], WHITE, **ICE))
        P.append(block([w + .004, .006, (b - a) * LONG + .004], [0, y + h * .45, z((a + b) / 2)], DARK, **ICE)); P.append(block([w - .01, .006, (b - a) * LONG - .02], [0, y + h * .45 + .004, z((a + b) / 2)], EDGE, **ICE))
    P.append(block([.17, .03, .03], [0, .25, z(.3)], LINE, **ICE)); P.append(block([.1, .025, .1], [0, .2, z(.88)], WHITE, **ICE))
    for i in range(4):   # four funnels, leaning back
        s = .37 + .105 * i; lean = .035
        P.append(tube([[0, .26, z(s), .072], [0, .44, z(s) + lean * .75, .072]], FUNNEL, 9, **ICE)); P.append(tube([[-.016, .27, z(s) - .016, .05], [-.016, .43, z(s) + lean * .72 - .016, .05]], EDGE, 7, **ICE)); P.append(tube([[0, .43, z(s) + lean * .7, .076], [0, .49, z(s) + lean, .076]], SOOT, 9, **ICE))
    for s, top in ((.13, .62), (.86, .56)): P.append(tube([[0, .2, z(s), .016], [0, top, z(s) + .05, .008]], LINE, 4, thin=True, **ICE))
    for a, b in (((.13, .6), (.005, .25)), ((.13, .6), (.37, .49)), ((.86, .55), (.685, .49)), ((.86, .55), (.99, .22))):
        P.append(tube([[0, a[1], z(a[0]) + .05, .004], [0, b[1], z(b[0]) + (.035 if b[1] > .4 else 0), .004]], LINE, 3, thin=True, **ICE))
    for s in (.4, .47, .54, .61, .68):   # lifeboats
        for x in (-1, 1): P.append({'name': 'boat', 'ball': [.022, .022, .075], 'at': rnd([x * .072, .285, z(s)]), 'color': LINE, 'round': 6, 'steps': 3, **ICE})
    return 'The Titanic carved out of ice, 1.7 m long, with its bow to the south.', [WIDE, .62, LONG], P

HIGH, R = .78, .66
def table():
    """A round table with a white cloth down to the floor."""
    cloth = {'folds': [14, .05]}
    P = [{'name': 'cloth', 'loft': rnd([[0, 2 * R + .16, 2 * R + .16], [.4, 2 * R + .07, 2 * R + .07], [HIGH - .03, 2 * R, 2 * R]]), 'round': 42, 'steps': 2, 'color': '#f4efe3', **cloth},
         {'name': 'top', 'loft': rnd([[HIGH - .03, 2 * R, 2 * R], [HIGH, 2 * R - .03, 2 * R - .03]]), 'round': 28, 'steps': 1, 'color': '#f8f4ea'}]
    return 'A round table for a buffet, 1.3 m across, with a white cloth down to the floor.', [1.5, HIGH, 1.5], P

PICKED = 12   # the shrimp to the left of the bow, for someone who stands in front of it
SHELL, BAND, TAIL = ['#ffc3ad', '#ffb8a0'], '#ee6a45', '#d8432a'   # paler and pinker than skin, or it looks like one more finger in his hand
def curled(out, colour, near=False):
    """A shrimp from its thick end inside to its tail over the edge of the tray. out(u) is where it is, as x and z, `u` metres further out.
    Seven red bands for the one he holds up to his eyes and the three beside it, two for the others: seven for all of them made every picture of the room 9 ms slower."""
    curl = [(-.045, .072, .026), (-.036, .09, .036), (-.008, .108, .036), (.022, .108, .033), (.046, .092, .029), (.058, .066, .025), (.054, .04, .02), (.036, .022, .014)]
    spot = lambda u, y, th: [out(u)[0], y, out(u)[1], th]
    part = lambda name, points, c, **k: {'name': name, 'tube': rnd([spot(*q) for q in points]), 'round': 6, 'steps': 1, 'color': c, 'shine': .6, **k}
    between = lambda p, q, t, wider=0: tuple(m + (n - m) * t for m, n in zip(p, q))[:2] + (p[2] + (q[2] - p[2]) * t + wider,)
    P = []
    if near:
        for p, q in zip(curl, curl[1:]):   # each piece of its shell ends in a red band
            P += [part('shrimp', [p, between(p, q, .62)], colour), part('band', [between(p, q, .62, .002), between(p, q, 1, .002)], BAND)]
    else:
        few = [curl[1], between(curl[1], curl[2], .8), between(curl[2], curl[3], .5), between(curl[3], curl[4], .8), curl[5], curl[7]]
        P += [part('band' if i % 2 else 'shrimp', [p, q], BAND if i % 2 else colour) for i, (p, q) in enumerate(zip(few, few[1:]))]
    return P + [part('tail', [(.04, .024, .016), (.012, .006, .036)], TAIL, round=4, flat=.4)]
def one_shrimp():
    """The shrimp that is left out of the bed. Its middle is 55 cm from the middle of the tray, and its tail points to its front."""
    return 'One shrimp, curled up, its tail to the front.', [.07, .14, .14], curled(lambda u: (0, -u), SHELL[0], True)

def bed():
    """Crushed ice, lit from below, in a silver tray, shrimp hooked over its edge, lemons and a bowl of red sauce. The bow is to the south."""
    r = random.Random(1912); P = []; e = R - .06
    P.append({'name': 'tray', 'loft': rnd([[0, 2 * e, 2 * e], [.035, 2 * e + .05, 2 * e + .05]]), 'round': 28, 'steps': 1, 'color': '#9fa6ab', 'shine': .9, 'mirror': .5})
    P.append({'name': 'ice', 'loft': rnd([[.03, 2 * e, 2 * e], [.055, 2 * e - .1, 2 * e - .1], [.075, 2 * e - .5, 2 * e - .5]]), 'round': 20, 'steps': 1, 'facets': True, 'speckle': ['#6f9cab', '#86aebb', '#5b8b9c', '#9dc0cb'], 'grain': .035, 'color': '#6f9cab', **ICE})
    for i in range(16):   # rough lumps, on which the ship lies
        a = r.uniform(0, math.tau); d = r.uniform(.05, .42)
        s = r.uniform(.06, .13); P.append({'name': 'lump', 'ball': rnd([s, s * .7, s]), 'at': rnd([d * math.sin(a) * .7, .07, d * math.cos(a)]), 'round': 5, 'steps': 3, 'facets': True, 'color': r.choice(['#86aebb', '#9dc0cb', '#6896a6']), **ICE})
    for i in range(22):
        a = math.tau * (i + .5) / 22
        if abs((a + math.pi) % math.tau - math.pi) < .2: continue   # room for the sauce, at the stern
        if i == PICKED: continue        # this one is a thing of its own, one_shrimp(), because Carter takes it
        c, s = math.cos(a), math.sin(a)
        P += curled(lambda u: ((e - .05 + u) * s, (e - .05 + u) * c), SHELL[i % 2], abs(i - PICKED) < 2 or i == PICKED + 2)
    P.append({'name': 'bowl', 'loft': rnd([[0, .07, .07], [.03, .13, .13], [.06, .16, .16]]), 'at': rnd([0, .05, e - .13]), 'round': 12, 'steps': 1, 'color': '#9fa6ab', 'shine': .9, 'mirror': .5})
    P.append({'name': 'sauce', 'ball': [.14, .03, .14], 'at': rnd([0, .105, e - .13]), 'round': 10, 'steps': 3, 'color': '#a81c14', 'shine': .8})
    for a, d in ((2.2, .36), (-2.3, .38), (1.2, .4), (-1.1, .37)): P.append({'name': 'lemon', 'loft': rnd([[0, .1, .1], [.025, .1, .1]]), 'at': rnd([d * math.sin(a), .1, d * math.cos(a)]), 'turn': [50, math.degrees(a), 0], 'round': 10, 'steps': 1, 'color': '#ffe04a', 'shine': .4})
    return 'A silver tray of crushed ice with shrimp all round, four slices of lemon and a bowl of sauce.', [1.5, .2, 1.5], P

for name, make in {'ice-titanic': ship, 'buffet-table': table, 'shrimp-on-ice': bed, 'one-shrimp': one_shrimp}.items():
    about, size, parts = make()
    json.dump({'about': about, 'size': size, 'parts': parts}, open(f'{sys.argv[1]}/models/{name}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(name, size, len(parts))
