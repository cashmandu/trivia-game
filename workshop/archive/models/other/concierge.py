"""The things for the shot, and the back of the clipboard. python3 models.py <scenario folder>"""
import json, math, random, sys
folder = sys.argv[1] + '/models/'

def save(name, about, parts, size=None):
    head = [f'  "about": {json.dumps(about)}'] + ([f'  "size": {json.dumps(size)}'] if size else [])
    open(folder + name + '.json', 'w').write('{\n' + ',\n'.join(head) + ',\n  "parts": [\n' + ',\n'.join('    ' + json.dumps(p) for p in parts) + '\n  ]\n}\n')

def tongues(seed, count, reach, thick, color, z, turn=0):
    """Tongues of fire from the middle out, each its own length and a little bent."""
    random.seed(seed); parts = []
    for i in range(count):
        a = 2 * math.pi * (i + random.uniform(-.22, .22)) / count + turn; long = random.uniform(*reach); b = a + random.uniform(-.25, .25)
        parts.append({'name': 'tongue', 'tube': [[0, .2, z, thick], [round(math.cos(a) * long * .45, 3), round(.2 + math.sin(a) * long * .45, 3), z, round(thick * .8, 3)], [round(math.cos(b) * long, 3), round(.2 + math.sin(b) * long, 3), z, .004]], 'round': 5, 'steps': 2, 'color': color})
    return parts

save('muzzle-flash', 'The fire at the muzzle of a pistol, for one picture. Its middle is 0.2 m up.',
     tongues(3, 8, (.10, .175), .055, '#ff8f24', .03) + tongues(8, 7, (.075, .125), .055, '#ffc53d', 0, .4) + tongues(5, 6, (.045, .075), .05, '#fff3b8', -.03)
     + [{'name': 'middle', 'ball': [.062, .062, .062], 'at': [0, .169, -.05], 'color': '#fffdf0'}], [.4, .4, .2])
save('empty-case', 'The empty brass case of a pistol round, lying on its side.',
     [{'name': 'case', 'tube': [[-.02, .011, 0, .022], [.02, .011, 0, .022]], 'round': 6, 'steps': 1, 'color': '#d9a63c', 'shine': .7, 'mirror': .2}])
board = json.load(open(folder + 'clipboard.json')); parts = [p for p in board['parts'] if not p['name'].startswith('back')]
gold = {'color': '#b98a45', 'shine': .8, 'mirror': .35}
parts += [{'name': 'back of the clip', 'block': [.09, .014, .004], 'at': [0, .306, .0135], **gold}]
save('clipboard', board['about'], parts)
