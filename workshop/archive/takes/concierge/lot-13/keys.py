"""The concierge types: only the arm of his that shows beside the computer moves, by a pixel or two.
Every pixel is his own, from his picture of reading.

  python3 keys.py <the art folder of Lot 13>

  concierge-list-types    three pictures: still, his elbow a little further out, and his arm a little higher
"""
import sys
import numpy as np
from PIL import Image

SLEEVE, ELBOW, HAND, BODY = 42, 51, 92, 24   # rows: where his sleeve leaves his side, his elbow, below his hand. BODY: the dark fold before his jacket

def out(one):
    """His elbow two pixels further from his body, and half that above it. The fold behind it gets that much wider."""
    two = one.copy()
    for rows, by in ((slice(SLEEVE, ELBOW), 1), (slice(ELBOW, HAND), 2)):
        two[rows, :BODY - by] = one[rows, by:BODY]
        two[rows, BODY - by:BODY] = one[rows, BODY - 1:BODY]
    return two

def up(one):
    """His arm one pixel higher, from where his sleeve leaves his side."""
    two = one.copy()
    two[SLEEVE:HAND, :BODY] = one[SLEEVE + 1:HAND + 1, :BODY]
    return two

if __name__ == '__main__':
    art = sys.argv[1]
    read = np.array(Image.open(f'{art}/concierge-list-read.png').convert('RGBA'))
    strip = np.hstack([read, out(read), up(read)])
    colours, which = np.unique(strip.reshape(-1, 4), axis=0, return_inverse=True)
    image = Image.fromarray(which.reshape(strip.shape[:2]).astype(np.uint8), 'P')
    image.putpalette(colours[:, :3].tobytes())
    image.save(f'{art}/concierge-list-types.png', transparency=bytes(colours[:, 3]), optimize=True)
