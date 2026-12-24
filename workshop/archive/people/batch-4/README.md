# 12 pictures a second from pictures we already have (2026-12-24)

Nothing is drawn: every pixel is a pixel of one of Cashus's own pictures, moved. Paths point to a cloud computer that is gone (`/tmp/w` work folder, `/tmp/base` the game before this, `/tmp/old` the game before PR 58, `/tmp/new26` the sources in batch-3); change them.

## A new character, in order

1. `joints.py`: write down each picture's joints once (shoulder, elbow, wrist, hip, knee, ankle, neck), in pixels of the finished picture. `python3 gg.py <picture>` draws a grid to read them from.
2. `puppets.py` cuts the picture into parts at those joints. Hidden bits come from another picture of the same person (`CLEAN`).
3. `tw.py`: `tween(a, b, ts)` gives the pictures between two poses: the joints travel, the parts turn with them, and head and body come whole from whichever picture is nearer. Used by `tweens.py` (speaking characters, 47 pairs) and `guests.py` (people with a glass). Four frames each, at 0.12, 0.37, 0.62 and 0.88 of the way.
4. `stride.py <name>`: a sideways walk of 16 frames (two steps) from one sideways picture. `GAIT` is how someone walks: how far the legs swing ahead and behind, lift, arm swing, bob. It prints the length of a step in metres: put it in `stride`.
5. `front.py` and `away.py` (with `legs3.py`): the same toward us and away.
6. `talk.py`: 24 frames of talking. Frame 0 has the mouth shut. No nods, because the game adds those on the words that matter.
7. `wire28.py <repo>` copies everything in `made/` into the game and edits `stage.json`. Safe to run again.

## Looking at it

- `films.sh <repo> <folder> "<name|name>"` films scenes with the smoothed picture, two at a time; the list is in the file. `look.py film.raw out.png first last step 80,20,400,205 zoom columns` lays frames side by side. Look at every frame of a walk, not every fifth: one-picture flashes hide otherwise.
- `probe2.mjs <repo>` counts how many different pictures a second each person shows.

`adm.py`, `jg.py`, `grid.py` and `probe.mjs` are early versions, not needed.

`split-check.sh <repo>` runs the full gala check in four parts at once, plus every test file except `checker.test.js`: 3 minutes instead of 12.
