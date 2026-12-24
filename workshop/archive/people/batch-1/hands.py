"""Carter's hands (12, 13) and the Curator's (42): held up in front of the lens, copied onto the feed pixel for pixel."""
import sys, os, time
import numpy as np
from PIL import Image
from px import load, make, UNIT

def plate_strip():
    pass

# file: sheet, view, bottom edge on the sheet (896 units), plate px per art px
HANDS = {
    'palm':      ('12', 'palm', 251, 2.1),
    'palms':     ('12', 'palms', 251, 2.1),
    'grip':      ('12', 'grip', 251, 2.1),
    'point':     ('12', 'point', 489.5, 2.1),
    'surrender': ('12', 'surrender', 460, 2.1),
    'raise':     ('13', 'raise', 254, 2.1),
    'drop':      ('13', 'drop', 441, 2.1),
    'plate':     ('13', 'plate', 455, 2.1),
}
# things to leave out, or see through
OPTIONS = {
    'palms': dict(open_at=[(500.5, 86)]),
    'grip': dict(erase=[(595, 105, 608.5, 145), (874.5, 105, 890, 145)], thicken=[((609, 112, 874, 142), lambda L, a, b: L < 45, 1)]),
    'raise': dict(thicken=[((105, 24, 215, 134), lambda L, a, b: L < 66, 1)]),
    'plate': dict(thicken=[((500, 295, 712, 301.5), lambda L, a, b: L < 50, 1)]),
    'drop': dict(erase=[(222, 392, 296, 470)]),
}

def run(names):
    views = {}
    for file in names:
        sheet, view, bottom, cell = HANDS[file]
        rgb, alpha, origin = load(sheet, view, fill='auto', gaps=False, **OPTIONS.get(file, {}))
        # nothing below the straight cut: the arm has to run off the bottom of the feed
        cut = round(bottom * UNIT - origin[1])
        alpha = alpha.copy(); alpha[cut:] = 0
        ys, xs = np.nonzero(alpha > 0.5)
        print(file, 'plate', xs.min() + origin[0], ys.min() + origin[1], xs.max() + origin[0], ys.max() + origin[1])
        views[file] = dict(rgb=rgb, alpha=alpha, origin=origin, anchor=((xs.min() + xs.max() + 1) / 2 + origin[0], bottom * UNIT), head=None)
    t = time.time()
    art = make(views, 2.1, colours=24, skin=0, alone=True, search=True, calm=1.0)
    os.makedirs('out/hands', exist_ok=True)
    for file, im in art.items():
        im.save(f'out/hands/{file}.png'); print(file, im.size)
    print(round(time.time() - t), 's')
run(sys.argv[1:] or list(HANDS))
