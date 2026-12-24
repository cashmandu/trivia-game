# Calm people, and pictures M1 to M5

Rules: [animation.md](../../../../docs/guides/animation.md). Paths in the scripts point to `/tmp/m5`, so copy the folder there first. `<repo>` is a copy of the game, and the scenario is the gala.

In this order:

1. `calmtalk.py`: talking strips, 6 pictures a second, in which only the mouth and eyes change.
2. `calmwire.py <repo>`: puts those in `stage.json` and takes out the pieced in-betweens and `loose`.
3. `crops.py`, `cutall.mjs` (run it from `/tmp/cutter`), `conv.py`, `run.py`, `lookback.py`, `finn.py`: M1 to M5 as game pictures. `wire5.py <repo>` puts them in. `tw5.py` made in-betweens that are no longer used.
4. `lock.py <repo>`: every pose and gesture keeps the pixels of the standing picture wherever nothing acts. Results go to `/tmp/m5/locked`; look at them with `locksheet.py <repo> <pattern> <sheet.png>` (standing, before, after, what changes in red), then copy them into the art folder. Run it once, on the original pictures.
5. `lighter.py <repo>`: walking strips from 16 pictures to 8, and each different mouth stored once, with an `order`.

To check: `measure.py <repo> <repo>` counts changed pixels in every talking strip, `pairs.py <repo>` between standing and every pose. `films5.sh` films scenes, `strip.py` lays the frames of a film side by side, `side.py` makes the clip. Cost: `files.py <repo>` (pictures, files, memory) and `cost.mjs <repo> x <answers> <scene>` (drawing time).

6. `build.sh <repo before> <main repo> <out>`: repairs clothes, colours, faces and shoes in every picture of a person (`peoplefix.py`, `relock.py`, `guestfix.py`, with the bodies of the first people in `bodies.py`). The concierge is left out, because another thread makes his.
7. `case.py <repo> <first captain-grip.png>`: the buyer's case stays with whoever has it. Afterwards the captain holds it in his left hand.
8. `left.py <repo> <strip> <frames> <dx>`, `badge.py <repo>` and `halfleft.py <repo>`: pictures heading left, for a flower or a badge that must not change sides (`left` in `stage.json`).

To find mistakes:

- `flash.mjs <repo> [scenario]` plays every route without drawing and lists pictures of people that show for only one or two frames between two others. Run it after every change to moves, looks or scenes. It takes under a minute. At the end it lists `flip`s: people who go from front to back, or the other way, in one picture. With a name as third argument it prints that person's picture, pose and speed for every frame.
- `feed.sh <name> <answers> <first scene> <last scene> [frames after] [most frames]` films only the feed of a scenario with `feed.mjs` (set `R` to the game folder), and `lotstrip.py` lays its frames out on one sheet, with their number and scene.
- `leftward.mjs <repo>` lists who is seen sideways, flipped or not.
- `props.py <repo> <names>` lays out every pose of someone, to see whether something in their hands comes and goes.
- `audit.py`, `holes.py`, `white.py`, `who.py`, `heads.py` and `zoom.py` compare colours, gaps and faces of the same person. Look at people on a bright, plain background: dark gaps don't show in the rooms.
- `fixsheet.py <main repo> <fixed repo> <out.png>` puts pairs next to each other.
