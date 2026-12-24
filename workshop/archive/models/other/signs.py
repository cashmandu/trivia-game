"""Turns the letters of the four door signs into pictures: python signs.py <game folder>

As a picture, a sign far away or seen from the side is averaged like every other picture, and stays readable.
As thin 3D strips the letters were thinner than a pixel and broke up. The letters are the same ones. Run once, after doorsigns.py.
"""
import json, re, sys
import numpy as np
from PIL import Image, ImageDraw

gala = f'{sys.argv[1]}/scenarios/gala'
DOTS, FINE = 84, 8  # pixels in a metre, and how much finer the letters are cut before that
text = open(f'{gala}/stage.json').read()
for name in ('picasso', 'van gogh', 'dali', 'monet'):
    path = f"{gala}/models/name-board-{name.replace(' ', '-')}.json"
    model = json.load(open(path))
    wide, tall, _ = next(part for part in model['parts'] if part.get('name') == 'board')['block']
    size = [round(wide * DOTS), round(tall * DOTS)]
    big = Image.new('L', [n * FINE for n in size], 0); draw = ImageDraw.Draw(big)
    dot = lambda p: ((p[0] / wide + 0.5) * big.width, (1 - p[1] / tall) * big.height)
    letters = [part for part in model['parts'] if 'skin' in part]
    for part in letters:
        for low, high in zip(part['skin'], part['skin'][1:]):
            for i in range(len(low) - 1): draw.polygon([dot(low[i]), dot(low[i + 1]), dot(high[i + 1]), dot(high[i])], fill=255)
    inked = np.asarray(big).reshape(size[1], FINE, size[0], FINE).mean((1, 3)) > 127
    board, ink = '#f3f0e8', letters[0]['color']
    picture = Image.fromarray(inked.astype(np.uint8), 'P')
    picture.putpalette([int(c[i:i + 2], 16) for c in (board, ink) for i in (1, 3, 5)])
    file = f"name-{name.replace(' ', '-')}.png"
    picture.save(f'{gala}/art/{file}', bits=1)
    kept = [part for part in model['parts'] if 'skin' not in part]
    open(path, 'w').write('{\n  "about": ' + json.dumps(model['about'].replace('black hand-drawn letters on a white board in a black frame', 'a white board in a black frame. The name on it is a picture')) + ',\n  "parts": [\n    ' + ',\n    '.join(json.dumps(p) for p in kept) + '\n  ]\n}\n')
    line = re.search(rf'\n( *)"{name} name board": (\{{.*?\}}),?(?=\n)', text)
    at = json.loads(line[2])['at']
    thing = {'label': 'Name', 'shape': 'box', 'size': [wide, tall, 0.01], 'at': [round(at[0] + 0.023, 3), round(at[1] + 0.08, 3), at[2]], 'facing': 'east', 'color': board, 'sides': {'front': f'art/{file}'}}
    text = text[:line.start()] + f'\n{line[1]}"{name} name board": {line[2]},\n{line[1]}"{name} name": {json.dumps(thing)}' + (',' if text[line.end() - 1] == ',' else '') + text[line.end():]
    print(name, size)
open(f'{gala}/stage.json', 'w').write(text)
