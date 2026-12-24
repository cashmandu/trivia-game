"""Five sculptures for the four-door room, so that none of them also stands in the main hall.

python sculptures.py <game folder>   writes the models, and puts them on the plinths in stage.json
"""
import json, math, re, sys

gala = f'{sys.argv[1]}/scenarios/gala'
r = lambda v: round(v, 3)

def ring(across, thick, at, turn, colour, points=12):
    circle = [[r(across / 2 * math.cos(a)), r(across / 2 * math.sin(a)), 0, thick] for a in (2 * math.pi * i / points for i in range(points))]
    return dict(tube=circle, closed=True, round=8, steps=2, at=at, turn=turn, color=colour, shine=0.6, mirror=0.35)

MODELS = {
    'balanced-pebbles': ('Five smooth pebbles, balanced on each other.', [
        dict(name='lowest', ball=[0.86, 0.42, 0.66], at=[0, 0.21, 0], turn=[0, 0, 0], round=18, steps=10, color='#4b4a4d', shine=0.35),
        dict(ball=[0.6, 0.38, 0.52], at=[0.08, 0.58, 0.02], turn=[0, 20, 5], round=18, steps=10, color='#a5643f', shine=0.25),
        dict(ball=[0.72, 0.3, 0.5], at=[-0.03, 0.89, 0], turn=[0, -15, -6], round=18, steps=10, color='#b9b2a2', shine=0.25),
        dict(ball=[0.4, 0.34, 0.36], at=[0.05, 1.18, 0], turn=[0, 0, 4], round=16, steps=9, color='#5d6a63', shine=0.35),
        dict(ball=[0.27, 0.22, 0.24], at=[0.02, 1.44, 0], turn=[0, 0, -8], round=14, steps=8, color='#c99a4a', shine=0.35)]),
    'golden-rings': ('Three polished golden rings, leaning through each other.', [
        dict(name='foot', loft=[[0, 0.5, 0.5], [0.08, 0.46, 0.46], [0.16, 0.16, 0.16]], round=16, steps=2, color='#6d5226', shine=0.5),
        ring(1.3, 0.1, [0, 0.82, 0], [0, 0, 0], '#c9973a'), ring(1.02, 0.09, [0.05, 0.9, 0], [0, 62, 24], '#d6a748'), ring(0.76, 0.08, [-0.04, 0.96, 0], [0, -58, -30], '#b98330')]),
    'blue-column': ('A tall zigzag column of deep blue blocks.', [
        dict(loft=[[r(i * 0.18), w, w] for i, w in enumerate([0.24, 0.5] * 5 + [0.24])], round=4, steps=1, facets=True, turn=[0, 45, 0], color='#2f4f9e', shine=0.35)]),
    'twisted-clay': ('A slab of red clay, twisted half round.', [
        dict(tube=[[r(0.07 * math.sin(i * 0.9)), r(i * 0.2), 0, r(0.62 - 0.026 * i), i * 21] for i in range(9)], flat=0.32, round=16, steps=3, color='#a4523a', shine=0.2)]),
    'three-discs': ('Three upright steel discs, yellow, black and white, one behind the other.', [
        dict(name='yellow', ball=[1.7, 1.7, 0.09], at=[-0.35, 0.85, 0.16], turn=[0, 8, 0], round=30, steps=14, color='#d9a520', shine=0.3),
        dict(name='black', ball=[1.15, 1.15, 0.09], at=[0.5, 0.575, -0.12], turn=[0, -14, 0], round=26, steps=12, color='#2b2b30', shine=0.4),
        dict(name='white', ball=[0.62, 0.62, 0.09], at=[-0.2, 0.31, -0.42], turn=[0, 10, 0], round=20, steps=10, color='#d8d4c8', shine=0.3)]),
}
# plinth -> model, label, how big compared with the model as made, which way it faces, its main colour
PLACES = {'first': ('twisted-clay', 'Twisted clay', 1, 70, '#a4523a'), 'second': ('golden-rings', 'Golden rings', 1.1, 60, '#c9973a'), 'third': ('blue-column', 'Blue column', 1, 'east', '#2f4f9e'),
          'fourth': ('balanced-pebbles', 'Balanced pebbles', 1.15, -60, '#a5643f'), 'fifth': ('three-discs', 'Three discs', 1.15, -20, '#d9a520')}

for name, (about, parts) in MODELS.items():
    parts = [{k: v for k, v in part.items() if k != 'turn' or any(v)} for part in parts]
    open(f'{gala}/models/{name}.json', 'w').write('{\n  "about": ' + json.dumps(about) + ',\n  "parts": [\n    ' + ',\n    '.join(json.dumps(p) for p in parts) + '\n  ]\n}\n')
if len(sys.argv) > 2:
    sizes = json.loads(sys.argv[2])
    text = open(f'{gala}/stage.json').read()
    for place, (model, label, scale, facing, colour) in PLACES.items():
        at = json.loads(re.search(rf'"{place} sculpture": .*?"at": (\[[^\]]*\])', text)[1])
        thing = {'label': label, 'shape': 'model', 'size': [r(v * scale) for v in sizes[model]], 'at': at, 'facing': facing, 'color': colour, 'model': f'models/{model}.json'}
        text = re.sub(rf'"{place} sculpture": \{{.*?\}}', lambda _: f'"{place} sculpture": {json.dumps(thing)}', text, count=1)
    open(f'{gala}/stage.json', 'w').write(text)
