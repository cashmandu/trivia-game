"""python3 hand.py <art folder>: the red museum guard holds out his left hand for Carter's banana, museum-guard-hand.png

He is his standing picture with the left arm of the third step of his walk, in which it is bent in front of him. It is
the same arm, the same hand and nearly the same place as when he carries the banana over to the canvas afterwards.
Nothing is painted, turned or scaled."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../tools'))
import numpy as np
from PIL import Image, ImageDraw
import pixels as px

ART = sys.argv[1]
WIDE, STEP = 78, 58
stand, walk = px.load(f'{ART}/museum-guard.png'), px.load(f'{ART}/museum-guard-walk.png')
RIGHT, UP = 11, 3  # how far the walking body is from the standing one
step = np.zeros_like(stand)
step[:-UP, RIGHT:RIGHT + STEP] = walk[UP:, 2 * STEP:3 * STEP]

# Without the arm that hangs down. Its shadow on his jacket stays, and where the hand was the jacket goes on in that shade.
out = stand.copy()
out[33:55, 55:] = 0
out[55:65, 55:] = 0
out[55:65, 52:55] = out[55:65, 51:52]  # one saw past his waist there; now his elbow is in front of it
out[65:96, 54:] = 0
out[80:93, 52:54] = out[80:93, 51:52]

# The bent arm, drawn on the standing picture: shoulder, elbow, cuff, hand, and back along the forearm.
outline = Image.new('L', (WIDE, len(stand)))
ImageDraw.Draw(outline).polygon([(55, 32), (62, 32), (66, 60), (55, 67), (52, 71), (41, 72), (41, 66), (46, 62), (50, 60), (53, 56), (55, 50)], fill=255)
arm = (np.array(outline) > 0) & (step[..., 3] > 0)
out[arm] = step[arm]
specks = arm & (out[..., :3].min(-1) > 120) & (np.indices(arm.shape)[0] < 62)
out[specks] = out[60, 51]  # where one saw past his waist on the walking picture
px.save(out, f'{ART}/museum-guard-hand.png')
