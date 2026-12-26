"""The concierge at his computer looks up at Carter and down again: only his head moves, and both his arms stay at work.

He keeps one body from the first word to the shot, the one of concierge-list-types.png, with his arms bent to the keys and
without his forearms (keys.py). What changes is his head, his forearms on the counter, which are a picture of their own, and
at the end the one arm that draws the pistol.

  concierge-list-looks    his head up, on that body: his eyes open, and a blink
  concierge-list-looks-talk, concierge-list-to-looks   his mouth, and his head half way down, twice
  concierge-hands-at-work his forearms, six pictures: resting on the keys, two on the way to the mouse, two on it, and only the left one
  concierge-acts          the shot: his right arm leaves the mouse, goes behind his hip, comes up and fires
  concierge-side          him at the keys from his right side, from C20, for whoever looks back from the elevators

  ART=<the original's art folder> PLATES=<Cashus's pictures as png> python3 looks.py <the art folder of Lot 13>
"""
from keys import *
from mouth import talk

TIPS = 0.58, 1.085                  # where the tips of his fingers are with a hand on the mouse, as KEYS: further on, and over it
MOUSE = -0.08                       # metres that this hand is to the right of him, as she sees him
WAY = [(0.25, 1), (0.65, 2)]        # on the way there: how much of it is done, and how many pixels the hand is lifted
MOVED = 0.008                       # how far the mouse goes when he moves it

# ---- his body at the computer
def at_work(right):
    """Him from the front, his left arm at the keys. right: is the other one there too? If not, it is drawn onto him later."""
    arm = eased(his(SLEEVE), DOWN, NEARER, -0.6); both = [arm] + ([mirrored(arm)] if right else [])
    body = without_arms(True, True)[:2]
    for one in both: body = shade(one, body)
    return over(body, *both[::-1])

def head_down(up, by):
    """His head on its way down, with his eyes shut: what is between his hair and his chin goes down by so many pixels."""
    out = up.copy(); eyes, chin = 10, 21; rows = np.arange(chin)
    out[rows] = up[np.interp(rows, [0, 1, eyes + by, chin], [0, 1, eyes, chin]).round().astype(int)]
    collar = np.arange(chin)[:, None] >= 18; same = np.broadcast_to(collar, out[:chin].shape[:2]) & (up[:chin, :, 0] > 2 * up[:chin, :, 1].astype(int))
    out[:chin][same] = up[:chin][same]; return out

# These lie on a panel of their own. It starts at the same elbows and ends over the mouse, so it is longer and leans less.
REACH = math.hypot(TIPS[0] - ELBOWS[0], ELBOWS[1] - TIPS[1]); LINES = round(ROWS * REACH / LONG)
def on_reach(u, v):
    """keys.on_panel for that panel."""
    out, high = TIPS[0] + (ELBOWS[0] - TIPS[0]) * v / REACH, TIPS[1] + (ELBOWS[1] - TIPS[1]) * v / REACH
    return HE[0] - ahead[0] * out + right[0] * u, high, HE[1] - ahead[1] * out + right[1] * u
def at_rest(x, y):
    """The pixel of his plate for a place on it, for a hand that stays at the keys: what she sees behind it on the keys' panel."""
    p, o, far, side = (np.array(v) for v in (on_reach((x - 0.5) * WIDE, (1 - y) * REACH), on_panel(0, 0), on_panel(0, 1), on_panel(1, 0)))
    _, u, v = np.linalg.solve(np.stack([np.array(EYE) - p, side - o, far - o], 1), np.array(EYE) - o)
    return at_keys(u / WIDE + 0.5, 1 - v / LONG)
def at_mouse(x, y, side):
    """The same for the hand on the mouse: that forearm gets longer with the panel."""
    return seen(on_panel((x - 0.5) * WIDE - side * y, (1 - y) * LONG))

def hands(done=0, lift=0, moved=0, right_too=True):
    """His forearms as they lie on the counter, and how much of the way to the mouse his right hand has done."""
    pose = over(eased(his(SLEEVE), DOWN, part=0.15), eased(his(GLOVE), DOWN)); out = np.zeros((LINES, COLUMNS, 4), np.uint8)
    rest = [at_rest(x, y) for x, y in CORNERS]
    there = [tuple(np.array(a) * (1 - done) + np.array(at_mouse(x, y, MOUSE - moved)) * done) for a, (x, y) in zip(rest, CORNERS)]
    if right_too:
        out = laid(mirrored(pose), there=there, rows=LINES); glove = np.arange(LINES)[:, None] >= 14        # the elbow stays down
        if lift: out = np.where(glove[..., None], np.vstack([out[lift:], np.zeros((lift, COLUMNS, 4), np.uint8)]), out)
    left = laid(pose, there=rest, rows=LINES)
    return np.where(left[..., 3:] > 0, left, out)

# ---- from the side, out of C20: on one leg of his walk, his coat whole where the arm hung, and that arm bent to the keys
P['c20'], OUT20 = unlit(plate(f'{SRC}/C20.png'))
def c20(points): return P['c20'], np.where(ndi.binary_dilation(OUT20), 0, poly(points))
MIDDLE20, FOOT20 = 1181, 708
TORSO20 = [(1135,40),(1262,40),(1262,482),(1105,482),(1105,170)]
LEG20 = [(1151,470),(1212,470),(1209,560),(1206,640),(1212,672),(1262,690),(1262,720),(1150,720),(1156,690),(1157,600),(1156,540)]
ARM20 = [(1152,172),(1140,190),(1130,215),(1124,250),(1122,290),(1124,320),(1130,345),(1137,370),(1141,385),(1146,410),(1155,411),(1160,425),(1163,445),(1172,458),(1190,458),(1197,440),(1194,415),(1188,403),(1188,392),(1183,370),
         (1181,345),(1180,320),(1181,300),(1184,280),(1187,255),(1190,230),(1190,205),(1184,185),(1170,172)]
HEAD20 = [(1130,40),(1262,40),(1262,150),(1232,152),(1214,160),(1196,152),(1180,143),(1160,140),(1148,132)]
UNDER20 = [(1130,40),(1262,40),(1262,150),(1226,153),(1200,146),(1180,140),(1150,138)]

def from_the_side(shoulder=-16, elbow=-68, head=9):
    """shoulder, elbow, head: degrees that they turn from how he walks."""
    high, wide = SHAPE; X, Y = np.arange(wide)[None, :] - PAD, np.arange(high)[:, None] - PAD
    rgb, solid = over(c20(LEG20), c20(TORSO20))
    # the figure before, whose arm swings back, has the front of the coat; from there it is carried on to his back
    front = np.clip(ndi.gaussian_filter(poly([(1150,262),(1196,262),(1200,480),(1150,480)]), 1.5), 0, 1)[..., None]
    rgb = rgb * (1 - front) + np.roll(P['c20'], 330, 1) * front
    back = poly([(1121,286),(1152,286),(1152,470),(1113,470),(1113,400),(1119,330)]) > 0.5
    plain = rgb[np.clip(412 + PAD + (Y[:, 0] - 286) % 50, 0, high - 1)][:, 1154 + PAD + np.arange(wide) % 7]     # where nothing but cloth is
    edge = np.interp(Y, [286, 330, 400, 470], [1121, 1119, 1113, 1111])
    rgb = np.where(back[..., None], plain * np.clip(0.82 + (X - edge) / 40, 0.82, 1)[..., None], rgb).astype(np.float32); solid = np.maximum(solid, back).astype(np.float32)
    rgb, solid = over(warp(c20(HEAD20), move(1, 2, turn=head, about=(1190, 150))), (rgb, solid * (1 - poly(UNDER20)) * (Y >= 132)))
    a = math.radians(shoulder); along = np.array([-math.sin(a), math.cos(a)])
    joint = np.array([1156 - 4 * math.cos(a) - 112 * math.sin(a), 190 - 4 * math.sin(a) + 112 * math.cos(a)])
    arm = bend(bend(c20(ARM20), (1156, 190), shoulder, (1156, 180), (1156, 215)), tuple(joint), elbow, tuple(joint - along * 22), tuple(joint + along * 22))
    return over(shade(arm, (rgb, solid.astype(np.float32)), drop=(2, 8)), arm)

def side_pixels(figure):
    left, top = MIDDLE20 + PAD - 39 * CELL, FOOT20 + PAD - 150 * CELL; box = (left, top, left + 78 * CELL, top + 150 * CELL)
    small, covered = crisp(rgb2lab(np.clip(figure[0], 0, 1)).astype(np.float32), (figure[1] > 0.5).astype(np.float32), box, SIZE, CELL)
    full = covered >= 0.5; chosen = settle(small, full, LAB); out = np.zeros((150, 78, 4), np.uint8)
    out[full] = np.concatenate([PALETTE[chosen[full]], np.full((full.sum(), 1), 255)], 1); return out

if __name__ == '__main__':
    out = sys.argv[1]; load = lambda name: np.array(Image.open(f'{out}/concierge-{name}.png').convert('RGBA'))
    def save(name, *pictures): image = paletted(np.hstack(pictures)); image.save(f'{out}/concierge-{name}.png', transparency=image.info['alpha'], optimize=True)
    types, stand, blink = load('list-types'), load('list'), load('list-blink'); eyes = (stand != blink).any(2)
    def shut(one): two = one.copy(); two[eyes] = blink[eyes]; return two
    # his own head as he stands, on the body that types: below his collar not one pixel is another
    HEAD = 25
    looks = types.copy(); looks[:HEAD] = pixels(at_work(True), STANDING, STAND)[:HEAD]
    save('list-looks', looks, shut(looks)); save('list-looks-talk', np.asarray(talk(looks, shut(looks))))
    save('list-to-looks', *(np.vstack([head_down(shut(looks), by)[:HEAD], types[HEAD:]]) for by in (2, 1)))
    # one arm more on the same body, for the shot
    A = arms13(); body = at_work(False)
    def him(arm, under=False):
        one = drawn(over(A[arm], body) if under else over(shade(A[arm], body), A[arm]), A[arm]); one[:HEAD] = looks[:HEAD]; return one
    save('acts', looks, him('lower', True), him('behind', True), *(him(arm) for arm in ('hip', 'rise', 'aim', 'up', 'kick')))
    save('hands-at-work', hands(), *(hands(done, lift) for done, lift in WAY), hands(1), hands(1, moved=MOVED), hands(right_too=False))
    save('side', side_pixels(from_the_side()))
    print('hands at work: "at":', [round(v, 3) for v in on_reach(0, 0)], '"size":', [WIDE, round(REACH, 3)],
          '"tip":', -round(math.degrees(math.atan2(TIPS[0] - ELBOWS[0], ELBOWS[1] - TIPS[1])), 1), 'pixels', COLUMNS, LINES)
