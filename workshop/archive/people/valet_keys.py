"""The valet takes Carter's keys: his missing poses, put together from pictures of him that are there already, in the game's
own pixels. Nothing is painted, turned or scaled, only his mouth is set pixel by pixel.

  python3 valet_keys.py <the original's art folder> <the art folder to write to>

  valet-hand-out    he holds out his left hand, palm up: that arm is from valet-startled (sheet M5)
  valet-keys        the same hand, closed: that arm is from the seventh picture of valet-run (sheet C10)
  valet-greets      him talking calmly while he stands: mouth shut, half open, open, and a blink (his mouth is from valet-calm)
  valet-keys-talk   the same with the closed hand
  valet-blink       his eyes shut, without the pale pixel that stayed in one of them
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

source, out = sys.argv[1:3]
load = lambda name: np.array(Image.open(f'{source}/{name}.png').convert('RGBA'))


def save(name, picture):
    """As a palette, with every pixel exactly as it is: a third of the size."""
    picture = np.where(picture[..., 3:] > 0, picture, 0).astype(np.uint8)
    colours, which = np.unique(picture.reshape(-1, 4), axis=0, return_inverse=True)
    image = Image.fromarray(which.reshape(picture.shape[:2]).astype(np.uint8), 'P')
    image.putpalette(colours[:, :3].tobytes())
    image.save(f'{out}/{name}.png', transparency=bytes(colours[:, 3]), optimize=True)


WIDTH = 76
stand, startled, calm, run = load('valet'), load('valet-startled'), load('valet-calm'), load('valet-run')

# His left arm is on the right in the picture. Without it: his trousers and the side of his jacket, which the arm hides.
ARM, HEM = 48, 97  # the first column of the arm, and the row below which both pictures have the same legs
SEAM = 50  # the last column of his trousers; right of it only crumbs of the hand that hung there are left
hand_out = stand.copy()
hand_out[26:HEM, ARM:] = startled[26:HEM, ARM:]
hand_out[66:101, SEAM + 1:] = 0
for row in range(66, HEM):
    edge = hand_out[row, SEAM - 2:SEAM + 1]
    for i in (1, 2):
        if edge[i, 3] == 0 or edge[i, 0] > edge[i, 2]: edge[i] = edge[i - 1]

# The arm of the runner sits a little lower and further left. Its outline, drawn on the standing picture:
DOWN, LEFT = 5, 2
FIST = [(37, 51), (44, 50.5), (47, 50), (51, 46), (51, 30), (52, 25), (70, 25), (70, 57.6), (50, 57.6), (47, 59.5), (37, 59.5)]
runner = np.zeros_like(stand)
runner[:-DOWN, LEFT:] = run[DOWN:, 6 * WIDTH:7 * WIDTH - LEFT]
outline = Image.new('L', (WIDTH, len(stand)))
ImageDraw.Draw(outline).polygon(FIST, fill=255)
arm = (np.array(outline) > 0) & (runner[..., 3] > 0)
keys = hand_out.copy()
keys[26:62, SEAM + 1:] = 0
keys[arm] = runner[arm]

# His mouth. Closed it is the one of the standing picture; open it is the one he has in valet-calm, a little less dark at its ends.
MOUTH = (35, 19)  # the first pixel of the rows below
SAYS = {
    'half': ['f4c7b0 d5a087 b07c67 b07c67 d5a087 d5a087',
             'f4c7b0 a35c43 604131 604131 a35c43 b07c67',
             'd5a087 d5a087 b07c67 b07c67 b07c67 b07c67'],
    'open': ['f4c7b0 b07c67 b07c67 b07c67 b07c67 b07c67',
             'd5a087 604131 422a1e 422a1e 604131 b07c67',
             'd5a087 b07c67 a35c43 a35c43 b07c67 b07c67'],
}

def says(how, one):
    two = one.copy()
    for y, row in enumerate(SAYS[how], MOUTH[1]):
        for x, colour in enumerate(row.split(), MOUTH[0]): two[y, x, :3] = tuple(bytes.fromhex(colour))
    return two

# His eyes shut. In the old picture one pale pixel of an open eye was left.
blink = load('valet-blink')
blink[14, 40, :3] = blink[14, 41, :3]

def shut(one):
    two = one.copy()
    two[11:16, 32:44] = blink[11:16, 32:44]
    return two

def talk(one):
    """The four pictures the game goes through: his mouth closed, half open and open, and a blink."""
    return np.hstack([one, says('half', one), says('open', one), shut(one)])

if __name__ == '__main__':
    save('valet-blink', blink)
    save('valet-greets', talk(stand))
    save('valet-keys-talk', talk(keys))
    save('valet-hand-out', hand_out)
    save('valet-keys', keys)
