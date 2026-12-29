# The museum, the street in front of it, the old town across from the elevator, and the night sky

The scripts that made what stands outside in Lot 13. The three in JavaScript run as they are, in any order, and as often as you like: each starts from the files as they were in commit `861fd9f`. In `stage.json` they only touch the lines of their own things.

| Script | What it makes |
| --- | --- |
| `palace.mjs` | The museum's front as Carter drives up: golden stone, six floors, giant columns, red banners, the gala behind tall lit arches on top, a glass dome. The ground floor stayed as it was |
| `old-town.mjs` | The street across from the glass elevator, the 25 m ride, and the walls of the roofs behind. `houses.mjs` says what each house looks like and is the file to change, `parts.mjs` builds houses, shops, doors, washing and lamps |
| `sky.mjs` | One dome of night sky for the street, the elevator and all windows upstairs. `STARS` has the real bright stars over Barcelona |
| `kit.mjs` | What house fronts are built with: openings, mouldings, lit rooms, balconies, balustrades |
| `save.mjs` | Writes models and things in the way the rest of the files are written |

Good to know:

- **Lamps cost, shapes don't.** The palace has 5,000 parts and takes no time worth measuring. Its first set of lamps made the drive up a fifth slower, because light that bounces has to be worked out for everything within reach, the street below included. A lamp with `"bounce": 0` and an `aim` only counts where its beam falls. So two floodlights on the roofs across light the front, and lamps on the ledges draw the columns.
- **Paving close to Carter is laid in pieces.** A piece that reaches behind her is drawn without its stones.
- The museum's floors are at 0, 6.86, 11.4, 15.9, 20.4 and 24.9 m, and the ride ends at 25 m. What is far away is at the same height at the top as before.
- `../city/` and `../elevator/city/` made the first sky, street and houses. Running those again puts the old ones back.

Two more fronts, two more streets and the pictures of all of them were mockups for Cashus to choose from. They are in the commit "Lot 13: mockups of a taller gala building, the street across and the sky".

## The street and the city beyond

`python3 workshop/archive/models/lot-13/street/asphalt.py` makes the asphalt street with its curbs, sidewalks and markings, the narrow one across from the elevator, and the city at both ends. It needs numpy and Pillow, and it runs as often as you like: it starts from the files as they are and only touches the lines of what it makes.

| Script | What it makes |
| --- | --- |
| `asphalt.py` | The road, markings, iron covers, sidewalks and curbs, and where cars and lamp posts stand. The colors and measures are at the top |
| `beyond.py` | The city from 46 m on: houses, shops, side streets, trees, cars, lamps, the bell tower and the hills. `BLOCKS` and `SIDE_STREETS` say what is where, in metres beyond the old houses |
| `stage_lines.py` | Writes models, pictures, things and floors in the way the rest of the files are written |

Good to know:

- **`old-town.mjs` puts the old paving across from the elevator back.** Run `asphalt.py` after it.
- **The road is 13 cm lower than the sidewalk** (`DROP`), so whatever is on it needs that height: cars in `stage.json`, the spots `at the wheel`, `beside the car` and `by the valet`, and the car and the valet in `scenario.json`. Those spots and the moves were changed by hand. The spot `on the red carpet` brings Carter back up.
- **The city beyond has its light painted on** (`glow`), because nobody gets out there. It takes no time worth measuring.
- **Far houses are three or four shapes each.** Their windows are `stones` with a wide `joint`. The first houses at the west end have real windows and balconies, because Carter looks at them through the bridge.
- **Carter drives in from the east end,** along five blocks that never end (`city block 1` to `5`, 48 metres each, `BLOCKS_IN_A_ROW`): [how that works](../../../../../scenarios/README.md#a-street-that-never-ends). There are four kinds of them, `street-block-a` to `d`. Each has 40 metres of houses with sides that look both ways, windows and balconies on every one, and a side street of 8 metres behind them, seen from the museum: from 86 to 94, 134 to 142 and so on. A car that turns off aims at the middle of one, on its right lane. The lamps are real ones (`east lamp 1` and on), the same four in every block: they shine on her car and the first old houses, nothing else, because the rest is painted.
- **The parked cars up to the bridge are real models** and come from [`../../cars/parked/`](../../cars/parked/). `beyond.py` only paints the simple ones beyond it, which nobody gets close to.
- **Markings are small pictures with holes that repeat.** They stay sharper than paint in the picture of the road, and all of them together are 30 KB.

Two more streets, an everyday one and an old one with patches, were mockups for Cashus to choose from.
