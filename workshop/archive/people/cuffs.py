"""Takes the pointed corners off the cuffs of Carter's gloves.

Her gloves were cut out of pictures in which the cuff hangs open, so one corner of it came to a thin point.
On a bent wrist that point stuck out beside her sleeve. The hem of every picture now ends level.

    python3 workshop/archive/people/cuffs.py [<folder with the carter-*.png>]
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

WIDE = 116  # pixels of one picture of a strip
CUFF = 110  # the row from which on there is nothing but cuff
LEVEL = 1  # pixels that the hem may go down further than it does in its middle
FLARE = 39  # the cuff that the other hand tugs at spreads out no further to the side than this

folder = Path(sys.argv[1] if len(sys.argv) > 1 else 'shared/art')
for path in sorted(folder.glob('carter-*-*.png')):
    if 'carter-arm' in path.name:
        continue
    picture = Image.open(path)
    listed = picture.mode == 'P'  # its colours are in a list, whose first one is clear
    solid = np.array(picture.convert('RGBA'))[..., 3] > 0
    gone = np.zeros_like(solid)
    for left in range(0, solid.shape[1], WIDE):
        one = solid[:, left:left + WIDE]
        if path.name == 'carter-left-tug.png':
            gone[CUFF:, left:left + FLARE] = one[CUFF:, :FLARE]
            continue
        columns = np.nonzero(one[CUFF:].any(axis=0))[0]
        hem = int(np.median([np.nonzero(one[:, x])[0].max() for x in columns])) + LEVEL
        gone[hem + 1:, left:left + WIDE] = one[hem + 1:]
    if not gone.any():
        continue
    pixels = np.array(picture)
    pixels[gone] = 0
    done = Image.fromarray(pixels, picture.mode)
    if listed:
        done.putpalette(picture.getpalette())
    done.save(path, optimize=True, **({'transparency': 0} if listed else {}))
    print(path.name, int(gone.sum()), 'pixels')
