# Mockups of 2026-12-25: a taller gala building, the street across from the elevator, the night sky

For Cashus to choose from. Nothing here is in the game. Each script changes a copy of the game folder that it is given, never the game itself.

| Script | What it makes |
| --- | --- |
| `museum.mjs <copy> a` | Golden palace: giant columns, red banners, tall lit arches on the gala floor, a glass dome |
| `museum.mjs <copy> b` | Mosaic house: a front that waves, broken tiles, balconies like shells, a scaly roof |
| `museum.mjs <copy> c` | Glass crown: today's front, with a bronze and glass tower behind it |
| `across.mjs <copy> a` | Old town |
| `across.mjs <copy> b` | Avenue |
| `across.mjs <copy> c` | Full of life: a small scene in every window. The people are museum guests, standing in |
| `sky.mjs <copy>` | The sky over the street, from the elevator and upstairs. Run it last |

`node shots.mjs <copy> <out folder> <list.json>` takes pictures of a scene at a second, from where Carter stands or from any place. The list holds `{ "name", "scene", "time", "eye", "look" }`.

The museum has six floors, at 0, 6.86, 11.4, 15.9, 20.4 and 24.9 m. The ride is 25 m, and the far city ends where it does today. Before one of these goes into the game: Carter needs one look up on the street, the arrival drive must not get slower, and the floor numbers in the elevator have to fit.
