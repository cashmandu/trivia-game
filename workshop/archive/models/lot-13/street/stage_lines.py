"""How the Python scripts in this folder write into Lot 13. In stage.json they only touch the lines of what they make, so that the rest stays as people wrote it."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

LOT = Path(__file__).resolve().parents[5] / 'scenarios/lot-13'
short = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def tidy(value, places):
    if isinstance(value, (float, np.floating)):
        value = round(float(value), places)
        return int(value) if value == int(value) else value
    if isinstance(value, (list, tuple)): return [tidy(one, places) for one in value]
    return {key: tidy(one, places) for key, one in value.items()} if isinstance(value, dict) else value


def save_model(name, about, size, parts, places=2):
    """One part on each line, as in the other model files. places: how many decimals its points have."""
    text = '{\n  "about": %s,\n  "size": %s,\n  "parts": [\n%s\n  ]\n}\n' % (json.dumps(about), short(tidy(size, 3)), ',\n'.join('    ' + short(tidy(part, places)) for part in parts))
    (LOT / f'models/{name}.json').write_text(text); print(f'{name}: {len(parts)} parts, {len(text) // 1024} KB')


def save_art(name, picture, colours, solid=None):
    """A picture from an array of 0 to 255, in few colours, with holes where solid is false."""
    image = Image.fromarray(np.clip(picture, 0, 255).astype('uint8')).quantize(colours, dither=0)
    path = LOT / f'art/{name}.png'
    if solid is None: image.save(path, optimize=True)
    else:
        image = image.convert('RGBA'); image.putalpha(Image.fromarray(solid.astype('uint8') * 255)); image.save(path, optimize=True)
    print(f'{name}: {path.stat().st_size // 1024 + 1} KB'); return f'art/{name}.png'


class Room:
    """The lines of one room in stage.json."""
    def __init__(self, name):
        self.path, self.name = LOT / 'stage.json', name; self.lines = self.path.read_text().split('\n')
        self.start = self.lines.index(f'    "{name}": {{'); self.end = next(i for i in range(self.start + 1, len(self.lines)) if self.lines[i].rstrip(',') == '    }')

    def _swap(self, a, b, new): self.lines[a:b] = new; self.end += len(new) - (b - a)
    def _find(self, line): return self.lines.index(line, self.start, self.end)
    def _block(self, start, closing): return next(i for i in range(start, self.end) if self.lines[i].rstrip(',') == closing) + 1

    def thing(self, name, definition, after=None):
        """Writes a thing over the one with its name, or behind another. None takes it out."""
        head = f'        {json.dumps(name, ensure_ascii=False)}: {{'; things = self._find('      "things": {')
        where = next((i for i in range(things, self.end) if self.lines[i].startswith(head)), None)
        if where is None:
            if definition is None: return
            behind = next(i for i in range(things, self.end) if self.lines[i].startswith(f'        {json.dumps(after)}: {{')); where = stop = behind + 1 if self.lines[behind] != f'        {json.dumps(after)}: {{' else self._block(behind, '        }')
        else: stop = where + 1 if self.lines[where] != head else self._block(where, '        }')
        if definition is None: return self._swap(where, stop, [])
        line = f'{head[:-1]}{short(definition)}'; body = [f'          {short(key)}: {short(value)},' for key, value in definition.items()]; body[-1] = body[-1][:-1]
        self._swap(where, stop, [line + ','] if len(line) < 190 else [head, *body, '        },'])

    def all(self): return json.loads('\n'.join(self.lines))['rooms'][self.name]
    def get(self, name=None): things = self.all()['things']; return things if name is None else things[name]
    def change(self, name, **more): self.thing(name, {**self.get(name), **more})

    def mix(self, name, definition):
        """Writes a mix, each of its kinds on a line of its own."""
        head = f'        {json.dumps(name)}: {{'; start = self._find('      "mixes": {') + 1; where = next((i for i in range(start, self._block(start, '      }')) if self.lines[i] == head), None)
        stop = where if where is None else self._block(where, '        }'); where = start if where is None else where; stop = start if stop is None else stop; last = self.lines[stop].rstrip(',') == '      }'
        kinds = [f'            {short(one)},' for one in definition['kinds']]; kinds[-1] = kinds[-1][:-1]
        self._swap(where, stop, [head, *[f'          {short(key)}: {short(value)},' for key, value in definition.items() if key != 'kinds'], '          "kinds": [', *kinds, '          ]', '        }' + ('' if last else ',')])

    def endless(self, definition):
        where = next(i for i in range(self.start, self.end) if self.lines[i].startswith('      "endless": ')); self.lines[where] = f'      "endless": {short(definition)},'

    def floors(self, new, old):
        """Puts floors where those that old() says yes to were."""
        self._list('floors', new, old)
    def walls(self, new, old): self._list('walls', new, old)
    def _list(self, key, new, old):
        a = self._find(f'      "{key}": [') + 1; b = self._block(a, '      ]') - 1; kept, i = [], a
        while i < b:
            j = i + 1 if self.lines[i] != '        {' else self._block(i, '        }')
            if not old(json.loads('\n'.join(self.lines[i:j]).rstrip(','))): kept += self.lines[i:j]
            i = j
        self._swap(a, b, [f'        {short(one)},' for one in new] + kept)

    def swap(self, old, new):
        """Changes one line, or takes it out if new is None. It may be done already."""
        found = [i for i in range(self.start, self.end) if self.lines[i] == old]
        assert len(found) == 1 or not new or new in self.lines[self.start:self.end], old
        if found: self._swap(found[0], found[0] + 1, [new] if new else [])

    def save(self): text = '\n'.join(self.lines); json.loads(text); self.path.write_text(text)
