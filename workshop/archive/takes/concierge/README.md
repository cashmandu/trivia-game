# The concierge's name question

- `name-question.mp4`: all four answers, in the original game. Four of the ten languages.
- The change to the original game: `../patches/concierge-name-question.patch`. For Lot 13: `../new-plot/parts/1b-guest-list/`.

## Making it again (`src/`)

1. `ART=<gala art folder> python3 frames.py <out>`: his pictures, from Cashus's own (`plates/`). Every pixel no arm touches is copied from `concierge.png`.
2. `python3 models.py <scenario folder>`: muzzle flash, empty case, back of the clipboard.
3. `python3 scenes.py <scenario folder>`: puts `scenes.json` and `pools.json` into `scenario.json`.
4. `node view.mjs <game folder> <scenario> > view.json`, then `python3 takes.py <scenario folder>`: the rehearsed parts, picture by picture. Change `SHOT`, `SPOT`, `DOOR` or `TO` there if somebody stands elsewhere.
5. `python3 part.py <gala before> <gala after> <part folder>`: the Lot 13 part. Its `code.patch` is made with `git diff` on `build.mjs <repo> <folder> 1-first-half`.

`tools/` has the scripts that film a route and make contact sheets.

## Adding the recordings

Put them in `scenarios/gala/audio/` and give each entry of `pools.greeting` a `"voice": "audio/<name>.mp3"`. His mouth and the line then last as long as the recording. A phrase without one still shows as text.
