# The couple's table in Lot 13: the Titanic, carved out of ice, over a bed of ice and shrimp.
#   python3 workshop/archive/models/lot-13/ice-titanic.py scenarios/lot-13
import json, math, random, sys
def rnd(o): return [rnd(x) for x in o] if isinstance(o, (list, tuple)) else round(o, 4)
LONG, WIDE = 1.7, .23            # metres. The real one is nine times as long as wide; this one is a little fatter, so that its deck shows
DARK, HULL, LINE, WHITE, FUNNEL, SOOT = '#93c9dd', '#b9e1ed', '#ffffff', '#e6f6fb', '#c6e8f2', '#7db8cf'
ICE = {'shine': .9, 'mirror': .06}   # a mirror would show the dark room in it
def block(s, at, c, **k): return {'block': rnd(s), 'at': rnd(at), 'color': c, **k}
def tube(pts, c, r=6, **k): return {'tube': rnd(pts), 'round': r, 'steps': 1, 'color': c, **k}

def half(s):
    """How wide the ship is to one side, for 0 at the bow to 1 at the stern."""
    front = min(1, s / .3); back = min(1, (1 - s) / .2)
    return WIDE / 2 * math.sin(front * math.pi / 2) ** .8 * (.62 + .38 * math.sin(back * math.pi / 2))
def deck(s): return .2 + .05 * max(0, 1 - s / .28) ** 1.6 + .025 * max(0, (s - .8) / .2) ** 1.5   # higher at both ends
def along(s, y=1.): return (s - .5) * LONG + (.05 * (1 - y) if s < .02 else 0) - (.05 * (1 - y) if s > .98 else 0)

def ship():
    n = 18; stations = [i / n for i in range(n + 1)]; P = []
    LEVELS = [(0, .5), (.3, .86), (.62, .97), (.8, 1), (.88, 1), (1, 1.02)]   # share of the way up, share of the width
    row = lambda side, up, wide, ss: [[side * half(s) * wide, up * deck(s), along(s, up)] for s in ss]
    for side in (-1, 1):
        ss = stations if side > 0 else stations[::-1]   # from left to right as seen from outside
        for (a, b, c) in ((0, 2, DARK), (2, 3, HULL), (3, 4, LINE), (4, 5, WHITE)):
            P.append({'name': 'hull', 'skin': rnd([row(side, *LEVELS[i], ss) for i in range(a, b + 1)]), 'color': c, 'facets': True, **ICE})
    P.append({'name': 'deck', 'skin': rnd([[[x * half(s) * .98, deck(s) - .012, along(s)] for x in (-1, 1)] for s in stations]), 'color': HULL, **ICE})
    P.append({'name': 'stern', 'skin': rnd([[[-x * half(1) * w, u * deck(1), along(1, u)] for x in (-1, 1)] for u, w in LEVELS]), 'color': HULL, 'facets': True, **ICE})
    z = lambda s: (s - .5) * LONG
    # the white decks on top, each a little smaller than the one below, and the bridge in front
    for w, h, a, b, y in ((.17, .035, .27, .8, .185), (.15, .03, .29, .76, .22), (.13, .02, .3, .7, .25)):
        P.append(block([w, h, (b - a) * LONG], [0, y, z((a + b) / 2)], WHITE, facets=True, **ICE))
        P.append(block([w + .004, .006, (b - a) * LONG + .004], [0, y + h * .45, z((a + b) / 2)], DARK))
    P.append(block([.17, .03, .03], [0, .25, z(.3)], LINE, facets=True, **ICE)); P.append(block([.1, .025, .1], [0, .2, z(.88)], WHITE, facets=True, **ICE))
    for i in range(4):   # four funnels, leaning back
        s = .37 + .105 * i; lean = .035
        P.append(tube([[0, .26, z(s), .072], [0, .44, z(s) + lean * .75, .072]], FUNNEL, 9, **ICE)); P.append(tube([[0, .43, z(s) + lean * .7, .076], [0, .49, z(s) + lean, .076]], SOOT, 9, **ICE))
    for s, top in ((.13, .62), (.86, .56)): P.append(tube([[0, .2, z(s), .016], [0, top, z(s) + .05, .008]], LINE, 4, thin=True))
    for a, b in (((.13, .6), (.005, .25)), ((.13, .6), (.37, .49)), ((.86, .55), (.685, .49)), ((.86, .55), (.99, .22))):
        P.append(tube([[0, a[1], z(a[0]) + .05, .004], [0, b[1], z(b[0]) + (.035 if b[1] > .4 else 0), .004]], LINE, 3, thin=True))
    for s in (.4, .47, .54, .61, .68):   # lifeboats
        for x in (-1, 1): P.append({'name': 'boat', 'ball': [.022, .022, .075], 'at': rnd([x * .072, .285, z(s)]), 'color': LINE, 'round': 6, 'steps': 3, **ICE})
    return 'The Titanic carved out of ice, 1.7 m long, with its bow to the south.', [WIDE, .62, LONG], P

HIGH, R = .78, .66
def table():
    """A round table with a white cloth down to the floor."""
    cloth = {'folds': [14, .05]}
    P = [{'name': 'cloth', 'loft': rnd([[0, 2 * R + .16, 2 * R + .16], [.4, 2 * R + .07, 2 * R + .07], [HIGH - .03, 2 * R, 2 * R]]), 'round': 42, 'steps': 2, 'color': '#ded8ca', **cloth},
         {'name': 'top', 'loft': rnd([[HIGH - .03, 2 * R, 2 * R], [HIGH, 2 * R - .03, 2 * R - .03]]), 'round': 28, 'steps': 1, 'color': '#e4dfd2'}]
    return 'A round table for a buffet, 1.3 m across, with a white cloth down to the floor.', [1.5, HIGH, 1.5], P

def bed():
    """Crushed ice in a silver tray, shrimp hooked over its edge, lemons and a bowl of red sauce. The bow is to the south."""
    r = random.Random(1912); P = []; e = R - .06
    P.append({'name': 'tray', 'loft': rnd([[0, 2 * e, 2 * e], [.035, 2 * e + .05, 2 * e + .05]]), 'round': 28, 'steps': 1, 'color': '#9fa6ab', 'shine': .9, 'mirror': .5})
    P.append({'name': 'ice', 'loft': rnd([[.03, 2 * e, 2 * e], [.055, 2 * e - .1, 2 * e - .1], [.075, 2 * e - .5, 2 * e - .5]]), 'round': 20, 'steps': 1, 'facets': True, 'speckle': ['#cfe6ef', '#e9f7fb', '#a9cfdd', '#ffffff'], 'grain': .035, 'color': '#d6ebf2', 'shine': .8})
    for i in range(16):   # rough lumps, on which the ship lies
        a = r.uniform(0, math.tau); d = r.uniform(.05, .42)
        s = r.uniform(.06, .13); P.append({'name': 'lump', 'ball': rnd([s, s * .7, s]), 'at': rnd([d * math.sin(a) * .7, .07, d * math.cos(a)]), 'round': 5, 'steps': 3, 'facets': True, 'color': r.choice(['#cfe6ef', '#e9f7fb', '#a9cfdd']), 'shine': .8})
    for i in range(22):
        a = math.tau * (i + .5) / 22
        if abs((a + math.pi) % math.tau - math.pi) < .2: continue   # room for the sauce, at the stern
        c, s = math.cos(a), math.sin(a); q = e - .05
        curl = [(-.045, .075, .036), (-.01, .105, .034), (.035, .1, .03), (.06, .068, .025), (.052, .035, .018), (.03, .02, .012)]   # from its thick end inside to its tail over the edge
        P.append({'name': 'shrimp', 'tube': rnd([[(q + u) * s, y, (q + u) * c, th] for u, y, th in curl]), 'round': 6, 'steps': 1, 'color': '#f08a63' if i % 2 else '#f49a74', 'shine': .7})
        P.append({'name': 'tail', 'tube': rnd([[(q + .035) * s, .024, (q + .035) * c, .014], [(q + .01) * s, .008, (q + .01) * c, .03]]), 'round': 4, 'steps': 1, 'flat': .4, 'color': '#d2472c', 'shine': .5})
    P.append({'name': 'bowl', 'loft': rnd([[0, .07, .07], [.03, .13, .13], [.06, .16, .16]]), 'at': rnd([0, .05, e - .13]), 'round': 12, 'steps': 1, 'color': '#9fa6ab', 'shine': .9, 'mirror': .5})
    P.append({'name': 'sauce', 'ball': [.14, .03, .14], 'at': rnd([0, .105, e - .13]), 'round': 10, 'steps': 3, 'color': '#a81c14', 'shine': .8})
    for a, d in ((2.2, .36), (-2.3, .38), (1.2, .4), (-1.1, .37)): P.append({'name': 'lemon', 'loft': rnd([[0, .1, .1], [.025, .1, .1]]), 'at': rnd([d * math.sin(a), .1, d * math.cos(a)]), 'turn': [50, math.degrees(a), 0], 'round': 10, 'steps': 1, 'color': '#f2cf3a', 'shine': .4})
    return 'A silver tray of crushed ice with shrimp all round, four slices of lemon and a bowl of sauce.', [1.5, .2, 1.5], P

for name, make in {'ice-titanic': ship, 'buffet-table': table, 'shrimp-on-ice': bed}.items():
    about, size, parts = make()
    json.dump({'about': about, 'size': size, 'parts': parts}, open(f'{sys.argv[1]}/models/{name}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(name, size, len(parts))
