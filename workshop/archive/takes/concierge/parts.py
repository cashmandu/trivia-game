"""The concierge's arms, taken from Cashus's own pictures: his own, and sleeves and gloved hands of the valet, guard,
captain and dealer in the same painted style, put in his crimson and his white gloves. All shapes are traced on the plates,
in plate pixels. Everything here works at the size of the plates; frames.py shrinks it to the game's pixels."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import cv2

SRC = os.environ.get('PLATES', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plates'))
P = {k: plate(f'{SRC}/{f}.png') for k, f in dict(me='02-Concierge', valet='C10-Valet', guard='C14-Museum-guard', captain='06-Captain', dealer='C3-Dealer', c19='C19').items()}
SHAPE = P['me'].shape[:2]
SS = 4

def poly(points, shape=SHAPE):
    m = Image.new('L', (shape[1] * SS, shape[0] * SS), 0)
    ImageDraw.Draw(m).polygon([((x + PAD) * SS, (y + PAD) * SS) for x, y in points], fill=255)
    return np.asarray(m.resize((shape[1], shape[0]), Image.BOX)).astype(np.float32) / 255

# ---- himself, standing (figure 1 of his plate)
ARM_FREE = [(76,180),(81,200),(85,222),(89,240),(91,265),(92,288),(89,300),(87,315),(87.5,330),(85.5,347),(84,365),(84.5,380),(86.5,397),(89,407),(92.5,435),(88,441),(87.5,453),(70,447),(57,425),(57,406),(50,405),(49,370),(53,300),(58,245),(68,183)]
ARM_LIST = [(225,180),(219,202),(215,222),(210,250),(207,280),(208,291),(212,300),(213,320),(214.5,340),(215,360),(215,397),(210,412),(206.5,435),(210,451),(216,453),(237,439),(243,417),(242,406),(248,406),(249,365),(247,300),(242,250),(234,195),(231,183)]
SIDE_FREE = [(91,262),(93,295),(92,315),(89,330),(86,352),(84.5,380),(82,410),(80,440),(78.5,466),(112,466),(112,262)]
SIDE_LIST = [(208,262),(208,290),(210,315),(213,340),(214.5,365),(217,400),(219.5,440),(221,466),(190,466),(190,262)]

def without_arms(free, lst):
    """His picture and how solid it is, with one arm or both taken away. What was behind them is his coat's own side, carried on."""
    rgb = P['me'].copy(); solid = cutout('me', FIGURE)
    gone = np.zeros(SHAPE, np.float32)
    for take, arm, side, inner, step in ((free, ARM_FREE, SIDE_FREE, 97, 1), (lst, ARM_LIST, SIDE_LIST, 203, -1)):
        if not take: continue
        arm = poly(arm); a = np.where(np.arange(SHAPE[0])[:, None] > 285 + PAD, ndi.grey_dilation(arm, 11), ndi.grey_dilation(arm, 3)); coat = poly(side)
        gone = np.maximum(gone, a)
        solid = np.where(a > 0.02, 0, solid)
        # carry the coat on to its edge, from the column just beside it, and end it in the same dark line
        hole = (a > 0.02) & (coat > 0.5)
        ys, xs = np.nonzero(hole)
        near = np.where(step > 0, inner + PAD + (xs % 4), inner + PAD - (xs % 4))
        colour = rgb[ys, near]
        edge = ndi.distance_transform_edt(np.pad(coat > 0.5, 1))[1:-1, 1:-1][ys, xs]
        rgb[ys, xs] = colour * np.clip(0.62 + 0.38 * np.clip((edge - 1) / 5, 0, 1), 0, 1)[:, None]
        solid = np.where(hole, 1, solid)
    return rgb, solid, gone

FIGURE = [(40,40),(258,40),(258,735),(40,735)]

def cutout(who, points, tol=0.075):
    """How solid each pixel in a traced shape is: 0 where the plate's backdrop shows, reached from outside."""
    rgb = P[who]; m = poly(points)
    light = rgb.mean(2); sat = rgb.max(2) - rgb.min(2)
    back = (light > 0.80) & (sat < 0.045)
    lab, n = ndi.label(back)
    size = np.bincount(lab.ravel())
    big = np.flatnonzero(size > 4000); outside = np.isin(lab, big[big > 0])
    return np.where(ndi.binary_dilation(outside, iterations=1), 0, m)

# ---- colours
def lum(rgb): return rgb2lab(rgb)[..., 0]

OWN_SLEEVE = poly([(70,190),(82,215),(86,262),(80,360),(56,360),(60,260)]) > 0.9
OWN_GLOVE = poly([(62,408),(84,404),(88,432),(84,446),(64,430)]) > 0.9
def tones(mask):
    lab = rgb2lab(P['me'][mask][None])[0]; order = lab[lab[:, 0].argsort()]
    grid = np.linspace(order[0, 0], order[-1, 0], 40)
    ab = np.stack([np.interp(grid, order[:, 0], ndi.uniform_filter1d(order[:, i], max(5, len(order) // 25))) for i in (1, 2)], -1)
    return lab[:, 0], grid, ab
CLOTH, GLOVE = tones(OWN_SLEEVE), tones(OWN_GLOVE)

def dye(who, mask, to, marks=(4, 50, 96), seam=None, spread=1.2, like=None, lift=-2.5):
    """The lights and darks of a traced piece of cloth or hand, in the concierge's own colours."""
    rgb = P[who]; L = lum(rgb).astype(np.float32); inside = (mask > 0.9)
    if like is not None: inside &= like
    if seam is not None: inside &= ~seam
    own, grid, ab = to
    a, b = np.percentile(L[inside], marks), np.percentile(own, marks)
    b = b[1] + (b - b[1]) * spread + lift
    new = np.interp(L, a, b)
    new = np.where(L < a[0], b[0] - (a[0] - L) * 0.6, new); new = np.where(L > a[-1], b[-1] + (L - a[-1]) * 0.3, new)
    if seam is not None: new = np.where(seam, b[1] * 0.74, new)
    new = np.clip(new, 3, 97)
    out = np.stack([new, np.interp(new, grid, ab[:, 0]), np.interp(new, grid, ab[:, 1])], -1)
    return lab2rgb(out).astype(np.float32)

def gold(who):
    lab = rgb2lab(P[who]); return ndi.binary_dilation((lab[..., 2] > 26) & (lab[..., 1] < 22) & (lab[..., 0] > 35), iterations=1)

# ---- moving pieces about
def warp(piece, matrix):
    rgb, solid = piece
    f = lambda a: cv2.warpAffine(a, matrix[:2].astype(np.float64), (SHAPE[1], SHAPE[0]), flags=cv2.INTER_LINEAR, borderValue=0)
    s = f(solid); return np.where(s[..., None] > 0.001, f(rgb * solid[..., None]) / np.maximum(s, 0.001)[..., None], 0).astype(np.float32), s

def move(dx=0, dy=0, turn=0, about=(0, 0), sx=1, sy=None, flip=False):
    """Plate points to plate points: stretch and turn (degrees, clockwise) about a point, then shift."""
    sy = sx if sy is None else sy
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn)); ax, ay = about[0] + PAD, about[1] + PAD
    T = lambda x, y: np.array([[1, 0, x], [0, 1, y], [0, 0, 1.]])
    m = T(ax + dx, ay + dy) @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]]) @ np.diag([-sx if flip else sx, sy, 1.]) @ T(-ax, -ay)
    return m

def bend(piece, at, degrees, start, end):
    """Turn what lies past a joint, easing in between two points along the limb, so cloth folds and never tears."""
    rgb, solid = piece; ax, ay = at[0] + PAD, at[1] + PAD
    s, e = np.array(start, float) + PAD, np.array(end, float) + PAD; d = e - s; length = (d ** 2).sum()
    Y, X = np.mgrid[:SHAPE[0], :SHAPE[1]].astype(np.float32); px, py = X.copy(), Y.copy()
    for _ in range(12):
        w = np.clip(((px - s[0]) * d[0] + (py - s[1]) * d[1]) / length, 0, 1); w = w * w * (3 - 2 * w)
        t = -np.radians(degrees) * w; c, n = np.cos(t), np.sin(t)
        px, py = (ax + (X - ax) * c - (Y - ay) * n).astype(np.float32), (ay + (X - ax) * n + (Y - ay) * c).astype(np.float32)
    f = lambda a: cv2.remap(a, px, py, cv2.INTER_LINEAR, borderValue=0)
    k = f(solid); return np.where(k[..., None] > 0.001, f(rgb * solid[..., None]) / np.maximum(k, 0.001)[..., None], 0).astype(np.float32), k

def over(*pieces):
    """Lay pieces on each other, the first at the bottom."""
    rgb, solid = pieces[0]; rgb = rgb.copy()
    for r, s in pieces[1:]:
        out = s + solid * (1 - s)
        rgb = np.where(out[..., None] > 0.001, (r * s[..., None] + rgb * (solid * (1 - s))[..., None]) / np.maximum(out, 0.001)[..., None], rgb); solid = out
    return rgb, solid


def skin(who):
    """Bare hands and white shirt cuffs, which all become his gloves."""
    lab = rgb2lab(P[who]); L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    return (L > 34) & (((a > 6) & (b > 4)) | ((np.hypot(a, b) < 14) & (L > 58)))

# ---- the pieces, each as (picture, how solid)
# the valet's left arm: bent, with a fist in front of his stomach
V_SLEEVE = [(640,209),(632,220),(627,232),(624.5,244),(625,256),(628,272),(630,281),(634,289),(624,287),(619,287),(620,300),(620,315),(612,314),(606,308),(609,316),(616,323),(634,327),(640,329),(660,331),(669,329),(677,319),(679,302),(672,280),(664,260),(658,240),(652,222),(646,209)]
V_FIST = [(616,286),(609,281),(600,269),(588,268),(578,269.5),(573.5,275),(573,281),(578,285),(580,292),(584,299),(588,301),(598,301.5),(606,308),(612,314),(620,317),(620.5,300),(619,287)]
# the valet's right arm, swung back
V_BACK = [(508,206),(507,220),(509,240),(514,256),(519,266),(513,274),(512,284),(509,292),(507,300),(503,312),(499,326),(498,342),(497,347),(484,350),(472,350),(471,330),(472,300),(474,288),(476,274),(480,266),(486,256),(492,242),(496,228),(500,214),(503,207)]
# the guard's left arm, bent, with his hand by the hip
H_ARM = [(838,202),(842,208),(845,223),(850,238),(855,254),(860,274),(864,294),(869,308),(867.5,318),(863,330),(853,343),(840,359),(836,367),(828,374),(823,378),(818,378),(813,373),(820,365),(822,359),(818,350),(812,345),(808,343),(801,343),(810,333),(820,323),(829,315),(827,308),(826,298),(824,290),(822,276),(821.5,256),(823,240),(826,224),(832,208)]
H_HAND = [(802,343),(789,347),(773,356),(772,359),(776,362),(783,361),(773,370),(773,374),(775,378),(780,381),(784,384),(794,385),(802,383),(812,374),(820,368),(822.5,364),(822,358),(817,350),(808,343)]
# the valet's right arm, held out towards us with the palm up
O_SLEEVE = [(692,207),(684,216),(679,226),(677,238),(678.5,248),(684,256.5),(692,260),(704,261),(712,259),(717,257.5),(723,256),(731,249),(738,236),(741,220),(739,208),(735,199.5),(728,205),(720,211),(716,206),(700,204)]
O_HAND = [(692,207),(690,195),(688,181),(682,166),(680,160),(682,157),(685,157),(689,166),(694.5,178),(697,176),(696,165),(694,148),(695,143.5),(698,142),(701,145),(703,163),(705,173),(706,170),(705.5,145),(707,139),(709,137.5),(712,139),(713,145),(713.5,172),(715.5,172.5),(719,160),(720.5,146),(723,142.5),(726,142.5),(728,146),(726.5,165),(725,180),(726,188),(728,191),(731,190),(738,180),(742,178),(747,178),(749.5,180.5),(748,184),(742,192),(735,200),(727,207),(720,211),(719.5,218),(718,225),(712,233.5),(703,237.5),(695,236),(691,229),(690,220)]
O_CUFF = [(691.5,212),(690,220),(691,229),(695,236),(703,237.5),(712,233.5),(718,225),(720,214),(712,208),(698,207)]
# the dealer's right hand, closed round something upright
D_HAND = [(923,248),(925,254),(933,258),(942,256),(946,250),(946,242),(949,230),(949,218),(948,211),(944,204),(940,202),(933,202.5),(927.5,205),(926,210),(920.5,217),(918.5,225),(916.5,230),(917.5,237),(921.5,243)]
# his own: welcoming, and hanging a little away from him
R_ARM = [(1140,186),(1145,186),(1145,210),(1148,240),(1151,262),(1153,280),(1154.5,300),(1153,310),(1142,321),(1120,342),(1100,358),(1094,356),(1089,353),(1078,361),(1064,365.5),(1054,368),(1046,367),(1043,361),(1039,360),(1039,356),(1066,333),(1050,330),(1045,324),(1049,319),(1066,319),(1080,320),(1100,308.5),(1109,299.5),(1117,290.5),(1123,282),(1123,276),(1127,260),(1132,242),(1133,222),(1138,200)]
T_ARM = [(320,180.5),(324,182),(331,220),(337.5,245),(340.5,280),(340,287),(338,310),(334,325),(329,350),(322.5,372),(319,396),(315,400),(313,420),(321,427),(320,433),(316.5,434),(317,440),(308,439),(308,445),(302,445),(297,437),(295,443.5),(290,444),(284,420),(284.5,411),(278.5,411.5),(276.5,406),(285,400),(289.5,391),(287,388),(289,360),(293,332),(298.5,295),(304,277),(309,232),(315,200)]

def dressed(who, points, hand=None, only_hand=False):
    solid = cutout(who, points) if not only_hand else np.zeros(SHAPE, np.float32)
    seam = gold(who); bare = skin(who) & ~seam
    rgb = dye(who, solid, CLOTH, seam=seam, lift=-2.5 if who != 'captain' else 0, like=~ndi.binary_dilation(bare, iterations=2)) if not only_hand else np.zeros(SHAPE + (3,), np.float32)
    if hand is None: return rgb, solid
    h = poly(hand); glove = dye(who, h, GLOVE, marks=(8, 60, 97), like=bare, spread=1.1, lift=0)
    return over((rgb, solid), (glove, h))

def darker(piece, start, end, to):
    """The light comes from the left of the picture, so what is turned away from it gets darker."""
    s, e = np.array(start, float) + PAD, np.array(end, float) + PAD; d = e - s
    Y, X = np.mgrid[:SHAPE[0], :SHAPE[1]]
    w = np.clip(((X - s[0]) * d[0] + (Y - s[1]) * d[1]) / (d ** 2).sum(), 0, 1)
    return (piece[0] * (0.93 + (to - 0.93) * w)[..., None]).astype(np.float32), piece[1]

def arms():
    """Every arm he needs, in its place on him."""
    out = {}
    sleeve, fist = dressed('valet', V_SLEEVE), dressed('valet', [(0, 0)] * 3, V_FIST, True)
    M = move(-417, -27)
    low = lambda p, by, a=(245, 290): bend(p, a, by, (240, 270), (215, 285))
    out['list sleeve'], out['list fist'] = low(warp(sleeve, M), -20), low(warp(fist, M), -20)
    for name in ('list sleeve', 'list fist'): out[name] = darker(out[name], (222, 210), (262, 240), 0.80 if 'sleeve' in name else 0.94)
    out['reach'] = warp((P['me'], cutout('me', R_ARM)), move(-1057, -5))
    out['lower'] = warp((P['me'], cutout('me', T_ARM)), move(-245, 0))
    back = warp(dressed('valet', V_BACK), move(-424, -26))
    out['behind'] = bend(back, (54, 262), -38, (54, 250), (50, 285))
    # seen from the side: the far forearm, held out in front of him
    far = move(230 - 593, 2, about=(593, 285), flip=True)
    out['far'] = tuple(a * k for a, k in zip(over(warp(sleeve, far), warp(fist, far)), (0.9, 1)))
    flip = move(76 - 640, -28, about=(640, 209), flip=True)
    raised = lambda p, by: bend(warp(p, flip), (52, 285), by, (56, 268), (76, 285))
    shoulder = lambda low: warp((P['me'], cutout('me', ARM_FREE) * np.clip((low + PAD - np.arange(SHAPE[0])[:, None]) / 3, 0, 1)), move(1.5, 0))
    # the forearm swings towards us, so it looks shorter and the fist comes nearer to his side
    nearer = lambda p: warp(bend(warp(p, flip), (52, 285), 10, (56, 268), (76, 285)), move(-3, 0, sx=0.72, sy=1.0, about=(50, 285)))
    out['mid'] = over(shoulder(232), darker(nearer(sleeve), (30, 200), (90, 200), 0.93), nearer(fist))
    out['hip'] = warp(dressed('guard', H_ARM, H_HAND), move(76 - 838, -21, about=(838, 202), flip=True))
    out['palm'] = over(shoulder(212), warp(dressed('valet', O_SLEEVE, O_HAND), move(-652, 0)))
    for name, up in dict(aim=0, kick=44, back=24, settled=9).items(): out[name] = aimed(shoulder(226), up)
    return out

def aimed(shoulder, up=0):
    """His arm held out at us with a hand closed round a pistol. up is how far a kick has thrown the hand up, in plate pixels."""
    sleeve = dressed('valet', O_SLEEVE, O_CUFF)
    hand = dressed('dealer', [(0, 0)] * 3, D_HAND, True)
    return over(shoulder, warp(sleeve, move(-642, 14 - up * 0.6, sy=1 + up * 0.005, about=(704, 260))), warp(hand, move(-868, -14 - up, about=(934, 252))))
