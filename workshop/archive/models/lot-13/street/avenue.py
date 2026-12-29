"""The avenue that Carter drives along for as long as the talk takes, and the corner where he turns right to the museum. asphalt.py calls it.

It runs north and south, just east of the old houses. "endless" in the room is its RING of SLOTS places, each LOT metres long, on both sides.
What stands there is dealt like cards out of the models made here, and dealt again whenever a place comes round, so no stretch of it comes twice.
Only what looks the same every EVERY metres stays where it is: the asphalt, the sidewalks, the curbs and the lamps.

Every model here looks south and stands with its front at 0: x runs along the avenue, and the sidewalk and the road are in front, at less than 0.
u is how many metres something is from the left end of its lot, and out how far it stands out from the front. The light of the lamps is painted on."""
import math
import numpy as np
from beyond import CURBS, DARK, DROP, LIT, SOUTH, WARM, NIGHT, City, front_of, hexa, mix, save_far, text, tidy_area
from stage_lines import save_art, save_model

LOT, SLOTS, EVERY, START, WEST = 12, 24, 24, 12, 46   # metres of a place, places on each side, metres of a block, where the first begins, and the fronts of the west side
RING, EAST, MIDDLE = LOT * SLOTS, WEST - SOUTH, WEST - (CURBS[1] + CURBS[-1]) / 2
POSTS = WEST - CURBS[1] - CURBS[-1]  # where a lamp post on the east side starts from: the sidewalk is narrower there than the one the model was made for
BRIGHT = 1.25                                          # a wall in full light is this much brighter than its own color
STONE = '#cbb287'                                      # what trims go with, for walls in the color of their card
FRONTS = ['#d9b070', '#c4795c', '#e6d4aa', '#b4a89a', '#cf9562', '#c59a82', '#aeb08a', '#d8c3b0', '#9fa7ae']
SIDE_STREETS = {'west': (2, 10), 'east': (10, 17)}     # the places where these begin, each two long; two face each other and make a crossing


class Lot(City):
    """One house, or what else there is beside the avenue."""
    def __init__(self, seed, wide=LOT):
        super().__init__(1, seed, 1e9, 1e9); self.wide = wide
        self.lamps = [(k * 12.0, 4.3, z, 0.85) for k in range(-3, 4) for z in (CURBS[1] + 0.7, CURBS[-1] - 0.7)]  # half as strong and twice as many, because a house may stand beside one or between two

    def x(self, u): return u - self.wide / 2
    def hazy(self, c, u): return c
    def tone(self, c, p, n): return text(hexa(c) * self.light(p, n))
    def quad(self, corners, n, color, lit=True, **more):
        if color != 'own': return super().quad(corners, n, color, lit, **more)
        middle = np.mean([np.array(p, float) for p in corners], axis=0)
        super().quad(corners, n, 'own', False, shade=text(255 * self.light(middle, n) / BRIGHT), **more)
    def pane(self, u0, u1, y0, y1, out, color, lit=False, **more): self.front(u0, u1, y0, y1, 1, out, color, lit, **more)
    def box(self, u0, u1, y0, y1, o0, o1, color, lit=True, top=None):
        """Its front, its two sides, and what can be seen of it from above or below."""
        self.pane(u0, u1, y0, y1, o1, color, lit); self.cheek(u0, y0, y1, 1, o0, o1, color, lit); self.cheek(u1, y0, y1, 1, o0, o1, color, lit, away=True)
        y, up = (y0, -1) if y0 > 1.4 else (y1, 1); a, b = front_of(1, o0), front_of(1, o1); self.quad([(self.x(u0), y, a), (self.x(u1), y, a), (self.x(u1), y, b), (self.x(u0), y, b)], (0, up, 0), top or color, lit and not top)
    def sheet(self, rows, n, color, lit=True):
        """Any shape between two lines of points, each [u, y, out]."""
        points = [[[self.x(u), y, front_of(1, out)] for u, y, out in row] for row in rows]; a, b, d = (np.array(p, float) for p in (points[0][0], points[0][-1], points[-1][len(points[0]) // 2]))
        if float(np.cross(b - a, d - a) @ np.array(n)) > 0: points = [row[::-1] for row in points]
        middle = np.mean([p for row in points for p in row], axis=0); part = {'skin': points}
        self.add({**part, 'color': 'own', 'shade': text(255 * self.light(middle, n) / BRIGHT)} if color == 'own' else {**part, 'color': self.tone(color, middle, n) if lit else color})
    def arch(self, u, wide, spring, out, color, lit=False, base=0, sides=6):
        """A doorway or a window with a round top."""
        half = wide / 2; angles = [math.pi * (1 - i / sides) for i in range(sides + 1)]
        self.sheet([[[u + half * math.cos(a), base, out] for a in angles], [[u + half * math.cos(a), spring + half * math.sin(a), out] for a in angles]], (0, 0, -1), color, lit)
    def disc(self, u, y, radius, out, color, lit=False, sides=8):
        ring = [[u + radius * math.cos(2 * math.pi * i / sides), y + radius * math.sin(2 * math.pi * i / sides), out] for i in range(sides + 1)]
        self.add({'skin': [[[self.x(a), b, front_of(1, c)] for a, b, c in row] for row in ([[u, y, out]] * (sides + 1), ring)][::-1], 'color': color if not lit else self.tone(color, (self.x(u), y, -out), (0, 0, -1))})

    # --- houses
    def sides(self, u0, u1, top, out, color, which='both', deep=9):
        for u, away, one in ((u0, False, 'left'), (u1, True, 'right')):
            if which not in ('both', one): continue
            for lo, hi in ((0, 6), (6, top)): self.cheek(u, lo, hi, 1, out - deep, out, color, away=away)
            for k in range(int((top - 11) // 3.2)):
                if self.r.random() < 0.6: o = self.r.choice([2.2, 5.4]); self.cheek(u + (0.05 if away else -0.05), 11 + 3.2 * k, 12.3 + 3.2 * k, 1, -o - 0.45, -o + 0.45, self.r.choice([*LIT[:2], DARK]), False, away)
    def home(self, u0, u1, storeys, color='own', balconies='each', ground='shops', bay=2.7, roof=False, small=False, which='both', lit=0.42, out=None):
        """A house of so many storeys. balconies: each, long, some, none or bays. ground: shops, shut, home or arches."""
        r, wide = self.r, u1 - u0; top = 4.1 + 3.25 * storeys + r.uniform(0, 0.6); out = out or r.choice([0.12, 0.2, 0.3]); like = STONE if color == 'own' else color; trim, iron = mix(like, '#f0e2c0', 0.4), mix(like, '#141312', 0.64)
        self.sides(u0, u1, top, out, color, which); self.ledge(u0, u1, top - 0.35, top, 1, out, out + 0.45, trim)
        if roof:  # slate, with a window or two in it
            a, b = front_of(1, out), front_of(1, out - 1.6); self.quad([(self.x(u0), top, a), (self.x(u1), top, a), (self.x(u1), top + 2.7, b), (self.x(u0), top + 2.7, b)], (0, 0.5, -0.85), '#4a5162')
            for i in range(round(wide / 4)): s = u0 + wide * (i + 0.5) / round(wide / 4); self.box(s - 0.7, s + 0.7, top, top + 1.75, out - 1.4, out - 0.25, '#5a6072'); self.pane(s - 0.48, s + 0.48, top + 0.25, top + 1.5, out - 0.22, r.choice([*LIT[:3], DARK]))
        pieces = max(1, round(wide / bay)); heights = [0, 1.4, 4.1, *[4.1 + 3.25 * k for k in range(1, storeys)], top]
        for i in range(max(1, round(wide / 3.2))):
            n = max(1, round(wide / 3.2))
            for lo, hi in zip(heights, heights[1:]): self.pane(u0 + wide * i / n, u0 + wide * (i + 1) / n, lo, hi, out, color, True)
        self.pane(u0, u1, 3.95, 4.15, out + 0.06, trim, True)
        half = 0.4 if small else 0.52
        for f in range(storeys):
            y = 4.45 + 3.25 * f + (0.35 if small else 0); long = balconies == 'long' or balconies == 'some' and r.random() < 0.4; h = 1.45 if small or f == storeys - 1 else 2.15
            for i in range(pieces):
                s = u0 + wide * (i + 0.5) / pieces; glass = r.choice(LIT) if r.random() < lit else DARK
                if balconies == 'bays' and i % 2 == 0 and f < storeys - 1: self.box(s - 1.0, s + 1.0, y - 0.3, y + 2.6, out, out + 0.85, color); self.pane(s - 0.75, s + 0.75, y + 0.2, y + 2.2, out + 0.88, glass); continue
                self.pane(s - half - 0.13, s + half + 0.13, y - 0.05, y + h + 0.12, out + 0.03, trim, True); self.pane(s - half, s + half, y, y + h, out + 0.05, glass)
                if balconies in ('each', 'some') and not long and f < storeys - 1: self.balcony(s - 0.95, s + 0.95, y, 1, out, 0.62, trim, iron)
            if long: self.balcony(u0 + 0.5, u1 - 0.5, y, 1, out, 0.7, trim, iron)
        self.below(u0, u1, out, ground); return top, out
    def below(self, u0, u1, out, ground):
        r, wide = self.r, u1 - u0; n = max(1, round(wide / 4.1))
        for i in range(n):
            s = u0 + wide * (i + 0.5) / n; kind = {'shops': r.choice(['shop', 'shop', 'shop', 'door']), 'shut': r.choice(['shut', 'shut', 'door']), 'home': 'door' if i == n // 2 else 'windows', 'arches': 'arch', 'none': None}[ground]
            if kind == 'shop':
                self.shop(s, 1, out, 0, True)
                if r.random() < 0.7: self.awning(s, 1, out, 5)
            elif kind == 'door': self.pane(s - 0.95, s + 0.95, 0, 3.1, out + 0.04, '#6d5b45', True); self.pane(s - 0.75, s + 0.75, 0, 2.4, out + 0.06, r.choice(['#5a3a24', '#2f4a3c', '#5e2626', '#28384e']), True); self.pane(s - 0.75, s + 0.75, 2.5, 3.0, out + 0.06, '#ffd68c')
            elif kind == 'shut': self.pane(s - 1.5, s + 1.5, 0, 2.8, out + 0.04, r.choice(['#7d7a74', '#5d6a72', '#77655a']), True, stones={'size': [3, 0.2], 'joint': 0.05, 'uneven': 0, 'even': True, 'rough': 0, 'colors': ['#4d4b47', '#56534e'], 'gap': '#35332f'}); self.pane(s - 1.6, s + 1.6, 2.8, 3.4, out + 0.08, r.choice(['#8a3b30', '#3c5a48', '#c9b88e', '#3a4c6b']), True)
            elif kind == 'windows': self.pane(s - 0.75, s + 0.75, 1.0, 3.0, out + 0.03, '#d8c9a4', True); self.pane(s - 0.6, s + 0.6, 1.12, 2.88, out + 0.05, r.choice([*LIT[:3], DARK]))
            elif kind == 'arch':
                warm = r.choice(['#e9b25c', '#f2c479', '#dca04c']); self.arch(s, 3.3, 2.1, out + 0.03, '#d8c9a4', True); self.arch(s, 2.9, 2.05, out + 0.05, mix(warm, '#6b4526', 0.35)); self.pane(s - 1.2, s + 1.2, 0.5, 1.9, out + 0.07, warm); self.pane(s - 0.05, s + 0.05, 0.4, 3.3, out + 0.08, '#2e2018')
    def tree_at(self, u, out, tall=2.2, wide=2.6):
        r, x, z = self.r, self.x(u), front_of(1, out); self.add({'loft': [[0, 0.24, 0.24], [tall + 0.4, 0.16, 0.16]], 'at': [x, 0, z], 'round': 5, 'steps': 1, 'color': self.tone('#5a4630', (x, 1.2, z), (0, 0, -1))})
        for y, k, green in ((tall + 0.95, 1.0, '#4d6b3a'), (tall + 1.75, 0.72, '#5d7c44')):
            leaves = [self.tone(mix(green, c, 0.35), (x, y, z), (0, 0.2, -1)) for c in ('#26391f', '#6b8549', '#435e33')]
            self.add({'ball': [wide * k, 1.9 * k, wide * k], 'at': [x + r.uniform(-0.2, 0.2), y, z + r.uniform(-0.2, 0.2)], 'round': 7, 'steps': 4, 'color': leaves[2], 'speckle': leaves, 'grain': 0.22})
    def trees(self, *at):  # beside the curb, but never where a lamp may stand
        for u in at: self.tree_at(u, 3.5, self.r.uniform(2.0, 2.5), self.r.uniform(2.3, 2.9))
    def neon(self, u, y0, y1, color, o0=0.4, o1=1.1):
        for away in (False, True): self.cheek(u + (0.04 if away else -0.04), y0, y1, 1, o0, o1, color, False, away)
    def round_thing(self, u, out, slices, color, sides=8, y=0, lit=True): x, z = self.x(u), front_of(1, out); self.add({'loft': slices, 'at': [x, y, z], 'round': sides, 'steps': 1, 'color': self.tone(color, (x, y + slices[-1][0] / 2, z), (0, 0, -1)) if lit else color})

    # --- what there is only a few of
    def cinema(self):
        wall, top = '#54414f', 15.5; self.sides(0, 12, top, 0.2, wall)
        for i in range(4): [self.pane(3 * i, 3 * i + 3, a, b, 0.2, wall, True) for a, b in ((0, 4.7), (4.7, 10), (10, top))]
        for u in (0.4, 3.6, 6.8, 11.2): self.pane(u, u + 0.45, 5.2, top - 0.6, 0.3, '#8a6f6a', True)
        self.ledge(0, 12, top - 0.5, top, 1, 0.2, 0.7, '#a98f80'); self.box(1.4, 10.6, 3.5, 4.9, 0.2, 2.5, '#fff1cf', False, '#ffd88a')
        for y, words in ((4.42, (1.5, 0.9, 1.9, 1.2)), (3.95, (0.8, 2.2, 1.0, 1.4))):  # the film, too far off to be read
            u = 6 - (sum(words) + 1.2) / 2
            for word in words: self.pane(u, u + word, y - 0.13, y + 0.17, 2.52, '#7c1f24' if y > 4.2 else '#2a2630'); u += word + 0.4
        for k in range(16): [self.pane(1.55 + 0.6 * k, 1.75 + 0.6 * k, y, y + 0.16, 2.54, '#ffc23d' if (k + (y > 4)) % 2 else '#ff7a4d') for y in (3.56, 4.68)]
        self.pane(2.6, 9.4, 0, 3.1, 0.24, '#ffd890'); [self.pane(u, u + 0.12, 0, 3.1, 0.27, '#4a2a22') for u in (2.6, 4.25, 5.9, 7.6, 9.3)]
        for u, c in ((0.5, '#c94f3f'), (1.5, '#3f7fb0'), (9.8, '#d9a441'), (10.9, '#5f9a6a')): self.pane(u - 0.06, u + 0.76, 0.84, 2.36, 0.24, '#f0dcae', True); self.pane(u, u + 0.7, 0.9, 2.3, 0.27, c)
        self.neon(5.95, 5.6, 14.2, '#e8323c', 0.3, 1.9); [self.neon(5.95, 6.0 + 1.35 * k, 6.9 + 1.35 * k, '#fff0c0', 0.75, 1.45) or self.neon(5.88, 6.0 + 1.35 * k, 6.9 + 1.35 * k, '#fff0c0', 0.75, 1.45) for k in range(6)]; self.neon(6.03, 6.0, 6.0, '#fff0c0')
    def church(self):
        stone, top = '#c2b391', 13; self.lamps.append((-1, 0.6, -2.4, 1.3)); self.sides(3.6, 12, top, 0.15, stone, 'right', 14); self.sides(0, 3.8, 22, 0.3, stone, 'both', 4)
        for a, b in ((0, 4), (4, 8), (8, top)): self.pane(3.6, 12, a, b, 0.15, stone, True)
        self.sheet([[[3.6, top, 0.15], [7.8, top, 0.15], [12, top, 0.15]], [[7.8, top + 5.2, 0.15]] * 3], (0, 0, -1), stone)
        for a, b in ((0, 4), (4, 9), (9, 15), (15, 22)): self.pane(0, 3.8, a, b, 0.3, stone, True); self.box(-0.0, 3.8, b - 0.3, b, 0.3, 0.45, '#d8caa6')
        self.arch(1.9, 1.3, 18.6, 0.34, '#ffe2a2', base=16); self.arch(1.9, 0.9, 11.6, 0.34, '#3a3226', base=9.8); self.disc(1.9, 14, 0.9, 0.36, '#fff3d0'); self.pane(1.86, 1.94, 13.95, 14.7, 0.38, '#2c2418'); self.pane(1.9, 2.45, 13.95, 14.05, 0.38, '#2c2418')
        self.round_thing(1.9, -1.7, [[0, 4.6, 4.6], [6.5, 0.2, 0.2]], '#55606e', 4, 22)
        for wide, c in ((3.8, '#d8caa6'), (3.2, '#a8997a'), (2.6, '#d8caa6')): self.arch(7.8, wide, 2.6, 0.15 + (4.4 - wide) / 8, c, True)
        self.arch(7.8, 2.1, 2.5, 0.48, '#6b4128', True); self.pane(7.77, 7.83, 0, 3.4, 0.5, '#3a2416')
        self.disc(7.8, 9.6, 1.75, 0.2, '#d8caa6', True, 12); self.disc(7.8, 9.6, 1.4, 0.23, '#e0a552', False, 12)
        for k in range(6): a = math.pi * k / 3; self.disc(7.8 + 0.85 * math.cos(a), 9.6 + 0.85 * math.sin(a), 0.36, 0.26, ['#c8433a', '#3f78c0', '#5aa06a'][k % 3], sides=6)
        self.disc(7.8, 9.6, 0.32, 0.27, '#ffe9b0', sides=6)
        for u in (4.4, 11.3): self.box(u - 0.4, u + 0.4, 0, 9.5, 0.15, 0.75, stone); self.arch(u + (0.95 if u < 6 else -0.95), 0.6, 6.4, 0.18, '#c9803f', base=4.6)
        for i in range(3): self.box(5.2 - 0.3 * i, 10.4 + 0.3 * i, 0.32 - 0.16 * i, 0.48 - 0.16 * i, 0.15, 1.0 + 0.4 * i, '#a99c80')
    def garden(self):
        """A gap between the houses: a hedge, trees, a path with a lamp, and the back of a house."""
        self.lamps += [(0, 2.8, 5, 1.2)]
        for i in range(3): self.quad([(self.x(4 * i), 0.02, -0.2), (self.x(4 * i + 4), 0.02, -0.2), (self.x(4 * i + 4), 0.02, 14), (self.x(4 * i), 0.02, 14)], (0, 1, 0), '#4b6338' if i != 1 else '#a08c68')
        for a, b in ((0, 4.6), (7.4, 12)): self.box(a, b, 0, 0.75, -0.35, 0, '#b8a684'); self.box(a + 0.1, b - 0.1, 0.75, 1.55, -0.3, -0.05, '#4d6b3a')
        for u in (4.8, 7.2): self.box(u - 0.28, u + 0.28, 0, 2.1, -0.45, 0.1, '#cbb893'); self.round_thing(u, -0.18, [[0, 0.1, 0.1], [0.28, 0.5, 0.5], [0.5, 0.1, 0.1]], '#ffeab8', 7, 2.1, False)
        self.round_thing(6, -5, [[0, 0.2, 0.2], [2.6, 0.12, 0.12]], '#17181d', 6); self.round_thing(6, -5, [[0, 0.3, 0.3], [0.3, 0.55, 0.55], [0.6, 0.2, 0.2]], '#fff0c4', 7, 2.6, False)
        for u, z, tall, wide in ((1.9, 2.6, 2.7, 4.0), (10.2, 3.4, 3.1, 4.3), (3.2, 8, 3.4, 4.6), (8.7, 9, 3.0, 4.2)): self.tree_at(u, -z, tall, wide)
        wall = self.tone('#a58c70', (0, 8, 13), (0, 0, -1)); self.pane(-1, 13, 0, 16, -14, wall, stones={'size': [2.8, 3.25], 'joint': 1.5, 'uneven': 0, 'even': True, 'rough': 0, 'colors': ['#ffcf7a', '#f3b558', DARK, DARK, DARK, DARK], 'gap': wall})
    def hotel(self):
        self.lamps += [(-4, 0.4, -1.6, 0.35), (4, 0.4, -1.6, 0.35)]; self.home(0, 12, 5, '#c9b283', 'long', 'none', roof=True, lit=0.6, out=0.2)
        for u in (1.7, 10.3): self.arch(u, 2.2, 2.0, 0.24, '#f7e7c0', True); self.arch(u, 1.9, 2.0, 0.27, '#ffcf80')
        self.pane(4.2, 7.8, 0, 3.3, 0.24, '#8a5a2c', True); self.pane(4.5, 7.5, 0, 3.1, 0.27, '#ffdc98'); [self.pane(u, u + 0.1, 0, 3.1, 0.3, '#6b4a22') for u in (5.2, 5.95, 6.7)]
        self.box(4.0, 8.0, 3.0, 3.55, 0.2, 3.5, '#8c1f2b', True, '#e8b96a'); self.pane(4.0, 8.0, 3.02, 3.12, 3.53, '#f3cf6e'); self.pane(4.9, 7.1, 3.2, 3.42, 3.53, '#ffeec2')
        for u in (4.1, 7.9): self.round_thing(u, 3.35, [[0, 0.09, 0.09], [3.0, 0.09, 0.09]], '#d9b35a', 6)
        for u in (3.5, 8.5): self.round_thing(u, 1.2, [[0, 0.45, 0.45], [0.5, 0.6, 0.6]], '#6d4a34', 7); self.add({'ball': [0.95, 0.95, 0.95], 'at': [self.x(u), 0.95, -1.2], 'round': 7, 'steps': 4, 'color': self.tone('#4d7040', (self.x(u), 1, -1.6), (0, 0, -1))})
        for u, c in ((2.4, '#b9322c'), (6, '#e8dcc0'), (9.6, '#2f5d8c')): self.quad([(self.x(u), 5.0, -0.5), (self.x(u), 7.0, -2.1), (self.x(u) + 0.9, 6.5, -2.1), (self.x(u) + 0.9, 4.5, -0.5)], (0, 0, -1), c); self.quad([(self.x(u) - 0.02, 5.0, -0.5), (self.x(u) - 0.02, 7.0, -2.1), (self.x(u) + 0.88, 6.5, -2.1), (self.x(u) + 0.88, 4.5, -0.5)], (0, 0, 1), c)
    def scaffold(self):
        self.home(0, 12, 4, balconies='none', ground='none', lit=0.1)
        for k in range(4): self.box(0, 12, 4.2 + 3.1 * k, 4.32 + 3.1 * k, 0.3, 1.5, '#9a7c52')
        for k, (a, b) in enumerate(((0, 4), (4, 8), (8, 12))):
            for f in range(4):
                if (k * 3 + f * 5) % 7: self.pane(a + 0.08, b - 0.08, 4.4 + 3.1 * f, 7.2 + 3.1 * f, 1.5, mix('#5d7f72', '#8fae9d', ((k + f) % 3) / 3), True)
        for u in (0.05, 4, 8, 11.95): self.box(u - 0.07, u + 0.07, 0, 16.8, 1.5, 1.62, '#a7a9ad')
        for i in range(8): self.pane(1.5 * i, 1.5 * i + 1.5, 0, 2.4, 1.45, '#c9b27c' if i % 2 else '#bba36d', True)
        for i in range(12): self.pane(i, i + 1, 2.05, 2.4, 1.48, '#c8392e' if i % 2 else '#eee6d4', True)
        for u in (0.6, 6, 11.4): self.round_thing(u, 1.62, [[0, 0.14, 0.14], [0.16, 0.3, 0.3], [0.32, 0.12, 0.12]], '#ffae2e', 6, 2.45, False)
    def fire_station(self):
        wall, top = '#b56a50', 11.5; self.sides(0, 12, top, 0.2, wall); self.ledge(0, 12, top - 0.45, top, 1, 0.2, 0.7, '#e0d2b4')
        for i in range(4): [self.pane(3 * i, 3 * i + 3, a, b, 0.2, wall, True) for a, b in ((0, 5), (5, 8), (8, top))]
        for u in (3.1, 8.9):
            self.arch(u, 4.9, 2.3, 0.24, '#e6d9bb', True); self.arch(u, 4.4, 2.2, 0.28, '#c02a22', True); [self.pane(u + k * 1.0 - 0.36, u + k * 1.0 + 0.36, 2.3, 3.1, 0.31, '#ffe09a') for k in (-1.4, -0.47, 0.47, 1.4)]; [self.pane(u + d - 0.03, u + d + 0.03, 0, 4.2, 0.32, '#7c1812') for d in (-1.1, 0, 1.1)]
        for i in range(5): s = 1.4 + 2.3 * i; self.pane(s - 0.7, s + 0.7, 5.9, 8.4, 0.24, '#e6d9bb', True); self.pane(s - 0.55, s + 0.55, 6.05, 8.25, 0.27, self.r.choice([*LIT[:3], DARK]))
        self.pane(3.4, 8.6, 9.3, 10.4, 0.26, '#7c1812', True); [self.pane(3.8 + 0.62 * k, 4.2 + 0.62 * k, 9.55, 10.15, 0.29, '#ffe9b8') for k in range(7)]; self.round_thing(6, 0.5, [[0, 0.3, 0.3], [0.3, 0.45, 0.45], [0.5, 0.15, 0.15]], '#5fb4ff', 7, 5.05, False)
    def bank(self):
        stone, top = '#c4b792', 12.5; self.lamps += [(-4, 0.5, -1.4, 0.3), (4, 0.5, -1.4, 0.3)]; self.sides(0, 12, top, 0.1, stone)
        for i in range(3): [self.pane(4 * i, 4 * i + 4, a, b, 0.1, mix(stone, '#9a8c6c', 0.35), True) for a, b in ((0, 5), (5, top))]
        for i in range(4): self.box(0.5 - 0.15 * i, 11.5 + 0.15 * i, 0.6 - 0.2 * i, 0.8 - 0.2 * i, 0.1, 1.9 + 0.35 * i, '#bdb18f')
        for u in (1.3, 4.4, 7.6, 10.7): self.round_thing(u, 1.3, [[0, 1.2, 1.2], [0.3, 1.0, 1.0], [6.6, 0.84, 0.84], [6.9, 1.2, 1.2]], '#eadfbd', 9, 0.8)
        self.box(0.3, 11.7, 7.7, 9.2, 0.1, 2.0, '#e2d6b3'); self.sheet([[[0.2, 9.2, 2.05], [6, 9.2, 2.05], [11.8, 9.2, 2.05]], [[6, 11.9, 2.05]] * 3], (0, 0, -1), '#d6cba8'); [self.pane(3.2 + 0.7 * k, 3.65 + 0.7 * k, 8.15, 8.75, 2.03, '#8a7440', True) for k in range(8)]
        self.pane(4.9, 7.1, 0.8, 5.2, 0.16, '#ffd48a'); self.pane(5.96, 6.04, 0.8, 5.2, 0.19, '#5a4020'); [self.pane(u - 0.7, u + 0.7, 2, 5.6, 0.16, '#f0b964') for u in (2.9, 9.1)]
    def office(self):
        top = 25; frame = '#2a3a4c'; self.sides(0, 12, top, 0.25, '#4a5a6c')
        self.pane(0, 12, 4.4, top, 0.25, frame, stones={'size': [1.5, 3.42], 'joint': 0.28, 'uneven': 0, 'even': True, 'rough': 0, 'colors': ['#a9cfe0', '#d8eef2', '#22344a', '#1b2a3d', '#22344a', '#30506a'], 'gap': frame})
        self.pane(0, 12, 0, 4.4, 0.25, '#d2ecef'); [self.pane(u, u + 0.14, 0, 4.4, 0.3, '#26323e') for u in (0, 2.95, 5.9, 8.9, 11.86)]; self.pane(0, 12, 3.9, 4.6, 0.36, '#3b4a58', True); self.pane(0.4, 11.6, 0.05, 1.1, 0.28, '#7fa3a8'); self.pane(6.5, 8.3, 0.3, 2.2, 0.31, '#e8c890')
        self.box(5.2, 9.8, 3.5, 3.75, 0.25, 2.3, '#c9d6da', True, '#f4fbff'); self.neon(11.4, 6, 11.5, '#37c6e8', 0.35, 1.0)
        for u in (1.6, 3.4): self.round_thing(u, 1.6, [[0, 0.6, 0.6], [0.6, 0.8, 0.8]], '#59626a', 4); self.add({'ball': [1.0, 0.9, 1.0], 'at': [self.x(u), 0.95, -1.6], 'round': 6, 'steps': 4, 'color': self.tone('#567a48', (self.x(u), 1, -2), (0, 0, -1))})
    def alley(self):
        """Two narrow houses with a passage between them, and somebody's washing across it."""
        self.lamps += [(0.8, 4, 7, 1.1), (-0.6, 3.6, 17, 0.8)]; self.home(0, 4.2, 4, bay=2.1, ground='shut', which='left', out=0.2); self.home(7.8, 12, 5, '#c79a72', 'long', bay=2.1, which='right', out=0.12)
        for u, away, c in ((4.2, True, '#a98a68'), (7.8, False, '#b38c6e')):
            for a, b in ((-0.15, 4), (4, 9), (9, 15), (15, 22)):
                for lo, hi in ((0, 5), (5, 11), (11, 18)): self.cheek(u, lo, hi, 1, -b, -a, c, away=away)
            for a, y in ((2.4, 5), (6, 8.2), (10, 5), (13, 8.2)): self.cheek(u + (0.04 if away else -0.04), y, y + 1.6, 1, -a - 0.45, -a + 0.45, self.r.choice([*LIT[:2], DARK]), False, away)
        self.quad([(self.x(4.2), 0.02, 0), (self.x(7.8), 0.02, 0), (self.x(7.8), 0.02, 22), (self.x(4.2), 0.02, 22)], (0, 1, 0), '#6d6a66'); self.pane(4.2, 7.8, 0, 13, -22, '#96795c', True); self.arch(6, 1.6, 2.2, -21.9, '#e9b25c')
        for z, y, cloth in ((3, 7.4, ('#e8dcc0', '#b9322c', '#e8dcc0', '#3f6d9a')), (8.5, 9.6, ('#d9a441', '#e8dcc0', '#6f9a7a'))):
            self.pane(4.2, 7.8, y + 0.02, y + 0.06, -z, '#c9bfa8', True); [self.pane(4.6 + 0.78 * k, 5.2 + 0.78 * k, y - self.r.uniform(0.6, 1.0), y, -z + 0.02, c, True) for k, c in enumerate(cloth)]
        self.round_thing(7.5, -6.8, [[0, 0.2, 0.2], [0.4, 0.4, 0.4], [0.55, 0.1, 0.1]], '#ffe6a8', 6, 3.8, False)
    def cafe(self):
        self.lamps += [(-3, 2.4, -2.4, 0.6), (3, 2.4, -2.4, 0.6)]; self.home(0, 12, 4, balconies='some', ground='none', out=0.12)
        self.pane(0.5, 11.5, 0, 3.3, 0.17, '#33443a', True)
        for i in range(4): s = 1.9 + 2.73 * i; self.pane(s - 1.15, s + 1.15, 0.7 if i != 2 else 0, 2.8, 0.2, '#ffd083'); self.pane(s - 0.04, s + 0.04, 0.7, 2.8, 0.23, '#33443a'); self.pane(s - 1.1, s + 1.1, 0.7, 1.35, 0.22, '#c98a48')
        a, b = front_of(1, 2.0), front_of(1, 0.12)
        for k in range(12): c = '#2f6a55' if k % 2 else '#e8dcc0'; p, q = 0.4 + 11.2 * k / 12, 0.4 + 11.2 * (k + 1) / 12; self.quad([(self.x(p), 2.75, a), (self.x(q), 2.75, a), (self.x(q), 3.45, b), (self.x(p), 3.45, b)], (0, 0.8, -1), c); self.pane(p, q, 2.5, 2.75, 2.0, c, True)
        for k in range(9): self.round_thing(0.6 + 1.35 * k, 3.1, [[0, 0.1, 0.1], [0.11, 0.2, 0.2], [0.22, 0.08, 0.08]], '#ffe39a', 5, 2.95 - 0.28 * math.sin(math.pi * ((k * 1.35) % 5.4) / 5.4), False)
        for u in (0.6, 6.0, 11.4): self.round_thing(u, 3.1, [[0, 0.07, 0.07], [3.1, 0.07, 0.07]], '#2a2c30', 5)
        for u, o in ((2.0, 2.4), (4.2, 1.5), (7.6, 2.4), (9.8, 1.6)):
            self.round_thing(u, o, [[0, 0.3, 0.3], [0.05, 0.08, 0.08], [0.68, 0.08, 0.08], [0.7, 0.75, 0.75], [0.75, 0.75, 0.75]], '#cdbf9f', 8)
            for d in (-0.62, 0.62): self.box(u + d - 0.2, u + d + 0.2, 0, 0.46, o - 0.2, o + 0.2, '#7a4a32'); self.box(u + d * 1.3 - 0.04, u + d * 1.3 + 0.04, 0.46, 0.9, o - 0.2, o + 0.2, '#7a4a32')
    def bar(self):
        self.home(0, 6.5, 3, '#6f5f73', 'none', 'none', small=True, which='left', out=0.3); self.home(6.5, 12, 5, which='right', out=0.12)
        self.pane(0.3, 6.2, 0, 3.4, 0.34, '#231c2c', True); self.pane(0.7, 2.4, 0.9, 2.8, 0.37, '#d0568a'); self.pane(4.4, 5.9, 0.9, 2.8, 0.37, '#d0568a'); self.pane(2.8, 4.0, 0, 2.5, 0.37, '#5a2f6a')
        for y, c in ((2.95, '#ff5fa2'), (3.3, '#57e0ff')): self.pane(0.5, 6.0, y, y + 0.1, 0.4, c)
        self.disc(3.4, 5.6, 1.0, 0.5, '#ff5fa2', sides=10); self.disc(3.4, 5.6, 0.84, 0.52, '#2a1f33', sides=10); self.sheet([[[2.95, 5.95, 0.54], [3.4, 5.95, 0.54], [3.85, 5.95, 0.54]], [[3.4, 5.4, 0.54]] * 3], (0, 0, -1), '#57e0ff', False); self.pane(3.37, 3.43, 5.0, 5.4, 0.54, '#57e0ff'); self.pane(3.15, 3.65, 4.95, 5.02, 0.54, '#57e0ff')
        self.neon(6.45, 4.6, 9.8, '#57e0ff', 0.45, 1.05)

    # --- where a street goes off
    def side_street(self, tops, colors):
        """24 metres: a house on each corner, and the street between them, up to where it bends out of sight."""
        a, b = 6, 18; self.lamps += [(0, 4.5, 6, 1.0), (0, 4.5, 18, 0.9)]
        for u0, u1, storeys, color, which in ((0, a, tops[0], colors[0], 'left'), (b, 24, tops[1], colors[1], 'right')):
            top, out = self.home(u0, u1, storeys, color, 'some', which=which); self.corner(u1 if u0 == 0 else u0, 1, top, color, out, away=u0 == 0)
        flat = lambda u0, u1, o0, o1, y0, y1, c: self.quad([(self.x(u0), y0, -o0), (self.x(u1), y0, -o0), (self.x(u1), y1, -o1), (self.x(u0), y1, -o1)], (0, 1, 0), c)
        for i in range(4):
            u = 8 + 2 * i; flat(u, u + 2, 5.5, 4.4, -0.12, 0.012, '#5b5f68')
            for o in range(4, -26, -5): flat(u, u + 2, min(o, 4.4) + (0.4 if o == 4 else 0), o - 5, 0.012, 0.012, '#5b5f68')
        for u in (6, 16): [flat(u, u + 2, -0.3 - 6.5 * i, -0.3 - 6.5 * (i + 1), 0.006, 0.006, '#7f8084') for i in range(4)]
        for i in range(8): flat(8.2 + i, 8.7 + i, 3.8, 1.2, 0.022, 0.022, '#d6d2c6')
        wall = self.tone('#b39a78', (0, 6, 25), (0, 0, -1)); self.pane(4, 20, 0, 15, -26, wall, stones={'size': [2.6, 3.25], 'joint': 1.35, 'uneven': 0, 'even': True, 'rough': 0, 'colors': ['#ffcf7a', '#f3b558', DARK, DARK, DARK], 'gap': wall})
        for u, z in ((7.2, 6), (16.8, 18)): self.round_thing(u, -z, [[0, 0.16, 0.16], [4.2, 0.1, 0.1]], '#17181d', 6); self.round_thing(u, -z, [[0, 0.2, 0.2], [0.42, 0.42, 0.42], [0.6, 0.1, 0.1]], '#ffeab8', 6, 4.2, False)


def crossing():
    """Stripes for whoever walks, on both sides of a crossing, and lights that are green for whoever comes along the avenue."""
    city = Lot(5, 24); z0 = CURBS[1]
    for u0 in (2.0, 18.4):
        for k in range(11): z = z0 - 0.42 - k; city.quad([(city.x(u0), 0.012 - DROP, z), (city.x(u0 + 3.6), 0.012 - DROP, z), (city.x(u0 + 3.6), 0.012 - DROP, z - 0.5), (city.x(u0), 0.012 - DROP, z - 0.5)], (0, 1, 0), '#d6d2c6')
    lights(city, 18.2, 5.8); return city


def lights(city, near, far):
    """One on the right and one on the left, both seen by whoever drives towards the low end of x."""
    city.traffic_light(near, CURBS[1] + 0.5, '#3a1412', '#3dff8a', True); city.traffic_light(far, CURBS[-1] - 0.5, '#3a1412', '#3dff8a', True)


HOMES = {  # each has walls in the color of its card
    'a': lambda l: (l.home(0, 12, 5, roof=True), l.trees(2, 10.5)),
    'b': lambda l: (l.home(0, 6.4, 4, which='left', out=0.3), l.home(6.4, 12, 3, '#b9745a', 'none', small=True, which='right', out=0.12), l.trees(9.5)),
    'c': lambda l: (l.home(0, 12, 4, balconies='long'), l.trees(3)),
    'd': lambda l: (l.home(0, 12, 6, balconies='none', bay=2.0, small=True), l.neon(1.2, 5, 9.4, '#e2553f')),
    'e': lambda l: (l.home(0, 12, 3, balconies='some', roof=True), l.trees(1.5, 10)),
    'f': lambda l: (l.home(0, 5, 5, '#d9c69c', 'long', which='left', out=0.12), l.home(5, 12, 4, which='right', out=0.3)),
    'g': lambda l: (l.home(0, 12, 5, balconies='bays'), l.trees(11)),
    'h': lambda l: (l.home(0, 12, 4, balconies='each', ground='arches'), l.trees(2.5)),
    'i': lambda l: (l.home(0, 12, 5, balconies='long', ground='shut', lit=0.25), l.trees(1, 9)),
    'j': lambda l: (l.home(0, 7.2, 3, ground='home', which='left', small=True, balconies='none', out=0.2), l.home(7.2, 12, 5, '#a89f90', 'some', which='right', out=0.3), l.trees(3.4)),
    'k': lambda l: (l.home(0, 12, 4, balconies='none', ground='home', roof=True, lit=0.5), l.trees(1.2, 4, 10.8)),
    'l': lambda l: (l.home(0, 12, 6, balconies='some', bay=3.0), l.chemist_at(2.5)),
}
RARE = ['cinema', 'church', 'garden', 'hotel', 'scaffold', 'fire_station', 'bank', 'office', 'alley', 'cafe', 'bar']


def chemist_at(self, u):
    for away in (False, True):
        for a, b in ((0.16, 0.5), (0.5, 0.16)): self.cheek(u + (0.03 if away else -0.03), 3.9 - b, 3.9 + b, 1, 0.95 - a, 0.95 + a, '#3dff8a', False, away)
Lot.chemist_at = chemist_at


def keep(name, about, lot, tall=None):
    """Writes a model. Gives what is the same for everything that has it."""
    points = np.array([p for part in lot.parts['near'] for row in part.get('skin', []) for p in row] + [np.array(part['at']) + [d * part['loft'][0][1] if 'loft' in part else 1.5 * d for d in (1, 0, 1)] for part in lot.parts['near'] if 'at' in part for d in (-1, 1)])
    size = [round(2 * float(np.abs(points[:, 0]).max()) + 0.2, 1), round(float(points[:, 1].max()) + 0.4, 1), round(2 * float(np.abs(points[:, 2]).max()) + 0.2, 1)]
    save_model(name, about, size, [{**part, 'skin': [[[x, y + 0.2, z] for x, y, z in row] for row in part['skin']]} if 'skin' in part else {**part, 'at': [part['at'][0], part['at'][1] + 0.2, part['at'][2]]} for part in lot.parts['near']])
    return {'model': f'models/{name}.json', 'size': size}


def models():
    """Every card there is, and the pieces that stay what they are."""
    cards = {}
    for i, (key, build) in enumerate(HOMES.items()): lot = Lot(30 + i); build(lot); cards[key] = {**keep(f'avenue-house-{key}', 'A house beside the avenue that Carter drives along. Its walls have the color of its card.', lot), 'colors': [FRONTS[(i * 2 + 4 * k) % len(FRONTS)] for k in range(5)], 'cards': 5}
    for i, key in enumerate(RARE):
        lot = Lot(60 + i); getattr(lot, key)(); about = key.replace('_', ' '); own = any(part.get('color') == 'own' for part in lot.parts['near'])
        cards[key] = {**keep(f'avenue-{key.replace("_", "-")}', f'Beside the avenue that Carter drives along: {"an" if about[0] in "ao" else "a"} {about}.', lot), **({'colors': FRONTS[i % 3::3]} if own else {})}
    corners = {}
    for i, (key, tops, colors) in enumerate((('a', (4, 5), ('own', '#c4795c')), ('b', (5, 3), ('#e0c892', 'own')), ('c', (3, 4), ('own', '#b4a89a')))): lot = Lot(90 + i, 24); lot.side_street(tops, colors); corners[key] = keep(f'avenue-side-street-{key}', 'A street that goes off from the avenue, with the houses on its corners.', lot)
    corners['crossing'] = keep('avenue-crossing', 'Stripes and lights where two of those meet.', crossing())
    post = Lot(1); post.post(6, 1); corners['lamp'] = keep('avenue-lamp', 'A lamp beside the avenue. Its light comes from a thing of its own.', post)
    corner = Lot(3); corner.home(0, 12, 2, '#c9ab78', 'some', 'home', out=0.12); corners['museum'] = keep('avenue-museum-corner', 'The side of the last old house in the museum\'s street, along the avenue.', corner)
    return cards, corners


# --- the ground
def painted(us, zs, kind, base, lamps, marks=True):
    """The avenue from above, for places along it and across it, with the light of its lamps."""
    U, Z = np.meshgrid(us, zs, indexing='ij'); near = np.zeros(U.shape)
    for u, y, z, strength in lamps: d = (U - u) ** 2 + (Z - z) ** 2 + y ** 2; near += np.where(d < 900, strength * (0.35 + 0.65 * y / np.sqrt(d)) / (1 + d / 20), 0)
    a = np.ones((*U.shape, 3)) * hexa(base); v = CURBS[1] - Z
    if kind == 'road' and marks: a[((np.abs(v - 5.76) < 0.07) & ((U % 4.8) < 2)) | (np.abs(v - 2.28) < 0.06) | (np.abs(v - 9.37) < 0.06)] = hexa('#d6d2c6')
    if kind == 'walk': a *= np.where((U % 4 < 0.2) | (Z % 1.2 < 0.13), 0.86, 1)[..., None]
    return a, NIGHT * 1.25 * np.array([1.0, 0.92, 0.74]) + WARM * np.minimum(1.15, near)[..., None]

LAMPS = [(u + EVERY * k, 4.3, CURBS[side] + side * 0.7, 1.7) for k in range(-2, 4) for u, side in ((6, 1), (18, -1))]


def ground(road, walk):
    """Seen from above with north up: the first row of a picture is its north end, and x grows to the right."""
    floors = []
    for kind, z0, z1, name, base in (('road', CURBS[-1], CURBS[1], 'road', road), ('walk', CURBS[1], 0.3, 'west', walk), ('walk', SOUTH - 0.3, CURBS[-1], 'east', walk)):
        us, zs = EVERY - (np.arange(120) + 0.5) / 5, z1 - (np.arange(round((z1 - z0) * 8)) + 0.5) / 8; a, light = painted(us, zs, kind, base, LAMPS)
        art = save_art(f'avenue-{name}', a * light, 20); x0, x1 = WEST - z1, WEST - z0
        for low, high in ((0, START + RING + 5 * EVERY), (START - 9 * EVERY, SOUTH)):  # a picture begins at the north end, so that has to be a whole number of blocks from START
            top = START + math.ceil((high - START) / EVERY) * EVERY
            if top != high:  # and a floor that ends between two of them has a first piece of its own
                part = f'avenue-{name}-{"south" if high < 0 else "north"}'; cut = round((top - high) * 5); floors.append({'area': tidy_area(x0, top - EVERY, x1, high), **({} if kind == 'walk' else {'height': -DROP}), 'color': base, 'art': save_art(part, (a * light)[cut:], 20), 'glow': True}); top -= EVERY
            floors.append({'area': tidy_area(x0, low, x1, top), **({} if kind == 'walk' else {'height': -DROP}), 'color': base, 'art': art, 'glow': True, 'repeat': [round(x1 - x0, 2), EVERY]})
    # The crossing with the museum's street: asphalt, stripes on all four sides, and four corners of sidewalk, each with a round edge.
    us, zs = -(np.arange(156) + 0.5) / 8, -(np.arange(156) + 0.5) / 8; lamps = [(*lamp[:3], 1.7) for lamp in LAMPS] + [(-24 + 8, 4.3, -1, 1.2), (-3.5, 4.3, -17, 1.2)]; a, light = painted(us, zs, 'road', road, lamps, False)
    U, Z = np.meshgrid(us, zs, indexing='ij'); v, w = CURBS[1] - Z, -U - 4.45  # metres from the west curb, and from the north curb of the museum's street
    inside = lambda t, wide=11.65: (t > 0.3) & (t < wide - 0.3)
    for from_edge in (3.9, 19.5 - 0.4): a[(U < -(from_edge - 3.5)) & (U > -from_edge) & inside(v) & ((v % 1.0) < 0.5)] = hexa('#d6d2c6')
    for from_edge in (3.9, 19.5 - 0.4): a[(Z < -(from_edge - 3.5)) & (Z > -from_edge) & inside(w) & ((w % 1.0) < 0.5)] = hexa('#d6d2c6')
    floors.insert(0, {'area': tidy_area(WEST, SOUTH, EAST, 0), 'height': -DROP, 'color': road, 'art': save_art('avenue-corner-road', a * light, 24), 'glow': True})
    a, light = painted(us, zs, 'walk', walk, lamps, False); radius = 3.2
    for name, x0, z0, x1, z1, (cx, cz) in (('north-west', WEST, CURBS[1], WEST - CURBS[1], 0, (1, -1)), ('north-east', WEST - CURBS[-1], CURBS[1], EAST, 0, (-1, -1)), ('south-west', WEST, SOUTH, WEST - CURBS[1], CURBS[-1], (1, 1)), ('south-east', WEST - CURBS[-1], SOUTH, EAST, CURBS[-1], (-1, 1))):
        X, N = WEST - Z, U; here = (X[0] > x0) & (X[0] < x1); rows = (N[:, 0] > z0) & (N[:, 0] < z1); part = (a * light)[rows][:, here]; xs, ns = X[0][here], N[:, 0][rows]; ex, ez = (x1 if cx > 0 else x0) - cx * radius, (z1 if cz > 0 else z0) - cz * radius
        XX, NN = np.meshgrid(xs, ns); round_edge = ((XX - ex) * cx > 0) & ((NN - ez) * cz > 0); far = np.hypot(XX - ex, NN - ez); part[(far > radius - 0.3) & round_edge] *= 1.25
        floors.append({'area': tidy_area(x0, z0, x1, z1), 'color': walk, 'art': save_art(f'avenue-corner-{name}', part, 8, ~(round_edge & (far > radius))), 'glow': True})
    return floors


def curbs():
    """Their faces, in pieces of 12 metres, and round the four corners."""
    parts = []; face = lambda a, b, light=1.0: parts.append({'skin': [[[a[0], 0, a[1]], [b[0], 0, b[1]]], [[a[0], DROP, a[1]], [b[0], DROP, b[1]]]], 'color': text(hexa('#8f8b82') * light * 0.62)})
    west, east = WEST - CURBS[1], WEST - CURBS[-1]; ends = [(z, z + 12) for z in range(0, START + RING + 36, 12)] + [(z, min(SOUTH, z + 12)) for z in range(-120, int(SOUTH), 12)]
    for a, b in ends: face((west, a), (west, b)); face((east, b), (east, a))
    radius = 3.2; turn = [math.radians(15 * i) for i in range(7)]
    for x, z, cx, cz in ((west, CURBS[1], 1, -1), (east, CURBS[1], -1, -1), (west, CURBS[-1], 1, 1), (east, CURBS[-1], -1, 1)):
        line = [(x, 0 if cz < 0 else SOUTH)] + [(x - cx * radius * (1 - math.cos(t)), z - cz * radius * (1 - math.sin(t))) for t in turn] + [(WEST if cx > 0 else EAST, z)]
        if cx * cz > 0: line = line[::-1]
        for a, b in zip(line, line[1:]): face(a, b, 1.1)
    middle = (MIDDLE, 100); size = [EAST - WEST + 1, DROP, 2 * 240]
    save_model('avenue-curbs', 'The faces of the curbs along the avenue and round its corner with the museum\'s street.', size, [{**part, 'skin': [[[x - middle[0], y, z - middle[1]] for x, y, z in row] for row in part['skin']]} for part in parts], 3)
    return {'label': 'Curb', 'shape': 'model', 'size': size, 'at': [round(MIDDLE, 3), -DROP, 100], 'color': '#8f8b82', 'model': 'models/avenue-curbs.json', 'covers': False, 'glow': True}


# --- into the room
def build(road, walk):
    """Things, floors and mixes for stage.json."""
    cards, fixed = models(); things = {}; piece = lambda one, x, z, facing, **more: {'label': 'City', 'shape': 'model', **one, 'at': [x, -0.2, z], 'facing': facing, 'color': FRONTS[0], 'covers': False, 'glow': True, **more}
    taken = {side: {slot + k for slot in slots for k in (0, 1)} for side, slots in SIDE_STREETS.items()}; place = lambda slot: START + LOT * (slot + 0.5)
    for slot in range(SLOTS - 1, -1, -1):  # from where Carter starts
        for side, x, facing in (('west', WEST, 'east'), ('east', EAST, 'west')):
            if slot not in taken[side]: things[f'{side} lot {SLOTS - slot}'] = {'label': 'House', 'shape': 'model', 'mix': 'beside the avenue', 'at': [x, -0.2, place(slot)], 'facing': facing, 'color': FRONTS[0], 'covers': False, 'glow': True, 'passes': True}
    for name, key, side, slot, color in (('side street on the right', 'a', 'west', 2, FRONTS[4]), ('street where the small car turns off', 'b', 'west', 10, FRONTS[6]), ('street across from it', 'c', 'east', 10, FRONTS[1]), ('side street on the left', 'a', 'east', 17, FRONTS[2])):
        x, facing = (WEST, 'east') if side == 'west' else (EAST, 'west'); things[name] = piece(fixed[key], x, place(slot) + LOT / 2, facing, color=color, passes=True)
    things['crossing'] = piece(fixed['crossing'], WEST, place(10) + LOT / 2, 'east', passes=True)
    n = 0
    for k in range(RING // EVERY):
        for u, x, lamp, facing in ((6, WEST, WEST - CURBS[1] - 0.7, 'east'), (18, POSTS, WEST - CURBS[-1] + 0.7, 'west')):
            n += 1; z = START + u + EVERY * k; things[f'avenue lamp post {n}'] = piece(fixed['lamp'], x, z, facing, label='Lamp post', color='#17181d', passes=True)
            things[f'avenue lamp {n}'] = {'label': 'Street lamp', 'shape': 'box', 'size': [0.01, 0.01, 0.01], 'at': [round(lamp, 2), 4.3, z], 'color': '#ffdca8', 'glow': True, 'covers': False, 'light': {'reach': 18, 'strength': 1.05, 'up': 0.1}}
    # Cars: parked ones wherever no street goes off, and a few that come the other way.
    r, n = np.random.default_rng(4), 0
    for side, x, facing in (('west', WEST - CURBS[1] + 1.15, 'south'), ('east', WEST - CURBS[-1] - 1.15, 'north')):
        z = START + RING - 3
        while z > START + 4:
            slot = (z - START) / LOT
            if not any(first - 0.1 < slot < first + 2.1 for first in SIDE_STREETS[side]): n += 1; things[f'avenue car {n}'] = {'label': 'Car', 'shape': 'model', 'mix': 'parked cars', 'at': [round(x, 2), -DROP, round(z, 1)], 'facing': facing, 'passes': True}
            z -= float(r.choice([5.8, 6.1, 6.6, 7.4, 11.5]))
    for i, z in enumerate((196, 150, 84, 33)): things[f'traffic {i + 1}'] = {'label': 'Car', 'shape': 'model', 'mix': 'traffic', 'at': [WEST + 11.9, -DROP, z], 'facing': 'north', 'passes': True, 'hidden': True}
    # What stands round the corner stays what it is, and so does the rest of the avenue behind it.
    card = lambda key, x, z, facing, color=0, **more: piece({k: v for k, v in cards[key].items() if k in ('model', 'size')}, x, z, facing, color=FRONTS[color], **more)
    things['corner of the avenue, the museum\'s side'] = piece(fixed['museum'], WEST, LOT / 2, 'east', beyond=True)
    things['corner of the avenue, across from that'] = piece(fixed['museum'], WEST, SOUTH - LOT / 2, 'east', beyond=True)
    for i, (key, x, z, facing, color) in enumerate((('a', EAST, 6, 'west', 2), ('g', EAST + 6, 0, 'south', 4), ('c', EAST + 18, 0, 'south', 0), ('l', EAST + 30, 0, 'south', 7), ('h', EAST, SOUTH - 6, 'west', 6), ('b', EAST, SOUTH - 18, 'west', 1), ('i', EAST + 6, SOUTH, 'north', 3), ('f', EAST + 18, SOUTH, 'north', 5), ('k', EAST + 30, SOUTH, 'north', 1), ('j', WEST, SOUTH - 18, 'east', 7))): things[f'corner of the avenue {i + 1}'] = card(key, x, z, facing, color, beyond=True)
    for i, (x, z, facing) in enumerate(((WEST - CURBS[1] - 0.7, -30, 'east'), (WEST - CURBS[-1] + 0.7, 6, 'west'), (WEST - CURBS[-1] + 0.7, -42, 'west'))): things[f'corner lamp post {i + 1}'] = piece(fixed['lamp'], WEST if facing == 'east' else POSTS, z, facing, label='Lamp post', color='#17181d', beyond=True)
    things['corner lamp'] = {**things['avenue lamp 1'], 'at': [round(WEST - CURBS[-1] + 0.7, 2), 4.3, 6], 'beyond': True}
    lamp = Lot(2, 24); lights(lamp, 23.4, 4.2); things['lights at the corner'] = piece(keep('avenue-corner-lights', 'Lights at the corner of the avenue and the museum\'s street.', lamp), WEST, -12, 'east', beyond=True)
    far, hills = save_far(); middle = (WEST + EAST) / 2
    for name, x, z, facing in (('east', EAST + 36, SOUTH / 2, 0), ('south', middle, SOUTH - 24, 90), ('north', middle, START + RING, 270)): things[f'{name} end of the street, far'] = {**far, 'at': [x, -0.2, z], 'facing': facing, 'beyond': True}
    for name, x, z, facing in (('east', 665.5, 0, 0), ('south', middle, -640, 90)): things[f'{name} end of the street, horizon'] = {**hills, 'at': [x, -0.2, z], 'facing': facing, 'beyond': True}
    things['avenue curbs'] = curbs()
    city = City(1, 40, 0, 1e9); city.lamps = [(WEST + u, 4.3, CURBS[side] + side * 0.7, 1.7) for u, side in ((34, 1), (46, -1), (58, 1), (70, -1))]; city.crossings = ()
    east = [city.ground(EAST - WEST, 200, CURBS[-1], CURBS[1], 'road', 'street-east-road', road), city.ground(EAST - WEST, 200, CURBS[1], 0.3, 'walk', 'street-east-north', walk), city.ground(EAST - WEST, 200, SOUTH - 0.3, CURBS[-1], 'walk', 'street-east-south', walk)]
    return things, ground(road, walk) + east, {'beside the avenue': {'kinds': [{key: one[key] for key in ('model', 'size', 'colors', 'cards') if key in one} for one in cards.values()]}}
