"""The concierge at his computer looks up at Carter and down again: only his head moves, and both his arms stay at work.

He keeps one body from the first word to the shot, the one of concierge-list-types.png, with his arms bent to the keys and
without his forearms (keys.py). What changes is his head, his forearms on the counter, which are a picture of their own, and
at the end the one arm that draws the pistol.

  concierge-list-looks    his head up, on that body: his eyes open, and a blink
  concierge-list-looks-talk   his mouth
  concierge-list-to-looks the one picture between: his head as it is, a pixel lower, with his eyes shut. Not squashed: that was another face
  concierge-hands-at-work his forearms on the keys, two pictures: both at rest, and only the left one
  concierge-hand-on-mouse his right forearm, three pictures: two on the way to the mouse, and with his hand on it
  concierge-acts          the shot: his right arm leaves the mouse, goes behind his hip, comes up and fires
  concierge-side          him at the keys from his right side, from C20, for whoever looks back from the elevators

  ART=<the original's art folder> PLATES=<Cashus's pictures as png> python3 looks.py <the art folder of Lot 13>
"""
from keys import *
from mouth import talk

# ---- his body at the computer
def at_work(right):
    """Him from the front, his left arm at the keys. right: is the other one there too? If not, it is drawn onto him later."""
    arm = eased(his(SLEEVE), DOWN, NEARER, -0.6); both = [arm] + ([mirrored(arm)] if right else [])
    body = without_arms(True, True)[:2]
    for one in both: body = shade(one, body)
    return over(body, *both[::-1])

def head_down(up, by=1):
    """His whole head a little lower, on its way down, and the same face: nothing in it moves. Give it his picture with his eyes shut."""
    coat = up[..., 0] > 2 * up[..., 1].astype(int); head = (up[..., 3] > 0) & ~coat & (np.arange(150)[:, None] < 21)     # 21: his chin
    out = np.where(head[..., None], 0, up); lower = np.roll(head, by, 0); out[lower] = np.roll(up, by, 0)[lower]; return out

# ---- his right hand on the mouse
# She doesn't move while he holds it, so this arm is a picture that stands upright in front of the mouse, in the pixels of the
# one behind the counter: it is drawn on his plate, and the panel shows a part of that.
BEFORE = 1.02                       # metres from her eye to the panel, just this side of the mouse, which is at [1.741, 11.153]
SHOWN = (6, 44), (46, 90)           # the part of his picture on it: columns and rows
WAY = [(30, 75.5), (24.5, 80), (21.6, 84.5)]     # the pixel where the tips of his fingers are: twice on the way there, and on the mouse
HANGS = [(262, 72.5), (288, 72.5), (330, 70.5), (372, 67.5), (402, 69), (430, 74.5), (455, 81)]   # the middle of the arm that hangs down in 02, from above the elbow: down, across
SHADED = 0.78, 0.88                 # how light the sleeve is at the elbow and at its end
CUFF, LARGER = 0.6, 1.42            # how far along it the sleeve ends, and how much larger the hand is, because it is nearer to her

def to_the_mouse(col, row, elbow=(66.8, 288)):
    """The arm that hangs down in 02, from its elbow to a hand held out over the counter."""
    (ex, ey), (tx, ty) = elbow, (X0 - PAD + col * CELL, Y0 - PAD + row * CELL)
    long = math.hypot(tx - ex, ty - ey); ux, uy = (tx - ex) / long, (ty - ey) / long
    Y, X = np.mgrid[:SHAPE[0], :SHAPE[1]].astype(np.float32); X -= PAD; Y -= PAD
    along, aside = ((X - ex) * ux + (Y - ey) * uy) / long, (X - ex) * uy - (Y - ey) * ux       # 0 at the elbow to 1 at the tips, and beside that line
    y = np.interp(along, [-0.18, 0, CUFF, 1, 1.2], [262, 288, 402, 455, 480])
    x = np.interp(y, *zip(*HANGS)) + aside / np.interp(along, [0, CUFF, 1], [1, 1 + (LARGER - 1) * 0.55, LARGER])
    f = lambda a: cv2.remap(a, (x + PAD).astype(np.float32), (y + PAD).astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
    # nothing of his coat that shows between his thumb and his fingers, and no button on the edge of his sleeve
    rgb = P['me']; red = rgb[..., 0] > 1.8 * rgb[..., 1]; down = np.arange(SHAPE[0])[:, None] - PAD
    solid = np.where(np.where(down > 408, red, ~red & (down < 396)), 0, cutout('me', ARM_FREE)); there = f(solid)
    arm = np.where(there[..., None] > 0.001, f(rgb * solid[..., None]) / np.maximum(there, 0.001)[..., None], 0)
    sleeve = arm[..., 0] > 1.8 * arm[..., 1]        # as dark at the elbow as the upper arm that it hangs from, and lighter towards her
    arm = np.where(sleeve[..., None], arm * np.interp(along, [0, CUFF], SHADED)[..., None], arm)
    return arm.astype(np.float32), (there * np.clip((along + 0.14) / 0.05, 0, 1)).astype(np.float32)

def on_the_panel(piece):
    small, covered = crisp(rgb2lab(np.clip(piece[0], 0, 1)).astype(np.float32), (piece[1] > 0.5).astype(np.float32), BOX, SIZE, CELL)
    full = covered >= 0.5; some = np.array([i for i in range(len(LAB)) if i not in SKINNY]); chosen = some[settle(small, full, LAB[some])]
    out = np.zeros((150, 78, 4), np.uint8); out[full] = np.concatenate([PALETTE[chosen[full]], np.full((full.sum(), 1), 255)], 1)
    (left, right), (top, low) = SHOWN; return out[top:low, left:right]

def mouse_panel():
    """What stage.json needs for it: a part of the picture behind the counter, moved nearer to her eye."""
    D = (HE[0] - EYE[0]) * ahead[0] + (HE[1] - EYE[2]) * ahead[1]; k = BEFORE / D; (left_, right_), (top, low) = SHOWN
    side = ((left_ + right_) / 2 - 39) * PX * k + ((HE[0] - EYE[0]) * right[0] + (HE[1] - EYE[2]) * right[1]) * k
    at = EYE[0] + ahead[0] * BEFORE + right[0] * side, EYE[1] + ((150 - low) * PX - EYE[1]) * k, EYE[2] + ahead[1] * BEFORE + right[1] * side
    return [round(v, 4) for v in at], [round((right_ - left_) * PX * k, 4), round((low - top) * PX * k, 4)]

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

def from_the_side(shoulder=-16, elbow=-68, head=16):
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
    save('list-to-looks', head_down(shut(looks)))
    # one arm more on the same body, for the shot
    A = arms13(); body = at_work(False)
    def him(arm, under=False):
        one = drawn(over(A[arm], body) if under else over(shade(A[arm], body), A[arm]), A[arm]); one[:HEAD] = looks[:HEAD]; return one
    save('acts', looks, him('lower', True), him('behind', True), *(him(arm) for arm in ('hip', 'rise', 'aim', 'up', 'kick')))
    hand = lambda p: over(eased(his(SLEEVE), DOWN, part=0.15), eased(tapping(0), DOWN))
    save('hands-at-work', laid(over(mirrored(hand(0)), hand(0))), laid(hand(0)))
    save('hand-on-mouse', *(on_the_panel(to_the_mouse(*tips)) for tips in WAY))
    save('side', side_pixels(from_the_side()))
    print('hand on the mouse: "at", "size":', *mouse_panel(), '"facing":', round(math.degrees(to_her), 1))
