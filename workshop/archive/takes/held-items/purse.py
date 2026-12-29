"""A plain stand-in for Carter's purse in her left hand, until there are pictures of it.

It is flat shapes with a label on them, and moves the way the real one will: the clasp gives, the flap comes up and
over, the purse stands open, and its front bulges while a hand rummages in it. The hand is her everyday "cup".

There are two strips with the same pictures in the same places. What is in front of a hand that reaches in, that is the
front of the purse and her own thumb, is in the first. What is behind that hand, that is the lining, the back and the
flap once it is up, is in the second. The game draws them 9 cm apart ("inside" of a strip), so a hand goes in between.

  python3 purse.py <game folder> <front.png> <inside.png>
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

game, front_file, inside_file = sys.argv[1:4]
WIDE, TALL = 132, 194  # pixels of one picture, 460 to a metre
MORE = TALL - 144  # rows above those of the other hands
S = 6  # drawn so many times as large
LEFT, RIGHT, TOP, BOTTOM = 26, 120, 36, 88  # the purse, in the pixels of a hand's picture
MIDDLE = (LEFT + RIGHT) / 2
RED, LIT, DARK, SATIN, SHADE, GOLD, LIGHT, INK, CREAM = '#8a1a2c', '#a32a3b', '#5c0f1c', '#d8b98a', '#8d6f4d', '#d9a441', '#f6d98a', '#2b070d', '#fff3dc'
FLAP = 31  # how long the flap is, seen straight on
SAG, RISE = 7, 8  # how far the rim sinks at the front and rises at the back when it is open

# For each picture: how much of the flap is seen, 1 closed and -1 all the way up; how far it is open; the bulge of its front.
FRAMES = [(1, 0, 0), (0.8, 0, 0), (0.45, 0.15, 0), (0.12, 0.45, 0), (-0.5, 0.8, 0), (-0.95, 1, 0), (-0.95, 1, 3), (-0.95, 1, -3)]

side = (WIDE - 116) // 2
hand = Image.open(f'{game}/shared/art/carter-left-cup.png').convert('RGBA')
hand = hand.crop((hand.width - 116, 0, hand.width, 144))
place = lambda points: [((x + side) * S, (y + MORE) * S) for x, y in points]


def shape(draw, points, fill, line=INK, thick=1.6):
    draw.polygon(place(points), fill=fill)
    draw.line(place([*points, points[0]]), fill=line, width=round(thick * S), joint='curve')


def rim(depth, steps=24):
    """The edge of the opening from left to right, so far below the top of the purse, or above it."""
    across = np.linspace(-1, 1, steps)
    return [(MIDDLE + u * (RIGHT - LEFT) / 2, TOP + depth * np.sqrt(max(0, 1 - u * u))) for u in across]


def flap(share):
    """The flap: down over the front, or up behind the back."""
    half = (RIGHT - LEFT) / 2
    across = np.linspace(1, -1, 24)
    base = TOP if share > 0 else TOP - 5
    return [(LEFT, base), (RIGHT, base)] + [(MIDDLE + u * half * 0.97, base + share * FLAP * (0.45 + 0.55 * np.sqrt(max(0, 1 - abs(u) ** 2.6)))) for u in across]


def body(opened, bulge):
    lower = [(RIGHT + 1 + bulge * 0.5, BOTTOM - 12), (RIGHT - 3, BOTTOM - 2), (RIGHT - 12, BOTTOM + abs(bulge) * 0.6), (LEFT + 12, BOTTOM + abs(bulge) * 0.6), (LEFT + 3, BOTTOM - 2), (LEFT - 1 + bulge * 0.5, BOTTOM - 12)]
    return rim(SAG * opened) + lower


def label(picture, bulge):
    font = ImageFont.load_default(size=17 * S)
    draw = ImageDraw.Draw(picture)
    x, y = place([(MIDDLE + 5 + bulge * 0.6, BOTTOM - 11)])[0]
    draw.text((x, y), 'PURSE', fill=CREAM, font=font, anchor='mm', stroke_width=2, stroke_fill=CREAM)


def small(picture):
    """One solid colour for each pixel of the game."""
    whole = np.asarray(picture).astype(float).reshape(TALL, S, WIDE, S, 4)
    share = whole[..., 3:].sum((1, 3))
    paint = (whole[..., :3] * whole[..., 3:]).sum((1, 3)) / np.maximum(share, 1)
    done = np.zeros((TALL, WIDE, 4), np.uint8)
    solid = share[..., 0] >= 127.5 * S * S
    done[solid, :3] = np.clip(paint[solid] + 0.5, 0, 255)
    done[solid, 3] = 255
    return Image.fromarray(done)


fronts, insides = [], []
thumb = Image.new('L', (116, 144), 0)
ImageDraw.Draw(thumb).polygon([(24, 38), (38, 38), (38, 57), (46, 72), (52, 90), (24, 90)], fill=255)
fingers = Image.new('L', (116, 144), 0)  # they are behind the purse
ImageDraw.Draw(fingers).rectangle((0, 0, 116, 70), fill=255)
for share, opened, bulge in FRAMES:
    big = Image.new('RGBA', (WIDE * S, TALL * S))
    draw = ImageDraw.Draw(big)
    shape(draw, body(opened, bulge), RED)
    draw.line(place([(LEFT + 6, BOTTOM - 5), (RIGHT - 6, BOTTOM - 5)]), fill=DARK, width=S)
    label(big, bulge)
    if share > 0:
        shape(draw, flap(share), LIT)
        x, y = place([(MIDDLE, TOP + share * FLAP - 3)])[0]
        tall = max(1.2, 4.4 * share) * S
        draw.ellipse((x - 4.4 * S, y - tall, x + 4.4 * S, y + tall), fill=GOLD, outline=INK, width=S)
        draw.ellipse((x - 2.4 * S, y - tall * 0.6, x + 0.4 * S, y - tall * 0.05), fill=LIGHT)
    front = Image.new('RGBA', (WIDE, TALL))
    front.paste(hand, (side, MORE), Image.composite(Image.new('L', hand.size), hand.getchannel('A'), fingers))
    front.alpha_composite(small(big))
    front.paste(hand, (side, MORE), Image.composite(hand.getchannel('A'), Image.new('L', hand.size), thumb))
    fronts.append(front)

    big = Image.new('RGBA', (WIDE * S, TALL * S))
    draw = ImageDraw.Draw(big)
    if opened > 0.3:
        if share < 0:
            shape(draw, flap(share), SATIN)
            x, y = place([(MIDDLE, TOP - 5 + share * FLAP + 4)])[0]
            draw.ellipse((x - 3 * S, y - 3 * S, x + 3 * S, y + 3 * S), fill=GOLD, outline=INK, width=S)
        shape(draw, rim(-RISE * opened) + rim(SAG * opened + 5)[::-1], SATIN)
        inner = [(x * 0.9 + MIDDLE * 0.1, y + 3) for x, y in rim(-RISE * opened * 0.7) + rim(SAG * opened + 4)[::-1]]
        draw.polygon(place(inner), fill=SHADE)
    insides.append(small(big))


def save(frames, file):
    sheet = Image.new('RGBA', (WIDE * len(frames), TALL))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (WIDE * i, 0))
    done = np.array(sheet)
    done[done[..., 3] == 0] = 0
    Image.fromarray(done).quantize(48, method=Image.Quantize.FASTOCTREE, dither=0).save(file, optimize=True)


save(fronts, front_file)
save(insides, inside_file)
