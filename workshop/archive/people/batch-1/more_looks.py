"""23 more men and 23 more women, so that nobody in the gala's first rooms looks like anybody else.

python more_looks.py <game folder>     (needs looks.py and its out/guests pictures beside it)

People who already have a look of their own keep it. The flirty guest is the only guest-man-20.
Everyone else who shares a look gets a new one, unlike the people around them. Run it once, after guests.py.
"""
import json, math, random, re, sys
import numpy as np
from PIL import Image
import looks
from looks import CLOTH, compact, flip, picture

CLOTH.update(burgundy=(29, 34, 14), rust=(42, 30, 32), sage=(56, -10, 13), sand=(70, 4, 20), indigo=(20, 16, -30), denim=(45, -3, -20), mint=(76, -18, 6), coral=(63, 38, 26),
             mustard=(58, 9, 48), mulberry=(31, 32, -4), champagne=(80, 4, 17), jade=(48, -26, 4), steel=(56, -4, -9), cocoa=(33, 11, 13), pearl=(78, 0, 2), turquoise=(56, -26, -13),
             russet=(30, 17, 16), bottle=(25, -15, 2), khaki=(40, 3, 20), lichen=(42, -6, 9), midnight=(15, 8, -18))

# jacket, trousers, bow tie, hair, skin
MEN = [('burgundy', 'black', 'black', 'blond', 'pale'), ('sand', 'brown', 'brown', 'black', 'dark'), ('midnight', 'midnight', 'black', 'brown', 'olive'), ('lichen', 'charcoal', 'black', 'auburn', 'pale'),
       ('denim', 'ink', 'wine', 'grey', 'light'), ('cocoa', 'cocoa', 'cream', 'black', 'brown'), ('pearl', 'black', 'black', 'chestnut', 'tan'), ('mulberry', 'black', 'silver', 'black', 'olive'),
       ('steel', 'steel', 'black', 'white', 'pale'), ('russet', 'black', 'black', 'black', 'dark'), ('bottle', 'black', 'black', 'black', 'tan'), ('charcoal', 'charcoal', 'wine', 'blond', 'light'),
       ('champagne', 'black', 'black', 'black', 'brown'), ('ink', 'ink', 'gold', 'sand', 'pale'), ('moss', 'black', 'black', 'grey', 'brown'), ('black', 'black', 'silver', 'black', 'dark'),
       ('khaki', 'brown', 'black', 'chestnut', 'light'), ('plum', 'plum', 'black', 'sand', 'tan'), ('grey', 'charcoal', 'black', 'brown', 'light'), ('teal', 'ink', 'black', 'white', 'olive'),
       ('burgundy', 'burgundy', 'cream', 'black', 'brown'), ('slate', 'slate', 'silver', 'black', 'olive'), ('bronze', 'black', 'wine', 'auburn', 'pale')]
# bodice, skirt, gloves or None, hair, skin
WOMEN = [('coral', 'coral', None, 'black', 'brown'), ('turquoise', 'turquoise', None, 'brown', 'pale'), ('burgundy', 'burgundy', 'black', 'black', 'olive'), ('mint', 'mint', None, 'auburn', 'light'),
         ('indigo', 'indigo', None, 'white', 'tan'), ('champagne', 'champagne', None, 'chestnut', 'pale'), ('mustard', 'mustard', None, 'blond', 'light'), ('black', 'red', 'black', 'sand', 'pale'),
         ('jade', 'jade', None, 'black', 'dark'), ('mulberry', 'mulberry', None, 'grey', 'light'), ('silver', 'indigo', None, 'black', 'tan'), ('rust', 'rust', None, 'black', 'olive'),
         ('black', 'black', 'cream', 'blond', 'pale'), ('sage', 'sage', None, 'brown', 'tan'), ('steel', 'steel', None, 'black', 'brown'), ('champagne', 'burgundy', 'champagne', 'black', 'dark'),
         ('denim', 'denim', None, 'chestnut', 'light'), ('rose', 'mulberry', None, 'auburn', 'pale'), ('pearl', 'black', None, 'black', 'olive'), ('turquoise', 'ink', None, 'blond', 'tan'),
         ('black', 'emerald', None, 'white', 'dark'), ('mustard', 'forest', None, 'black', 'brown'), ('lilac', 'lilac', None, 'brown', 'olive')]
FIRST = 23  # guests.py has made the ones before

FAMILY = dict(navy='blue', ink='blue', royal='blue', slate='blue', sky='blue', indigo='blue', denim='blue', midnight='blue', steel='grey', black='dark', charcoal='dark', grey='grey', silver='grey', ash='grey', pearl='grey', pine='green',
              forest='green', emerald='green', olive='green', moss='green', sage='green', mint='green', jade='green', bottle='green', lichen='green', plum='purple', aubergine='purple', violet='purple', lilac='purple', mulberry='purple', petrol='teal', teal='teal',
              turquoise='teal', brown='brown', bronze='brown', antique='brown', cocoa='brown', rust='brown', russet='brown', khaki='brown', gold='gold', mustard='gold', wine='red', red='red', burgundy='red', coral='red', magenta='pink', rose='pink', mauve='pink',
              peach='pink', cream='cream', champagne='cream', sand='cream')
ALL = {f'guest-man-{i}': look for i, look in enumerate(looks.MEN + MEN, 1)} | {f'guest-woman-{i}': look for i, look in enumerate(looks.WOMEN + WOMEN, 1)}
assert len(set(ALL.values())) == len(ALL)

gala = f'{sys.argv[1]}/scenarios/gala'
lines = open(f'{gala}/stage.json').read().split('\n')
row = {}
for i, line in enumerate(lines):
    m = re.match(r'\s*"((?:hall|four-door) guest \d+)": (\{.*\}),?$', line)
    if m: row[m[1]] = (i, json.loads(m[2]))
at = {n: thing['at'] for n, (_, thing) in row.items()}
has = {}
taken = {'guest-man-20'}
for n, (_, thing) in row.items():
    look = thing['art'][4:-4]
    if look not in taken: has[n] = look; taken.add(look)
rnd = random.Random(3)
for sex in ('man', 'woman'):
    need = [n for n, (_, thing) in row.items() if n not in has and f'guest-{sex}-' in thing['art']]
    fresh = [f'guest-{sex}-{i}' for i in range(FIRST, FIRST + 23)]
    assert len(need) <= len(fresh), (sex, len(need))
    rnd.shuffle(fresh); has.update(zip(need, fresh))
near = {n: [(o, math.dist(at[n], at[o])) for o in row if o != n and math.dist(at[n], at[o]) < 6] for n in row}
def alike(n):
    total = 0
    for o, far in near[n]:
        a, b = ALL[has[n]], ALL[has[o]]
        total += ((6 if FAMILY[a[0]] == FAMILY[b[0]] else 0) + ((3 if a[3] == b[3] else 0) + (3 if a[4] == b[4] else 0) if has[n][:9] == has[o][:9] else 0)) / max(0.4, far)
    return total
new = [n for n in row if int(has[n].split('-')[-1]) >= FIRST]
for _ in range(30000):
    a, b = rnd.sample(new, 2)
    if has[a][:9] != has[b][:9]: continue
    before = alike(a) + alike(b)
    has[a], has[b] = has[b], has[a]
    if alike(a) + alike(b) > before: has[a], has[b] = has[b], has[a]
assert len(set(has.values())) == len(row)
for n in new:
    sex, number = has[n].split('-')[1:]
    made, view, ending = ('man-chatting', 'quarter', 'quarter') if sex == 'man' else ('woman-chatting', 'quarterBack', 'quarter-back')
    parts = dict(zip(('jacket', 'trousers', 'bow', 'hair', 'skin') if sex == 'man' else ('top', 'skirt', 'gloves', 'hair', 'skin'), ALL[has[n]]))
    if parts.get('gloves', 1) is None: del parts['gloves']
    front, other = picture(f'guests/{sex}', **parts), picture(f'guests/{made}', **parts)
    compact(front).save(f'{gala}/art/{has[n]}.png', bits=8)
    compact(flip(other) if sex == 'woman' else other).save(f'{gala}/art/{has[n]}-{ending}.png', bits=8)
    dots = np.asarray(front); middle = dots[len(dots) // 3:len(dots) // 2]; middle = middle[middle[..., 3] > 0][:, :3]
    i, thing = row[n]
    old = thing['art'][4:-4]
    lines[i] = lines[i].replace(f'art/{old}.png', f'art/{has[n]}.png').replace(f'art/{old}-{ending}.png', f'art/{has[n]}-{ending}.png')
    lines[i] = re.sub(r'"color": "[^"]*"', '"color": "#%02x%02x%02x"' % tuple(int(v) for v in np.median(middle, 0)), lines[i])
open(f'{gala}/stage.json', 'w').write('\n'.join(lines))
print(len(new), 'people changed')
