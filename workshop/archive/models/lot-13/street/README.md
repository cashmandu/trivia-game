# The museum, the old town across from the elevator, and the night sky

Three scripts that made what stands outside in Lot 13. They run as they are, in any order, and as often as you like: each starts from the files as they were in commit `861fd9f`. In `stage.json` they only touch the lines of their own things.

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
