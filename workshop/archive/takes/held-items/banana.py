"""Two more pictures of the hand with the banana, for when it comes out of Carter's purse.

A whole banana is longer than her purse is deep, so its tip would come through the bottom. In picture 14 of the strip
it is cut off at her fingers, and in picture 15 halfway up. The cut is always behind the front of the purse. Nothing is
painted: both are picture 0 without its top.

  python3 banana.py <game folder>      (only once: it adds them to the strip that is there)
"""
import sys

import numpy as np
from PIL import Image

path = f'{sys.argv[1]}/workshop/archive/people/bare-hands/gloved/carter-right-banana.png'
WIDE, WHOLE = 116, 14
CUTS = [(50, 47), (27, 0)]  # rows from the top that go; in the first, columns up to 57 only from the second number on, where a finger is
strip = Image.open(path)
assert strip.size[0] == WIDE * WHOLE, 'they are there already'
pixels, clear = np.array(strip), strip.info['transparency']
clear = clear if isinstance(clear, int) else clear.index(0)
more = []
for rows, finger in CUTS:
    picture = pixels[:, :WIDE].copy()
    picture[:finger or rows] = clear
    if finger:
        picture[finger:rows, 57:] = clear
    more.append(picture)
wider = Image.fromarray(np.hstack([pixels, *more]), 'P')
wider.putpalette(strip.getpalette())
wider.save(path, transparency=strip.info['transparency'], optimize=True)
print(wider.size)
