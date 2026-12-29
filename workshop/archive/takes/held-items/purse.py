"""Carter's purse in her left hand, until there are pictures of it.

It is drawn from plain shapes, and moves the way the real one will: the clasp gives, the flap comes up and over, the
purse stands open, and its front bulges while a hand feels about in it. The hand is her everyday "cup". Cashus wanted it
large, with a strap and without a word on it.

There are two strips with the same pictures in the same places. What is in front of a hand that reaches in, that is the
front of the purse and her own thumb, is in the first. What is behind that hand, that is the lining, the back, the flap
once it is up and the strap, is in the second. The game draws them 9 cm apart ("inside" of a strip), so a hand goes in
between.

  python3 purse.py <game folder> <front.png> <inside.png>
  python3 purse.py <game folder> <front.png> <inside.png> scenarios/lot-13/art/hands     with the bare hands of Lot 13
"""
import sys

import numpy as np
from PIL import Image, ImageDraw

game, front_file, inside_file = sys.argv[1:4]
hands = sys.argv[4] if len(sys.argv) > 4 else 'shared/art'
LONGER, WIDER = (1, 1) if hands == 'shared/art' else (1.06, 1.13)  # a man's hand, from the wrist
WIDE, TALL = 180, 200  # pixels of one picture, 460 to a metre; the wrist is in the middle
MORE = TALL - 144  # rows above those of the other hands
S = 6  # drawn so many times as large
LEFT, RIGHT, TOP, BOTTOM = 8, 142, 16, 90  # the purse, in the pixels of a hand's picture: 29 cm wide and 16 high
MIDDLE, HALF = (LEFT + RIGHT) / 2, (RIGHT - LEFT) / 2
RED, FLAPS, STRAP, SATIN, SHADE, GOLD = [np.array(paint, float) for paint in ((112, 20, 36), (130, 27, 44), (98, 17, 31), (222, 194, 150), (122, 94, 66), (222, 170, 70))]
INK, SEAM = (40, 8, 14), (72, 11, 22)
FLAP = 44  # how long the flap is, seen straight on
SAG, RISE = 9, 9  # how far the rim sinks at the front and rises at the back when it is open
RINGS = 17  # from the sides of the purse to where the strap begins
ARCH = 62  # how high the strap stands over the purse
THICK = 5.5  # the strap
TONES = 0.05  # light goes in steps of this, so that every pixel has a clean colour

# For each picture: how much of the flap is seen, 1 closed and -1 all the way up; how far it is open; the bulge of its front.
FRAMES = [(1, 0, 0), (0.8, 0, 0), (0.45, 0.15, 0), (0.12, 0.45, 0), (-0.5, 0.8, 0), (-0.95, 1, 0), (-0.95, 1, 4), (-0.95, 1, -4)]

side = (WIDE - 116) // 2
hand = Image.open(f'{game}/{hands}/carter-left-cup.png').convert('RGBA')
hand = hand.crop((hand.width - 116, 0, hand.width, 144))
place = lambda points: [((x + side) * S, (y + MORE) * S) for x, y in points]
down, over = np.mgrid[0:TALL * S, 0:WIDE * S] / S
over, down = over - side, down - MORE  # of every point, in the pixels of a hand's picture


class Sheet:
    """A picture drawn large, one shape on the other."""

    def __init__(self):
        self.paint = np.zeros((TALL * S, WIDE * S, 3))
        self.there = np.zeros((TALL * S, WIDE * S), bool)

    def lay(self, mask, color, light=1.0):
        light = np.broadcast_to(np.round(np.asarray(light) / TONES) * TONES, mask.shape)
        self.paint[mask] = np.clip(np.asarray(color, float) * light[mask][:, None], 0, 255)
        self.there |= mask

    def shape(self, points, color, light=1.0, line=1.3):
        self.lay(filled(points), color, light)
        if line:
            self.lay(drawn([*points, points[0]], line), INK)

    def small(self):
        """One solid colour for each pixel of the game."""
        blocks = lambda values: values.reshape(TALL, S, WIDE, S, -1).sum((1, 3))
        share = blocks(self.there.astype(float))
        done = np.zeros((TALL, WIDE, 4), np.uint8)
        solid = share[..., 0] >= S * S / 2
        done[solid, :3] = (blocks(self.paint * self.there[..., None]) / np.maximum(share, 1))[solid] + 0.5
        done[solid, 3] = 255
        return Image.fromarray(done)


def filled(points):
    mask = Image.new('1', (WIDE * S, TALL * S))
    ImageDraw.Draw(mask).polygon(place(points), fill=1)
    return np.array(mask)


def drawn(points, thick):
    mask = Image.new('1', (WIDE * S, TALL * S))
    ImageDraw.Draw(mask).line(place(points), fill=1, width=max(1, round(thick * S)), joint='curve')
    return np.array(mask)


def oval(x, y, wide, tall):
    return ((over - x) / wide) ** 2 + ((down - y) / tall) ** 2 <= 1


def rim(depth, steps=32):
    """The edge of the opening from left to right, so far below the top of the purse, or above it."""
    across = np.linspace(-1, 1, steps)
    return [(MIDDLE + u * HALF, TOP + depth * np.sqrt(max(0, 1 - u * u))) for u in across]


def flap(share, inset=0):
    """The flap: down over the front, or up behind the back."""
    across = np.linspace(1, -1, 40)
    base = TOP if share > 0 else TOP - 5
    long = FLAP - inset
    return [(LEFT + inset, base), (RIGHT - inset, base)] + [(MIDDLE + u * (HALF - inset) * 0.985, base + share * long * (0.42 + 0.58 * np.sqrt(max(0, 1 - abs(u) ** 2.8)))) for u in across]


def body(opened, bulge, inset=0):
    low = BOTTOM - inset
    corner = [(np.cos(a), np.sin(a)) for a in np.linspace(0, np.pi / 2, 8)]
    round_ = 13 - inset * 0.6
    right = [(RIGHT + 3 - inset + max(0, bulge) * 0.6 - round_ + round_ * c, low - round_ + round_ * s + abs(bulge) * 0.4 * s) for c, s in corner]
    left = [(LEFT - 3 + inset + min(0, bulge) * 0.6 + round_ - round_ * c, low - round_ + round_ * s + abs(bulge) * 0.4 * s) for c, s in corner][::-1]
    return rim(SAG * opened) + right + left


def leather(bulge=0):
    """Light from the upper left on leather that is a little rounded."""
    across = (over - MIDDLE - bulge * 6) / HALF
    high = (down - TOP) / (BOTTOM - TOP)
    return np.clip(1.1 - 0.15 * (across + 0.28) ** 2 - 0.2 * np.clip(high, 0, 1) ** 1.6, 0.72, None)


def clasp(sheet, y, tall):
    """The gold lock on the edge of the flap, as tall as it looks from here."""
    sheet.lay(oval(MIDDLE, y, 7.2, 6.4 * tall + 0.8), INK)
    sheet.lay(oval(MIDDLE, y, 6, 5.2 * tall + 0.2), GOLD, 1 - 0.2 * np.clip((down - y) / 5, -1, 1))
    if tall > 0.4:
        sheet.lay(oval(MIDDLE, y, 2.6, 2.4 * tall), GOLD * 0.62)
        sheet.lay(oval(MIDDLE - 2.6, y - 2.6 * tall, 1.6, 1.3 * tall), GOLD, 1.35)


def strap(sheet, tipped):
    """The strap stands over the purse, and tips back a little as that opens."""
    turn = np.linspace(np.pi, 0, 60)
    wide = HALF - RINGS
    high = ARCH * (1 - 0.1 * tipped)
    line = [(MIDDLE + wide * np.sign(np.cos(a)) * abs(np.cos(a)) ** 0.72, TOP + 1 - high * np.sin(a) ** 0.85) for a in turn]
    sheet.lay(drawn(line, THICK + 2), INK)
    sheet.lay(drawn(line, THICK), STRAP, 1.1 - 0.22 * (over - MIDDLE) / HALF)
    sheet.lay(drawn([(x - 0.5, y - 1) for x, y in line], 1.3), STRAP, 1.42 - 0.2 * (over - MIDDLE) / HALF)


def rings(sheet):
    for x in (LEFT + RINGS, RIGHT - RINGS):
        sheet.lay((abs(over - x) < 5.2) & (down > TOP - 1) & (down < TOP + 9), INK)
        sheet.lay((abs(over - x) < 4) & (down > TOP) & (down < TOP + 8), STRAP, 1.05)
        ring = oval(x, TOP - 1, 5.6, 5.6) & ~oval(x, TOP - 1, 2.6, 2.6)
        sheet.lay(oval(x, TOP - 1, 6.6, 6.6) & ~oval(x, TOP - 1, 1.8, 1.8), INK)
        sheet.lay(ring, GOLD, 1.12 - 0.25 * (over - x + down - TOP) / 8)


fronts, insides = [], []
thumb = Image.new('L', (116, 144), 0)
ImageDraw.Draw(thumb).polygon([(58 + (x - 58) * WIDER, min(94 + (y - 94) * LONGER, 92 if WIDER == 1 else 87)) for x, y in [(24, 38), (38, 38), (38, 57), (46, 72), (52, 92), (24, 92)]], fill=255)
fingers = Image.new('L', (116, 144), 0)  # they are behind the purse
ImageDraw.Draw(fingers).rectangle((0, 0, 116, 70), fill=255)
nothing = Image.new('L', hand.size)
for share, opened, bulge in FRAMES:
    sheet = Sheet()
    sheet.shape(body(opened, bulge), RED, leather(bulge))
    edge = body(opened, bulge, 5)[32:]
    sheet.lay(drawn([(RIGHT - 4, TOP + 12), *edge, (LEFT + 4, TOP + 12)], 1.1), SEAM)
    if opened > 0.3:
        sheet.lay(drawn([(x, y + 2) for x, y in rim(SAG * opened)], 1.6), RED, 1.4)  # the edge catches the light
    if share > 0:
        sheet.shape(flap(share), FLAPS, leather() + 0.06 + 0.16 * np.clip(1 - (down - TOP) / 7, 0, 1))
        if share > 0.3:
            sheet.lay(drawn(flap(share, 4)[2:], 1.1), SEAM)
        clasp(sheet, TOP + share * FLAP - 4 * share, share)
    rings(sheet)
    front = Image.new('RGBA', (WIDE, TALL))
    front.paste(hand, (side, MORE), Image.composite(nothing, hand.getchannel('A'), fingers))
    front.alpha_composite(sheet.small())
    front.paste(hand, (side, MORE), Image.composite(hand.getchannel('A'), nothing, thumb))
    fronts.append(front)

    sheet = Sheet()
    if opened > 0.3:
        if share < 0:
            sheet.shape(flap(share), SATIN, 1.06 - 0.12 * (over - MIDDLE) / HALF - 0.16 * np.clip((down - TOP + 14) / 14, 0, 1))
            clasp(sheet, TOP - 5 + share * FLAP + 7, 0.62)
        sheet.shape(rim(-RISE * opened) + rim(SAG * opened + 6)[::-1], SATIN, 0.92)
        sheet.lay(filled([(x * 0.93 + MIDDLE * 0.07, y + 3) for x, y in rim(-RISE * opened * 0.75) + rim(SAG * opened + 5)[::-1]]), SHADE, 1.1 - 0.5 * np.clip((down - TOP + RISE) / 18, 0, 1))
    strap(sheet, opened)
    insides.append(sheet.small())


def save(frames, file):
    sheet = Image.new('RGBA', (WIDE * len(frames), TALL))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (WIDE * i, 0))
    done = np.array(sheet)
    done[done[..., 3] == 0] = 0
    Image.fromarray(done).quantize(64, method=Image.Quantize.FASTOCTREE, dither=0).save(file, optimize=True)


save(fronts, front_file)
save(insides, inside_file)
