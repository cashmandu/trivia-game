# Public domain paintings (the Met, CC0) -> the game's pixels, 83 to a metre.
import sys, json
sys.path.insert(0,'/home/user/trivia-game/workshop/tools')
import numpy as np
from PIL import Image
from skimage.color import rgb2lab, lab2rgb
from sklearn.cluster import KMeans
import pixels
P = {  # name: (met id, width in metres as hung, trim of each side)
 'van-gogh-wheat-field': (436535, 1.75, .018), 'van-gogh-irises': (436528, 1.45, .008), 'van-gogh-sunflowers': (436524, 1.45, .012),
 'van-gogh-cypresses': (437980, 1.15, .02), 'van-gogh-berceuse': (437984, 1.15, .012), 'van-gogh-arlesienne': (436529, 1.15, .02),
 'van-gogh-roses': (436534, 1.15, .006), 'van-gogh-first-steps': (436526, 1.45, .022), 'van-gogh-self-portrait': (436532, 1.0, .05), 'van-gogh-shoes': (436533, 1.2, .018),
 'monet-bridge': (437127, 1.3, .012), 'monet-rouen': (437124, 1.1, .02), 'monet-water-lilies': (438008, 2.6, .03), 'monet-garden': (437133, 1.55, .014),
 'monet-haystacks': (437122, 1.45, .035), 'monet-parliament': (437128, 1.35, .014), 'monet-grenouillere': (437135, 1.55, .025), 'monet-sunflowers': (437112, 1.05, .012),
 'klimt-mada': (436819, 1.1, .015), 'klimt-serena': (436820, .85, .055),
}
out = {}
for n, (i, w, t) in P.items():
    im = Image.open(f'/tmp/work/met/m-{i}.jpg').convert('RGB'); W, H = im.size; d = t * min(W, H)
    im = im.crop((int(d), int(d), int(W - d), int(H - d))); W, H = im.size
    pw = round(w * 83); ph = round(pw * H / W)
    a = np.asarray(im.resize((pw, ph), Image.BOX)).astype(float)
    # a little crisper and brighter, as shrinking greys a picture
    b = np.asarray(im.resize((pw, ph), Image.LANCZOS)).astype(float)
    a = np.clip((b * 1.5 - a * .5 - 128) * 1.1 + 134, 0, 255) / 255
    lab = rgb2lab(a); k = KMeans(28, n_init=2, random_state=1).fit(lab.reshape(-1, 3))
    lab = k.cluster_centers_[k.labels_].reshape(lab.shape)
    rgb = (np.clip(lab2rgb(lab), 0, 1) * 255).round().astype(np.uint8)
    pixels.save(np.dstack([rgb, np.full((ph, pw), 255, np.uint8)]), f'/tmp/work/b/art/{n}.png')
    out[n] = [round(pw / 83, 3), round(ph / 83, 3)]
json.dump(out, open('/tmp/work/b/paintings.json', 'w'), indent=1); print(out)
S = [Image.open(f'/tmp/work/b/art/{n}.png').convert('RGB') for n in P]
o = Image.new('RGB', (1000, 520), (200, 200, 200)); x = y = 5; h = 0
for s in S:
    if x + s.width > 995: x = 5; y += h + 5; h = 0
    o.paste(s, (x, y)); x += s.width + 5; h = max(h, s.height)
o.crop((0, 0, 1000, y + h + 5)).resize((2000, (y + h + 5) * 2), 0).save('/tmp/work/b/paint.png')
