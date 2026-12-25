"""Someone who walks slantwise, toward us or away, from their own half-turned picture:
python3 slantwise.py <game folder> <figures> <out> [names]

<figures> holds the sheets, cut out with cut.mjs and split with pixels.py split.
Everything above the hem of the jacket, and the hands, are the pixels of the picture they stand in, moved up and down by whole
pixels. Only the legs move. Their cloth and shoes come from the same figure on the sheet at full size, bent at hip, knee and
ankle along the way they walk, which is seen at 45 degrees, and are then made into the game's pixels in the person's own colours.
A foot on the ground moves back exactly as fast as the person goes forward."""
import os, sys
GAME, FIGURES, OUT = sys.argv[1:4]
sys.path.insert(0, os.path.join(GAME, 'workshop/tools'))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.color import rgb2lab
import pixels as px

ART = f'{GAME}/scenarios/lot-13/art'
SEEN = np.cos(np.radians(45))   # of a step along the way they walk, how much goes to the side in the picture
SINKS = 0.17 * SEEN              # and how much goes down in it, because the floor comes toward us
FRAMES = 8

figure = lambda name: np.asarray(Image.open(f'{FIGURES}/{name}.png').convert('RGBA')).astype(np.float32) / 255

def within(shape, points, grow=4):
    mask = Image.new('L', (shape[1] * grow, shape[0] * grow))
    ImageDraw.Draw(mask).polygon([(x * grow, y * grow) for x, y in points], fill=255)
    return np.asarray(mask.resize((shape[1], shape[0]), Image.BOX)).astype(np.float32) / 255

def carried_on(rgb, mask, least=0.95):
    row, column = ndi.distance_transform_edt(mask < least, return_distances=False, return_indices=True)
    return rgb[row, column]

def over(below, above):
    k = above[1][..., None]
    return below[0] * (1 - k) + above[0] * k, np.maximum(below[1], above[1])

# ---------------------------------------------------------------- where the game's pixels fall on the large picture

def register(large, small, cells):
    """Size of a pixel, and the corner of the picture, that make the large figure most like the one in the game."""
    lab = rgb2lab(px.clean_edges(large[..., :3], large[..., 3])).astype(np.float32); solid = (large[..., 3] > px.SOLID).astype(np.float32)
    room = 160; lab = np.pad(lab, ((room, room), (room, room), (0, 0)), mode='edge'); solid = np.pad(solid, room)
    want, there = rgb2lab(small[..., :3] / 255.), small[..., 3] > 0
    h, w = there.shape; best = None
    ys, xs = np.nonzero(solid); foot = ys.max() + 1; middle = (xs.min() + xs.max()) / 2; sy, sx = np.nonzero(there); down = sy.max() + 1; centre = (sx.min() + sx.max() + 1) / 2
    def look(cell, dx, dy):
        x, y = middle - (centre + dx) * cell, foot - (down + dy) * cell
        box = (x, y, x + w * cell, y + h * cell)
        if min(box[:2]) < 0 or box[2] > solid.shape[1] or box[3] > solid.shape[0]: return None
        covered = px.shrink(solid, box, (w, h)); on = covered > .5
        got = np.stack([px.shrink(lab[..., i] * solid, box, (w, h)) for i in range(3)], -1) / np.maximum(covered, 1e-3)[..., None]
        both = on & there
        return np.linalg.norm(got - want, axis=2)[both].mean() + 60 * (on ^ there).sum() / there.sum(), (cell, x - room, y - room)
    around = lambda c, d, s: [look(cell, dx, dy) for cell in c for dx in d[0] for dy in d[1]]
    tries = [(look(cell, dx, dy), cell, dx, dy) for cell in cells for dx in np.arange(-2, 2.1, .5) for dy in np.arange(-1.5, 1.6, .5)]
    score, cell, dx, dy = min((t for t in tries if t[0]), key=lambda t: t[0][0])
    tries = [(look(c, x, y), c, x, y) for c in cell + np.arange(-.03, .031, .01) for x in dx + np.arange(-.3, .31, .1) for y in dy + np.arange(-.3, .31, .1)]
    return min((t for t in tries if t[0]), key=lambda t: t[0][0])[0]

# ---------------------------------------------------------------- a leg that bends

class Leg:
    """A leg of the figure. `joints` are hip, knee and ankle, in the middle of the cloth. `cloth` is its outline down to the
    cuff. Above `top` the jacket hides it, and the cloth goes on as it is just below."""
    def __init__(self, man, cloth, joints, top):
        self.joints = [np.array(j, float) for j in joints]
        rgb = man[..., :3]; mask = man[..., 3] * within(man.shape[:2], cloth)
        self.rgb = carried_on(rgb, mask * (np.indices(mask.shape)[0] > top + 5))
        y = np.indices(mask.shape)[0]
        clear = top + 6
        for row in range(max(0, clear - 90), clear):
            mask[row] = mask[clear]; self.rgb[row] = self.rgb[min(2 * clear - row, len(mask) - 1)]
        mask[:max(0, clear - 90)] = 0
        self.mask = mask

    def bent(self, joints, shape):
        """The cloth along the joints where they are now. Each point keeps its distance from the middle of the leg."""
        Y, X = np.indices(shape, dtype=np.float32); nearest = None
        for i in range(2):
            (p, q), (a, b) = joints[i:i + 2], self.joints[i:i + 2]
            long, was = np.hypot(*(q - p)), np.hypot(*(b - a)); d, e = (q - p) / long, (b - a) / was
            along = (X - p[0]) * d[0] + (Y - p[1]) * d[1]; aside = (X - p[0]) * -d[1] + (Y - p[1]) * d[0]
            low, high = (-1e4, long) if i == 0 else (0, 1e4)
            beyond = np.where(along < low, low - along, np.where(along > high, along - high, 0))
            far = np.hypot(aside, beyond); aside = np.sign(aside) * far; t = np.clip(along, low, high)
            t = np.where((t > 0) & (t < long), t * was / long, np.where(t >= long, t - long + was, t))
            sx, sy = a[0] + e[0] * t - e[1] * aside, a[1] + e[1] * t + e[0] * aside
            if nearest is None: nearest = far, sx, sy
            else:
                closer = far < nearest[0]
                nearest = tuple(np.where(closer, n, o) for n, o in zip((far, sx, sy), nearest))
        _, sx, sy = nearest
        take = lambda a, m: ndi.map_coordinates(a, [sy, sx], order=1, mode=m)
        return np.stack([take(self.rgb[..., i], 'nearest') for i in range(3)], -1), take(self.mask, 'constant')

class Shoe:
    def __init__(self, man, outline, ankle, down):
        self.mask = man[..., 3] * within(man.shape[:2], outline); self.rgb = carried_on(man[..., :3], self.mask); self.ankle, self.down = ankle, down

    def pitched(self, degrees, at, shape):
        """Turned round the ankle along the way they walk. degrees: how far the toe points up."""
        c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
        seen = np.array([[SEEN, 0], [self.down, -1]])               # from forward and up to the picture
        turn = seen @ np.array([[c, -s], [s, c]]) @ np.linalg.inv(seen); back = np.linalg.inv(turn)
        Y, X = np.indices(shape, dtype=np.float32); dx, dy = X - at[0], Y - at[1]
        sx, sy = back[0, 0] * dx + back[0, 1] * dy + self.ankle[0], back[1, 0] * dx + back[1, 1] * dy + self.ankle[1]
        take = lambda a, m: ndi.map_coordinates(a, [sy, sx], order=1, mode=m)
        return np.stack([take(self.rgb[..., i], 'nearest') for i in range(3)], -1), take(self.mask, 'constant')

# ---------------------------------------------------------------- a step, in metres, from the side

HEEL, BALL, ANKLE = -0.05, 0.13, 0.085    # behind and in front of the ankle, and how high it is
LANDS = 11                      # degrees the toe points up as the heel lands
def foot(p, step, duty, reach, lift, swing):
    """The ankle, ahead of the hip and above the floor, and how far the toe points up, at a moment (0 to 1) of two steps."""
    turned = lambda x, pitch: (x * np.cos(np.radians(pitch)) + ANKLE * np.sin(np.radians(pitch)), x * np.sin(np.radians(pitch)) - ANKLE * np.cos(np.radians(pitch)))
    def rolling(p):
        """On the ground: heel first, then flat, then over the ball of the foot."""
        at = reach - 2 * step * p; u = p / duty
        pitch = np.interp(u, [0, .16, .5, 1], [LANDS, 0, 0, -lift])
        on = HEEL if pitch > 0 else BALL; x, y = turned(on, pitch)
        return at + on - x, -y, pitch
    if p < duty: return rolling(p)
    u = (p - duty) / (1 - duty); a, b = rolling(duty), rolling(0)
    ease = u - .1 * np.sin(2 * np.pi * u)
    pitch = np.interp(u, [0, .3, .65, .9, 1], [-lift, -lift - 4, -8, LANDS, LANDS])
    return a[0] + (b[0] - a[0]) * ease, a[1] + (b[1] - a[1]) * u + swing * np.sin(np.pi * u ** .8), pitch

def knee_between(hip, ankle, thigh, shin):
    """In metres from the side. The knee bends forward. A leg that is a little too short is stretched."""
    d = ankle - hip; far = np.hypot(*d); whole = thigh + shin
    if far > whole * .999: return hip + d * thigh / whole
    along = (thigh ** 2 - shin ** 2 + far ** 2) / (2 * far); out = np.sqrt(max(thigh ** 2 - along ** 2, 0)); e = d / far
    ahead = np.array([-e[1], e[0]]);  ahead = ahead if ahead[0] > 0 else -ahead
    return hip + e * along + ahead * out

# ---------------------------------------------------------------- one person

def strip(who, man, small, palette, away, hem, hands, legs, shoes, step, duty=.6, lift=30, swing=.045, bob=(1, 1, 0, 0), lean=0, higher=1, cells=None, shade=.86, half=None):
    """`legs` and `shoes`: the further one first. `bob`: how many pixels lower the body is in each half of the strip.
    `higher`: how many pixels the floor is above the last row, for the foot that is nearest to us."""
    tall = (small[..., 3] > 0).any(1).sum(); cells = cells if cells is not None else np.arange(-.08, .081, .02) + (man[..., 3] > .5).any(1).sum() / tall
    score, (cell, left, top) = register(man, small, cells)
    metre = cell * tall / 1.82; down = -SINKS if away else SINKS
    h, w = small.shape[:2]; half = half or w // 2; extra = half - w // 2
    room = 200; shape = (man.shape[0] + 2 * room, man.shape[1] + 2 * room); shift = np.array([room, room])
    # The body: all that is above the hem, and the hands.
    line = np.interp(np.arange(man.shape[1]), *zip(*hem)); above = (np.indices(man.shape[:2])[0] < line[None]).astype(np.float32)
    for hand in hands: above = np.maximum(above, within(man.shape[:2], hand))
    box = lambda x=0, y=0: (left + room + x - extra * cell, top + room + y, left + room + x + (w + extra) * cell, top + room + y + h * cell)
    grown = np.pad(above, room, mode='edge'); is_body = px.shrink(grown, box(), (w + 2 * extra, h)) > .5
    body = np.pad(small, ((0, 0), (extra, extra), (0, 0))) * is_body[..., None]
    print(f'{who}: likeness {score:.1f}, a pixel is {cell:.2f} wide, {metre:.0f} to a metre')
    out = []; lost = 0
    for k in range(FRAMES):
        low = bob[k % len(bob)]; picture = np.zeros(shape + (3,), np.float32), np.zeros(shape, np.float32)
        for (cloth, shoe, phase, dark) in ((legs[0], shoes[0], .5, shade), (legs[1], shoes[1], 0, 1)):
            hip, knee, ankle = cloth.joints
            ahead, up, pitch = foot((k / FRAMES + phase) % 1, step, duty, step * duty + lean, lift, swing)
            tall_hip = (cloth.floor - hip[1]) / metre
            in_picture = lambda a: hip + shift + np.array([a[0] * SEEN, (tall_hip - a[1]) + a[0] * down]) * metre      # ahead and up to the picture
            thigh, shin = (knee[1] - hip[1]) / metre, (ankle[1] - knee[1]) / metre
            h3 = np.array([0, tall_hip - low * cell / metre]); a3 = np.array([ahead, up + (cloth.floor - ankle[1] + higher * cell) / metre - ANKLE])
            k3 = knee_between(h3, a3, thigh, shin)
            now = [in_picture(j) for j in (h3, k3, a3)]
            aside = [np.array([j[0] - hip[0], 0]) for j in (hip, knee, ankle)]      # the leg stands a little to the side
            now = [n + a for n, a in zip(now, aside)]
            piece = over(shoe.pitched(pitch, now[2], shape), cloth.bent(now, shape))
            picture = over(picture, (piece[0] * dark, piece[1]))
        rgb, alpha = picture; solid = (alpha > px.SOLID).astype(np.float32); lab = rgb2lab(np.clip(px.clean_edges(rgb, alpha), 0, 1)).astype(np.float32)
        s, covered = px.shrink_crisply(lab, solid, box(), (w + 2 * extra, h), cell)
        lost = max(lost, px.shrink(solid, (*box()[:1], box()[3], box()[2], box()[3] + 8 * cell), (w + 2 * extra, 8)).max(1).round().sum())
        light = 50 + (s[..., 0] - 50) * px.CONTRAST; s[..., 0] = np.clip(light + px.LIFT * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
        on = px.fill_pinholes(px.tidy_outline(covered >= px.SOLID), s)
        below = px.paint(s, on, palette, np.full(on.shape, px.CALM))
        top_now = px.shifted(body, 0, low)
        out.append(np.where(top_now[..., 3:] > 0, top_now, below))
    if lost: print(f'{who}: {lost:.0f} rows of a foot are below the picture. Set `higher`.')
    return out

def palette_of(*names, least=12):
    own = np.concatenate([a[a[..., 3] > 0][:, :3] for a in (px.load(f'{ART}/{n}.png') for n in names)])
    found, times = np.unique(own, axis=0, return_counts=True)
    return rgb2lab(found[times > least][None] / 255)[0]

def leg(man, cloth, joints, top, floor):
    made = Leg(man, cloth, joints, top); made.floor = floor
    return made

def admirer_away():
    man = figure('M7-Flirty-guest-turns-2')
    far = leg(man, [(10, 330), (84, 330), (83, 412), (76, 440), (66, 480), (60, 530), (56, 600), (52, 604), (22, 604), (16, 540), (18, 480), (24, 420), (26, 360)], [(56, 330), (48, 462), (38, 598)], 352, 626)
    near = leg(man, [(82, 330), (152, 330), (148, 360), (142, 420), (136, 480), (132, 540), (133, 606), (128, 616), (88, 616), (85, 560), (84, 470), (83, 412)], [(116, 330), (111, 466), (109, 607)], 352, 640)
    shoes = [Shoe(man, [(18, 600), (54, 596), (80, 596), (82, 640), (14, 640)], (38, 598), -SINKS), Shoe(man, [(82, 610), (130, 606), (180, 606), (180, 650), (80, 650)], (109, 607), -SINKS)]
    return dict(man=man, away=True, hem=[(0, 344), (20, 344), (40, 351), (100, 353), (152, 351), (186, 351)], hands=[[(152, 330), (190, 330), (190, 390), (152, 390)]], legs=(far, near), shoes=shoes)

def dealer_away():
    man = figure('M4-Dealer-turning-3')
    far = leg(man, [(28, 320), (92, 320), (89, 388), (80, 430), (72, 480), (71, 560), (66, 583), (38, 585), (31, 540), (29, 480), (33, 400)], [(62, 316), (53, 446), (50, 576)], 338, 606)
    near = leg(man, [(88, 320), (152, 320), (146, 400), (138, 470), (134, 540), (132, 580), (128, 592), (94, 592), (91, 540), (92, 470), (92, 400), (89, 388)], [(120, 316), (115, 450), (111, 583)], 338, 616)
    shoes = [Shoe(man, [(34, 580), (68, 574), (84, 572), (84, 616), (30, 616)], (50, 576), -SINKS), Shoe(man, [(88, 588), (130, 580), (170, 578), (170, 622), (86, 622)], (111, 583), -SINKS)]
    return dict(man=man, away=True, hem=[(0, 330), (22, 330), (30, 336), (100, 338), (154, 336), (184, 336)], hands=[[(152, 320), (186, 320), (186, 376), (152, 376)], [(14, 320), (33, 320), (33, 362), (14, 362)]], legs=(far, near), shoes=shoes)

# ---------------------------------------------------------------- straight away from us

def pixels_of(man, mask, box, size, cell, palette):
    rgb = carried_on(man[..., :3], man[..., 3] * mask); alpha = man[..., 3] * mask
    s, covered = px.shrink_crisply(rgb2lab(rgb).astype(np.float32), (alpha > px.SOLID).astype(np.float32), box, size, cell)
    light = 50 + (s[..., 0] - 50) * px.CONTRAST; s[..., 0] = np.clip(light + px.LIFT * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
    on = px.fill_pinholes(px.tidy_outline(covered >= px.SOLID), s)
    return px.paint(s, on, palette, np.full(on.shape, px.CALM))

def raised(leg, first, last, rows):
    """The leg with some rows fewer below the knee, so that its foot is off the floor."""
    out = np.zeros_like(leg); gone = set(np.round(np.linspace(first + (last - first) * .4, last - 2, rows)).astype(int))
    kept = [y for y in range(len(leg)) if y not in gone]; out[:len(kept)] = leg[kept]
    return out

def admirer_leaves():
    """One foot behind him, passing, the other foot behind him, passing. The sheets have him with either foot behind."""
    small = px.load(f'{ART}/admirer-leave.png'); h, w = small.shape[:2]; palette = palette_of('admirer', 'admirer-leave', 'admirer-cross', 'admirer-walk')
    right, left = (np.pad(figure(n), ((60, 60), (120, 120), (0, 0))) for n in ('C12-Flirty-guest-walking-and-scoffing-6', 'M7-Flirty-guest-turns-3'))
    score, (cell, x, y) = register(right, small, np.arange(4.1, 4.32, .02)); print(f'admirer-leave: likeness {score:.1f}, a pixel is {cell:.2f} wide')
    def legs(man, middle, hem, across):
        """His two legs without the hands: the one on the left, the one on the right."""
        Y, X = np.indices(man.shape[:2]); cloth = (Y > hem + 60) & (X > across[0] + 120) & (X < across[1] + 120); cut = middle + 120
        box = (x + shift[0], y + shift[1], x + shift[0] + w * cell, y + shift[1] + h * cell)
        whole = pixels_of(man, cloth.astype(np.float32), box, (w, h), cell, palette); at = round((cut - box[0]) / cell)
        side = np.arange(w)[None, :, None] < at
        return np.where(side, whole, 0).astype(np.uint8), np.where(side, 0, whole).astype(np.uint8)
    shift = (0, 0); left_down, right_up = legs(right, 107, 346, (40, 168))
    shift = (2.5, 4); left_up, right_down = legs(left, 106, 350, (42, 176))
    line = round((346 + 60 - y) / cell); rows, columns = np.indices((h, w)); hands = (rows < line + 8) & ((columns < (38 + 120 - x) / cell) | (columns > (172 + 120 - x) / cell))
    body = small * ((rows < line) | hands)[..., None]
    foot = h - 8
    def picture(l, r, low):
        out = np.where(l[..., 3:] > 0, l, r); fill = out[line].copy()
        for row in range(line - 4, line): out[row] = fill
        body_now = px.shifted(body, 0, low)
        return np.where(body_now[..., 3:] > 0, body_now, out).astype(np.uint8)
    half = lambda leg: raised(leg, line, foot, 3)
    return [picture(left_down, right_up, 0), picture(left_down, half(right_down), 0), picture(left_down, right_down, -1), picture(half(left_down), right_down, 0),
            picture(left_up, right_down, 0), picture(half(left_down), right_down, 0), picture(left_down, right_down, -1), picture(left_down, half(right_down), 0)]

# ---------------------------------------------------------------- running

def running(p, step, duty, reach):
    """Like foot(), for someone who runs: on the ball of the foot, then the heel comes up behind, then the knee goes forward."""
    at = lambda p: (reach - 2 * step * p, np.interp(p / duty, [0, .25, .5, 1], [6, 0, -4, -38]))
    if p < duty:
        ball, pitch = at(p)
    else:
        u = (p - duty) / (1 - duty); (a, tip), (b, flat) = at(duty), at(0); smooth = lambda values: px_curve([0, .25, .55, .8, 1], values, u)
        ankle = smooth([a, a + .1, -.05, reach + .05, b]), smooth([ANKLE + .07, .42, .40, .24, ANKLE])
        return *ankle, smooth([tip, -88, -55, 0, flat])
    c, s = np.cos(np.radians(pitch)), np.sin(np.radians(pitch))
    return ball + (-BALL * c - ANKLE * s) + BALL, -(BALL * s) + ANKLE * c, pitch

def px_curve(at, values, u):
    """A smooth line through some points."""
    from scipy.interpolate import PchipInterpolator
    return float(PchipInterpolator(at, values)(u))

def runner(name, man, hips, middle, cloth, shoe, down, bare, face, higher, bob=(1, 2, 0, -1)):
    """Someone who runs, from a picture of their body with nothing but the body in it, `hips` in it, the further one first, and one
    leg for both sides. `bare`: where in the picture trousers may show above the hem. `face`: what has to come out clearest."""
    palette = palette_of('buyer', 'buyer-run', 'buyer-stroll', 'buyer-leave'); cell, half, h = 4.11, 62, 156; metre = 342
    room = 200; big = (900, 700); shift = np.array([room, room]); hip, knee, ankle = cloth.joints; tall_hip = (cloth.floor - hip[1]) / metre - .03
    floor = hips[0][1] + tall_hip * metre; out = []
    y, x = np.indices(big); free = bare(x - room, y - room)
    pad = lambda a: np.pad(a, ((room, big[0] - room - a.shape[0]), (room, big[1] - room - a.shape[1])) + ((0, 0),) * (a.ndim - 2), mode='edge' if a.ndim > 2 else 'constant')
    box = lambda dx=0, dy=0: (middle + room - (half - dx) * cell, floor + room - (h - higher - dy) * cell, middle + room + (half + dx) * cell, floor + room + (higher + dy) * cell)
    rgb, alpha = pad(man[..., :3]), pad(man[..., 3]); lab = rgb2lab(rgb).astype(np.float32); solid = (alpha > px.SOLID).astype(np.float32)
    clear = np.zeros(big, bool); clear[room + face[1]:room + face[3], room + face[0]:room + face[2]] = True; clear &= solid > 0
    rows, columns = np.nonzero(clear); real = ndi.gaussian_filter(lab[..., 0], cell / 3)[clear]; best = None
    for dy in np.arange(-.5, .5, .25):
        for dx in np.arange(-.5, .5, .25):
            b = box(dx, dy); small, _ = px.shrink_crisply(lab, solid, b, (2 * half, h), cell)
            q = np.corrcoef(small[np.clip(((rows + .5 - b[1]) / cell).astype(int), 0, h - 1), np.clip(((columns + .5 - b[0]) / cell).astype(int), 0, 2 * half - 1), 0], real)[0, 1]
            if best is None or q > best[0]: best = q, b
    b = best[1]; print(f'{name}: face {best[0]:.2f}')
    top = pixels_of(np.dstack([rgb, alpha]), np.ones(big, np.float32), b, (2 * half, h), cell, palette)
    for k in range(FRAMES):
        low = bob[k % 4]; picture = np.zeros(big + (3,), np.float32), np.zeros(big, np.float32)
        for at, phase, dark in ((hips[0], .5, .8), (hips[1], 0, 1)):
            ahead, up, pitch = running((k / FRAMES + phase) % 1, 1.3, .3, .33)
            h3, a3 = np.array([0, tall_hip - low * cell / metre]), np.array([ahead, up])
            k3 = knee_between(h3, a3, (knee[1] - hip[1]) / metre, (ankle[1] - knee[1]) / metre)
            now = [np.array(at) + shift + np.array([a[0] * SEEN, (tall_hip - a[1]) + a[0] * down]) * metre for a in (h3, k3, a3)]
            piece = over(shoe.pitched(pitch, now[2], big), cloth.bent(now, big)); picture = over(picture, (piece[0] * dark, piece[1]))
        below = pixels_of(np.dstack(picture), free.astype(np.float32), b, (2 * half, h), cell, palette)
        now = px.shifted(top, 0, low); out.append(np.where(now[..., 3:] > 0, now, below).astype(np.uint8))
    return out

def buyer_runs_up():
    """His upper body as he runs slantwise toward us on the sheet, without the case. Legs from where he stands half-turned."""
    man, stands = figure('M3-Buyer-turning-4'), figure('M3-Buyer-turning-1')
    # The case goes. Its handle ran through his fist, and one of its corners hid a little of his jacket.
    fist = [(47, 236), (76, 236), (83, 258), (85, 270), (80, 277), (74, 280), (66, 279), (50, 270), (46, 258)]
    upper = [(-5, -5), (300, -5), (300, 250), (222, 250), (216, 300), (210, 322), (200, 329), (194, 329), (184, 296), (182, 262), (168, 290), (150, 312), (138, 319), (128, 319), (114, 315), (100, 304), (90, 291), (88, 280), (92, 262), (98, 240), (84, 236), (40, 236), (-5, 236)]
    shape = man.shape[:2]; Y, X = np.indices(shape); body = np.maximum(within(shape, upper), within(shape, fist))
    corner = within(shape, [(84, 274), (92, 284), (118, 296), (118, 322), (84, 322)]) > .3; brass = (man[..., 0] - man[..., 2] > .22) & (Y > 262)
    handle = brass & (within(shape, fist) > .2) & (X > 70) & (man[..., 0] < .8)
    gone = (corner & (X < 116) & (brass | (man[..., 3] < .9) | (man[..., :3].max(-1) < .45))) | ndi.binary_dilation(handle, iterations=1)
    whole = np.where(corner | handle, 1, man[..., 3])
    man = np.dstack([carried_on(man[..., :3], (man[..., 3] > .95) & ~gone & ~(brass & corner)), whole * body])
    cloth = leg(stands, [(128, 330), (190, 330), (189, 360), (186, 400), (182, 460), (180, 520), (183, 560), (184, 578), (162, 585), (140, 580), (141, 540), (138, 480), (136, 420), (131, 390), (130, 360)], [(160, 330), (160, 455), (161, 580)], 350, 612)
    shoe = Shoe(stands, [(138, 576), (184, 572), (224, 600), (226, 620), (138, 620)], (161, 580), SINKS)
    between = lambda x, y: (y > 318) | ((x > 112) & (x < 205))          # not between his arm and his jacket
    return runner('buyer-run-up', man, [(170, 296), (138, 296)], 156, cloth, shoe, SINKS, between, (200, 25, 275, 85), 5)

def buyer_runs_off():
    """The same away from us: his body as he stands half-turned away, leaning forward a little, without the case."""
    man = figure('M3-Buyer-turning-3'); shape = man.shape[:2]
    fist = [(168, 322), (194, 322), (197, 345), (193, 352), (190, 356), (183, 360), (178, 361), (173, 357), (175, 350), (173, 346), (168, 348), (166, 345), (169, 338)]
    hand = [(18, 320), (30, 320), (30, 342), (36, 344), (36, 360), (18, 350)]
    upper = [(-5, -5), (235, -5), (235, 330), (166, 330), (162, 343), (131, 346), (90, 346), (27, 341), (24, 330), (-5, 330)]
    cloth = leg(man, [(34, 330), (97, 330), (95, 390), (88, 420), (80, 470), (74, 510), (70, 540), (71, 580), (64, 590), (35, 592), (31, 560), (28, 520), (30, 480), (35, 420), (35, 370)], [(65, 330), (54, 462), (50, 588)], 350, 618)
    shoe = Shoe(man, [(30, 586), (66, 578), (84, 580), (84, 622), (30, 622)], (50, 588), -SINKS)
    body = np.maximum.reduce([within(shape, p) for p in (upper, fist, hand)]); piece = np.dstack([man[..., :3], man[..., 3] * body])
    lean = np.tan(np.radians(7)); Y, X = np.indices((shape[0], shape[1] + 60), dtype=np.float32); x = X - (340 - Y) * lean
    leans = np.dstack([ndi.map_coordinates(piece[..., i], [Y, x], order=1, mode='nearest' if i < 3 else 'constant') for i in range(4)])
    return runner('buyer-run-off', leans, [(66, 330), (118, 330)], 96, cloth, shoe, -SINKS, lambda x, y: (y > 362) | ((y > 338) & (x > 34)), (95, 5, 170, 80), 3)

PEOPLE = {
    'admirer-depart': (admirer_away, 'admirer-quarter-back', ('admirer', 'admirer-leave', 'admirer-cross', 'admirer-walk'), dict(step=.6, higher=2, lift=26)),
    'dealer-depart': (dealer_away, 'dealer-quarter-back', ('dealer', 'dealer-leave', 'dealer-cross', 'dealer-quarter-back'), dict(step=.55, higher=2, lift=26)),
}

OTHERS = {'admirer-leave': admirer_leaves, 'buyer-run-up': buyer_runs_up, 'buyer-run-off': buyer_runs_off}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[4:] or [*PEOPLE, *OTHERS]:
        if name in OTHERS:
            px.save(np.concatenate(OTHERS[name](), 1), f'{OUT}/{name}.png'); continue
        build, stands, colours, how = PEOPLE[name]
        place = f'{OUT}/{stands}.png' if os.path.exists(f'{OUT}/{stands}.png') else f'{ART}/{stands}.png'
        made = strip(name, small=px.load(place), palette=palette_of(*colours), **build(), **how)
        px.save(np.concatenate(made, 1), f'{OUT}/{name}.png')
