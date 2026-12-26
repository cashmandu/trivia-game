# Pictures: what to ask for, and how they become pixels

Claude doesn't draw characters, rooms or props for this game. Cashus has pictures made with an image generator, and Claude turns them into the game's pixels. So Claude's job is to **ask for the right pictures**, all at once, and to **convert them without losing what is in them**.

Allowed without asking: extra movement pictures built only from pieces of a person's own pictures, such as a second step or a blink. Show those next to the originals. New characters and new art always come from Cashus.

Objects are 3D models built by Claude, so they need no pictures. Flat things do: paintings, posters, patterns, documents, damage on the lens.

## What to ask for

**Everything a person needs, on the first day.** Pictures that are made later come out with another face, another jacket or another hand. The full checklist, with a table for each kind of character and the words that work, is in [`scenarios/gala/art/README.md`](../../scenarios/gala/art/README.md#frames-every-new-character-needs). In short:

| Kind | Ask for |
| --- | --- |
| Guest in the background | Five views standing: front, half-turned to us, side, half-turned away, back. If they gesture: glass raised, sipping, laughing, talking |
| Someone who speaks | The same five views, talking from the front with one hand moving, a step from the side, a step towards us, a step away from us, startled, and each pose of the story both half way and held |
| Someone who runs | Also a run from the side with one leg folded behind, once with each leg in front |
| Someone on a chair | From where we see them, with the chair in the same place each time: still, head turned, each pose |
| An animal | Standing, sitting, walking and running from the side, each leg clear of the others, and every action of the story |
| Carter's hands | For each action: starting, half way and holding. From her eyes, same glove, bracelet on the right wrist, forearm leaving at the bottom edge |

Work out every pose of the whole script first, ask once, and then put all of it on one list.

### Rules for every sheet

- One person, 4 to 6 figures in a row, on a plain light grey background, no shadow, no text.
- Same face, hair, clothes, light and height, feet on one line, at least 600 pixels tall. Widescreen 16:9.
- Clear gaps between the figures, and arms and legs clear of the body.
- Side and half-turned views face right. The game mirrors them.
- Mouth closed, unless they talk.
- **Say what each leg and each arm does, in every figure.** "The leg nearest to us is in front, the far leg pushes off behind." Without it, generators repeat the same step.
- **Say which hand holds what, in every figure**, seen from behind too.
- Someone with something on one side, such as a flower, a badge or a case, also needs side views and walks facing left.
- Attach the person's first sheet to every later request.

### Words that work

> Character sheet of one person on a plain light grey background, no shadows, no text. [Who, age, hair, face, outfit, what they carry and in which hand.] The same person [number] times in a row, identical face, clothes, light and height, feet on one line, clear gaps, whole body visible, arms and legs clear of the body. Realistic painted illustration, soft light from the upper left. From left to right: 1. [view, legs, arms, mouth]. 2. …

All descriptions used so far are in [`workshop/pictures/descriptions.md`](../../workshop/pictures/descriptions.md), next to what came out. Copy one that worked. The pictures were made in Higgsfield with Nano Banana 3, at 1344 x 756.

### Look before you convert

| Check | What went wrong before |
| --- | --- |
| The same leg in front in two steps | Four characters |
| Jacket open in one figure, buttoned in another | The auctioneer |
| Case or gun in the wrong hand | The buyer |
| A ring, glove or badge on the wrong side | The Curator, the captain |
| A slit, pocket or strap that is there only once | The baroness |
| Six fingers, melted hands | Anyone who holds something |

Use the good figures, and ask again for the others with the fault named in the description.

## From a sheet to the game

The tools are in [`workshop/tools`](../../workshop/tools), and [what they need](../../workshop/README.md#setting-up-the-two-for-pictures) is installed once. This is the dealer's walk, from sheet to strip:

```
CUTTER=../cutter node workshop/tools/cut.mjs cut workshop/pictures/C29-Dealer-walking.webp
python3 workshop/tools/pixels.py split cut/C29-Dealer-walking.png figures
python3 workshop/tools/pixels.py convert pixels figures/*.png --tall 148 --middle head --colours-from scenarios/gala/art/dealer.png --like scenarios/gala/art/dealer.png
python3 workshop/tools/pixels.py strip dealer-cross.png pixels/*.png
```

What happens on the way, and why it looks right:

1. **Cut out.** The background goes, and the rim takes the colour just inside it, so no light grey line stays.
2. **Same scale for the whole sheet.** The first figure becomes 150 pixels tall for 1.8 m, and the others keep their size next to it. In a long step people are a little shorter, so a sheet of steps gets `--tall 148`. `--like` puts the feet on the same line as in the standing picture.
3. **Shrink crisply.** Plain averages look soft. This keeps the contrast between neighbours that the large picture has there.
4. **Move the grid until the face is clearest.** Where the pixels fall decides whether eyes and mouth can be recognised, so it tries 16 places.
5. **Few colours, shared.** 28 for all of a person's pictures, 40% of them for the head, and a few extra for a brass button or a red flower. **For pictures that come later, use the colours the person already has.** Then lay each pose beside the standing picture: a shadow in the jacket must not turn black, nor a hand pale, and nothing of the jacket may show in the bow tie. [`steady_clothes.py`](../../workshop/archive/people/steady_clothes.py) repairs that for the guests.
6. **Calm patches.** A pixel takes a slightly less fitting colour if its neighbours have it. That makes clean areas instead of noise.
7. **Tidy the outline.** No loose pixels, no notches, no half-clear edges.

Then make it move:

| For | Do |
| --- | --- |
| A pose | `pixels.py lock standing.png pose.png out.png` puts the standing picture's own pixels back wherever the pose doesn't act. It is what keeps people from changing shape |
| Talking | `pixels.py talk shut.png half.png open.png out.png` keeps one body and changes only the mouth |
| A blink | The standing picture, with the eyes of a picture where they are shut |
| A second step | Bend the legs of a good step at hip and knee, large, before shrinking. See `workshop/archive/people/batch-8/walk6.py` |
| A person heading left | Mirror it, then put back what mustn't change sides |
| New guests | Give other clothes, hair and skin to one you have. See `workshop/archive/people/batch-2/wardrobe.py` |

Then:

1. Check with `pixels.py measure`, and look at all of the person's pictures side by side.
2. Save the pictures in the scenario's `art/` folder. `pixels.py` already saves them small.
3. Name them in `stage.json`. The settings are in [`scenarios/README.md`](../../scenarios/README.md#art).
4. Add a line for each to the table in the scenario's `art/README.md`.
5. Run `npm run check`, then film the scene.

## Keep it light

- Convert only the figures that a scene uses, no larger than their closest view.
- All people of a scenario together: at most 65 MB unpacked and 3 MB of files.
- Mirror instead of storing left and right, where nothing gives it away.
- `order` repeats pictures in a strip without storing them twice.

## 3D models

Everything that isn't alive is a model: a JSON file with a list of parts, described under "3D models" in [`scenarios/README.md`](../../scenarios/README.md). The larger ones are written by Python scripts, kept in [`workshop/archive/models`](../../workshop/archive/models). Change the script and run it again, not the JSON.

- Real sizes. The model's front faces south.
- Surfaces that lie flat on each other need a gap of at least 1 mm, or they flicker in stripes. Walls and boards that meet at an edge have to overlap instead, or the gap shows as bright specks.
- Anything that moves on its own is a part with a name: `wheel`, `needle`, `door`.
- Look at it from every side the camera can reach, and from the closest place.
