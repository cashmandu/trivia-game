"""The take "pulls the key out" of Lot 13: Carter's fingers have the car key, turn it to off and pull it out of the lock.

  python3 key_take.py <game folder>

The lock is where stage.json puts it, on the parked car. The hand goes straight back along the lock, as far as the blade
in its picture has come out by then, so that the tip stays in the lock until the key is free.
"""
import json
import sys
from math import cos, radians, sin

game = sys.argv[1]
CAR, LOCK = (3.4, -0.13, -5.65), (0.06, 0.622, -0.602)  # the parked car faces west: its z is the room's x, its x the room's -z
YAW, PITCH, LEANS = 289.8, -33.8, 24  # how he looks at it, and how far to the left his hand points on screen
HEAD = 0.031  # metres from the lock to the middle of the key's head
THUMB = (-0.013, -0.007)  # where the tip of the thumb is from there, to the right and up along the hand
PICTURES = [0, 0, 1, 2, 2, 3, 4, 5, 5, 6, 7]
OUT = [0, 0, 0, 0, 0, 0.026, 0.053, 0.08, 0.104, 0.118, 0.124]  # metres the key has come
UP = [0, 0, 0, 0, 0, 0, 0, 0.004, 0.014, 0.022, 0.026]  # and the hand has risen
TURNS = [10, 10, 1, -8, -8, -7, -5, -3, -1, 0, 0]  # degrees at the wrist, clockwise

lock = (CAR[0] + LOCK[2], CAR[1] + LOCK[1], CAR[2] - LOCK[0])
yaw, pitch, leans = radians(YAW), radians(PITCH), radians(LEANS)
right = (cos(yaw), 0, -sin(yaw))
up = (-sin(yaw) * sin(pitch), cos(pitch), -cos(yaw) * sin(pitch))
along = [cos(leans) * u - sin(leans) * r for u, r in zip(up, right)]
aside = [cos(leans) * r + sin(leans) * u for u, r in zip(up, right)]
at = []
for out, rises in zip(OUT, UP):
    head = (lock[0] + HEAD + out, lock[1] + rises, lock[2])
    at.append([round(h + THUMB[0] * a + THUMB[1] * b, 4) for h, a, b in zip(head, aside, along)])
take = {'framesPerSecond': 12, 'count': len(PICTURES), 'marks': {'turns': [0, 3], 'pulls': [4, len(PICTURES) - 1]}, 'things': {
    'right arm': {'at': at, 'picture': PICTURES, 'roll': TURNS},
    'key in the ignition': {'shown': [0] * len(PICTURES)},
}}
json.dump(take, open(f'{game}/scenarios/lot-13/takes/pulls-the-key-out.json', 'w'), separators=(',', ':'))
first = at[0]
print('reach to, on the car:', [round(-(first[2] - CAR[2]), 4), round(first[1] - CAR[1], 4), round(first[0] - CAR[0], 4)])
