# The second batch (26 images, 2026-12-24)

Sources: `../../sources/batch-2/`. Uses `px.py` from `../gala/`. Order: `crops.py`, `cutall.mjs` on the two lists it writes, then `figures.py` (flirty guest, guard), `handsnew.py` (Carter's hands, legs), `door.py` (car door hand), `flat.py` (rug, paintings), and `wire.py`, which puts them into a copy of the game at main 0ee024e.

White shirts on a white backdrop: call `get(..., gaps=False)`, or the collar is taken for a gap.

## The 18 people (third-pictures.patch)

Needs its own `px.py` (here: views can carry `parts`, which come back as `which`, a part number for each pixel). Order: `cutall.mjs`, `everyone.py dealer auctioneer buyer captain curator valet`, `guests2.py G1 ... G8`, `wardrobe.py` (all clothes, and who wears which of the eight bodies), `bidders2.py`, `faces.py`, then `wire26.py <repo>`, `beats26.py <repo>`, `readme26.py <repo>` on main 5a442fe. Paths point at /tmp/new26 and /tmp/art2, so adjust them. `wardrobe.py` replaces `gala/guests.py` for guests. Results: `../../pictures-3/`.
