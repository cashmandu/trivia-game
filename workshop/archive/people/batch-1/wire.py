"""Puts the finished pictures into the test copy of the game and points the gala at them."""
import json, re, os, shutil, sys
import numpy as np
from PIL import Image
from names import ALL
from special import chain, straps
GAME = '/tmp/art2/play'
BASE = os.environ.get('BASE', 'base')   # the commit just before the pictures
ART = f'{GAME}/scenarios/gala/art'
size = {}

def compact(im):
    """The same picture with its colours in a list, which makes a smaller file. Clear is the first colour."""
    dots = np.asarray(im)
    flat = np.where(dots[..., 3] > 0, dots[..., 0].astype(np.uint32) << 16 | dots[..., 1].astype(np.uint32) << 8 | dots[..., 2] | 1 << 24, 0)
    colours, which = np.unique(flat, return_inverse=True)
    if colours[0] != 0:
        colours, which = np.concatenate([[0], colours]), which + 1
    assert len(colours) <= 256 and set(np.unique(dots[..., 3])) <= {0, 255}
    small = Image.fromarray(which.reshape(flat.shape).astype(np.uint8), 'P')
    small.putpalette(sum(([int(c) >> 16 & 255, int(c) >> 8 & 255, int(c) & 255] for c in colours), []))
    small.info['transparency'] = 0
    assert (np.asarray(small.convert('RGBA'))[dots[..., 3] > 0] == dots[dots[..., 3] > 0]).all()
    return small

def base_thing(name):
    found = re.search(r'^\s+' + re.escape(json.dumps(name)) + r': (\{.*\}),?$', stage, re.M)
    return json.loads(found.group(1))

stage = os.popen(f'cd {GAME} && git show {BASE}:scenarios/gala/stage.json').read()
play = os.popen(f'cd {GAME} && git show {BASE}:scenarios/gala/scenario.json').read()
hung = {}
for held, by, tall, picture, make in (('chandelier', 'chandelier chain', 1.78, 'chandelier/chain', chain), ('piano', 'hoist rope', 2.1, 'piano/straps', straps)):
    top = base_thing(by)['at'][1] + base_thing(by)['size'][1]
    bottom = base_thing(held)['at'][1] + tall
    hung[by] = (bottom, round(top - bottom, 2))
    make(top - bottom).save(f'out/{picture}.png')

shutil.rmtree(ART, ignore_errors=True); os.makedirs(ART)
# The six hand poses that swap with each other share one canvas, standing at the bottom middle of the feed.
POSES = [a for a in ALL if a[0] == 'Hands' and a[5]and a[2].startswith('carter')]
WIDE = max(Image.open(f'out/{a[1]}.png').width for a in POSES); WIDE += WIDE % 2
HIGH = max(Image.open(f'out/{a[1]}.png').height for a in POSES)
for group, made, name, metres, what, use in ALL:
    im = Image.open(f'out/{made}.png').convert('RGBA')
    if (group, made, name, metres, what, use) in POSES:
        page = Image.new('RGBA', (WIDE, HIGH), (0, 0, 0, 0)); page.paste(im, ((WIDE - im.width) // 2, HIGH - im.height)); im = page
    compact(im).save(f'{ART}/{name}.png', optimize=True); size[name] = (im.width, im.height, metres)
Image.new('RGBA', (1, 1), (0, 0, 0, 0)).save(f'{ART}/nothing.png')

def metres(name):
    w, h, tall = size[name]
    return [round(w * tall / h, 2), tall]

def looks(name, *names):
    return {n: f'art/{name}-{n}.png' for n in names}

def one(name, **changes):
    """Change one line of "things", keeping its other settings and its place in the file."""
    global stage
    pattern = re.compile(r'^(\s+)' + re.escape(json.dumps(name)) + r': (\{.*\})(,?)$', re.M)
    found = pattern.search(stage)
    assert found, name
    thing = json.loads(found.group(2)); thing.update(changes)
    thing = {k: v for k, v in thing.items() if v is not None}
    stage = stage[:found.start()] + f'{found.group(1)}{json.dumps(name)}: {json.dumps(thing, ensure_ascii=False)}{found.group(3)}' + stage[found.end():]

def after(name, new, **thing):
    global stage
    found = re.search(r'^(\s+)' + re.escape(json.dumps(name)) + r': \{.*\}(,?)$', stage, re.M)
    line = f'{found.group(1)}{json.dumps(new)}: {json.dumps(thing, ensure_ascii=False)}'
    comma = found.group(2)
    stage = stage[:found.start()] + found.group(0).rstrip(',') + ',\n' + line.lstrip('\n') + comma + stage[found.end():]

none = 'art/nothing.png'
one('suv', size=[2.02, 1.7, 4.32], sides=dict(front='art/suv-front.png', back='art/suv-back.png', left='art/suv-left.png', right='art/suv-right.png', top=none, bottom=none))
one('concierge', size=metres('concierge'), art='art/concierge.png', looks=looks('concierge', 'talk', 'cross', 'leave', 'reach'))
one('carter hands', art='art/carter-hands-palm.png', looks=dict(palm='art/carter-hands-palm.png', point='art/carter-hands-point.png', reach='art/carter-hands-press.png', grip='art/carter-hands-grip.png', surrender='art/carter-hands-surrender.png', **{'raise': 'art/carter-hands-raise.png'}))
one('guest one', size=metres('guest-one'), art='art/guest-one.png')
one('guest two', size=metres('guest-two'), art='art/guest-two.png')
one('bronze loop', size=metres('bronze-loop'), art='art/bronze-loop.png')
for door, z in (('picasso', 5.4), ('van gogh', 7.8), ('dali', 10.2), ('monet', 12.6)):
    one(f'{door} door', size=metres('door'), art='art/door.png')
    after(f'{door} door', f'{door} door frame', label='Door frame', shape='box', size=[*metres('door-frame'), 0.02], at=[-4, z], facing='east', color='#4a3428', sides=dict(front='art/door-frame.png', back=none, left=none, right=none, top=none, bottom=none))
stage = stage.replace('{"along": 5.4, "width": 1.4, "height": 2.6}, {"along": 7.8, "width": 1.4, "height": 2.6}, {"along": 10.2, "width": 1.4, "height": 2.6}, {"along": 12.6, "width": 1.4, "height": 2.6}', '{"along": 5.4, "width": 1.1, "height": 2.6}, {"along": 7.8, "width": 1.1, "height": 2.6}, {"along": 10.2, "width": 1.1, "height": 2.6}, {"along": 12.6, "width": 1.1, "height": 2.6}')
one('pedestal', art='art/pedestal.png')
one('marble head', size=metres('marble-head'), art='art/marble-head.png')
one('flower stem', size=metres('sunflower-stem'), art='art/sunflower-stem.png')
one('brass sunflower', art='art/sunflower.png')
one('footbridge', sides=dict(top='art/bridge-deck.png', front=none, back=none, left=none, right=none, bottom=none))
after('footbridge', 'south rail', label='Railing', shape='box', size=[*metres('bridge-rail'), 0.04], at=[-7.2, -0.34, 12.19], color='#815f46', sides=dict(front='art/bridge-rail.png', back=none, left=none, right=none, top=none, bottom=none))
after('south rail', 'north rail', label='Railing', shape='box', size=[*metres('bridge-rail'), 0.04], at=[-7.2, -0.34, 13.01], color='#815f46', sides=dict(front='art/bridge-rail.png', back=none, left=none, right=none, top=none, bottom=none))
one('lily pad', art='art/lily-pad.png')
one('far lily pad', art='art/lily-pad.png')
after('far lily pad', 'sinking lily pad', label='Lily pad', size=[0.9, 0.9], at=[-8.5, -0.75, 12.3], color='#3f8f4f', hidden=True, art='art/lily-pad-under.png')
one('dealer', size=metres('dealer'), art='art/dealer.png', looks=looks('dealer', 'talk', 'cross', 'leave', 'raise', 'reach'))
one('mona lisa', size=metres('mona-lisa'), art='art/mona-lisa.png')
one('study pedestal', art='art/pedestal-low.png')

# Question 2's disasters
for side in ('left', 'right'):
    one(f'{side} roller', size=metres('roller'), art='art/roller.png')
    one(f'{side} press post', art='art/press-post.png')
one('canvas', art='art/canvas.png')
one('more canvas', art='art/canvas.png')
one('press plate', sides=dict(front='art/press-edge.png', back='art/press-edge.png', left='art/press-edge.png', right='art/press-edge.png', top='art/press-iron.png', bottom='art/press-iron.png'))
one('lamp', size=metres('desk-lamp'), at=[-13.6, 1, 9.4], light={'up': 0.4, 'reach': 4, 'strength': 0.6}, art='art/desk-lamp.png')
after('lamp', 'lamp stand', label='Lamp stand', shape='box', size=[0.4, 1, 0.4], at=[-13.6, 9.4], facing='east', color='#aa9885', art='art/pedestal-low.png')
play = play.replace('{ "move": "slide", "thing": "lamp", "to": [-13.7, 7.2], "seconds": 1.4 },', '{ "move": "slide", "thing": "lamp", "to": [-13.7, 1, 7.2], "seconds": 1.4 },\n          { "move": "slide", "thing": "lamp stand", "to": [-13.7, 7.2], "seconds": 1.4 },')
assert 'lamp stand' in play
one('copper bell', size=[1.75, 2.3, 1.75], sides=dict(front=none, back=none, left=none, right=none, top=none, bottom='art/bell-inside.png'))
after('copper bell', 'inside of the bell', label='Copper bell', shape='box', size=[1.2, 2.3, 1.2], at=[-12.3, 0, 10.2], facing='east', color='#5a2f1a', hidden=True, sides=dict(front='art/bell-wall.png', back='art/bell-wall.png', left='art/bell-wall.png', right='art/bell-wall.png', top='art/bell-inside.png'))
one('clapper', size=metres('clapper'), at=[-12.8, 1.38, 10.2], art='art/clapper.png')
play = play.replace('"move": "throw", "thing": "clapper", "arc"', '"move": "throw", "thing": "clapper", "at": [-12.42, 1.38, 10.2], "arc"')
assert '[-12.42, 1.38, 10.2]' in play
assert '"thing": "copper bell", "seconds": 1.1 }\n        ] },\n        { "sound": "thud" },' in play
play = play.replace('"thing": "copper bell", "seconds": 1.1 }\n        ] },\n        { "sound": "thud" },', '"thing": "copper bell", "seconds": 1.1 }\n        ] },\n        { "sound": "thud" },\n        { "move": "appear", "thing": "inside of the bell" },\n        { "move": "hide", "thing": "copper bell" },')
assert 'inside of the bell' in play
play = play.replace('"at": [-13, 1.2, 10.2], "color": "#fff1cc", "count": 120, "speed": 3', '"at": [-13, 1.2, 10.2], "color": "#fff1cc", "art": "art/debris-paper.png", "frames": 4, "size": 0.12, "count": 120, "speed": 3')
play = play.replace('"move": "shower", "color": "#fff1cc", "count": 500', '"move": "shower", "color": "#fff1cc", "art": "art/debris-paper.png", "frames": 4, "size": 0.12, "count": 500')
assert play.count('debris-paper') == 2
s = json.loads(play)
play = play.replace('"carter": { "name": "Agent Carter", "color": "#48f9dc" }', '"carter": { "name": "Agent Carter", "color": "#48f9dc", "portrait": "art/carter-portrait.png" }')
play = play.replace('"pictureOf": "A watch melting over a branch",', '"art": "art/invitation-picture.png",')
play = re.sub(r'(\{ "move": "burst", "at": "marble head", "color": "#eae1c6"), "count": 60', r'\1, "art": "art/debris-marble.png", "frames": 3, "size": 0.2, "count": 60', play)
play = re.sub(r'(\{ "move": "burst", "at": "brass sunflower", "color": "#ffc532"), "count": 50', r'\1, "art": "art/debris-brass.png", "frames": 2, "size": 0.25, "count": 50', play)
play = re.sub(r'(\{ "move": "burst", "at": "footbridge", "color": "#815f46"), "count": 40', r'\1, "art": "art/debris-splinters.png", "frames": 6, "size": 0.3, "count": 40', play)
for style in ('blood', 'cracks', 'water'):
    play = play.replace(f'"move": "cover", "with": "{style}"', f'"move": "cover", "with": "{style}", "art": "art/lens-{style}.png"')
play = play.replace('{ "move": "sink", "thing": "footbridge", "metres": 3, "seconds": 0.8 },', '{ "move": "sink", "thing": "footbridge", "metres": 3, "seconds": 0.8 },\n          { "move": "sink", "thing": "south rail", "metres": 3, "seconds": 0.8 },\n          { "move": "sink", "thing": "north rail", "metres": 3, "seconds": 0.8 },')
old = '''          { "move": "topple", "thing": "lily pad", "degrees": 0, "seconds": 0.8 },
          { "move": "throw", "thing": "lily pad", "at": "camera", "arc": 0, "turns": 0.2, "seconds": 1.6 }
'''
assert old in play
play = play.replace('''        { "together": [
''' + old + '''        ] },
''', '''        { "move": "hide", "thing": "lily pad" },
        { "move": "appear", "thing": "sinking lily pad" },
        { "move": "throw", "thing": "sinking lily pad", "at": "camera", "arc": 0, "turns": 0.2, "seconds": 1.6 },
''')

# Spots a little further back, so that they light the front of things and not only the top
for spot, nearer in (('marble head spot', 0.8), ('sunflower spot', 0.8)):
    at = base_thing(spot)['at']; one(spot, at=[round(at[0] + nearer, 2), *at[1:]])

# Question 3
def swap(old, new, times=1):
    global play
    assert play.count(old) == times, (play.count(old), old)
    play = play.replace(old, new)

def drop(name):
    global stage
    stage, n = re.subn(r'^\s+' + re.escape(json.dumps(name)) + r': \{.*\},?\n', '', stage, flags=re.M)
    assert n == 1, name

one('paddle', art='art/carter-hands-raise.png')
one('auctioneer', size=metres('auctioneer'), art='art/auctioneer.png', looks={**looks('auctioneer', 'talk', 'cross', 'leave', 'raise', 'reach'), 'point': 'art/auctioneer-reach.png'})
lectern = base_thing('lectern')
one('lectern', shape=None, facing=None, size=metres('lectern'), at=[lectern['at'][0], lectern['at'][1], lectern['at'][2] + 0.42], art='art/lectern.png')
drop('gavel')
GAVEL = '{ "move": "swing", "thing": "gavel", "degrees": %d, "times": 1, "seconds": %s }'
swap('            { "sound": "thud" },\n            ' + GAVEL % (30, 0.6) + ',\n            { "pause": 0.6 },\n            { "move": "pose", "thing": "auctioneer", "pose": "point" },\n            { "pause": 0.9 },\n',
     '            { "move": "pose", "thing": "auctioneer", "pose": "raise" },\n            { "pause": 0.4 },\n            { "together": [{ "sound": "thud" }, { "move": "pose", "thing": "auctioneer", "pose": "point" }] },\n            { "pause": 1.1 },\n')
swap('        { "speaker": "auctioneer", "line": "Going, going… gone." },\n        { "sound": "thud" },\n        ' + GAVEL % (40, 0.5) + ',\n',
     '        { "move": "pose", "thing": "auctioneer", "pose": "raise" },\n        { "speaker": "auctioneer", "line": "Going, going… gone." },\n        { "together": [{ "sound": "thud" }, { "move": "pose", "thing": "auctioneer", "pose": "reach" }] },\n        { "pause": 0.3 },\n')
swap('        { "together": [{ "sound": "thud" }, ' + GAVEL % (40, 0.5) + '] },\n        { "speaker": "auctioneer", "line": "Sold',
     '        { "move": "pose", "thing": "auctioneer", "pose": "raise" },\n        { "pause": 0.3 },\n        { "together": [{ "sound": "thud" }, { "move": "pose", "thing": "auctioneer", "pose": "reach" }] },\n        { "speaker": "auctioneer", "line": "Sold')
one('crate', sides=dict(front='art/crocodile-crate-inside.png', back='art/crocodile-crate-front.png', left='art/crocodile-crate-end.png', right='art/crocodile-crate-end.png', top='art/crocodile-crate-top.png'))
one('crate lid', art='art/crocodile-crate-front.png')
one('crocodile', size=metres('crocodile'), art='art/crocodile.png', looks=dict(cross='art/crocodile.png'))
one('piano', shape=None, facing=None, size=metres('piano'), art='art/piano.png')
low, tall = hung['hoist rope']
one('hoist rope', shape=None, label='Straps', size=[metres('piano')[0], tall], at=[*base_thing('hoist rope')['at'][:1], round(low, 2), base_thing('hoist rope')['at'][2]], art='art/piano-straps.png')
one('last key', size=metres('piano-key'), art='art/piano-key.png')
one('chandelier', size=metres('chandelier'), art='art/chandelier.png')
low, tall = hung['chandelier chain']
chain_wide = Image.open('out/chandelier/chain.png').width
one('chandelier chain', shape=None, size=[round(chain_wide / 81, 2), tall], at=[base_thing('chandelier chain')['at'][0], round(low, 2), base_thing('chandelier chain')['at'][2]], art='art/chandelier-chain.png')
one('crystal', size=[0.34, 0.6], art='art/crystal.png')
one('curator hand', label='The Curator’s glove', art='art/curator-fist.png')
buyer = base_thing('buyer')
one('buyer', label='Buyer', size=metres('buyer'), at=[buyer['at'][0], buyer['at'][2]], art='art/buyer-grip.png', looks=dict(cross='art/buyer-cross.png', leave='art/buyer-bolt.png'))
drop('carnation'); drop('brass case')
swap('        { "move": "carry", "thing": "carnation", "by": "buyer" },\n        { "move": "carry", "thing": "brass case", "by": "buyer" },\n', '')
for bidder, picture in (('one', 1), ('two', 2), ('three', 3), ('four', 4)):
    old = base_thing(f'bidder {bidder}')
    one(f'bidder {bidder}', size=metres(f'bidder-{picture}'), at=[round(old['at'][0] + 0.35, 2), old['at'][2]], art=f'art/bidder-{picture}.png')
for row in ('back', 'middle', 'front'):
    for side in ('right', 'left'):
        one(f'{row} {side} seats', size=[3.4, 1, 0.5], sides=dict(front='art/seat-row.png', back='art/seat-row.png', left=none, right=none, top=none, bottom=none))
swap('"move": "shower", "color": "#fff1cc", "count": 260, "radius": 1.2, "height": 2.4, "speed": 5, "size": 0.09', '"move": "shower", "color": "#fff1cc", "art": "art/debris-piano-keys.png", "frames": 5, "count": 200, "radius": 1.2, "height": 2.4, "speed": 5, "size": 0.3')
play = re.sub(r',\n          \{ "move": "shower", "color": "#0b0b12", "count": 120[^\n]*\}', '', play)
swap('"move": "shower", "color": "#8fd8e8", "count": 160, "radius": 1.2, "height": 2.4, "speed": 4, "size": 0.07', '"move": "shower", "color": "#8fd8e8", "art": "art/debris-crystals.png", "frames": 6, "count": 160, "radius": 1.2, "height": 2.4, "speed": 4, "size": 0.16')
swap('"move": "shower", "color": "#ffc532", "count": 60, "radius": 1.2, "height": 2.4, "speed": 4, "size": 0.09', '"move": "shower", "color": "#ffc532", "art": "art/debris-brass.png", "frames": 2, "count": 40, "radius": 1.2, "height": 2.4, "speed": 4, "size": 0.3')

# What drops on Carter is seen from below as soon as she looks up
for name, wide in (('piano', None), ('chandelier', None)):
    thing = base_thing(name)
    extra = dict(light=thing['light'], glow=True) if 'light' in thing else {}
    after(name, f'{name} from below', label=thing['label'], size=metres(f'{name}-below'), at=thing['at'], color=thing['color'], hangs=True, hidden=True, art=f'art/{name}-below.png', **extra)
    a = play.index(f'{{ "move": "look", "at": "{name}", "seconds": 0.8 }}'); b = play.index('"result"', a)
    beats = play[a:b].replace(f'"{name}"', f'"{name} from below"')
    play = play[:a] + f'{{ "move": "hide", "thing": "{name}" }},\n        {{ "move": "appear", "thing": "{name} from below" }},\n        ' + beats + play[b:]

open(f'{GAME}/scenarios/gala/stage.json', 'w').write(stage)
open(f'{GAME}/scenarios/gala/scenario.json', 'w').write(play)
json.loads(stage); json.loads(play)
