"""Turns cut-out views into the game's pixel art. Same recipe as the concierge, for any subject."""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.color import lab2rgb, rgb2lab
from sklearn.cluster import KMeans
from views import V

UNIT = 1.5
PLUS = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]])
AROUND = np.array([[0.7, 1, 0.7], [1, 0, 1], [0.7, 1, 0.7]])


def load(num, name, fill='auto', sheet=True, erase=None, open_at=None, gaps=True, thicken=None):
    """rgb and alpha in plate pixels, plus where the array starts on the plate."""
    l, t, r, b, left, top, side = np.load(f'crop/{num}-{name}.npy')
    cut = np.asarray(Image.open(f'cut/{num}-{name}.png').convert('RGBA')).astype(np.float32) / 255
    rgb = np.asarray(Image.open(f'crop/{num}-{name}.png').convert('RGB')).astype(np.float32) / 255
    alpha = cut[..., 3]
    ox, oy = l - left, t - top
    if sheet:
        whole = np.asarray(Image.open(f'sheet/{num}.png').convert('RGBA'))[..., 3].astype(np.float32) / 255
        parts, n = ndi.label(whole > 0.4, np.ones((3, 3)))
        area = np.bincount(parts.ravel(), minlength=n + 1)
        inside = np.bincount(parts[t:b, l:r].ravel(), minlength=n + 1)
        mine = [i for i in range(1, n + 1) if inside[i] >= 0.6 * area[i]]
        near = ndi.binary_dilation(np.isin(parts, mine), iterations=3)
        other = np.zeros_like(alpha)
        other[top:top + b - t, left:left + r - l] = (whole * near)[t:b, l:r]
        alpha = np.maximum(alpha, other)
    keep = f'crop/{num}-{name}-keep.png'
    if os.path.exists(keep):
        alpha = alpha * (np.asarray(Image.open(keep).convert('L')) > 127)
    if erase:
        for shape in erase:
            if len(shape) == 4 and not isinstance(shape[0], tuple):
                x1, y1, x2, y2 = shape
                shape = [(x1, y1), (x2, y1), (x2, y2), (x1, y2)]
            mask = Image.new('L', (alpha.shape[1] * 2, alpha.shape[0] * 2), 0)
            ImageDraw.Draw(mask).polygon([((x * UNIT - ox) * 2, (y * UNIT - oy) * 2) for x, y in shape], fill=255)
            alpha[np.asarray(mask.resize((alpha.shape[1], alpha.shape[0]), Image.BOX)) > 127] = 0
    for (x, y) in open_at or []:
        px, py = round(x * UNIT - ox), round(y * UNIT - oy)
        near = np.s_[py - 2:py + 3, px - 2:px + 3]
        light = rgb[near].mean(2)
        dy, dx = np.unravel_index(light.argmax(), light.shape)   # the backdrop is the lightest thing near a gap
        py, px = py - 2 + dy, px - 2 + dx
        same = np.abs(rgb - rgb[py, px]).max(2) < 0.07
        spots, _ = ndi.label(same)
        alpha = np.where(ndi.binary_dilation(spots == spots[py, px], iterations=2), 0, alpha)
    alpha = settle_alpha(alpha, fill, rgb, open_at)
    if gaps:
        alpha = open_gaps(alpha, rgb)
    for (x1, y1, x2, y2), wanted, grow in thicken or []:
        # a rim too thin to survive shrinking: widen it by a pixel or two, in its own colour
        box = np.s_[round(y1 * UNIT - oy):round(y2 * UNIT - oy), round(x1 * UNIT - ox):round(x2 * UNIT - ox)]
        lab = rgb2lab(rgb[box]); rim = wanted(lab[..., 0], lab[..., 1], lab[..., 2])
        row, column = ndi.distance_transform_edt(~rim, return_distances=False, return_indices=True)
        wide = ndi.binary_dilation(rim, np.ones((3, 3)), iterations=grow)
        rgb = rgb.copy(); rgb[box] = np.where(wide[..., None], rgb[box][row, column], rgb[box])
        alpha[box] = np.where(wide, 1, alpha[box])
    return rgb, alpha, (ox, oy)


def settle_alpha(alpha, fill, rgb, opened=None):
    """Doubtful patches inside something are part of it, unless they look just like the backdrop."""
    if fill == 'none':
        return alpha
    far = ~ndi.binary_dilation(alpha > 0.05, iterations=6)
    if far.any():
        row, column = ndi.distance_transform_edt(~far, return_distances=False, return_indices=True)
        unlike = np.abs(rgb - rgb[row, column]).mean(2)
    else:
        unlike = np.ones(alpha.shape)
    holes, n = ndi.label(alpha < 0.6)
    border = set(np.unique(np.concatenate([holes[0], holes[-1], holes[:, 0], holes[:, -1]])))
    if n:
        ids = range(1, n + 1)
        mean, size, odd = ndi.mean(alpha, holes, ids), ndi.sum(holes > 0, holes, ids), ndi.median(unlike, holes, ids)
        for i in ids:
            if i in border:
                continue
            if fill == 'all' or (odd[i - 1] > 0.035 and mean[i - 1] > 0.02) or (mean[i - 1] > 0.35 and not opened):
                alpha = np.where(holes == i, 1, alpha)
    return alpha


def backdrop(alpha, rgb):
    far = ~ndi.binary_dilation(alpha > 0.05, iterations=6)
    if not far.any():
        return None
    row, column = ndi.distance_transform_edt(~far, return_distances=False, return_indices=True)
    return rgb[row, column]


def open_gaps(alpha, rgb):
    """A sliver of backdrop between a dark sleeve and a dark coat is a gap, not a white line."""
    behind = backdrop(alpha, rgb)
    if behind is None:
        return alpha
    like = (np.abs(rgb - behind).max(2) < 0.06) & (alpha > 0.3)
    spots, n = ndi.label(like)
    if not n:
        return alpha
    light = rgb.mean(2)
    boxes = ndi.find_objects(spots)
    for i, box in enumerate(boxes, 1):
        grown = tuple(slice(max(0, s.start - 5), s.stop + 5) for s in box)
        spot = spots[grown] == i
        if not 10 <= spot.sum() <= 1500:
            continue
        ring = ndi.binary_dilation(spot, iterations=4) & ~ndi.binary_dilation(spot, iterations=2) & (alpha[grown] > 0.5)
        if ring.sum() < 8 or np.percentile(light[grown][ring], 80) > light[grown][spot].mean() - 0.22:
            continue
        alpha[grown][ndi.binary_dilation(spot, iterations=2)] = 0
    return alpha


def clean_edges(rgb, alpha, reach=3):
    """The rim of a cut-out holds a little of its old background. Give it the colour just inside."""
    inside = ndi.binary_erosion(alpha > 0.97)
    if not inside.any():
        return rgb
    far, (row, column) = ndi.distance_transform_edt(~inside, return_indices=True)
    out = rgb[row, column]
    return np.where((far > reach)[..., None] & (alpha > 0.5)[..., None], rgb, out)


def shrinker(shape, box, size):
    def shrink(a):
        return np.asarray(Image.fromarray(a.astype(np.float32)).resize(size, Image.BOX, box=box))
    return shrink


def shrink_crisply(lab, solid, box, size, cell, crisp=1.0):
    shrink = shrinker(lab.shape, box, size)
    covered = shrink(solid)
    safe = np.maximum(covered, 1e-4)
    mean3 = lambda v: np.stack([shrink(v[..., i] * solid) / safe for i in range(3)], -1)
    small, squares = mean3(lab), mean3(lab**2)
    weight = np.where(covered > 0.02, covered, 0)
    around = lambda a: ndi.uniform_filter(a, 3, mode='constant')
    count = np.maximum(around(weight), 1e-4)
    out = np.empty_like(small)
    window = max(1, round(cell))
    width, height = size
    rows = np.clip((box[1] + (np.arange(height) + 0.5) * cell).astype(int), 0, lab.shape[0] - 1)
    columns = np.clip((box[0] + (np.arange(width) + 0.5) * cell).astype(int), 0, lab.shape[1] - 1)
    pick = np.ix_(rows, columns)
    for i in range(3):
        mean = around(small[..., i] * weight) / count
        now = np.maximum(around(small[..., i] ** 2 * weight) / count - mean**2, 0)
        before = np.maximum(around(squares[..., i] * weight) / count - mean**2, 0)
        gain = np.clip(np.where(now < 1e-3, 0, np.sqrt(before / np.maximum(now, 1e-3))), 0, 3)
        gain = 1 + (gain - 1) * crisp
        out[..., i] = (
            around(mean * weight) / count + around(gain * weight) / count * small[..., i] - around(gain * mean * weight) / count
        )
        low = ndi.minimum_filter(np.where(solid > 0, lab[..., i], 999), window)[pick]
        high = ndi.maximum_filter(np.where(solid > 0, lab[..., i], -999), window)[pick]
        out[..., i] = np.clip(out[..., i], np.where(low > high, -999, low), np.where(low > high, 999, high))
    return out, covered


def tidy_outline(solid, least):
    for _ in range(2):
        sides = ndi.convolve(solid.astype(int), PLUS, mode='constant')
        solid = np.where(solid, sides >= 1, sides >= 4)
    parts, count = ndi.label(solid, np.ones((3, 3)))
    if not count:
        return solid
    size = ndi.sum(solid, parts, range(1, count + 1))
    return np.isin(parts, 1 + np.flatnonzero(size >= least))


def fill_pinholes(solid, small, biggest):
    row, column = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    gaps, count = ndi.label(~solid)
    border = np.unique(np.concatenate([gaps[0], gaps[-1], gaps[:, 0], gaps[:, -1]]))
    for gap in range(1, count + 1):
        spot = gaps == gap
        if gap not in border and spot.sum() <= biggest:
            small[spot] = small[row[spot], column[spot]]
            solid = solid | spot
    return solid


def settle(small, solid, palette, calm, head, skin, clothes):
    cost = np.linalg.norm(small[:, :, None] - palette, axis=3)
    if skin:
        index = np.arange(len(palette))
        cost[head[..., None] & (index >= skin) & (index < clothes)] += 10
    chosen = cost.argmin(2)
    beside = ndi.convolve(solid.astype(np.float32), AROUND, mode='constant')[..., None]
    for _ in range(6):
        same = [ndi.convolve(((chosen == k) & solid).astype(np.float32), AROUND, mode='constant') for k in range(len(palette))]
        better = (cost + calm[..., None] * (beside - np.stack(same, 2))).argmin(2)
        if (better == chosen).all():
            break
        chosen = better
    return chosen


def make(views, cell, colours=28, skin=0.4, calm=1.2, contrast=1.12, lift=10, least=12, holes=9, solid_at=0.5, crisp=1.0, search=True, accents=6, alone=False):
    """views: name -> dict(rgb, alpha, origin, anchor=(x, y) on the plate, head=box or None, mirror).

    anchor is the point that lands in the middle of the bottom edge. All views get one size and one palette."""
    reach_x = reach_y = 0
    for view in views.values():
        ys, xs = np.nonzero(view['alpha'] > 0.5)
        ox, oy = view['origin']
        ax, ay = view['anchor'][0] - ox, view['anchor'][1] - oy
        view['at'] = (ax, ay)
        reach_x = max(reach_x, ax - xs.min(), xs.max() + 1 - ax)
        reach_y = max(reach_y, ay - ys.min())
    half = int(np.ceil(reach_x / cell + 0.6))
    height = int(np.ceil(reach_y / cell + 0.6))
    width = 2 * half
    ready = {}
    for name, view in views.items():
        rgb, alpha = view['rgb'], view['alpha']
        pad = int(np.ceil(cell * 3)) + 40
        need = max(0, int(np.ceil(half * cell - min(view['at'][0], alpha.shape[1] - view['at'][0])))) + pad
        up = max(0, int(np.ceil(height * cell - view['at'][1]))) + pad
        rgb = np.pad(rgb, ((up, pad + 60), (need, need), (0, 0)), mode='edge')
        alpha = np.pad(alpha, ((up, pad + 60), (need, need)))
        ax, ay = view['at'][0] + need, view['at'][1] + up
        lab = rgb2lab(clean_edges(rgb, alpha)).astype(np.float32)
        solid = (alpha > 0.5).astype(np.float32)
        head = view.get('head')
        size = (width, height + 1)   # one spare row under the anchor
        best = None
        steps = [0] if not search else np.arange(-0.5, 0.5, 1 / max(3, min(6, round(cell))))
        region = np.zeros(alpha.shape, bool)
        if head:
            region = region_box(alpha.shape, view, head, need, up) > 0
        else:
            region[:] = True
        region &= ndi.binary_erosion(alpha > 0.5, iterations=max(1, round(cell / 2)))
        if not region.any():
            region = alpha > 0.5
        real = ndi.gaussian_filter(lab[..., 0], cell / 3)[region]
        ry, rx = np.nonzero(region)
        for dy in steps:
            for dx in steps:
                box = (ax - half * cell + dx * cell, ay - height * cell + dy * cell, ax + half * cell + dx * cell, ay + cell + dy * cell)
                if len(steps) > 1:
                    small, _ = shrink_crisply(lab, solid, box, size, cell, crisp)
                    row = np.clip((ry + 0.5 - box[1]) / cell - 0.5, 0, size[1] - 1)
                    column = np.clip((rx + 0.5 - box[0]) / cell - 0.5, 0, size[0] - 1)
                    blocky = small[..., 0][np.clip(np.round(row).astype(int), 0, size[1] - 1), np.clip(np.round(column).astype(int), 0, size[0] - 1)]
                    likeness = np.corrcoef(blocky, real)[0, 1]
                else:
                    likeness = 1
                if best is None or likeness > best[0]:
                    best = (likeness, box)
        box = best[1]
        small, covered = shrink_crisply(lab, solid, box, size, cell, crisp)
        if 'parts' in view:   # name -> mask in the view's own pixels; comes back as view['which'], a number for each pixel (0: none)
            grown = [np.pad(m.astype(np.float32), ((up, pad + 60), (need, need))) * solid for m in view['parts'].values()]
            share = np.stack([shrinker(alpha.shape, box, size)(m) for m in grown])
            view['which'] = np.where(share.max(0) > 0.45 * np.maximum(covered, 0.3), share.argmax(0) + 1, 0)
        light = 50 + (small[..., 0] - 50) * contrast
        small[..., 0] = np.clip(light + lift * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
        spot = np.zeros(covered.shape, bool)
        if head:
            shape = shrinker(alpha.shape, box, size)(region_box(alpha.shape, view, head, need, up))
            spot = shape > 0.5
        if view.get('mirror'):
            small, covered, spot = small[:, ::-1].copy(), covered[:, ::-1].copy(), spot[:, ::-1].copy()
        ready[name] = (small, fill_pinholes(tidy_outline(covered >= view.get('solid_at', solid_at), least), small, holes), spot)
    first = round(colours * skin) if skin and any(s.any() for *_, s in ready.values()) else 0
    pick = lambda count, which: KMeans(count, n_init=6, random_state=3).fit(which).cluster_centers_
    faces = np.concatenate([small[solid & spot] for small, solid, spot in ready.values()])
    rest = np.concatenate([small[solid & ~spot] for small, solid, spot in ready.values()])
    palette = np.concatenate([pick(first, faces), pick(colours - first, rest)]) if first else pick(min(colours, len(np.unique(rest.round(1), axis=0))), rest)
    clothes = len(palette)
    palette = with_accents(palette, np.concatenate([faces, rest]), accents)
    paint = np.round(np.clip(lab2rgb(palette[None])[0], 0, 1) * 255).astype(np.uint8)
    finished = {}
    for name, (small, solid, spot) in ready.items():
        calmness = np.full(solid.shape, calm, np.float32)
        calmness[spot] /= 2
        chosen = settle(small, solid, palette, calmness, spot, first, clothes)
        art = np.zeros(solid.shape + (4,), np.uint8)
        art[solid] = np.concatenate([paint[chosen[solid]], np.full((solid.sum(), 1), 255, np.uint8)], 1)
        finished[name] = art
    if alone:
        return {name: trimmed(art) for name, art in finished.items()}
    # trim rows and columns that no view uses, keeping the anchor in the middle and the feet on the bottom row
    used = np.any([art[..., 3] > 0 for art in finished.values()], 0)
    rows = np.flatnonzero(used.any(1)); columns = np.flatnonzero(used.any(0))
    side = min(columns[0], used.shape[1] - 1 - columns[-1])
    crop = np.s_[rows[0]:rows[-1] + 1, side:used.shape[1] - side]
    for view in views.values():
        if 'which' in view:
            view['which'] = view['which'][crop]
    return {name: Image.fromarray(art[crop]) for name, art in finished.items()}


def trimmed(art):
    rows, columns = np.flatnonzero((art[..., 3] > 0).any(1)), np.flatnonzero((art[..., 3] > 0).any(0))
    return Image.fromarray(art[rows[0]:rows[-1] + 1, columns[0]:columns[-1] + 1])


def with_accents(palette, pixels, most, far=13, few=6):
    """Small bright details, such as a brass button or a red flower, are too few to win a colour of their own. Give them some."""
    if not most:
        return palette
    away = np.sqrt(((pixels[:, None] - palette[None]) ** 2).sum(2)).min(1)
    odd = pixels[away > far]
    if len(odd) < few:
        return palette
    groups = KMeans(min(most, len(odd) // few), n_init=6, random_state=3).fit(odd)
    kept = [c for i, c in enumerate(groups.cluster_centers_) if (groups.labels_ == i).sum() >= few]
    return np.concatenate([palette, kept]) if kept else palette


def region_box(shape, view, head, need, up):
    out = np.zeros(shape, np.float32)
    ox, oy = view['origin']
    for one in head if isinstance(head, list) else [head]:
        x1, y1, x2, y2 = [v * UNIT for v in one]
        out[round(y1 - oy + up):round(y2 - oy + up), round(x1 - ox + need):round(x2 - ox + need)] = 1
    return out


def feet(alpha, origin, part=0.035):
    """The middle of what touches the floor, and the floor."""
    ys, xs = np.nonzero(alpha > 0.5)
    low = xs[ys > ys.max() - part * np.ptp(ys)]
    return origin[0] + (low.min() + low.max() + 1) / 2, origin[1] + ys.max() + 1
