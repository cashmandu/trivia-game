"""Shared by the scripts that build the concierge's pictures: loading plates, shrinking to the game's pixels, colours."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.color import lab2rgb, rgb2lab

PAD = 60  # source pixels added all round a plate, so a picture may stick out

def plate(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    return np.pad(a, ((PAD, PAD), (PAD, PAD), (0, 0)), mode='edge')

def shrink(a, box, size):
    return np.asarray(Image.fromarray(a.astype(np.float32)).resize(size, Image.BOX, box=box))

def crisp(lab, solid, box, size, cell):
    """The converter's own way to shrink (px.py shrink_crisply): sharp, without halos."""
    s = lambda a: shrink(a, box, size)
    covered = s(solid); safe = np.maximum(covered, 1e-4)
    mean3 = lambda v: np.stack([s(v[..., i] * solid) / safe for i in range(3)], -1)
    small, squares = mean3(lab), mean3(lab ** 2)
    weight = np.where(covered > 0.02, covered, 0)
    around = lambda a: ndi.uniform_filter(a, 3, mode='constant')
    count = np.maximum(around(weight), 1e-4)
    out = np.empty_like(small); window = max(1, round(cell)); width, height = size
    rows = np.clip((box[1] + (np.arange(height) + 0.5) * cell).astype(int), 0, lab.shape[0] - 1)
    cols = np.clip((box[0] + (np.arange(width) + 0.5) * cell).astype(int), 0, lab.shape[1] - 1)
    pick = np.ix_(rows, cols)
    for i in range(3):
        mean = around(small[..., i] * weight) / count
        now = np.maximum(around(small[..., i] ** 2 * weight) / count - mean ** 2, 0)
        before = np.maximum(around(squares[..., i] * weight) / count - mean ** 2, 0)
        gain = np.clip(np.where(now < 1e-3, 0, np.sqrt(before / np.maximum(now, 1e-3))), 0, 3)
        out[..., i] = around(mean * weight) / count + around(gain * weight) / count * small[..., i] - around(gain * mean * weight) / count
        low = ndi.minimum_filter(np.where(solid > 0, lab[..., i], 999), window)[pick]
        high = ndi.maximum_filter(np.where(solid > 0, lab[..., i], -999), window)[pick]
        out[..., i] = np.clip(out[..., i], np.where(low > high, -999, low), np.where(low > high, 999, high))
    light = 50 + (out[..., 0] - 50) * 1.12
    out[..., 0] = np.clip(light + 10 * (1 - np.clip(light, 0, 100) / 100) ** 2, 0, 100)
    return out, covered

AROUND = np.array([[0.7, 1, 0.7], [1, 0, 1], [0.7, 1, 0.7]])

def settle(small, solid, palette, calm=1.2):
    """Each pixel its nearest colour of the palette, but calmer: not one that no pixel beside it has."""
    cost = np.linalg.norm(small[:, :, None] - palette, axis=3); chosen = cost.argmin(2)
    beside = ndi.convolve(solid.astype(np.float32), AROUND, mode='constant')[..., None]
    for _ in range(6):
        same = [ndi.convolve(((chosen == k) & solid).astype(np.float32), AROUND, mode='constant') for k in range(len(palette))]
        better = (cost + calm * (beside - np.stack(same, 2))).argmin(2)
        if (better == chosen).all(): break
        chosen = better
    return chosen

def colours(art):
    a = np.asarray(art.convert('RGBA')); return np.unique(a[a[..., 3] > 0][:, :3], axis=0)
