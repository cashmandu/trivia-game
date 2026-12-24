"""Adds the rooms and the desk to a gala that already has its people and objects.
BASE is the commit to start from, in the copy of the game at GAME."""
import ast, json, re, os
import numpy as np
from PIL import Image
from names import ROOMS
GAME = os.environ.get('GAME', '/tmp/art2/play'); BASE = os.environ.get('BASE', 'HEAD')
ART = f'{GAME}/scenarios/gala/art'
source = open('wire.py').read()
for part in ast.parse(source).body:              # the small helpers of the first script
    if isinstance(part, ast.FunctionDef): exec(ast.get_source_segment(source, part))
stage = os.popen(f'cd {GAME} && git show {BASE}:scenarios/gala/stage.json').read()
play = os.popen(f'cd {GAME} && git show {BASE}:scenarios/gala/scenario.json').read()
none = 'art/nothing.png'
disc = Image.open('out/bell/bell-inside.png').convert('RGBA'); wall = Image.open('out/bell/wall.png').convert('RGBA')
back = Image.new('RGBA', disc.size)
for x in range(0, disc.width, wall.width):
    for y in range(0, disc.height, wall.height): back.paste(wall, (x, y))
back.alpha_composite(disc); back.save('out/bell/bell-top.png')
for some in ROOMS.values():
    for made, name, *_ in some: compact(Image.open(f'out/{made}.png').convert('RGBA')).save(f'{ART}/{name}.png', optimize=True)
exec(open('wirerooms.py').read())
exec(open('wiredesk.py').read())
json.loads(stage); json.loads(play)
open(f'{GAME}/scenarios/gala/stage.json', 'w').write(stage)
open(f'{GAME}/scenarios/gala/scenario.json', 'w').write(play)
