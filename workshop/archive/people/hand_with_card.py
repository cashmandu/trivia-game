"""Puts the key card into the picture of Carter's hand with thumb and finger together (carter-right-pinch, the last
of its six pictures): the thumb lies on the card, the other fingers are behind it. The card is measured, not painted:
86 by 54 mm at 460 pixels to a metre, like the hand.

  python3 hand_with_card.py <game folder> <out.png>
  python3 hand_with_card.py <game folder> <out.png> scenarios/lot-13/art/hands     with the bare hands of Lot 13
"""
import sys
import numpy as np
from PIL import Image

game, out = sys.argv[1:3]
hands = sys.argv[3] if len(sys.argv) > 3 else 'shared/art'
METRE = 460
SIZE = (0.086 * METRE, 0.054 * METRE)
MIDDLE = (41.0, 26.0)  # pixel of the hand's picture where the middle of the card is
TURN = 0  # degrees clockwise; along the rows of the picture its edge is clean
EDGE, EMBLEM = 0.0048 * METRE, 0.0095 * METRE  # as wide as it has to be to be seen; the radius of the emblem
GOLD, LIGHT, BLACK, SHEEN = (222, 176, 82), (240, 202, 114), (28, 25, 26), (43, 39, 40)
THUMB = (42, 54, 27)  # its columns, and its highest row
if hands != 'shared/art':  # a man's hand is 6 % longer and 13 % wider, from the wrist
    MIDDLE, THUMB = (38.8, 21.9), (37, 53, 20)

hand = np.array(Image.open(f'{game}/{hands}/carter-right-pinch.png').convert('RGBA'))[:, -116:]
height, width = hand.shape[:2]
card = np.zeros((height, width, 4), np.uint8)
a = np.radians(TURN)
FINE = 5
for y in range(height):
    for x in range(width):
        paints = []
        for j in range(FINE):
            for i in range(FINE):
                dx, dy = x + (i + 0.5) / FINE - MIDDLE[0], y + (j + 0.5) / FINE - MIDDLE[1]
                u, v = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)  # along the card and down it
                far = min(SIZE[0] / 2 - abs(u), SIZE[1] / 2 - abs(v))
                if far < 0 or (SIZE[0] / 2 - abs(u)) + (SIZE[1] / 2 - abs(v)) < 1.6:  # its corners are round
                    continue
                emblem = abs(u) + abs(v) < EMBLEM
                paints.append((LIGHT if v < 0 else GOLD) if far < EDGE or emblem else SHEEN if u + v * 0.6 < -9 else BLACK)
        if len(paints) * 2 >= FINE * FINE:
            card[y, x] = (*np.mean(paints, axis=0).round().astype(int), 255)

thumb = np.zeros((height, width), bool)
thumb[THUMB[2]:60, THUMB[0]:THUMB[1]] = hand[THUMB[2]:60, THUMB[0]:THUMB[1], 3] > 127
result = np.where((card[..., 3:] > 0) & ~thumb[..., None], card, hand)
Image.fromarray(result.astype(np.uint8)).save(out, optimize=True)
