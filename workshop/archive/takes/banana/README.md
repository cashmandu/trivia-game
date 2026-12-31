# The banana in the art hallway

How Lot 13's opening got its hallway, how Carter eats the banana, and how the guard tapes up hers. Made on 25 December 2026. Paths that start with `/tmp/work` have to be changed first.

## Carter eats it: `eating/`

- `layers.py` takes her right glove from picture 13, where it holds a paddle, straightens it and splits it into what is behind the thing in her hand and what is in front of it. That is why the banana sits **between** palm and fingers and doesn't lie on top of a fist.
- `paint.py` puts the banana between the two layers, in 14 pictures: whole, three strips of peel coming down, bare, bitten. `write.py` saves them as one strip. After that, `../../people/cuffs.py scenarios/lot-13/art` makes the cuff end level, like those of her other gloves.
- `tape.mjs` bends the tape: flat on the wall, over the banana, and peeling off from the top. It writes models with exactly the same parts, which the game blends (`shapes`). In the last one nobody holds it any more: it is folded over at what still sticks, and hangs straight down. It stays like that until the next banana is taped up. Where it lies over the banana it stays 2 mm above it, with a bend at every few millimetres: with fewer bends it cut 4 mm into the round side, and a stripe of banana showed through. `tape-check.mjs` measures it for every picture of a take.
- `art.mjs` is the take. The left hand holds the banana before the right one touches the tape, and each hand's `at` is worked out from the banana's or the tape's, never the other way round, so nothing drifts apart.

## The guard tapes one up: `guard/`

- `doll.py` cuts him out of sheet C14, where he is seen from the side: head, body, and arms in pieces that bend at shoulder, elbow and wrist. The front of his jacket, which the arms hide on the sheet, is the only thing that is painted.
- `geom.mjs` says where on his picture a place on the wall is, seen from where Carter stands. So the hands can be aimed at the real tape and the real banana.
- `frames.py` draws the 39 pictures. He has the banana that Carter gave him in his left hand the whole time, and holds it up in front of his chest while his right hand takes the hanging end of the tape from below and lifts it out of the way. Run again, it keeps his colours and the pictures of `walk.py`. `wall.json` has the end of the tape for every tenth of its way; if `tape.mjs` changes, make it again with `geom.mjs`, or his hand misses it.
- `take.mjs` moves the models of the banana and the tape along with his hands. The banana is in his left hand from the first picture, turns with it, and stays 3 mm in front of the canvas at the end. His left hand holds it until his right has pressed both ends of the tape down.
- `walk.py` draws his way over to the canvas, 18 pictures half-turned to us, because he goes slantwise across the picture there. It takes head and body from the third figure of C14, who walks just like that, bends the legs with `legs.py`, puts the pictures behind the 39 in the same strip and writes the take "over to the canvas". The foot that is on the floor stays where it is while he moves on.
- `hand.py` makes the picture in which he holds out his left hand for Carter's banana: his standing picture with the bent arm of the third step of his walk. In the take "the guard has it" the banana goes from her hand to his in one picture, where the two hands meet. It lies across his hand as it does while he walks: seen from the side, so it turns with whoever looks at it (`yaw` in "over to the canvas with it").
- **His own banana, since the New York Carter:** Carter keeps eating, so the guard takes a fresh one from inside his jacket again, as he did before 26 December 2026. Those 15 pictures (from `dc6e28b^`) stand behind the 57 in `museum-guard-taping.png`, in the colours of the rest, and `takes/taping-up-his-own.json` plays them after "over to the canvas". "taping up hers", with the one Carter gives him, is still there for whoever needs it.
- `red2.py` makes the crimson uniform out of the green one: cloth only, so face, cap badge, buttons and skin stay the very same pixels. Two things were mended in its pictures afterwards, so don't run it over them again: his collar was see-through in the walk, as it was in the original's green `guard-walk.png`, and the jacket he stands and blinks in is now the very one he talks in.

## The rooms and scenes: `lot-13/`

`lot13.mjs` reads Lot 13 as it was before (`604f7d1`) and writes it with the hallway (`hallway.mjs`), the new scenes (`scenes.mjs`) and without what came after the chase (`cut.mjs`). `WHOLE=1` leaves the last one out. `unused.mjs` lists files that no scene uses any more. `map.py` changed the floor plan, and `map-picture.mjs` turns it into a picture.

`zoom.py` cuts the same spot out of every picture of a film sheet and enlarges it. That is how each picture of the hands was looked at.
