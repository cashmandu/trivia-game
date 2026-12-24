# The rooms: part of wire.py. Walls are layers from the floor up, so they fit a room of any height.
def art(name, repeat=None):
    out = dict(art=f'art/{name}.png')
    if repeat: out['repeat'] = repeat
    return out

def clear_of(doors, base, height):
    """The doorways of a wall, for one of its layers."""
    out = []
    for d in doors or []:
        low, high = d.get('base', 0), d.get('base', 0) + d['height']
        if high > base:
            out.append({**d, 'height': round(high - base, 3)})
    return out

def layered(wall, layers):
    """layers: (picture, repeat, metres or None for the one that takes up the rest)"""
    base = wall.get('base', 0); full = wall['height']
    rest = full - sum(tall for *_, tall in layers if tall)
    out = []
    for picture, repeat, tall in layers:
        tall = round(rest if tall is None else tall, 3)
        if tall <= 0: continue
        piece = {k: wall[k] for k in ('from', 'to')}
        piece['height'] = tall
        if base: piece['base'] = round(base, 3)
        piece['color'] = wall['color']
        doors = clear_of(wall.get('doorways'), base, tall)
        doors = [{k: v for k, v in d.items()} for d in doors]
        for d in doors: d['height'] = min(d['height'], tall)
        if doors: piece['doorways'] = doors
        piece.update(art(picture, repeat)); out.append(piece); base += tall
    return out

STONE = [('skirting', [2.08, 0.3], 0.3), ('stone', [2.2, 2.74], None), ('cornice', [4.16, 0.53], 0.53)]
WALNUT = [('walnut-low', [2.94, 0.8], 0.8), ('walnut', [2.94, 4.68], None), ('walnut-top', [2.94, 0.28], 0.28)]
CARVED = [('panelling', [2, 3.2], 3.2), ('stone', [2.2, 2.74], None)]
CREAM = [('wainscot', [2, 0.88], 0.88), ('cream-low', [1.98, 0.6], 0.6), ('cream', [1.98, 5.14], None), ('cream-top', [1.98, 1.27], 1.27)]
ends = lambda w: (tuple(w['from']), tuple(w['to']))

def redo(room, kind, change):
    """Run every line of "floors", "ceilings" or "walls" of a room through change, which gives back a list."""
    global stage
    start = stage.index(f'    "{room}": {{'); a = stage.index(f'"{kind}": [\n', start) + len(f'"{kind}": [\n'); b = stage.index('\n      ]', a)
    lines = [json.loads(line.strip().rstrip(',')) for line in stage[a:b].split('\n')]
    new = [n for i, line in enumerate(lines) for n in change(i, line)]
    stage = stage[:a] + ',\n'.join('        ' + json.dumps(n, ensure_ascii=False) for n in new) + stage[b:]

def museum_floors(i, f):
    x1, z1, x2, z2 = f['area']
    if i == 0:
        return [{'area': [x1, z1, x2, -4.4], 'color': '#343a4a', **art('street', [3.5, 2.6])}, {'area': [x1, -4.4, x2, z2], 'color': '#3a4152', **art('pavement', [2.4, 2.4])}]
    f.pop('tiles', None)
    if i == 1: return [{**f, **art('marble-floor', [1.44, 1.44])}]
    if i == 2: return [{**f, **art('parquet', [1.92, PARQUET])}]
    if i == 3: return [{**f, **art('slabs', [1.8, 2.4])}]
    if i == 4: return [{**f, **art('pond', [2.4, 3.9])}]
    if i == 5: return [{**f, **art('slabs', [1.8, 2.4])}]
    return []

def ceilings(i, c):
    x1, z1, x2, z2 = c['area']
    return [c] if min(x2 - x1, z2 - z1) < 0.6 else [{**c, 'color': '#aa9885', **art('plaster', [8, 2.8])}]

WINDOWS = {(-16.96, 7.9): 1, (-16.96, 11.3): 1}
def museum_walls(i, w):
    (x1, z1), (x2, z2) = ends(w); long = abs(x2 - x1) + abs(z2 - z1)
    if i == 0:
        inside = {**w, 'from': [-4, 0.02], 'to': [4, 0.02], 'height': 5, 'color': '#aa9885', 'doorways': [{'along': 4, 'width': 3, 'height': 3.4}]}
        wing = lambda a, b: {'from': [a, 0], 'to': [b, 0], 'height': 4, 'color': '#aa9885', **art('stone', [2.2, 2.74])}
        return [{'from': [-10.5, 0], 'to': [10.5, 0], 'height': 8.4, 'color': '#aa9885', 'doorways': [{'along': 10.5, 'width': 3, 'height': 3.4}], **art('facade')}, wing(-14, -10.5), wing(10.5, 14), *layered(inside, STONE)]
    if i in (1, 2, 3): return layered(w, STONE)
    if i in (4, 5, 6, 7, 8, 9):
        door = [{**d, 'height': round(d['height'] - 2, 3)} for d in w.get('doorways', [])]
        top = {**w, 'base': 0, 'height': 5, 'doorways': [{**d, 'height': min(d['height'], 5)} for d in door]}
        below = {'from': w['from'], 'to': w['to'], 'height': 2, 'base': -2, 'color': w['color'], **art('stone-base', [2.8, 2])}
        return [below, *layered(top, WALNUT)]
    if i in (10, 11, 12): return layered(w, CARVED)
    if 16 <= i <= 19: return [{**w, 'color': '#aa9885', **art('stone', [2.2, 2.74])}]
    if (x1, z1) in WINDOWS: return [{'from': w['from'], 'to': w['to'], 'height': w['height'], 'base': w['base'], 'color': w['color'], **art('window')}]
    if w.get('glow') or (w['color'] == '#6f4526' and round(x1, 2) == -16.92): return []
    if w['color'] == '#6f4526' and long < 0.25: return [{**w, 'color': '#aa9885', **art('stone', [2.2, 2.74])}]
    if w['color'] == '#b98248' and x1 == x2: return [{**w, 'color': '#4a2f20', **art('panelling', [1.4, 1.75])}]
    if w['color'] == '#b98248' and long < 1.45 and abs(z1 - z2) < 0.01: return []
    return [w]

def auction_floors(i, f):
    f.pop('tiles', None)
    if i == 1: return [{**f, 'color': '#8f765b', **art('runner', [4.2, 1.6])}]
    return [{**f, **art('parquet', [1.92, PARQUET])}]

def auction_walls(i, w):
    (x1, z1), (x2, z2) = ends(w); long = abs(x2 - x1) + abs(z2 - z1)
    if i < 4: return layered(w, CREAM)
    if w['height'] == 0.6 and long > 5: return [{**w, **art('wainscot', [2, 0.6])}]
    if w['color'] == '#8a081c': return [{**w, **art('stage-curtain', [1.8, 6.8])}]
    if w['color'] == '#65061a': return []
    if x1 == x2 == -28.5: return [{**w, 'color': '#aa9885', **art('stone', [2.2, 2.74])}]
    if w['color'] == '#815f46': return []
    if w['color'] == '#bb7b44' and w['height'] == 1.6:
        middle = (x1 + x2) / 2
        return [{'from': [middle - 0.6, z1], 'to': [middle + 0.6, z2], 'height': 2.5, 'base': 1.5, 'color': '#3b5a6e', **art('window')}]
    if w['color'] in ('#3b5a6e', '#6e6a3b'): return []
    if x1 == x2 == -28 and long < 0.05:   # what the sign hangs on
        return [{**w, 'from': [x1, round(z1 - 0.03, 2)], 'to': [x2, round(z2 + 0.03, 2)], 'color': '#4a2f20'}]
    return [w]

PARQUET = PARQUET_TALL = round(Image.open('out/rooms/parquet.png').height / 83.33, 3)
redo('museum', 'floors', museum_floors); redo('museum', 'ceilings', ceilings); redo('museum', 'walls', museum_walls)
redo('auction', 'floors', auction_floors); redo('auction', 'ceilings', ceilings); redo('auction', 'walls', auction_walls)

def every(name, **changes):
    """The same change to a thing in every room that has one of that name."""
    global stage
    out = []
    for line in stage.split('\n'):
        found = re.match(r'^(\s+)' + re.escape(json.dumps(name)) + r': (\{.*\})(,?)$', line)
        if found: line = f'{found.group(1)}{json.dumps(name)}: {json.dumps({**json.loads(found.group(2)), **changes}, ensure_ascii=False)}{found.group(3)}'
        out.append(line)
    stage = '\n'.join(out)
for line in re.findall(r'^\s+"([^"]*)": \{"label": "Wall light", "shape": "box", "size": \[0\.12', stage, re.M):
    every(line, size=[0.16, 0.42, 0.16], sides={k: 'art/wall-light.png' for k in ('front', 'back', 'left', 'right')})
one('red curtain', art='art/curtain.png')
for side in ('left', 'right'):
    one(f'{side} stage curtain', art='art/stage-curtain.png')
one('steps', sides=dict(front='art/steps.png'))

for side, sign in (('west', -1), ('east', 1)):   # over the lamps in the picture of the front
    sides = {k: 'art/wall-light.png' for k in ('front', 'back', 'left', 'right')}
    one(f'{side} entrance lamp', size=[0.2, 0.5, 0.2], at=[2.46 * sign, 2.5, -0.12], sides=sides)
    one(f'{side} front lamp', size=[0.2, 0.5, 0.2], at=[8.96 * sign, 2.45, -0.12], sides=sides)
for side in ('left', 'right'):
    one(f'{side} wall panel', art='art/panelling.png')
