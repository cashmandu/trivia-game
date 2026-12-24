# Turning sent images into the game's pixels

Everything made from the 53 images is in `../gala/`, with a table of names and sizes in its `README.md`. The scripts that made it are in `gala/`. The three older files here (`convert.py`, `cut.mjs`) made the concierge and are still the simplest way to do one new image.

## Sizes

- People: 1.8 m is 150 pixels tall, 28 colours, one palette shared by all views of one person.
- Things: about the size they appear when closest to the camera.
- In `stage.json`, a thing's `size` keeps the picture's proportions. The table in `../gala/README.md` gives it for each.
- All views of one person (its `looks`) share one picture size.

## What each script does

Python needs `pillow numpy scipy scikit-image scikit-learn`. `cutall.mjs` needs `npm install @imgly/background-removal-node@1.4.5` and runs offline. Paths at the top of the files point at `/tmp/art2` (work folder) and `/tmp/zipin/x/plates/` (the unpacked zip); `work.zip` holds the work folder's cut-outs, crops, sheets and results.

1. `views.py`: where each view sits on its sheet. `crops.py` cuts them apart, `recrop.py` does one again.
2. `cutall.mjs` takes the background away.
3. `runpeople.py <folder>`, `hands.py`, `runobjects.py <folder>` and `special.py <job>` make the pixels. The settings are in `people.py`, `objects.py` and the jobs themselves.
4. `names.py` gives every picture its name and height in the game. `wire.py` copies them into a copy of the game and points `stage.json` and `scenario.json` at them. `artlist.py` writes the table.
5. `rooms.py <job>` and `desk.py <job>` make the rooms and the desk. `wire2.py` adds them on top of a gala that already has step 4 (`BASE` is the commit to start from), using `wirerooms.py` and `wiredesk.py`. `letters.mjs` gives words in the game's own lettering.
6. `play.mjs` plays a route without a browser and saves the frames; `shots.py` and `reel.py` make pictures and clips of them.
7. `more.py`: the images that came one by one after the first 53 (cut them with `cutall.mjs` first; sources in `later/`).
8. `looks.py`: recolours the guests and bidders. `MEN`, `WOMEN` and `BIDDERS` list who wears what. `guests.py <game folder>` hands the looks out so like never stands near like, makes people in a group face each other, and writes `art`, `size`, `color`, `facing` and `views` on the guest lines (the first three on the bidder lines). A new view, such as a side, goes into `GUEST_VIEWS`. Run both from the work folder, with the plain pictures in `out/guests/` and `out/bidders/` (copies in `later/`). New guests from Cashus's images G1 to G8 go into `looks.py` as more people.

## Repairs made to the images

Nothing was drawn. Where a view was hidden or cut off, a neighbouring part of the same image was carried over:

- Buyer, running: one corner of his case, hidden by an arm.
- Mona Lisa: the middle of the frame's top rail, hidden by the easel's bar, and one bleached corner. The painting is the museum photo.
- Footbridge: the deck seen from above is its own boards laid side by side, leaving out those behind a post.
- Pedestals: the stone block under the marble head, repeated downward.
- Walls, floors and ceilings: flattened from their images, with pools of light, colour casts and wet reflections evened out, then made to repeat. Paving is single slabs from the image, laid like bricks.
- Desk: the side monitors are the main monitor's frame and stand at another size, because the game's side screens are upright.
- Bell from inside, press plate and posts: flattened from their own images.

## Good to know

- A wall is a stack of pieces from the floor up (one along the floor, one that repeats upward, one along the ceiling), so it fits a room of any size. The size of a piece in metres is its `repeat`.
- A `panel` blocks lamp light as a full rectangle, even where its picture is see-through. Frames and railings are thin boxes instead, with the picture on `front` and `art/nothing.png` on the other sides.
- Heading right is the drawn direction for `cross`; the game mirrors it.
