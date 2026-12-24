# New movement frames from pictures we already have (2026-12-24)

Nothing is drawn. Paths point to a cloud computer that is gone; change them.

- `puppet.py`: cuts a source picture at its joints, turns the pieces, and shrinks the result on the same grid and in the same colours as the picture already in the game (`fits.json`), so unchanged parts stay identical.
- `walks.py dealer captain ...`: a sideways walk of four frames from one picture. `R` holds each person's joints and outlines, in pixels of the cropped source (`srcgrid.py` draws a grid to read them from). `run()` is the buyer with his case.
- `legs.py` (and `legs.py g` for the delegations): steps toward us and away, made on the finished pictures.
- `mouths.py`: moving mouths in a pose, and shut eyes.
- `wire27.py <repo>`: puts everything into the game. Run it once, on a fresh stage.json.
- `plays.sh`, `play.mjs`, `reel27.py`: play scenes and make the clip.
