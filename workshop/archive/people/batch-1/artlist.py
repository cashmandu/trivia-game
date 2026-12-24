"""Writes the list of pictures that goes with them, for whoever builds the scenes."""
import os, sys
from PIL import Image
from names import PICTURES, ROOMS
ART = sys.argv[1]
USE = {'art': '`art`', 'sides': '`sides` of a box', 'cover': '`cover`', 'portrait': '`portrait` in `people`', '': '`art`, on a thing that appears in place of the first'}
SPARE = {'stroll': 'cross', 'calm': 'talk'}
lines = ['''# The gala's pictures

Made from the numbered reference images. Each one is ready to use: name it in `stage.json` or `scenario.json` as `art/<name>.png`, with the size given here so that it keeps its shape.

- People stand 1.8 m tall at 150 pixels. All the pictures of one person share a size, so their feet stay put.
- `nothing.png` is empty. Give it to the sides of a box that should not show.
- For something with holes to see through, such as a door frame or a railing, use a thin box with the picture on its `front`. A `panel` stops light as if it had no holes.
- Walls, floors and ceilings: the size is what goes in `repeat`, so the pieces fit a room of any size. Stack the pieces of a wall from the floor up, each with its own `base`.
''']
for group, some in {**PICTURES, **ROOMS}.items():
    if group in ROOMS and not os.path.exists(f'{ART}/{some[0][1]}.png'): continue
    lines.append(f'## {group}\n')
    lines.append('| Picture | Size in metres | Shows | Goes in |\n| --- | --- | --- | --- |')
    for made, name, metres, what, use in some:
        im = Image.open(f'{ART}/{name}.png')
        size = f'{im.width * metres / im.height:.2f} x {metres:.2f}' if metres else f'{im.width} x {im.height} pixels'
        if group in ROOMS and use not in USE: goes = use
        elif group == 'Hands': goes = f'`art` and look `{use}`' if use == 'palm' else f'look `{use}`' if use and use != 'art' else 'a thing that is brought up with `hold`'
        elif group == 'Flying pieces': goes = f'`burst` or `shower`, `frames` {use}'; what = what
        elif name == 'invitation-picture': goes = '`art` of the invitation in `desk`'
        elif use in USE: goes = USE[use] if use or group != 'On the lens' else ''
        elif use in SPARE: goes = f'spare, for look `{SPARE[use]}`'
        else: goes = f'look `{use}`'
        if name.endswith(('-wheel', '-ignition')) or 'fills the feed' in what: goes = 'a thing that is brought up with `hold`'
        lines.append(f'| `{name}` | {size} | {what} | {goes} |')
    lines.append('')
open(f'{ART}/README.md', 'w').write('\n'.join(lines).rstrip() + '\n')
