"""The concierge's pictures for Lot 13, made from C19, Cashus's picture of him at the door: one man, one coat, in every picture.
python3 c19.py <out>. Needs ART=<the original's art folder> for concierge.png, his picture in the game's pixels."""
import sys, os
os.environ.setdefault('ART', '/home/user/trivia-game/scenarios/gala/art')
from frames import *

FOUR, FIVE, SIX = (626, -4), (817, -4), (1041, 2)   # how far those figures of C19 stand from the first one

def unlit(rgb):
    """The rim of a figure takes the colour just inside it, so that none of the light backdrop stays on it."""
    back = (rgb.mean(2) > 0.80) & (rgb.max(2) - rgb.min(2) < 0.045); lab, n = ndi.label(back); size = np.bincount(lab.ravel()); big = np.flatnonzero(size > 4000)
    outside = np.isin(lab, big[big > 0]); near = outside | ndi.binary_dilation(outside, iterations=4)
    y, x = ndi.distance_transform_edt(near, return_distances=False, return_indices=True); return np.where((near & ~outside)[..., None], rgb[y, x], rgb), outside
P['c19'], OUTSIDE = unlit(P['c19'])
def c19(points): return P['c19'], np.where(ndi.binary_dilation(OUTSIDE), 0, poly(points))

def feather(points, soft): return np.clip(ndi.gaussian_filter(poly(points), soft), 0, 1)
def lay(piece, mask, on):
    m = mask[..., None]; return (on[0] * (1 - m) + piece[0] * m).astype(np.float32), (on[1] * (1 - mask) + piece[1] * mask).astype(np.float32)

# ---- himself, with his own arm holding the list. Everything else is the picture he always had.
LIST = [(228,168),(262,168),(262,480),(196,480),(196,352),(140,352),(140,300),(200,296),(206,260),(212,220),(222,180)]
def standing():
    own = P['c19'].copy(); gap = (own.min(2) > 0.62) & (poly([(196,215),(222,215),(222,300),(196,300)]) > 0.5)   # a speck of the backdrop between arm and coat
    near = ndi.distance_transform_edt(ndi.binary_dilation(gap, iterations=3), return_distances=False, return_indices=True); own = own[tuple(near)]
    return lay((own, c19(FIGURE)[1]), feather(LIST, 1.2), (P['me'], cutout('me', FIGURE)))
STANDING = standing()

def bare():
    """Him without the arm that hangs down."""
    keep = P['me']; P['me'] = STANDING[0]
    rgb, solid, gone = without_arms(True, False); P['me'] = keep
    return rgb, np.where((gone > 0.02), solid, STANDING[1]).astype(np.float32)

# ---- his other arm, traced on C19: raised, and held out at us with a closed hand
RAISED = [(680,158),(655,200),(655,262),(675,278),(703,266),(706,263),(713,256),(719,248),(724,239),(727,229),(733,227.5),(737,222.5),(742,219.5),(744,214.5),(747.5,212),(746.5,207.5),(750,204),(749,199.5),(742,197),(735,196),(731.5,194),(733.5,187),(731,183),(728,182.5),(734,190),(740,190),(738,163),(730,150)]
AIMED = [(880,158),(850,200),(848,250),(866,275),(893,264),(905,261),(912,254),(915,243.5),(922,243),(928,238.5),(933,232.5),(932.5,226),(936,220),(935,213.5),(930,210),(921,207.5),(927,200),(931,186),(935,186),(933,162),(922,150)]
FIST = [(891,237),(893,246),(900,248),(908,247),(911,243.5),(922,243),(928,238.5),(933,232.5),(932.5,226),(936,220),(935,213.5),(930,210),(920,207.5),(914,204),(908,204),(903,208),(897,217),(892,227)]
def taken(points, by, dx=0, dy=0, **more): return warp(c19(points), move(dx - by[0], dy - by[1], about=more.pop('about', (0, 0)), **more))

def arms13():
    old = arms(); out = {'lower': old['lower'], 'behind': old['behind']}
    out['reach'] = old['reach']
    out['aim'] = taken(AIMED, FIVE); out['up'] = taken(RAISED, FOUR)
    # the kick throws the hand and the forearm up; the shoulder stays where it is
    hand = [(706,262),(700,256),(700,236),(701,222),(703,214),(711,201),(714,196),(720,188),(726.5,183),(731,183),(733.5,187),(731.5,194),(735,196),(742,197),(749,199.5),(750,204),(746.5,207.5),(747.5,212),(744,214.5),(742,219.5),(737,222.5),(733,227.5),(727,229),(724,239),(719,248),(713,256)]
    out['kick'] = over(out['up'], taken(hand, FOUR, 0, -16))
    lower = [(880,216),(860,216),(848,250),(866,275),(893,264),(905,261),(912,254),(915,243.5),(922,243),(928,238.5),(933,232.5),(932.5,226),(936,220),(935,213.5),(930,210),(920,207.5),(914,204),(908,204),(903,209),(897,216)]
    cut = lambda y: (STANDING[0], cutout('me', ARM_FREE) * np.clip((y + PAD - np.arange(SHAPE[0])[:, None]) / 4, 0, 1).astype(np.float32))
    out['hip'] = over(cut(300), taken(lower, FIVE, -2, 61))
    out['rise'] = over(cut(262), taken(lower, FIVE, -1, 29))
    # a palm that says stop: the same sleeve, and the valet's open hand in his white glove
    sleeve = [(905,150),(880,158),(850,200),(848,250),(866,275),(893,264),(905,261),(912,254),(912,246),(893,240),(891,228),(897,216),(903,208),(915,205),(927,200),(931,186),(935,186),(933,162),(922,150)]
    hand = dressed('valet', [(0, 0)] * 3, O_HAND, True)
    out['palm'] = over(taken(sleeve, FIVE), warp(hand, move(-620, 12, sx=0.86, about=(704, 237))))
    return out

# ---- his mouth, open, from the second figure of C19: a patch of the same face round it
MOUTH = [(137,129),(162,129),(163,136),(159,143.5),(150,146),(140,143.5),(136,136)]
def talking(open_=1.0):
    """open_: how far, 1 as in the picture. The teeth go as dark as the rest of the mouth: at this size they only make it grey."""
    c = P['c19'].copy(); lab = rgb2lab(c); inside = (poly([(348,128),(371,128),(372,133),(366,141),(353,141),(347,133)]) > 0.5) & ((lab[..., 0] < 38) | ((lab[..., 1] < 9) & (lab[..., 0] < 88)))
    inside = ndi.gaussian_filter(ndi.binary_closing(inside, iterations=3).astype(float), 0.7) > 0.5; c[inside] = (0.27, 0.10, 0.09)
    piece = warp((c, np.ones(SHAPE, np.float32)), move(-210, -1 + LOWER, sy=open_, sx=1, about=(360, 133)))
    return lay((piece[0], STANDING[1]), feather(MOUTH, 1.0), STANDING)
LOWER = 3

def down():
    """His eyes and head lowered, as he reads."""
    head = feather([(108,50),(192,50),(192,150),(182,158),(150,172),(118,158),(108,150)], 1.0)
    piece = warp(c19([(500,40),(630,40),(630,735),(500,735)]), move(-415, -1))
    return lay(piece, head, STANDING)

SKINNY = [i for i, (l, a, b) in enumerate(LAB) if l > 36 and b > 14 and l < 90 and a < 22]
def drawn(figure, arm=None):
    """In the game's pixels, with only what differs from him standing made anew. A sleeve or a glove gets no colour of his skin."""
    out = pixels(figure, STANDING, STAND)
    if arm is None: return out
    rgb = figure[0]; one = pixels(figure, STANDING, STAND, allowed=[i for i in range(len(LAB)) if i not in SKINNY])
    his = shrink(arm[1], BOX, SIZE) > 0.05; out[his] = one[his]; return out
STAND = pixels(STANDING)

ACTS = 'stand palm lower behind hip rise aim up kick'.split()

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    A = arms13(); body = bare(); stand = STAND
    save = lambda name, im: (im if isinstance(im, Image.Image) else Image.fromarray(im)).save(f'{out}/{name}.png')
    def him(arm, under=False):
        b = over(A[arm], body) if under else over(shade(A[arm], body), A[arm])
        return drawn(b, A[arm])
    names = 'reach lower behind hip rise aim up kick palm'.split()
    made = dict(stand=stand, down=pixels(down(), STANDING, stand), **{n: him(n, n in ('reach', 'lower', 'behind')) for n in names})
    made['half'], made['open'] = (pixels(talking(k), STANDING, stand) for k in (0.65, 1.6))
    for n, a in made.items(): save(n, a)
    # ---- what the game loads
    blink = np.asarray(Image.open(f'{ART}/concierge-blink.png').convert('RGBA'))
    eyes = (blink != base).any(2); eyes[:, :] &= np.arange(SIZE[1])[:, None] < 20
    def shut(one): two = one.copy(); two[eyes] = blink[eyes]; return two
    def mouth(k, one): two = one.copy(); d = (made[k] != stand).any(2); two[d] = made[k][d]; return two
    talk = lambda one: strip([one, mouth('half', one), mouth('open', one), shut(one)])
    game = f'{out}/game'; os.makedirs(game, exist_ok=True); keep = lambda n, im: (im if isinstance(im, Image.Image) else Image.fromarray(im)).save(f'{game}/concierge-{n}.png')
    keep('list', stand); keep('list-blink', shut(stand)); keep('list-talk', talk(stand))
    keep('list-palm', made['palm']); keep('list-palm-talk', talk(made['palm'])); keep('list-to-palm', strip([made['hip'], made['rise']]))
    keep('list-reach', made['reach']); keep('list-to-reach', made['lower']); keep('list-read', made['down'])
    keep('acts', strip([made[n] for n in ACTS]))
    glove = stand.copy(); light = (stand[..., 3] > 0) & (stand[..., :3].max(2).astype(int) - stand[..., :3].min(2) < 24) & (stand[..., 0] > 60)
    box = np.zeros(light.shape, bool); box[54:68, 36:53] = True; glove[~(light & box)] = 0
    ys, xs = np.nonzero(glove[..., 3]); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); keep('grip', Image.fromarray(glove).crop(b))
    print('grip', b, 'size', [round((b[2] - b[0]) / 83.333, 3), round((b[3] - b[1]) / 83.333, 3)], 'at', [round(((b[0] + b[2]) / 2 - 39) / 83.333, 3), round((150 - b[3]) / 83.333, 3)])
    for n in ('half', 'open', 'palm', 'aim', 'kick', 'behind', 'down'): print(n, 'changes', int((made[n] != stand).any(2).sum()), 'of', int((stand[..., 3] > 0).sum()), 'below the coat', int((made[n] != stand)[100:].any(2).sum()))
