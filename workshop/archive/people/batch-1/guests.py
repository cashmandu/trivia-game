"""Gives every guest and bidder of a copy of the game a look of their own.

python guests.py <game folder>

It changes only the pictures, the size, the box colour, the way they face and how they idle of the lines called "hall guest N", "four-door guest N"
and "bidder N" in the gala's stage.json, and writes the pictures they use. Run it again after moving people, or
after adding someone to MEN or WOMEN, or a view to GUEST_VIEWS, in looks.py. The same input always gives the same result.
"""
import sys, os, json, re, math, random, collections
import numpy as np
from PIL import Image
from looks import MEN, WOMEN, BIDDERS, GUEST_VIEWS, all_looks, compact

def clear(im):
    a = np.array(im); a[a[..., 3] == 0] = 0; return Image.fromarray(a)

game = sys.argv[1]; gala = f'{game}/scenarios/gala'
rnd = random.Random(7)

text = open(f'{gala}/stage.json').read()
rooms = json.loads(text)['rooms']
scenes = json.load(open(f'{gala}/scenario.json'))

# ---- where Carter goes, so people turn to each other as seen from there
def route(room, names):
    spots = [rooms[room]['spots'][n]['at'][:2] for n in names]; out = []
    for a, b in zip(spots, spots[1:]):
        n = max(1, int(math.dist(a, b))); out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return out + [tuple(spots[-1])]

things = rooms['museum']['things']
guests = {n: t for n, t in things.items() if re.match(r'(hall|four-door) guest \d+$', n)}
man = {n: 'one' in t['art'] or 'three' in t['art'] or 'guest-man' in t['art'] for n, t in guests.items()}
walk = route('museum', ['curb', 'entrance', 'in the hall', 'hallway', 'at the arch', 'loop', 'doors']) + [tuple(rooms['museum']['spots'][f'outside {p}']['at'][:2]) for p in ('picasso', 'van gogh', 'dali', 'monet')]
if __name__ == '__main__':
    names = list(guests); where = {n: guests[n]['at'][:2] for n in names}

    # ---- groups: people within 1.6 m of each other are talking
    group = {}
    for n in names:
        if n in group: continue
        todo, group[n] = [n], n
        while todo:
            a = todo.pop()
            for b in names:
                if b not in group and math.dist(where[a], where[b]) < 1.6 and a.split()[0] == b.split()[0]: group[b] = n; todo.append(b)
    members = collections.defaultdict(list)
    for n in names: members[group[n]].append(n)
    print('groups', collections.Counter(len(m) for m in members.values()))

    # ---- who faces where: the middle of their group, give or take a little. 0 is south, 90 west, 180 north, 270 east
    facing = {}
    for m in members.values():
        for n in m:
            others = [where[o] for o in m if o != n] or [min(walk, key=lambda p: math.dist(p, where[n]))]
            dx, dz = (sum(o[i] for o in others) / len(others) - where[n][i] for i in (0, 1))
            facing[n] = round(math.degrees(math.atan2(-dx, -dz)) + rnd.uniform(-12, 12)) % 360

    # ---- who wears what: like clothes are kept apart, the same person as far apart as they can be
    looks = {True: [('man', i + 1, l) for i, l in enumerate(MEN)], False: [('woman', i + 1, l) for i, l in enumerate(WOMEN)]}
    family = dict(navy='blue', ink='blue', royal='blue', slate='blue', sky='blue', black='dark', charcoal='dark', grey='grey', silver='grey', ash='grey', pine='green', forest='green', emerald='green', olive='green', moss='green',
                  plum='purple', aubergine='purple', violet='purple', lilac='purple', petrol='teal', teal='teal', brown='brown', bronze='brown', antique='brown', gold='gold', wine='red', red='red', magenta='pink', rose='pink', mauve='pink', peach='pink', cream='cream')
    def cost(a, b, la, lb):
        d = max(0.4, math.dist(where[a], where[b])); c = 0
        if la[:2] == lb[:2]: c += 400 / d ** 1.5 + (300 if d < 9 else 0)
        elif d < 6:
            c += (6 if family[la[2][0]] == family[lb[2][0]] else 0) / d
            if la[0] == lb[0]: c += ((3 if la[2][3] == lb[2][3] else 0) + (3 if la[2][4] == lb[2][4] else 0)) / d
        return c
    pick = {}
    for sex in (True, False):
        those = [n for n in names if man[n] == sex]; deck = (looks[sex] * (len(those) // len(looks[sex]) + 1))[:len(those)]; rnd.shuffle(deck); pick.update(zip(those, deck))
    def total(n, look, skip=()): return sum(cost(n, o, look, pick[o]) for o in names if o != n and o not in skip)
    for step in range(60000):
        a = rnd.choice(names); b = rnd.choice(names)
        if a == b or man[a] != man[b] or pick[a] == pick[b]: continue
        before = total(a, pick[a]) + total(b, pick[b]); pa, pb = pick[a], pick[b]
        pick[a], pick[b] = pb, pa; after = total(a, pb) + total(b, pa); heat = 8 * (1 - step / 60000) ** 2 + 1e-6
        if after > before and rnd.random() > math.exp((before - after) / heat): pick[a], pick[b] = pa, pb
    close = min((math.dist(where[a], where[b]), a, b) for a in names for b in names if a < b and pick[a][:2] == pick[b][:2]); print('closest two of the same look: %.1f m, %s and %s' % close)

    # ---- the auction: nobody like the ones beside, in front or behind
    seats = {n: t for n, t in rooms['auction']['things'].items() if re.match(r'bidder \d+$', n)}
    number = {n: int(re.search(r'bidder-(\d)', t['art'])[1]) for n, t in seats.items()}
    at = {n: t['at'][:2] for n, t in seats.items()}
    paddles = {n for n in seats if number[n] in (2, 5)}
    calm = [(k, i) for k in (1, 3, 4, 6) for i in range(len(BIDDERS[k]))]; up = [(k, i) for k in (2, 5) for i in range(len(BIDDERS[k]))]
    near = {n: [(o, math.dist(at[n], at[o])) for o in seats if o != n and math.dist(at[n], at[o]) < 4.5] for n in seats}
    def alike(x, y, d):
        a, b = BIDDERS[x[0]][x[1]], BIDDERS[y[0]][y[1]]
        return ((60 if x == y else 0) + (4 if x[0] == y[0] else 0) + (4 if a[1] == b[1] and a[1] else 0) + (12 if a[0] == b[0] else 0)) / d
    sit = {}
    for some, deck in ((sorted(paddles), up), ([n for n in seats if n not in paddles], calm)):
        d = (deck * (len(some) // len(deck) + 1))[:len(some)]; rnd.shuffle(d); sit.update(zip(some, d))
    people = list(seats)
    for step in range(80000):
        a, b = rnd.sample(people, 2)
        if (a in paddles) != (b in paddles) or sit[a] == sit[b]: continue
        def c(n): return sum(alike(sit[n], sit[o], d) for o, d in near[n])
        before = c(a) + c(b); sit[a], sit[b] = sit[b], sit[a]
        if c(a) + c(b) > before and rnd.random() > math.exp((before - c(a) - c(b)) / (3 * (1 - step / 80000) ** 2 + 1e-6)): sit[a], sit[b] = sit[b], sit[a]
    same = min((math.dist(at[a], at[b]), a, b) for a in people for b in people if a < b and sit[a] == sit[b]); print('closest two bidders of the same look: %.1f m, %s and %s' % same)

    # ---- pictures and stage lines
    made = all_looks(); art = {}; new = {}; views = {}
    for n in names:
        who, i, _ = pick[n]; name = f'guest-{who}-{i}'
        art[name] = made[name]; views[n] = {}
        for view, file in GUEST_VIEWS[who].items(): art[f'{name}-{file}'] = made[f'{name}-{file}']; views[n][view] = f'art/{name}-{file}.png'
        new[n] = (name, round((rnd.uniform(1.76, 1.9) if man[n] else rnd.uniform(1.63, 1.8)), 2), art[name])
    for n in people:
        k, i = sit[n]; name = f'bidder-{k}' + (f'-{"abcdef"[i - 1]}' if i else ''); art.setdefault(name, made[name])
        new[n] = (name, None, art[name])
    base = {1: [0.55, 1.32], 2: [0.61, 1.52], 3: [0.58, 1.37], 4: [0.57, 1.36], 5: [0.58, 1.51], 6: [0.56, 1.34]}
    lines = text.split('\n'); done = set()
    for j, line in enumerate(lines):
        m = re.match(r'\s*"((?:hall|four-door) guest \d+|bidder \d+)": \{', line)
        if not m: continue
        n = m[1]; name, tall, im = new[n]; done.add(n)
        size = [round(tall * im.width / im.height * rnd.choice([0.96, 1, 1.04, 1.08]), 2), tall] if tall else base[int(name[7])]
        a = np.asarray(im); mid = a[len(a) // 3:len(a) // 2][a[len(a) // 3:len(a) // 2, :, 3] > 0][:, :3]; colour = '#%02x%02x%02x' % tuple(int(v) for v in np.median(mid, 0))
        line, c1 = re.subn(r'"size": \[[^\]]*\]', f'"size": [{size[0]}, {size[1]}]', line); line, c2 = re.subn(r'"color": "[^"]*"', f'"color": "{colour}"', line); lines[j], c3 = re.subn(r'"art": "[^"]*"', f'"art": "art/{name}.png"', line)
        assert c1 == c2 == c3 == 1, line
        lines[j] = re.sub(r', "facing": [^,}]*(?=, "views")|, "views": \{[^}]*\}|, "idle": (?:true|"seated")', '', lines[j])      # from an earlier run
        if n in views: lines[j] = re.sub(r'\}(,?)$', lambda e: f', "facing": {facing[n]}, "views": {json.dumps(views[n])}}}{e[1]}', lines[j])
        lines[j] = re.sub(r'\}(,?)$', lambda e: f', "idle": {"true" if n in views else json.dumps("seated")}}}{e[1]}', lines[j])
    assert done == set(new), set(new) - done
    open(f'{gala}/stage.json', 'w').write('\n'.join(lines))
    for old in os.listdir(f'{gala}/art'):
        if not re.match(r'(guest|bidder)-', old): continue
        im = art.get(old[:-4]); here = Image.open(f'{gala}/art/{old}').convert('RGBA')
        if im is None: os.remove(f'{gala}/art/{old}')
        elif here.size == im.size and here.tobytes() == clear(im).tobytes(): del art[old[:-4]]       # already there
    # ---- the art list
    page = open(f'{gala}/art/README.md').read()
    def section(title, body):
        global page
        page, n = re.subn(rf'## {title}\n.*?(?=\n## |\Z)', lambda m: f'## {title}\n\n{body}\n', page, flags=re.S); assert n == 1
    section('Guests', f'''{len(MEN)} men and {len(WOMEN)} women, 0.63 x 1.84 m, all recoloured from one man and one woman, so people who stand near each other look different.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `guest-man-<number>`, `guest-woman-<number>` | facing us | `art` |
| `guest-man-<number>-quarter` | half turned, with a drink | view `quarter` |
| `guest-woman-<number>-quarter-back` | half turned away, with a drink | view `quarterBack` |''')
    shows = {1: 'grey hair, blue dress', 2: 'man with his paddle up', 3: 'green dress', 4: 'white hair', 5: 'woman with her paddle up', 6: 'man in plum'}
    section('Bidders', 'A letter at the end is the same person with other clothes, hair and skin. They go in `art`.\n\n| Picture | Size in metres | Shows | Also as |\n| --- | --- | --- | --- |\n' + '\n'.join(f'| `bidder-{k}` | {base[k][0]:.2f} x {base[k][1]:.2f} | {shows[k]} | {", ".join(f"`-{c}`" for c in "abcdef"[:len(BIDDERS[k]) - 1])} |' for k in base))
    open(f'{gala}/art/README.md', 'w').write(page)
    for name, im in art.items(): compact(im).save(f'{gala}/art/{name}.png', bits=8)
    json.dump({n: f'art/{v[0]}.png' for n, v in new.items()}, open('look/who.json', 'w'))
    print(len(art), 'new pictures,', sum(os.path.getsize(f'{gala}/art/{n}.png') for n in art) // 1024, 'KB', '')
