# The 45 men made from the first man have a hole between the bow tie and the left lapel, where the
# white collar was cut away with the white background. This puts the collar back, in the shirt
# colours of the same picture. Run after guests.py and more_looks.py: collar.py <gala folder>
import sys
from PIL import Image

WHITE, GREY, EDGE = (247, 245, 242), (192, 187, 184), (155, 140, 135)
COLLAR = {
    (21, 23): EDGE, (22, 23): GREY,
    (20, 24): EDGE, (21, 24): GREY, (22, 24): WHITE,
    (20, 25): GREY, (21, 25): WHITE,
    (20, 26): GREY, (21, 26): WHITE,
    (21, 27): GREY,
    (20, 28): EDGE, (21, 28): GREY,
    (20, 29): GREY, (20, 30): GREY, (20, 31): GREY,
}
for n in range(1, 46):
    path = f'{sys.argv[1]}/art/guest-man-{n}.png'
    picture = Image.open(path)
    colours = picture.getpalette()
    clear = picture.info['transparency']
    index = {}
    for i in range(len(colours) // 3):
        if not (clear[i] == 0 if isinstance(clear, bytes) and i < len(clear) else i == clear):
            index.setdefault(tuple(colours[i * 3:i * 3 + 3]), i)
    for place, colour in COLLAR.items():
        picture.putpixel(place, index[colour])
    picture.save(path, transparency=clear)
