"""The city that the museum's street runs on into, at both ends. python3 asphalt.py calls it.

Nobody gets out there, so its light is painted on. Seen from the museum, the street ends in hills.
Carter drives in from the east end, and as long as the talk takes. So its first metres are BLOCKS_IN_A_ROW blocks that are all
PITCH metres long, with everything that repeats in the same places: the car can be put back a block and nobody notices.
"endless" in the room says so to the game, and every time the blocks move along with the car, so that the houses don't repeat.
u is how many metres something is beyond the old houses, side 1 is the north side of the street and -1 the south side, and out is how far something stands out from the front."""
import math, random
import numpy as np
from stage_lines import save_art, save_model

hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
text = lambda v: '#%02x%02x%02x' % tuple(int(max(0, min(255, round(x)))) for x in v)
mix = lambda a, b, t: text(hexa(a) * (1 - t) + hexa(b) * t)
WARM, NIGHT, HAZE = np.array([1.0, 0.79, 0.5]), np.array([0.17, 0.18, 0.25]), '#2a3260'
EDGE, SOUTH = 46, -19.5                    # where the old houses end, and where the fronts of the south side are
CURBS, DROP = {1: -4.45, -1: -16.1}, 0.13  # as in asphalt.py
SIDE_STREETS, END = ((14, 23), (60, 68)), 340
BLOCKS = ((0, 14), (23, 60), (68, 112), (134, END)); SQUARE = (112, 134)
PITCH, HOUSES, BLOCKS_IN_A_ROW, KINDS = 48, 40, 5, 'abcd'  # metres of a block, and of the houses in it; the rest is a side street
DRIVEN = PITCH * BLOCKS_IN_A_ROW; BEYOND = DRIVEN + 160  # how far the street goes on behind those, for the mirrors and for whoever looks that way from the museum
POSTS = ((6.5, 1), (30.5, 1), (13.5, -1), (37.5, -1))  # the lamps of a block, one every 24 m on each side
WALLS = ['#cda56a', '#b9745a', '#d9c69c', '#a89f90', '#c48a5c', '#d3b27c', '#b98f76', '#c9b7a0', '#a9a27e']
AWNINGS = ['#a8322e', '#2f6a55', '#d9c9a0', '#345a86', '#b8642c']
PAINTS = ['#8e2f2a', '#c9c4b8', '#2f4c6e', '#3b3f46', '#6f8a86', '#b89a5a', '#e4e0d6']
LIT, DARK = ['#ffcf7a', '#f3b558', '#ffdf9e', '#e9a850', '#d9b070'], '#20273a'
front_of = lambda side, out=0: (0 if side > 0 else SOUTH) - side * out


class City:
    def __init__(self, way, seed, fine, driven=0):
        """way: 1 for the east end, -1 for the west one. fine: how many metres of houses are close enough to see their balconies.
        driven: how many metres are seen from both sides, because a car comes through."""
        self.way, self.r, self.fine, self.driven, self.parts, self.lamps, self.to, self.last = way, random.Random(seed), fine, driven, {}, [], 'near', ''
        self.crossings, self.dashes = (*SIDE_STREETS, SQUARE), 5

    # --- light and colour
    def x(self, u): return self.way * (EDGE + u)
    def light(self, p, n):
        near = 0
        for x, y, z, strength in self.lamps:
            d = np.array([x - p[0], y - p[1], z - p[2]]); s = float(d @ d)
            if s < 900: near += strength * max(0, 0.35 + 0.65 * float(d @ np.array(n)) / (math.sqrt(s) or 1)) / (1 + s / 20)
        return NIGHT * (1 + 0.25 * n[1]) + WARM * min(1.15, near)
    def hazy(self, c, u): return mix(c, HAZE, 0.75 * (1 - math.exp(-max(0, u - self.driven) / 330)))
    def tone(self, c, p, n): return mix(text(hexa(c) * self.light(p, n)), HAZE, 1 - math.exp(-max(0, abs(p[0]) - EDGE - self.driven) / 330))

    # --- shapes
    def add(self, part): self.parts.setdefault(self.to, []).append(part)
    def quad(self, corners, n, color, lit=True, **more):
        """Four corners in any order round it. n is the way it looks. lit: false for what gives light itself."""
        a, b, c, d = [np.array(p, float) for p in corners]
        if float(np.cross(b - a, d - a) @ np.array(n)) > 0: a, b, c, d = b, a, d, c
        self.add({'skin': [[a.tolist(), b.tolist()], [d.tolist(), c.tolist()]], 'color': self.tone(color, (a + b + c + d) / 4, n) if lit else color, **more})
    def front(self, u0, u1, y0, y1, side, out, color, lit=True, **more):
        z = front_of(side, out); u = (u0, u1) if side * self.way > 0 else (u1, u0); self.quad([(self.x(u[0]), y0, z), (self.x(u[1]), y0, z), (self.x(u[1]), y1, z), (self.x(u[0]), y1, z)], (0, 0, -side), color, lit, **more)
    def cheek(self, u, y0, y1, side, o0, o1, color, lit=True, away=False, **more):
        """A piece of wall that looks back at the museum, or away from it."""
        a, b = front_of(side, o0), front_of(side, o1); self.quad([(self.x(u), y0, a), (self.x(u), y0, b), (self.x(u), y1, b), (self.x(u), y1, a)], (self.way if away else -self.way, 0, 0), color, lit, **more)
    def ledge(self, u0, u1, y0, y1, side, o0, o1, color):
        self.front(u0, u1, y0, y1, side, o1, color); self.cheek(u0, y0, y1, side, o0, o1, color)
        if u1 <= self.driven: self.cheek(u1, y0, y1, side, o0, o1, color, away=True)
        a, b, y, up = front_of(side, o0), front_of(side, o1), *((y0, -1) if y0 > 1.6 else (y1, 1)); self.quad([(self.x(u0), y, a), (self.x(u1), y, a), (self.x(u1), y, b), (self.x(u0), y, b)], (0, up, 0), color)

    # --- houses
    def shop(self, s, side, out, u, fine):
        warm = self.r.choice(['#e9b25c', '#f2c479', '#dca04c', '#e6bd84']); pane = lambda a, b, y0, y1, c, o=0.05: self.front(s + a, s + b, y0, y1, side, out + o, self.hazy(c, u), False)
        if not fine: return pane(-1.5, 1.5, 0.45, 2.9, mix(warm, '#7a5a34', 0.25))
        pane(-1.55, 1.55, 0.05, 2.95, '#2e2018', 0.04); pane(-1.42, 0.42, 1.7, 2.8, warm); pane(-1.42, 0.42, 0.55, 1.7, mix(warm, '#6b4526', 0.4)); pane(0.55, 1.42, 1.5, 2.8, mix(warm, '#fff0cc', 0.15)); pane(0.55, 1.42, 0.3, 1.5, mix(warm, '#6b4526', 0.3))
        for k in range(4): pane(-1.32 + k * 0.45, -1.02 + k * 0.45, 0.62, self.r.uniform(0.95, 1.5), self.r.choice(['#8e3b2e', '#4f6b52', '#c98f45', '#3f5570', '#d9c9a0', '#6d3f5a']), 0.07)
        pane(-0.54, -0.46, 0.55, 2.8, '#2e2018', 0.08)
    def awning(self, s, side, out, stripes):
        c = self.r.choice(AWNINGS); a, b = front_of(side, out + 1.35), front_of(side, out)
        for k in range(stripes):
            p, q = (s - 1.7 + 3.4 * (k + i) / stripes for i in (0, 1)); own = '#e8dcc0' if k % 2 else c
            self.quad([(self.x(p), 2.75, a), (self.x(q), 2.75, a), (self.x(q), 3.35, b), (self.x(p), 3.35, b)], (0, 0.8, -side), own); self.front(p, q, 2.5, 2.75, side, out + 1.35, own)
        self.cheek(s - 1.7, 2.5, 2.8, side, out + 0.2, out + 1.35, c)
        if s < self.driven: self.cheek(s + 1.7, 2.5, 2.8, side, out + 0.2, out + 1.35, c, away=True)
    def balcony(self, a, b, y, side, out, deep, stone, iron):
        self.ledge(a, b, y - 0.16, y, side, out, out + deep, stone); self.front(a, b, y, y + 0.92, side, out + deep, iron); self.cheek(a, y, y + 0.92, side, out, out + deep, iron)
        if b <= self.driven: self.cheek(b, y, y + 0.92, side, out, out + deep, iron, away=True)
    def house(self, u0, u1, side, beside, fine):
        """beside: how high the house next to it is on the museum's side, which hides that much of its wall."""
        r, wide = self.r, u1 - u0; storeys = r.choice([3, 4, 4, 5] if u0 > 10 else [4]); top = 4.1 + 3.25 * storeys + r.uniform(0, 0.6); out = r.choice([0, 0.12, 0.25, 0.35])
        color = r.choice([c for c in WALLS if c != self.last]); self.last = color; trim, iron = mix(color, '#f0e2c0', 0.4), mix(color, '#141312', 0.64)
        if beside < top:
            self.cheek(u0, beside, top, side, out - 9, out, mix(color, '#9aa0b8', 0.35))
            for k in range(int((top - beside) // 3.2)):
                if r.random() < 0.7: o = r.choice([2.2, 5.4]); self.cheek(u0 - 0.05, beside + 1.2 + 3.2 * k, beside + 2.5 + 3.2 * k, side, -o - 0.45, -o + 0.45, self.hazy(r.choice([*LIT[:2], DARK]), u0), False)
        self.ledge(u0, u1, top - 0.35, top, side, out, out + 0.45, trim)
        if fine: self.windows(u0, u1, storeys, top, side, out, color, trim, iron)
        else:  # the windows are a pattern of stones, so that a whole front is one shape
            n = max(3, round(wide / 2.2)); pick = [self.hazy(c, u0) for c in (*r.sample(LIT, 2), DARK, DARK, DARK)]; wall = self.tone(color, ((self.x(u0) + self.x(u1)) / 2, 6, front_of(side, out)), (0, 0, -side))
            self.front(u0, u1, 0, 4.1, side, out, color); self.front(u0, u1, 4.1, top - 0.35, side, out, wall, False, stones={'size': [wide / n, 3.25], 'joint': 1.15, 'uneven': 0, 'even': True, 'rough': 0, 'colors': pick, 'gap': wall})
            for f in range(storeys - 1):
                if u0 < 200 and r.random() < 0.6: self.balcony(u0 + 0.5, u1 - 0.5, 4.2 + 3.25 * f, side, out, 0.7, trim, iron)
        doors = max(1, round(wide / (4.2 if u0 < 130 else 8)))
        for i in range(doors):
            s = u0 + wide * (i + 0.5) / doors; kind = r.choice(['shop', 'shop', 'door', 'shut'])
            if kind == 'shop':
                self.shop(s, side, out, u0, fine)
                if u0 < 112: self.awning(s, side, out, 5 if fine else 1)
            elif kind == 'door': self.front(s - 0.8, s + 0.8, 0, 2.9, side, out + 0.05, '#5a3a24')
            else: self.front(s - 1.3, s + 1.3, 0, 2.8, side, out + 0.04, '#7d7a74')
        return top, out
    def windows(self, u0, u1, storeys, top, side, out, color, trim, iron):
        r, wide = self.r, u1 - u0; pieces = max(1, round(wide / 2.7)); heights = [0, 1.4, 4.1, *[4.1 + 3.25 * k for k in range(1, storeys)], top]
        for i in range(pieces):  # in pieces, because each has one tone and the lamps are close
            for lo, hi in zip(heights, heights[1:]): self.front(u0 + wide * i / pieces, u0 + wide * (i + 1) / pieces, lo, hi, side, out, color)
        self.front(u0, u1, 3.95, 4.15, side, out + 0.06, trim); self.cheek(u0, 0, top, side, out, out + 0.03, trim)
        for f in range(storeys):
            y = 4.45 + 3.25 * f; long = r.random() < 0.3
            for i in range(pieces):
                s = u0 + wide * (i + 0.5) / pieces; h = 2.15 if f < storeys - 1 else 1.5
                self.front(s - 0.66, s + 0.66, y - 0.05, y + h + 0.12, side, out + 0.03, trim); self.front(s - 0.52, s + 0.52, y, y + h, side, out + 0.05, self.hazy(r.choice(LIT) if r.random() < 0.42 else DARK, u0), False)
                if f < storeys - 1 and not long: self.balcony(s - 0.95, s + 0.95, y, side, out, 0.62, trim, iron)
            if long: self.balcony(u0 + 0.5, u1 - 0.5, y, side, out, 0.7, trim, iron)
    def corner(self, u, side, top, color, out, away=False):
        """The side of a house along a side street."""
        wall = lambda a, b, y0, y1, c, lit=True, off=0.0: self.cheek(u + off if away else u - off, y0, y1, side, -a, -b, c, lit, away)
        for a, b in ((-out, 3.5), (3.5, 8), (8, 15), (15, 26)):
            for lo, hi in ((0, 1.5), (1.5, 4.1), (4.1, 8), (8, top)): wall(a, b, lo, hi, color)
        for a in (1.6, 4.6, 7.6, 10.6, 14, 18, 22):
            for f in range(int((top - 4.4) // 3.25)): wall(a - 0.55, a + 0.55, 4.5 + 3.25 * f, 6.6 + 3.25 * f, self.hazy(self.r.choice([*LIT[:2], DARK, DARK, DARK]), u), False, 0.04)
        wall(0.8, 3.6, 0.5, 2.9, self.hazy('#f0c273', u), False, 0.05); wall(6, 7.4, 0, 2.7, '#4a3020', True, 0.05); wall(9.5, 12.5, 0.6, 2.8, self.hazy('#e0a552', u), False, 0.05)

    def backs(self, row, side):
        """The sides of a row of houses that look away from the museum: over the roof of the next house, where that stands further back, and along the side street."""
        for (u, top, out, color), after in zip(row, [*row[1:], None]):
            if after is None: self.corner(u, side, top, color, out, True); continue
            if after[1] < top:
                self.cheek(u, after[1], top, side, out - 9, out, mix(color, '#9aa0b8', 0.35), away=True)
                for k in range(int((top - after[1]) // 3.2)):
                    if self.r.random() < 0.7: o = self.r.choice([2.2, 5.4]); self.cheek(u + 0.05, after[1] + 1.2 + 3.2 * k, after[1] + 2.5 + 3.2 * k, side, -o - 0.45, -o + 0.45, self.hazy(self.r.choice([*LIT[:2], DARK]), u), False, True)
            if after[2] < out: self.cheek(u, 0, min(top, after[1]), side, after[2], out, color, away=True)

    # --- what stands on the street
    def post(self, u, side):
        x, z = self.x(u), CURBS[side] + side * 0.7; black = self.hazy('#17181d', u); ring = {'at': [x, 0, z], 'round': 6, 'steps': 1}
        self.add({'loft': [[0, 0.34, 0.34], [0.5, 0.24, 0.24], [0.6, 0.12, 0.12], [4.1, 0.09, 0.09]], **ring, 'color': black}); self.add({'loft': [[0, 0.2, 0.2], [0.42, 0.4, 0.4]], **ring, 'at': [x, 4.12, z], 'color': self.hazy('#ffeab8', u / 2)}); self.add({'loft': [[0, 0.46, 0.46], [0.2, 0.1, 0.1]], **ring, 'at': [x, 4.54, z], 'color': black})
    def tree(self, u, side):
        r, x, z = self.r, self.x(u), CURBS[side] + side * 0.95; tall, wide = r.uniform(2.0, 2.5), r.uniform(2.3, 2.9)
        self.add({'loft': [[0, 0.24, 0.24], [tall + 0.4, 0.16, 0.16]], 'at': [x, 0, z], 'round': 5, 'steps': 1, 'color': self.tone('#5a4630', (x, 1.2, z), (-self.way, 0, 0))})
        for y, k, green in ((tall + 0.95, 1.0, '#4d6b3a'), (tall + 1.75, 0.72, '#5d7c44')):
            leaves = [self.tone(mix(green, c, 0.35), (x - self.way * 0.8, y, z), (-self.way, 0.2, 0)) for c in ('#26391f', '#6b8549', '#435e33')]
            self.add({'ball': [wide * k, 1.9 * k, wide * k], 'at': [x + r.uniform(-0.2, 0.2), y, z + r.uniform(-0.2, 0.2)], 'round': 7, 'steps': 4, 'color': leaves[2], 'speckle': leaves, 'grain': 0.22})
    def car(self, u, z, color, faces, lamps=False):
        """faces: true if its front looks at the museum. From behind it is a hatchback."""
        w, x, long, h, up = self.way, self.x(u), 4.1, 0.86, -DROP; quad = lambda points, n, c, lit=True: self.quad([(x + w * a, up + b, z + c) for a, b, c in points], n, c, lit)
        quad([(0, .28, -h), (0, .28, h), (0, .88, h), (0, .88, -h)], (-w, 0, 0), color); quad([(0, .88, -h), (0, .88, h), (.9, 1, h), (.9, 1, -h)], (-w * .1, 1, 0), color)
        quad([(.9, 1, .1 - h), (.9, 1, h - .1), (1.5, 1.45, h - .22), (1.5, 1.45, .22 - h)], (-w, .5, 0), '#39465c'); quad([(1.5, 1.45, .22 - h), (1.5, 1.45, h - .22), (3.1, 1.45, h - .22), (3.1, 1.45, .22 - h)], (0, 1, 0), color); quad([(.02, 0, .1 - h), (.02, 0, h - .1), (.02, .28, h - .1), (.02, .28, .1 - h)], (-w, 0, 0), '#0e0f12', False)
        front, back = '#fff4cf' if lamps else '#8d8a80', '#ff3a28' if lamps else '#6e1d1a'; ends = [(-.01, -w, front if faces else back)]
        if u < self.driven:
            quad([(long, .28, -h), (long, .28, h), (long, .95, h), (long, .95, -h)], (w, 0, 0), color); quad([(long, 0, .1 - h), (long, 0, h - .1), (long, .28, h - .1), (long, .28, .1 - h)], (w, 0, 0), '#0e0f12', False); quad([(3.7, .95, -h), (3.7, .95, h), (long, .95, h), (long, .95, -h)], (0, 1, 0), color)
            quad([(3.1, 1.45, .2 - h), (3.1, 1.45, h - .2), (3.7, .95, h), (3.7, .95, -h)], (w, .8, 0), '#39465c'); ends.append((long + .01, w, back if faces else front))
        for s in (-1, 1):
            if (z > (CURBS[1] + CURBS[-1]) / 2) == (s < 0): quad([(0, .28, s * h), (long, .28, s * h), (long, .95, s * h), (0, .88, s * h)], (0, 0, s), color); quad([(.9, .95, s * h), (3.7, .95, s * h), (3.1, 1.45, s * (h - .2)), (1.5, 1.45, s * (h - .2))], (0, 0, s), '#2c3648'); [quad([(a - .32, 0, s * (h + .01)), (a + .32, 0, s * (h + .01)), (a + .32, .6, s * (h + .01)), (a - .32, .6, s * (h + .01))], (0, 0, s), '#17181c') for a in (.8, 3.2)]
            for at, way, glow in ends: quad([(at, .6, s * (h - .42)), (at, .6, s * (h - .08)), (at, .78, s * (h - .08)), (at, .78, s * (h - .42))], (way, 0, 0), glow, False)
    def traffic_light(self, u, z, red='#ff3b2a', green='#143a22', away=False):
        x, w = self.x(u), self.way if away else -self.way; self.add({'loft': [[0, 0.16, 0.16], [2.3, 0.1, 0.1]], 'at': [x, 0, z], 'round': 6, 'steps': 1, 'color': '#1b1c20'})
        for y0, y1, half, off, c in ((2.2, 3.2, .17, .1, '#14151a'), (2.84, 3.06, .11, .13, red), (2.54, 2.76, .11, .13, '#4a3a14'), (2.24, 2.46, .11, .13, green)): self.quad([(x + w * off, y0, z - half), (x + w * off, y0, z + half), (x + w * off, y1, z + half), (x + w * off, y1, z - half)], (w, 0, 0), c, False)

    # --- all of it
    def build(self):
        r = self.r; posts = [(u + (0 if side > 0 else 7), side) for u in (4, 26, 48, 72, 96, 138, 166, 200, 240, 290) for side in (1, -1)]
        self.lamps = [(self.x(u), 4.3, CURBS[side] + side * 0.7, 1.7 if u < self.driven else 1.25) for u, side in posts] + [(self.x((a + b) / 2), 4.5, z, 0.9) for a, b in SIDE_STREETS for z in (9, -28)]
        for u, side in posts: self.to = 'near' if u < 60 else 'far'; self.post(u, side)
        for side in (1, -1):
            for block, (a, b) in enumerate(BLOCKS):
                self.to = 'near' if block < 2 else 'far'; fine = b <= self.fine; u, beside, row = a, 10.3 if block == 0 else 1e9, []
                while u < b - 0.1:
                    wide = r.uniform(8.5, 13) if block < 3 else r.uniform(13, 22); wide = b - u if b - u - wide < 7 else wide; top, out = self.house(u, u + wide, side, beside, fine)
                    if u == a and block: self.corner(u, side, top, self.last, out)
                    u, beside = u + wide, top; row.append((u, top, out, self.last))
                if b <= self.driven: self.backs(row, side)
            for u in (9.5, 30, 36, 42, 54, 77, 84, 90, 102, 108, 114, 119, 124, 129): self.to = 'near' if u < 60 else 'far'; self.tree(u + (0 if side > 0 else 2.2), side)
        for u in (3, 8.6, 25, 30.4, 36.2, 47, 53, 70, 76, 82, 92, 98, 104):
            self.to = 'near' if u < 60 else 'far'
            for off, z, faces in ((0, CURBS[1] - 1.2, self.way > 0), (1.4, CURBS[-1] + 1.2, self.way < 0)):
                if r.random() < 0.85:
                    paint = r.choice(PAINTS)
                    if u + off > self.driven: self.car(u + off, z, paint, faces)  # nearer ones are things of their own, no two alike
        ahead, coming = (-8.45, -11.95) if self.way < 0 else (-11.95, -8.45); self.to = 'near'
        self.car(30, coming, '#3b3f46', True, True)
        if self.way < 0: self.car(9.2, ahead, '#d8c02c', False, True); self.car(3, ahead + 0.1, '#2f343c', False, True)  # they wait at the light
        self.traffic_light(13.2, CURBS[1] + 0.5); self.traffic_light(23.6, CURBS[-1] - 0.5)
        self.chemist(27.5); self.sign(47)
        self.to = 'far'
        self.car(78, coming, '#c9c4b8', True, True)
        self.car(88, ahead, '#8e2f2a', False, True); self.car(150, coming, '#3b3f46', True, True)
        for block, (a, b) in enumerate(BLOCKS[:3]):
            self.to = 'near' if block < 2 else 'far'
            for u in range(a, b, 6): [self.quad([(self.x(u), -DROP, z), (self.x(min(b, u + 6)), -DROP, z), (self.x(min(b, u + 6)), 0, z), (self.x(u), 0, z)], (0, 0, -side), '#8f8b82') for side, z in CURBS.items()]
            for side, z in CURBS.items():  # and where a sidewalk ends at a side street
                if b <= self.driven: self.end_of_walk(b, side, z)
    def end_of_walk(self, u, side, z): self.quad([(self.x(u), -DROP, z), (self.x(u), -DROP, front_of(side)), (self.x(u), 0, front_of(side)), (self.x(u), 0, z)], (self.way, 0, 0), '#8f8b82')
    def chemist(self, u):
        """The green cross of a chemist, as in every Spanish street."""
        x, z = self.x(u), front_of(1, 0.95)
        for w in (-self.way, self.way) if self.driven else (-self.way,):
            for a, b in ((0.16, 0.5), (0.5, 0.16)): self.quad([(x, 3.9 - b, z - a), (x, 3.9 - b, z + a), (x, 3.9 + b, z + a), (x, 3.9 + b, z - a)], (w, 0, 0), '#3dff8a', False)
    def sign(self, u, color='#e2553f'):
        for away in (False, True) if self.driven else (False,): self.cheek(u, 5, 9.4, -1, 0.4, 1.1, color, False, away)

    # --- the end that Carter drives in from
    def block(self, kind):
        """One block of the street that she drives along, with the side street behind it."""
        r = self.r; self.crossings, self.dashes = ((HOUSES - PITCH, 0), (HOUSES, PITCH)), 4.8
        self.lamps = [(self.x(u + k * PITCH), 4.3, CURBS[side] + side * 0.7, 1.7) for k in (-1, 0, 1) for u, side in POSTS] + [(self.x((HOUSES + PITCH) / 2 + k * PITCH), 4.5, z, 0.9) for k in (-1, 0) for z in (9, -28)]
        for u, side in POSTS: self.post(u, side)
        for side in (1, -1):
            u, beside, row = 0, 1e9, []
            while u < HOUSES - 0.1:
                wide = r.uniform(8.5, 13); wide = HOUSES - u if HOUSES - u - wide < 7 else wide; top, out = self.house(u, u + wide, side, beside, True)
                if u == 0: self.corner(u, side, top, self.last, out)
                u, beside = u + wide, top; row.append((u, top, out, self.last))
            self.backs(row, side); z = CURBS[side]
            for u in ((10.6, 16.6, 22.2, 34) if side > 0 else (5.6, 17, 22.6, 29.6)): self.tree(u + r.uniform(-0.4, 0.4), side)
            for u in range(0, HOUSES, 5): self.quad([(self.x(u), -DROP, z), (self.x(u + 5), -DROP, z), (self.x(u + 5), 0, z), (self.x(u), 0, z)], (0, 0, -side), '#8f8b82')
            self.end_of_walk(HOUSES, side, z)
        self.traffic_light(HOUSES - 0.8, CURBS[-1] - 0.5); self.traffic_light(4.9, CURBS[1] + 0.5, '#3a1412', '#3dff8a', True)  # green for whoever drives in
        if kind == 'a': self.chemist(26)
        if kind == 'c': self.sign(21)
    def behind(self):
        """What lies behind those blocks."""
        r = self.r; self.to = 'far'; self.crossings = ()
        self.lamps = [(self.x(u), 4.3, CURBS[side] + side * 0.7, 1.25) for u in range(DRIVEN + 6, BEYOND, 36) for side in (1, -1)]
        for x, _, z, _ in self.lamps: self.post(x - EDGE, 1 if z > SOUTH / 2 else -1)
        for side in (1, -1):
            u, beside = DRIVEN, 1e9
            while u < BEYOND - 0.1:
                wide = r.uniform(13, 22); wide = BEYOND - u if BEYOND - u - wide < 12 else wide; top, out = self.house(u, u + wide, side, beside, False)
                if u == DRIVEN: self.corner(u, side, top, self.last, out)
                u, beside = u + wide, top
            for u in range(DRIVEN + 12, DRIVEN + 90, 14): self.tree(u + 3 * side, side)
    def tower(self):
        """A bell tower over the roofs, lit from below."""
        self.to = 'horizon'; x, z = self.x(96), 13; gold = lambda k: text(hexa('#e0b268') * k)
        for y0, y1, w0, w1, k in ((0, 14, 10, 10, .5), (14, 27, 9.6, 9.6, .75), (27, 28.2, 10.6, 10.6, .95), (28.2, 41, 9.2, 9.2, .9), (41, 42.2, 10.2, 10.2, 1), (42.2, 52, 8.4, 8.4, .85), (52, 53.4, 9.6, 9.6, .98), (53.4, 70, 6.2, 0.3, .62)): self.add({'loft': [[0, w0, w0], [y1 - y0, w1, w1]], 'at': [x, y0, z], 'round': 8, 'steps': 1, 'color': gold(k)})
        for y0, y1, wide, c in ((16, 25, 4.8, '#5a3f1c'), (30, 39, 4.6, '#5a3f1c'), (43.6, 50.6, 4.2, '#ffe7a8')):
            for k in range(8):
                e, n = math.cos(k * math.pi / 4), math.sin(k * math.pi / 4); R = wide * 0.94 + 0.12; at = lambda q, y: (x + R * e - q * n, y, z + R * n + q * e)
                if e * self.way < 0.1: self.quad([at(-0.62, y0), at(0.62, y0), at(0.62, y1), at(-0.62, y1)], (e, 0, n), c, False)
    def hills(self):
        self.to = 'horizon'; x, r = self.x(620), self.r; line = [(-420, 14), (-300, 34), (-200, 30), (-120, 52), (-60, 60), (0, 74), (40, 82), (90, 66), (170, 58), (260, 36), (420, 12)]
        for (a, h), (b, k) in zip(line, line[1:]): self.quad([(x, -4, a), (x, -4, b), (x, k, b), (x, h, a)], (-self.way, 0, 0), '#1d2450', False)
        for _ in range(46): a, y, s = r.uniform(-260, 260), r.uniform(2, 34), r.uniform(.7, 1.3); near = x - self.way; self.quad([(near, y, a), (near, y, a + s), (near, y + s, a + s), (near, y + s, a)], (-self.way, 0, 0), r.choice(['#e8b868', '#c99a58', '#ffdf9e', '#a98a68']), False)

    # --- the ground, as pictures with the light of the lamps on them
    def ground(self, u0, u1, z0, z1, kind, name, base):
        across, deep = 5, 8; w, h = round((u1 - u0) * across), max(2, round((z1 - z0) * deep)); us = u0 + (np.arange(w) + .5) / across; zs = z1 - (np.arange(h) + .5) / deep; U, Z = np.meshgrid(us, zs); X = self.way * (EDGE + U); near = np.zeros((h, w))
        for x, y, z, strength in self.lamps: d = (X - x) ** 2 + (Z - z) ** 2 + y ** 2; near += np.where(d < 900, strength * (0.35 + 0.65 * y / np.sqrt(d)) / (1 + d / 20), 0)
        a = np.ones((h, w, 3)) * hexa(base)
        if kind == 'road':
            v = CURBS[1] - Z; marks = (np.abs(v - 5.76) < 0.07) & ((U % self.dashes) < 2)
            for edge in (2.28, 9.37): marks |= np.abs(v - edge) < 0.06
            for a0, a1 in self.crossings:
                marks &= ~((U > a0 - 1) & (U < a1 + 1))
                for m in (a0 - 4.4, a1 + 0.8): crossing = (U > m) & (U < m + 3.6); marks = (marks & ~crossing) | (crossing & ((v % 1.0) < 0.5))
            a[marks] = hexa('#d6d2c6')
        if kind == 'walk' and (u0 < 60 or self.driven): a *= np.where((U % 1.8 < 0.2) | (Z % 1.2 < 0.13), 0.86, 1)[..., None]
        a = a * (NIGHT * 1.25 * np.array([1.0, 0.92, 0.74]) + WARM * np.minimum(1.15, near)[..., None]) * (np.ones(w) if self.driven else 0.55 + 0.45 * np.clip(us / 16, 0, 1))[None, :, None]; far = (1 - np.exp(-np.maximum(0, us - self.driven) / 330))[None, :, None]; a = a * (1 - far) + hexa(HAZE) * far
        x = sorted((self.x(u0), self.x(u1))); return {'area': tidy_area(x[0], z0, x[1], z1), **({} if kind == 'walk' else {'height': -DROP}), 'color': base, 'art': save_art(name, a[:, ::-1] if self.way < 0 else a, 20), 'glow': True}


tidy_area = lambda *numbers: [int(n) if n == int(n) else round(n, 3) for n in numbers]


def saved(parts, name, about, size=None, middle=None):
    """Writes a model of the city and says where it stands. middle and size are worked out if left out."""
    points = np.array([p for part in parts for row in part.get('skin', []) for p in row] + [part['at'] for part in parts if 'at' in part]); low, high = points.min(0), points.max(0)
    if middle is None: middle = [round((low[0] + high[0]) / 2, 2), -0.2, round((low[2] + high[2]) / 2, 2)]
    middle = np.array(middle); move = lambda p: (np.array(p) - middle).tolist()
    size = size or [2 * (high[0] - middle[0]) + 4, high[1] + 18, 2 * (high[2] - middle[2]) + 4]
    save_model(name, about, size, [{**part, 'skin': [[move(p) for p in row] for row in part['skin']]} if 'skin' in part else {**part, 'at': move(part['at'])} for part in parts])
    return {'label': 'City', 'shape': 'model', 'size': [round(float(s), 3) for s in size], 'at': [float(m) for m in middle], 'color': '#c2a472', 'model': f'models/{name}.json', 'covers': False, 'glow': True}
def real_lamps(end, lamps):
    """Real ones, that light nothing but the car and the first of the old houses."""
    return {f'{end} lamp {i + 1}': {'label': 'Street lamp', 'shape': 'box', 'size': [0.01, 0.01, 0.01], 'at': [x, y, round(z, 2)], 'color': '#ffdca8', 'glow': True, 'covers': False, 'light': {'reach': 18, 'strength': 1.05, 'up': 0.1}} for i, (x, y, z, _) in enumerate(lamps)}


def west(road, sidewalk):
    city = City(-1, 5, 60); city.build(); city.hills(); city.tower()
    things = {f'west end of the street, {name}': saved(parts, f'street-west-{name}', 'The city at the west end of the museum\'s street.') for name, parts in city.parts.items()}
    things.update(real_lamps('west', [lamp for lamp in city.lamps if abs(lamp[0]) < EDGE and CURBS[-1] - 1 < lamp[2] < CURBS[1] + 1]))
    floors = [city.ground(0, END, CURBS[-1], CURBS[1], 'road', 'street-west-road', road)]
    for i, (a, b) in enumerate(((0, 14), (23, 60), (68, 112), (112, END))): floors += [city.ground(a, b, CURBS[1], 0.3, 'walk', f'street-west-north-{i + 1}', sidewalk), city.ground(a, b, SOUTH - 0.3, CURBS[-1], 'walk', f'street-west-south-{i + 1}', sidewalk)]
    for i, (a, b) in enumerate(SIDE_STREETS): floors += [city.ground(a, b, CURBS[1], 27, 'side', f'street-west-side-north-{i + 1}', road), city.ground(a, b, -46, CURBS[-1], 'side', f'street-west-side-south-{i + 1}', road)]
    return things, floors


def east(road, sidewalk):
    """The blocks that Carter drives along, and what is behind them."""
    things, floors, starts = {}, [], [EDGE + k * PITCH for k in range(BLOCKS_IN_A_ROW)]
    for i, kind in enumerate(KINDS):
        city = City(1, 40 + i, 1e9, 1e9); city.block(kind)
        one = saved(city.parts['near'], f'street-block-{kind}', 'A block of the street that Carter drives in from. All of them are equally long.', [PITCH + 6, 48, 80], [EDGE + PITCH / 2, -0.2, -9.75])
        for k, start in enumerate(starts):
            if 'abcdb'[k] == kind:  # no two alike beside each other, the last and the first included
                things[f'city block {k + 1}'] = {**one, 'at': [start + PITCH / 2, *one['at'][1:]], 'passes': True}
    things = dict(sorted(things.items())); things.update(real_lamps('east', [(start + u, 4.3, CURBS[side] + side * 0.7, 0) for start in starts for u, side in POSTS]))
    ground = lambda *how: city.ground(*how)
    floors.append({**ground(0, PITCH, CURBS[-1], CURBS[1], 'road', 'street-block-road', road), 'area': tidy_area(EDGE, CURBS[-1], EDGE + DRIVEN, CURBS[1]), 'repeat': [PITCH, round(CURBS[1] - CURBS[-1], 2)]})
    for a, b, z0, z1, kind, name, color in ((0, HOUSES, CURBS[1], 0.3, 'walk', 'north', sidewalk), (0, HOUSES, SOUTH - 0.3, CURBS[-1], 'walk', 'south', sidewalk), (HOUSES, PITCH, CURBS[1], 27, 'side', 'side-north', road), (HOUSES, PITCH, -46, CURBS[-1], 'side', 'side-south', road)):
        one = ground(a, b, z0, z1, kind, f'street-block-{name}', color); floors += [{**one, 'area': tidy_area(start + a, z0, start + b, z1)} for start in starts]
    city = City(1, 11, 0, DRIVEN); city.behind(); city.hills()
    for name, parts in city.parts.items(): things[f'east end of the street, {name}'] = saved(parts, f'street-east-{name}', 'The city at the east end of the museum\'s street.')
    floors += [city.ground(DRIVEN, BEYOND, CURBS[-1], CURBS[1], 'road', 'street-east-road', road), city.ground(DRIVEN, BEYOND, CURBS[1], 0.3, 'walk', 'street-east-north', sidewalk), city.ground(DRIVEN, BEYOND, SOUTH - 0.3, CURBS[-1], 'walk', 'street-east-south', sidewalk)]
    return things, floors


def build(road, sidewalk):
    """The models, and what goes into stage.json: things and floors."""
    (things, floors), (more, ground) = west(road, sidewalk), east(road, sidewalk)
    return {**things, **more}, floors + ground
