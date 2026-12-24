# Carter's hands that close (pictures C15 to C18)

`python3 strips.py <game>/shared/art [folder]` makes `carter-left-grip`, `carter-right-grip`, `carter-left-hold` and `carter-right-hold` from Cashus's pictures in `art/sources/batch-3/`. With a folder it also makes two single hands for Lot 13: the right one with something thin between finger and thumb (`holds` [0.02, 0.122]) and the left one with something on its palm (`holds` [0.022, 0.07]). Needs numpy, Pillow and scipy.

- `cut.py` finds the hands on a sheet, `conv.py` straightens one and puts its wrist at 58, 94, `strips.py` picks the six for each strip, `save.py` saves with few colours.
- Nothing is drawn. The bare arm is cut off at the edge of the cuff, because the game puts the black knit sleeve there (batch-6).
- The bracelet and the cuff of the open hand stay the very same pixels while the fingers close. The bracelet is on the right wrist only; for a left hand the glove beside it takes its place.
- C16 and C18 are drawn a little larger than the open hands, so they are made 8% smaller (`SIZE`).

What each sheet is good for:

| Sheet | Used | Not used |
| --- | --- | --- |
| C15 open hands | the left one, as the first step of `left-grip` | the arms are bare, so the sleeves from batch-6 stay |
| C16 hand on a lever | all six, turned over for the left hand | |
| C17 car handles | the first, as the first step of `right-grip` | two palms at the bottom are cut off straight; the rest is not needed |
| C18 push and hold | half closed and fist (they show a left hand with the bracelet, so turned over they are the right one), lipstick, compact | flat hands: the ones in the game do as well |
