"""python3 shots.py frames.raw out.png zoom columns frame,frame,... [feed]"""
import sys, json
import numpy as np
from PIL import Image, ImageDraw
raw, out, zoom, cols, which = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
feed = len(sys.argv) > 6
W, H = (320, 180) if feed and sys.argv[6] == 'only' else (480, 270)
a = np.fromfile(raw, np.uint8).reshape(-1, H, W, 4)
scenes = json.load(open(raw + '.json'))
if which.startswith('/'): idx = list(range(0, len(a), int(which[1:])))
else: idx = [int(x) % len(a) for x in which.split(',')]
tiles = []
for i in idx:
    im = Image.fromarray(a[i][:, :, :3])
    if feed and sys.argv[6] != 'only': im = im.crop(tuple(int(v) for v in sys.argv[6].split(',')))
    im = im.resize((round(im.width * zoom), round(im.height * zoom)), Image.NEAREST if zoom >= 1 else Image.BOX)
    ImageDraw.Draw(im).text((4, 2), f'{i} {scenes[i]}', fill=(255, 255, 0))
    tiles.append(im)
w, h = tiles[0].size; rows = -(-len(tiles) // cols)
sheet = Image.new('RGB', (cols * (w + 4), rows * (h + 4)))
for k, im in enumerate(tiles): sheet.paste(im, (k % cols * (w + 4), k // cols * (h + 4)))
sheet.save(out); print(sheet.size, len(a), 'frames')
