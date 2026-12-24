# How the handbag scene is made

Everything runs in WORK/build (the paths in the scripts point there) and writes to `out/` and `part/`. Nothing is drawn: the pictures come out of Cashus's sheets D1 to D3 and B1 to B3 in PICTURES/.

1. Compile `cloth.c` and `warp.c`: `gcc -O3 -ffast-math -shared -fPIC cloth.c -o cloth.so -lm`, and the same for `warp`. Sources from the repo's gala art are read from WORK/trivia-handbag, bag models from old/gala-handbag/models (now in ../models).
2. `python3 talkart.py`: the baroness standing, talking, lifting her glass, sipping, laughing, hand out (sheet B1).
3. `bash all.sh dog`: builds and films all of it, about 75 seconds. Without `dog` the dog's pictures stay as they are. Set OUT to a new folder first.  `part.py` takes the scene "the couple" from the gala of a build with every base patch (GALA, a folder), so run it again if that scene changes.
4. `python3 look.py out/real.raw 14 FIRST LAST STEP x0,y0,x1,y1 SCALE COLUMNS out.png` lays the film out as a sheet. `node talkfilm.mjs` films the small talk, `node wholec.mjs 24` compares drawing times (OLD and OUT are two builds).

| File | What it does |
| --- | --- |
| `plan.py` | Timetable and the tug of war |
| `figs.py`, `rigs.py`, `hound.py`, `dane.py` | Cuts the dog's figures at the joints and bends them after the skeleton in `dog.py` |
| `gowns.py`, `baroness.py` | The same for the baroness; her skirt is the painted gown laid over the cloth of `lady.py` and `cloth.c` |
| `act.py` | The baroness's movements, and which painted figure she uses when |
| `bag.py`, `assemble.py`, `tight.py`, `part.py` | Bag, leash, the take, the sheets and the JSON |

The stage lamps make things 1.15 to 1.45 times brighter, so `DIM` in `hound.py` and `baroness.py` darkens the paint a little, or the folds burn out. Figures B3-4 and B3-5 have a slit in the skirt that she has nowhere else, so their skirts are not used.
