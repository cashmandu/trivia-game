"""Gives Lot 13's auctioneer the same face with his mouth shut as he has while he talks, and lets him talk without moving his arms.

With his mouth shut he had the face of his standing picture, and with every line he said it changed to another one, with
more light on one cheek and other eyes. As he stands, his gavel also jumped up and his hand came out of his pocket.

    python3 workshop/archive/people/auctioneer_face.py <game folder> <folder with the pictures as they were> <out>

Run it after auctioneer.py. The pictures as they were are the ones in Lot 13 before this change (commit 8c655b3).
"""
import sys

import numpy as np

GAME, ART, OUT = sys.argv[1:4]
sys.path.insert(0, f'{GAME}/workshop/tools')
import pixels as px  # noqa: E402

W = 84
load = lambda name: px.load(f'{ART}/auctioneer{name}.png')
save = lambda picture, name: px.save(picture, f'{OUT}/auctioneer{name}.png')
frames = lambda strip: [strip[:, i:i + W] for i in range(0, strip.shape[1], W)]
HEAD = (slice(8, 30), slice(31, 56))  # down to his chin. In all of these pictures it is in the same place


def with_head(body, other):
    out = body.copy()
    out[HEAD] = other[HEAD]
    return out


for pose in ('-raise', '-reach', '-tap', '-throw'):  # these differ from their first talking picture in nothing but the head
    save(frames(load(f'{pose}-talk'))[0], pose)
save(with_head(load('-swing'), frames(load('-tap-talk'))[0]), '-swing')

stand = load('')
faces = [with_head(stand, face) for face in frames(load('-talk'))]
save(faces[0], '')
save(np.concatenate(faces, 1), '-talk')
