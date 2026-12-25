"""The gold-lined panels of Lot 13's auction hall are three pictures above each other: cream-low, cream and cream-top. cream-low and
cream did not meet: the plaster changed colour there and the frames stepped aside by a pixel, all round the hall. This carries the
last course of cream on into cream-low, as cream does by itself where it repeats, and puts the frames below each other.
python3 cream_joint.py <the scenario's art folder> : run it once, on a cream-low that rooms.py has just made."""
import sys, numpy as np
from PIL import Image

ROWS = 6     # from the bottom of cream up to and with its last joint
FROM = 148   # from this column on, the frame of cream-low stood one pixel too far left

art = sys.argv[1]
upper, lower = (np.array(Image.open(f'{art}/{name}.png').convert('RGB')) for name in ('cream', 'cream-low'))
lower[:, FROM:] = lower[:, FROM - 1:-1].copy()
lower[:ROWS] = upper[-ROWS:][::-1]
colours, index = np.unique(lower.reshape(-1, 3), axis=0, return_inverse=True)
picture = Image.fromarray(index.reshape(lower.shape[:2]).astype(np.uint8), 'P')
picture.putpalette(colours.flatten().tolist())
picture.save(f'{art}/cream-low.png')
