"""The banana guard with a katana, for the death "tell my mother" in Lot 13.

  python3 workshop/archive/people/guard_katana.py scenarios/lot-13/art

Every picture is put together from the guard's own ones, pixel for pixel: his
walk, in which one hand is a fist in front of his belly, his raised palm and
the way he stands. Only the sword and its scabbard are drawn. The strip has:

  0  hand on the hilt, at his hip          3  after the cut, in the middle of a step
  1  half drawn, across his body           4  the same, standing
  2  raised beside his head                5  as 2, with an empty fist
  6, 7, 8  his other hand swings the sheathed sword out from behind his back

While he cuts, 5 shows, and the blade is a model (models/katana.json), because
it goes right past the lens.
"""
import math, os, sys
from PIL import Image

ART = sys.argv[1]
WIDE, HIGH, LEFT, TOP = 190, 216, 56, 62  # the canvas, and where the usual picture of 78 x 154 sits on it
WALK = 11  # how much further left his head is in the walk than in the others

EDGE, STEEL, SPINE = (238, 244, 247, 255), (184, 196, 205, 255), (108, 120, 131, 255)
GOLD, DARK_GOLD = (205, 166, 78, 255), (128, 97, 42, 255)
WRAP, WRAP_LIGHT = (30, 31, 38, 255), (86, 80, 92, 255)
LACQUER, LACQUER_LIGHT = (24, 22, 26, 255), (74, 70, 80, 255)


def load(name):
    return Image.open(os.path.join(ART, name)).convert('RGBA')


def is_skin(pixel):
    r, g, b, a = pixel
    return a and g > 55 and r - g < 90 and r > b + 8


def on_canvas(image, x=0, y=0):
    page = Image.new('RGBA', (WIDE, HIGH))
    page.alpha_composite(image, (LEFT + x, TOP + y))
    return page


def draw(page, hand, degrees, paint, first, last, curve=0.0):
    """Paints something long and straight, or slightly bent, through the hand. Degrees 0 points right, 90 up."""
    along = (math.cos(math.radians(degrees)), -math.sin(math.radians(degrees)))
    pixels = page.load()
    for y in range(HIGH):
        for x in range(WIDE):
            dx, dy = x - hand[0] - LEFT, y - hand[1] - TOP
            u = dx * along[0] + dy * along[1]
            if not first <= u <= last:
                continue
            v = dx * -along[1] + dy * along[0] - curve * max(0, u - 5) ** 2
            colour = paint(u, v)
            if colour:
                pixels[x, y] = colour


def hilt(u, v):
    if u > 3:
        return (GOLD if v < 0 else DARK_GOLD) if abs(v) <= 3.6 else None
    if u < -13:
        return GOLD if abs(v) <= 1.6 else None
    return (WRAP_LIGHT if int(u + 40) % 4 == 0 else WRAP) if abs(v) <= 1.5 else None


def blade_to(end, edge):
    """The sharp side is 1 for one side of the blade and -1 for the other."""
    def paint(u, v):
        v *= edge
        high = 1.6 if u < end - 5 else 1.6 - (u - end + 5) * 0.62  # the point is cut off at a slant
        if not -1.5 <= v <= high:
            return None
        return EDGE if v > 0.6 else STEEL if v > -0.6 else SPINE
    return paint


def scabbard(u, v):
    if abs(v) > 2.1:
        return None
    return DARK_GOLD if u < 2 else LACQUER_LIGHT if v < -1 else LACQUER


stand, walk, palm = load('museum-guard.png'), load('museum-guard-walk.png').crop((0, 0, 58, 154)), load('museum-guard-palm.png')

# The fist in front of his belly: it covers what it holds, so it goes on again at the end.
fist = Image.new('RGBA', walk.size)
for y in range(64, 77):
    for x in range(13, 27):
        if is_skin(walk.getpixel((x, y))):
            fist.putpixel((x, y), walk.getpixel((x, y)))
BELLY = (20, 70)

# The same fist, turned a quarter so that its wrist is at the bottom, takes the place of the open hand.
raised = palm.copy()
for y in range(34, 51):
    for x in range(21, 37):
        if is_skin(palm.getpixel((x, y))) or palm.getpixel((x, y))[1] > 70:
            raised.putpixel((x, y), walk.getpixel((x - WALK, y)))
upright = fist.crop((14, 66, 26, 75)).transpose(Image.ROTATE_90)
SHOULDER = (26, 44)

standing = Image.new('RGBA', stand.size)  # his walk down to the hem of the jacket, on legs that stand
standing.paste(stand.crop((0, 86, 78, 154)), (0, 86))
for y in range(86, 100):  # without the hands that hang beside the legs
    for x in [*range(26), *range(53, 78)]:
        standing.putpixel((x, y), (0, 0, 0, 0))
upper = walk.crop((0, 0, 58, 88))
standing.alpha_composite(upper, (WALK, 0))


def at_the_belly(body, x, degrees, *things):
    page = on_canvas(body, x)
    hand = (BELLY[0] + WALK, BELLY[1])
    for paint, first, last, curve in things:
        draw(page, hand, degrees, paint, first, last, curve)
    page.alpha_composite(fist, (LEFT + WALK, TOP))
    return page


def at_the_shoulder(*things, behind=None):
    page = on_canvas(raised)
    if behind:
        behind(page)
    for degrees, paint, first, last, curve in things:
        draw(page, SHOULDER, degrees, paint, first, last, curve)
    page.alpha_composite(upright, (LEFT + SHOULDER[0] - 4, TOP + SHOULDER[1] - 5))
    return page


OTHER_HAND = (62, 81)  # where the sword in picture 0 passes it, so that it doesn't jump


def from_behind(degrees, held):
    """Behind him, all but his hand, which is painted over it. He holds it `held` pixels below its hilt."""
    page = Image.new('RGBA', (WIDE, HIGH))
    draw(page, OTHER_HAND, degrees, lambda u, v: scabbard(u + held, v), 25 - held, 58 - held)
    page.alpha_composite(palm, (LEFT, TOP))
    return page


HIP = (52, 78)
to_the_hip = math.degrees(math.atan2(SHOULDER[1] - HIP[1], HIP[0] - SHOULDER[0]))
sheath = lambda page: draw(page, HIP, to_the_hip, scabbard, 0, 44)
frames = [
    at_the_belly(standing, 0, -20, (scabbard, 5, 58, 0), (hilt, -12, 5, 0)),
    at_the_shoulder((to_the_hip, hilt, -15, 5, 0), (to_the_hip, blade_to(45, -1), 5, 45, 0), behind=sheath),
    at_the_shoulder((104, hilt, -15, 5, 0), (104, blade_to(64, 1), 5, 64, 0.0022)),
    at_the_belly(walk, WALK, -14, (hilt, -15, 5, 0), (blade_to(64, -1), 5, 64, 0.0022)),
    at_the_belly(standing, 0, -14, (hilt, -15, 5, 0), (blade_to(64, -1), 5, 64, 0.0022)),
    at_the_shoulder(),
    from_behind(-74, 50), from_behind(-62, 42), from_behind(-44, 35),
]
strip = Image.new('RGBA', (WIDE * len(frames), HIGH))
for i, frame in enumerate(frames):
    strip.paste(frame, (i * WIDE, 0))
strip.save(os.path.join(ART, 'museum-guard-katana.png'), optimize=True)
print(strip.size)
