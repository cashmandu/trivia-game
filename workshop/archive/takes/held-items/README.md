# What Carter holds, as flat pictures

Made on 29 December 2026 for Lot 13. They run as they are, with Pillow and numpy, and `paddle.py` with scipy too. The rule behind it is in [animation.md](../../../../docs/guides/animation.md#what-carter-holds).

**Lot 13's hands are bare now.** The gloved pictures that `paddle.py` and `banana.py` made are in [`people/bare-hands/gloved/`](../../people/bare-hands/README.md), and what is in the game is made from them.

| File | What it makes |
| --- | --- |
| `paddle.py` | Her right glove with the auction paddle, once for each number, from picture 13. The strokes of the numbers are in `numbers.json`, from the 3D numbers that were there before. It uses the layers of `../banana/eating` |
| `keys.py` | Her car keys, with the fob in the cream of the 3D keys, so that nobody sees the one become the other |
| `key_from_the_lock.py`, `key_take.py` | His fingers on the key in the car's lock: the first draws the 8 pictures, from his own pinching hand and the keys above, the second writes the take in which he turns it and pulls it out. The lock is made by [`ignition_lock.py`](../../models/cars/ignition_lock.py) |
| `purse.py` | **A stand-in** for her purse, in two layers with room for a hand in between, on her own left glove. Replace it once C33 to C35 of [the pictures still wanted](../../../pictures/still-wanted.md) are here |
| `banana.py` | Two more pictures of the hand with the banana, cut off where the purse hides it |

The takes `her purse` and `the number on her paddle` hold only which picture shows when. They are short enough to change by hand.
