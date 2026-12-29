# Redraws the changed rooms on Lot 13's floor plan from stage.json.
import json, re, subprocess
R = '/home/user/trivia-game/'; F = R + 'scenarios/lot-13/map/map.svg'
s = subprocess.check_output(['git', '-C', R, 'show', 'HEAD:scenarios/lot-13/map/map.svg']).decode()
m = json.load(open(R + 'scenarios/lot-13/stage.json'))['rooms']['museum']; T = m['things']
X = lambda x: round(1562 + 22 * x, 1); Y = lambda z: round(770 - 22 * z, 1)
INK, EDGE, WHITE, OAK = '#1a1512', '#1b2b45', '#f1efe9', '#b98a63'
def cut(a, b=''):
    global s
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
def drop(pattern, n):
    global s
    s, k = re.subn(pattern, '', s); assert k == n, (k, pattern)
def rect(a, fill, extra=''): x0, z0, x1, z1 = a; return f'<rect x="{X(x0)}" y="{Y(z1)}" width="{round(22*(x1-x0),1)}" height="{round(22*(z1-z0),1)}" fill="{fill}"{extra}/>'
def poly(p, fill, extra=''): return f'<polygon points="{" ".join(f"{X(x)},{Y(z)}" for x, z in p)}" fill="{fill}"{extra}/>'
def text(x, z, t, size=14, fill=INK, bold=False, anchor='middle'): return f'<text x="{X(x)}" y="{Y(z)}" font-size="{size}" fill="{fill}" text-anchor="{anchor}"' + (' font-weight="600"' if bold else '') + f'>{t}</text>'
def box(n, fill, stroke='#8d7f66', w=2):
    t = T[n]; x, z = t['at'][0], t['at'][-1]; a, b = t['size'][0], t['size'][-1]; f = t.get('facing', 0); f = {'north': 180, 'south': 0, 'east': 270, 'west': 90}.get(f, f)
    return f'<rect x="{round(X(x)-11*a,1)}" y="{round(Y(z)-11*b,1)}" width="{round(22*a,1)}" height="{round(22*b,1)}" fill="{fill}" stroke="{stroke}" stroke-width="{w}"' + (f' transform="rotate({f} {X(x)} {Y(z)})"' if f else '') + '/>'
wall = f' stroke="{EDGE}" stroke-width="7" stroke-linejoin="round"'
# wider paper, for the Van Gogh room
s = s.replace('viewBox="0 -64 1958 1536"', 'viewBox="0 -64 2140 1536"').replace('<rect y="-64" width="1958"', '<rect y="-64" width="2140"')
s = s.replace('width="1826"', 'width="2052"').replace('44,1441 1870,1441', '44,1441 2096,1441')
# out: the old painters' rooms, the grey room, and what stood in the four-door room
for y, h, c in (('453.2', '140.8', '#c39a76'), ('312.4', '140.8', '#c39a76'), ('171.6', '140.8', '#c39a76')):
    cut(f'<rect x="748" y="{y}" width="220" height="{h}" fill="{c}"/>'); cut(f'<rect x="748" y="{y}" width="220" height="{h}" fill="none" stroke="#1b2b45" stroke-width="7"/>')
cut('<rect x="660" y="-48.4" width="308" height="210.8" fill="#3f5a34"/>\n<rect x="697.4" y="-28.6" width="206.8" height="176" fill="#2e8a8c" rx="40"/>'); cut('<rect x="660" y="-48.4" width="308" height="210.8" fill="none" stroke="#1b2b45" stroke-width="7"/>')
cut('<rect x="682" y="594" width="264" height="158.4" fill="#5b6479"/>'); cut('<rect x="682" y="594" width="264" height="158.4" fill="none" stroke="#1b2b45" stroke-width="7"/>')
for a in ('968,538.34 968,508.86', '968,397.54 968,368.06', '968,256.74 968,227.26', '968,115.94 968,86.46', '682,638 682,611.6'): cut(f'<polyline points="{a}" fill="none" stroke="#f6efdc" stroke-width="9"/>')
i = s.index('<rect x="983.4" y="432.3"'); j = s.index('</g>', i); s = s[:i] + '@FOUR@\n' + s[j:]
i = s.index('<rect x="833.2" y="188.7"'); j = s.index('<rect x="661.1" y="232.1"'); s = s[:i] + s[j:]
cut('<rect x="945" y="605.8" width="9" height="64.4" fill="#815f46" stroke="#1b2b45" stroke-width="2"/>\n'); cut('<text x="961" y="619" font-size="14" fill="#1a1512">Ornate door</text>\n')
for n in ('1A', '1B', '1D'): drop(r'<g>\n<circle [^>]*/>\n<text [^>]*>' + n + r'</text>\n</g>\n', 1)
for n in ('Picasso', 'Van Gogh', 'Dalí', 'Monet'): drop(r'<g>\n<text [^>]*>' + n + r'</text>\n</g>\n', 1)
rooms = {'picasso': [(-31.5, 2.02), (-31.5, 8.38), (-39.4, 8.38), (-41.06, 6), (-41.06, 3.7), (-37, 2.02)],
         'van gogh': [(14.5, 3.77), (14.5, 6.63), (16.25, 8.38), (22.31, 8.38), (24.06, 6.63), (24.06, 3.77), (22.31, 2.02), (16.25, 2.02)]}
base = [poly(rooms['picasso'], WHITE, wall), poly(rooms['van gogh'], WHITE, wall),
        rect((-37, 13.6, -27, 26.4), WHITE, wall), rect((-36.9, 8.75, -27.44, 13.25), '#d9d4c8', wall),
        rect((-44.48, 26.84, -30.92, 36.38), WHITE, wall + ' rx="20"'),
        rect((-42.8, 27.5, -33.4, 35.5), '#7cc0b0', f' stroke="#cfccc4" stroke-width="4"'),
        rect((-31.5, 4, -28, 6.4), WHITE, wall), rect((11, 4, 14.5, 6.4), WHITE, wall), rect((-30.92, 27.2, -27, 29.6), WHITE, wall)]
gap = lambda x0, z0, x1, z1: f'<polyline points="{X(x0)},{Y(z0)} {X(x1)},{Y(z1)}" fill="none" stroke="#f6efdc" stroke-width="9"/>'
gaps = [gap(-27, 10.4, -27, 12.8), gap(-27, 18.8, -27, 21.2), gap(-27, 27.2, -27, 29.6), gap(-30.92, 27.2, -30.92, 29.6), gap(-31.5, 4, -31.5, 6.4), gap(-28, 4, -28, 6.4), gap(11, 4, 11, 6.4), gap(14.5, 4, 14.5, 6.4)]
four = [box(f'gallery bench {k}', '#59523a', EDGE) for k in (1, 2, 3)] + [box('long glass case', '#cfe0d4', '#2f6a58', 3)]
for w in ('first', 'second', 'third', 'fourth', 'fifth'):
    four.append(box(w + ' plinth', '#fff', w=3)); x, z = T[w + ' plinth']['at']; four.append(f'<circle cx="{X(x)}" cy="{Y(z)}" r="8.4" fill="{T[w + " sculpture"]["color"]}"/>')
C = ['#0b2848', '#c23a20', '#0b0b12', '#8a081c', '#07505b']
for k, n in enumerate(n for n in T if n.startswith('four-door guest')): x, z = T[n]['at']; four.append(f'<circle cx="{X(x)}" cy="{Y(z)}" r="5.5" fill="{C[k % 5]}"/>')
x, z = T['bronze loop']['at']; four += [f'<circle cx="{X(x)}" cy="{Y(z)}" r="15" fill="none" stroke="#bb7b44" stroke-width="7"/>', text(x, z - 1.75, 'Bronze loop')]
x, _, z = T['big chandelier']['at']; four += [f'<circle cx="{X(x)}" cy="{Y(z)}" r="84" fill="none" stroke="#d8a13c" stroke-width="3" stroke-dasharray="3 7"/>', text(x, z + 1.4, 'Chandelier')]
x, z = T['door guard']['at']; four += [f'<circle cx="{X(x)}" cy="{Y(z)}" r="7" fill="#8a081c" stroke="#fff" stroke-width="2"/>', text(x + .6, z - .2, 'Guard', anchor='start')]
four += [text(-26.7, 11.35, 'ADULT', 13, bold=True, anchor='start'), text(-26.7, 21.05, 'BABY', 13, bold=True, anchor='start')]
# in the painters' rooms
four += [box('picasso platform', '#fff'), box('bust stand', '#cfc6b2'), text(-34.6, 4.95, 'Picasso', 18, bold=True), text(-35.2, 2.75, 'Marble head', 13)]
four += [f'<circle cx="{X(19.58)}" cy="{Y(5.2)}" r="22" fill="#ffc532" stroke="#a06d18" stroke-width="3"/>', text(19.3, 6.75, 'Van Gogh', 18, bold=True), text(19.3, 3.15, 'Golden sunflower', 13)]
four += [rect((-41.9, 31.5, -33.5, 32.9), '#7a5a3c'), text(-37.7, 34, 'Monet', 18, bold=True), text(-37.7, 29.6, 'Pond')]
for x, z in ((-41, 28.6), (-34.8, 28.4), (-41.4, 34.5), (-35, 34.6)): four.append(f'<circle cx="{X(x)}" cy="{Y(z)}" r="8" fill="#5fa05f"/>')
for n in ('elephant', 'rhino', 'dancer', 'egg'): four.append(box(n + ' plinth', '#fff', w=3))
four += [box('gallery bench', '#59523a', EDGE), text(-32, 17.1, 'Dalí', 18, bold=True), text(-32.4, 21.1, 'Elephant', 13)]
four += [box('reading bench', '#59523a', EDGE), box('coat stand', '#4c4a4e', EDGE), box('water cooler', '#cfe0d4', EDGE), text(-30.6, 10.0, 'Reading room', 16, bold=True)]
cut('@FOUR@', '\n'.join(four))
cut('<g>\n<rect x="572" y="165" width="176" height="154" fill="#e3d3b4"/>\n</g>', '<g>\n' + '\n'.join(base) + '\n</g>\n<g>\n<rect x="572" y="165" width="176" height="154" fill="#e3d3b4"/>\n</g>')
# doorways go on top of the outlines
cut('<g>\n<polyline points="1320,673.2 1320,602.8"', '<g>\n' + '\n'.join(gaps) + '\n</g>\n<g>\n<polyline points="1320,673.2 1320,602.8"')
# her way
q = [(-11.75, 20), (-16.5, 18.6), (-18.4, 16.3)]; r = [(-18.4, 16.3), (-24.4, 19.3), (-27, 20), (-31, 22.5), (-34.6, 23.2), (-38.2, 24)]
P = lambda a: ' '.join(f'{X(x)},{Y(z)}' for x, z in a)
n = s.count('1278.2,424.6 1293.6,312.4"'); assert n == 2; s = s.replace('1278.2,424.6 1293.6,312.4"', '1278.2,424.6 1293.6,330 ' + P(q) + '"')
n = s.count('points="1293.6,312.4 1003.2,242 721.6,242"'); assert n == 2; s = s.replace('points="1293.6,312.4 1003.2,242 721.6,242"', 'points="' + P(r[:-1]) + ' 721.6,242"')
s = s.replace('cx="1293.6" cy="312.4"', f'cx="{X(-18.4)}" cy="{Y(16.3)}"').replace('<text x="1293.6" y="320.76"', f'<text x="{X(-18.4)}" y="{round(Y(16.3)+8.36,1)}"')
def mark(x, z, t): return f'<g>\n<circle cx="{X(x)}" cy="{Y(z)}" r="15" fill="#0b0b12" stroke="#fff" stroke-width="2"/>\n<text x="{X(x)}" y="{round(Y(z)+5.3,1)}" font-size="14" fill="#fff" text-anchor="middle" font-weight="600">{t}</text>\n</g>\n'
i = s.index('<g>\n<circle cx="708.4" cy="290.4"'); s = s[:i] + mark(-32.6, 11.35, '1B') + mark(-20.1, 17.2, '1T') + s[i:]
# the buyer
cut('407.0,627.0 712.8,629.2 761.2,673.2', '407.0,627.0 610,627'); cut('<circle cx="761.2" cy="673.2" r="6" fill="#fff"/>', '<circle cx="610" cy="627" r="6" fill="#fff"/>')
cut('<text x="814" y="712" font-size="14"', '<text x="535" y="661" font-size="14"')
cut('<text x="407.0" y="661.0" font-size="17"', '<text x="330" y="661" font-size="17"')
cut('<text x="641" y="270.6" font-size="13.5"', '<text x="650" y="270.6" font-size="13.5"')
cut('<rect x="171.6" y="607.2" width="510.4" height="35.2" fill="#b98a63"/>', '<rect x="171.6" y="607.2" width="466" height="35.2" fill="#b98a63"/>'); cut('<rect x="171.6" y="607.2" width="510.4" height="35.2" fill="none"', '<rect x="171.6" y="607.2" width="466" height="35.2" fill="none"')
s = re.sub(r'<g>\n*</g>\n', '', s)
s = s.replace('<text x="1118" y="463" font-size="22"', f'<text x="{X(-20.7)}" y="{Y(13.2)}" font-size="22"').replace('<text x="1118" y="481" font-size="15"', f'<text x="{X(-20.7)}" y="{round(Y(13.2)+18,1)}" font-size="15"')
open(F, 'w').write(s)
