"""Carter's car keys as a flat picture, for as long as they hang from her fingers.

The picture is Cashus's (it was scenarios/lot-13/art/keys.png, with a red fob). The 3D keys that fall into the valet's
hand have a cream fob, because red is lost in front of his jacket and the carpet, so this one gets cream as well: only
the hue of the leather changes, its light and shade stay.

  python3 keys.py <game folder> <out.png>
"""
import sys

import numpy as np
from PIL import Image

game, out = sys.argv[1:3]
CREAM = np.array([255, 246, 228.0])
keys = np.array(Image.open(f'{game}/scenarios/lot-13/art/keys.png').convert('RGBA'))
red, green, blue = (keys[..., i].astype(float) for i in range(3))
leather = (keys[..., 3] > 0) & (red > 1.45 * green) & (red - blue > 30)
light = red[leather] / np.percentile(red[leather], 97)
keys[leather, :3] = np.clip(CREAM * np.clip(0.12 + 0.95 * light, 0, 1)[:, None], 0, 255)
rows, columns = np.nonzero(keys[..., 3])
keys = keys[rows.min():rows.max() + 1, columns.min():columns.max() + 1]
Image.fromarray(keys).quantize(40, method=Image.Quantize.FASTOCTREE, dither=0).save(out, optimize=True)
print(keys.shape)
