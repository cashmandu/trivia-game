"""Carter's right hand drums its fingers: little finger, ring finger, middle finger, index finger.

Made from the last picture of shared/art/carter-right-press.png, the hand that rests on something. In each
picture one finger is lifted, which from above looks a little longer. The rest of the hand stays the very same.
    python3 workshop/archive/people/fingers_drum.py
"""
from PIL import Image

FROM, TO = 'shared/art/carter-right-press.png', 'shared/art/carter-right-drum.png'
KNUCKLES, TIPS = 56, 31  # rows; below the first nothing moves, and at the second all of it
LIFT, ASIDE = 4, 2  # pixels a fingertip goes up, and to the left, because the fingers lean that way
# The dark lines between the fingers, as (column, row) from top to bottom.
GAPS = [[(30, 20), (36, 32), (40, 36), (47, 42), (50, 48), (52, 56)], [(47, 20), (52, 34), (57, 39), (60, 46), (62, 56)], [(60, 20), (64, 40), (68, 47), (70, 56)]]

sheet = Image.open(FROM).convert('RGBA')
frames = sheet.width // 116
rest = sheet.crop(((frames - 1) * 116, 0, frames * 116, sheet.height))
GAPS[0] = [(38, 20), (44, 35), (48, 40), (51, 47), (52, 56)]


def column(line, y):
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        if y <= y1:
            return x0 + (x1 - x0) * max(0, y - y0) / (y1 - y0)
    return line[-1][0]


def lifted(finger):
    """finger: 0 is the index finger, 3 the little one."""
    out = rest.copy()
    for y in range(TIPS - LIFT - 6, KNUCKLES):
        amount = max(0, min(1, (KNUCKLES - y) / (KNUCKLES - TIPS)))
        for x in range(30, 80):
            from_x, from_y = round(x + ASIDE * amount), round(y + LIFT * amount)
            left = column(GAPS[finger - 1], from_y) if finger else 0
            right = column(GAPS[finger], from_y) if finger < 3 else 200
            pixel = rest.getpixel((from_x, from_y))
            if left < from_x <= right and pixel[3]:
                out.putpixel((x, y), tuple(min(255, round(c * (1 + 0.12 * amount))) for c in pixel[:3]) + (255,))
    return out


drum = [rest, lifted(3), lifted(2), lifted(1), lifted(0), rest]
strip = Image.new('RGBA', (116 * len(drum), rest.height))
for i, frame in enumerate(drum):
    strip.paste(frame, (116 * i, 0))
strip.quantize(255, dither=Image.Dither.NONE).convert('RGBA').save(TO, optimize=True)
