# Lot 13 without the four doors: for Cashus's Claude

Granite started this on 29 December 2026 and asked for it to be handed to you, to finish. **Nothing of it is in the game yet.** It is for Lot 13 only.

## First, before any work

1. Show Cashus [`mockups.png`](mockups.png), the eight views as Granite saw them, and [`script.md`](script.md), the new words.
2. Tell them in a few lines what is done and what is left (both below).
3. **Wait until Cashus says "start".** Then make a new branch from the latest `main` and carry on.

To play the mockup exactly as Granite saw it, on a branch of its own:

```
git switch -c no-four-doors-mockup 4ceda73
git checkout origin/main -- workshop/handoffs
python3 workshop/handoffs/no-four-doors/build.py
npm start
```

## What Granite asked for

**The first round, built in the mockup:**

- The four doors question goes, and so does everything about choosing a door.
- Three of the exhibits become open hallways that are always in the map, with the artist's work visible from outside. Each leads to a white room, lit like the Dalí exhibit but with a design of its own. They stand where they look good, not close to paintings or statues, or where a door that can't be used was already.
- Their deaths are reused for the questions whose wrong answer had no death caused by a person. When a conversation goes south, Carter gets flustered, looks for a distraction, ignores the Director's pleas, wanders in and dies the way she already does there.
- The guard stands at the Dalí doors, not at the second entrance. Carter jokes that this must be the right door, because it has a security detail.

| Wrong answer | Hallway | Where | Scenes |
| --- | --- | --- | --- |
| The admirer (right: D) | Van Gogh | East wall of the museum hall | `dismissed` → `sunflower` → `bangs` → `on to the doors` |
| The banana (right: B) | Picasso | End of the banana hallway | `philistine` → `bust` → `nose to nose` → `through the arch` |
| The rich couple (right: A) | Monet | Corner of the big gallery | `she must be rich` → `lilies` → `clingy` → `the informant calls` |

With hearts to spare she escapes from the hallway, and on the last heart she dies in it. Granite was shown this and hasn't objected, but hasn't said yes to it either.

**The second round, in Granite's words. Not built:**

> add a hallway on the left of the dali one looking the same as the monet, choose a famous artist to put above it, choose some of his works, and add it as a filler space you glance quickly into, not an actual death scene yet. Change the layout of picassos room to feature more paintings, use this painting as a reference for a few others, use similar style, use different colors and shapes and sizes. Put those evenly around the room. For the van gogh place the flowers in the center and make them look more like a statue, more artistic, and on a pedistal. Add more van gogh paintings evenly around the room. make the dalis name the same size and look as the others, and a way less ornate door and as big as the monet door with an arch

And before that: "just look up famous one for van gogh and monet".

So the big carved Dalí doors in the mockup are **out of date**. "This painting" is Picasso's *Weeping Woman* (1937).

## What is left

- [ ] **Dalí's entrance:** an arch the size of Monet's, 2.4 by 3.7 m, with the same surround (`hallway-arch`). Inside it, a pair of plain doors with the same round top, because the guard opens them. The sign as large and as black as Monet's: `sign('DALÍ', .34, .06, .13, BLACK)` in `models.py`, without the bar of light. Move the guard's step aside closer, to about `[-26.15, 21.7]`.
- [ ] **A hallway left of Dalí's,** the same as Monet's from outside. Room for it: a hallway at z 10.4 to 12.8 and a small room behind it, x -30.9 to -36.5 and z 8.7 to 13.4. That mirrors Monet's at z 28.4. The glass case, the first bench and the bronze loop stand in front of it and have to move. Our idea is Klimt, with *The Kiss* on the far wall, but any famous artist whose work is in the public domain will do. Carter glances in on her way to the guard, with no question and no death. Any line for it needs Granite's yes.
- [ ] **Picasso's room:** a new layout with more paintings, evenly around the walls. Eight new ones are ready in [`picasso-style/`](picasso-style), in different shapes and sizes. They haven't been shown to Granite. The two that were there can stay. The bust, its button and `large painting` are used by the story. So is `tall vase`, unless Carter's glance at it goes to a painting instead.
- [ ] **Van Gogh's room:** the sunflowers in the center as one artistic statue on a pedestal, such as gilded metal on a round white base. The petals must still slide out and become the saw blade: `machine face`, `petal 1` to `12` and `petal wheel` in `sunflower` and `bangs`. The lowest petal is 0.68 m up, so the pedestal has to be lower than that. Everything in those two scenes uses fixed places, so either move them all by the same distance or move the walls until the flower is in the middle.
- [ ] **Real paintings** by Van Gogh and Monet, and by the artist of the new hallway. In the mockup, their frames in the hallways are plain and labelled. Van Gogh's room needs more frames, evenly around.
- [ ] **The informant's line** says "Big doors, you can't miss them", which no longer fits a plain arch. Ask Granite.
- [ ] **Finishing:** see the end of this page.

## The art

- **Van Gogh and Monet:** only real, famous paintings, from photos marked public domain or CC0, such as on Wikimedia Commons or in the open collections of the Met and the Art Institute of Chicago. Ideas: *The Starry Night*, *Wheat Field with Cypresses*, *Irises*, *The Bedroom* and *Sunflowers*, and *Bridge over a Pond of Water Lilies*, *Woman with a Parasol* and the wide *Water Lilies*. Turn them into the game's pixels at about 83 to a metre, and list each title and source in the pull request.
- **Picasso** is still under copyright, and this repository is public. So nothing of his goes in, *Weeping Woman* included. Use it only for the style: flat bright planes, thick black lines, faces from two sides at once. `paint.py` made the eight pictures and can make more.
- Otherwise Granite wants no art made up by Claude. Describe what is missing and ask Granite for a picture.

## How it fits with other work

- **Pull request 174** (the banana out of a purse) changes `philistine` too, and this gives that scene another ending. Both can stay: keep its banana, and put the new ending after it.
- Pull requests 173 and 175 touch no scene that changes here. 175 does change `stage.json`.
- The guard ends up behind Carter in the salon, so that the plastic bag still works.

## How to build it

- [`build.py`](build.py) makes the whole mockup from `main` as it was at `4ceda73`. **It overwrites** `stage.json`, `scenario.json` and `models/gallery-vaults.json`, without anything merged later. Don't run it on top of newer work. It also writes the JSON in another layout. For the real pull request, carry the changes over to the latest `main` and keep the layout of the files, so that the differences can be read.
- [`models.py`](models.py) makes the arches, signs and doors. `build.py` runs it.
- `node workshop/handoffs/no-four-doors/filmroute.mjs out.mp4 "ANSWERS;scene,scene"` films only the scenes you name. Needs `ffmpeg`. Escape and death, one after the other:
  - Van Gogh: `"CABA;loves the first,dismissed,sunflower,bangs" "ABBA;sunflower"`
  - Picasso: `"CABDA;philistine,bust,nose to nose" "ABBDA;bust"`
  - Monet: `"CABDBB;no frames,she must be rich,lilies,clingy" "ABBDBB;lilies"`
  - Dalí: `"CABDBAB;the informant calls,the grand doors,salon"`

**Checked on the mockup:** `quick-check.mjs lot-13` says that every route plays. `npm run ready` and `npm test` have not been run on it.

## Finishing

1. Take out what is no longer used, such as the bulls and the empty shaft in `stage.json`.
2. Bring these up to date: `scenarios/lot-13/script.md`, the map and its README, `docs/story/mission-1/` with `edit-the-lines.md` and `saved-for-later.md`, `docs/status.md` and `docs/decisions.md`.
3. Run `npm run ready` and film the changed scenes.
4. Show Granite before it is merged. It is their design.
5. In the same pull request, delete this folder, its line in `workshop/README.md` and the paragraph for Cashus in `CLAUDE.md`.
