"""Makes seated pictures of guests who had only standing ones: the same picture, cut at the hips as the bidders' are.
   python3 seated.py <folder with guest pictures> <folder to write to>"""
import sys
from pathlib import Path
from PIL import Image
SIDES = ['', '-quarter', '-side', '-quarter-back', '-back']; ACTS = ['-quarter-lift', '-quarter-sip', '-quarter-laugh', '-quarter-talk']
WHO = {'woman-40': SIDES, 'woman-37': ACTS, 'man-35': ACTS}
source, out = map(Path, sys.argv[1:]); out.mkdir(parents=True, exist_ok=True)
for who, pictures in WHO.items():
    for name in pictures:
        im = Image.open(source / f'guest-{who}{name}.png'); a = im.convert('RGBA'); w, h = a.size
        cut = round(h / 2); empty = im.getpixel(next((x, y) for y in range(h) for x in range(w) if a.getpixel((x, y))[3] == 0))
        seated = im.copy(); seated.paste(empty, (0, cut, w, h)); extra = {'transparency': im.info['transparency']} if 'transparency' in im.info else {}
        seated.save(out / f'seated-{who}{name}.png', optimize=True, **extra)
