"""The concierge's mouth as he talks, set pixel by pixel in the colours of his own face. Shrunk from C19 it became one dark bar
right under his nose, which looked like a moustache from close by. Here his upper lip stays where it is and his lower lip goes down.
python3 mouth.py <the game's art folder> makes the pictures of him talking again from the ones where he stands still."""
import sys, numpy as np
from PIL import Image

LEFT, TOP = 36, 16   # the first pixel of the rows below, in his picture of 78 x 150
ROWS = {
    'half': ['ddaa8e c08c72 c08c72 c08c72 9d6e5a 9d6e5a c08c72',
             'ddaa8e ddaa8e 7f5141 6c3f37 6c3f37 9d6e5a c08c72',
             'ddaa8e f4c6ab ddaa8e c08c72 c08c72 c08c72 9d6e5a'],
    'open': ['ddaa8e c08c72 9d6e5a 9d6e5a 9d6e5a 7f5141 c08c72',
             'ddaa8e c08c72 5a2c2a 5a2c2a 5a2c2a 7f5141 c08c72',
             'ddaa8e ddaa8e 9d6e5a 9d5f52 9d5f52 9d6e5a 9d6e5a',
             'c08c72 ddaa8e ddaa8e ddaa8e c08c72 c08c72 7f5141'],
}

TYPING = 19          # the same for when he looks down at his keys: his head is bowed, so his mouth is lower
BOWED = {
    'half': ['c08c72 7f5141 6c3f37 6c3f37 6c3f37 7f5141 9d6e5a',
             'ddaa8e c08c72 9d6e5a 9d6e5a 7f5141 9d6e5a 9d6e5a'],
    'open': ['c08c72 5a2c2a 5a2c2a 5a2c2a 5a2c2a 7f5141 9d6e5a',
             'ddaa8e 7f5141 5a2c2a 5a2c2a 5a2c2a 7f5141 9d6e5a',
             '9d6e5a ddaa8e 9d5f52 9d5f52 9d6e5a 9d6e5a 7f5141'],
}

def says(how, one, rows=ROWS, top=TOP):
    """One of his pictures, with his mouth half or wide open."""
    two = np.array(one)
    for y, row in enumerate(rows[how], top):
        for x, colour in enumerate(row.split(), LEFT): two[y, x, :3] = tuple(bytes.fromhex(colour))
    return two

def talk(one, shut):
    """The four pictures the game goes through: his mouth closed, half open and open, and a blink."""
    return Image.fromarray(np.hstack([one, says('half', one), says('open', one), shut]))

if __name__ == '__main__':
    art = sys.argv[1]; load = lambda name: np.array(Image.open(f'{art}/concierge-{name}.png').convert('RGBA'))
    stand, blink = load('list'), load('list-blink'); eyes = (stand != blink).any(2)
    for name in ('list', 'list-palm', 'list-reach'):
        one = load(name); shut = one.copy(); shut[eyes] = blink[eyes]
        talk(one, shut).save(f'{art}/concierge-{name}-talk.png')
    types = load('list-types')   # three pictures: with his eyes on the keys, a blink would not show
    Image.fromarray(np.hstack([types, says('half', types, BOWED, TYPING), says('open', types, BOWED, TYPING)])).save(f'{art}/concierge-list-types-talk.png')
