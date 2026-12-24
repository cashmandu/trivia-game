# People from C19 to C32 and M6 to M9

Rules: [animation.md](../../../../docs/guides/animation.md). Paths in the scripts point to `/tmp/b6`, so copy the folder there first. The sources are in `art/sources/batch-3/`. `A` is the gala's art folder **without** `patches/new-people-pictures.patch`, because the scripts start from the older pictures. It also needs `batch-5/` (colours, `lock.py`, `left.py`).

In this order:

1. `crops.py`, `cutall.mjs`: one picture per figure, without its background. `conv6.py`: into the game's size and that person's own 28 colours.
2. `walk6.py A out`, `runs6.py A out`: walks and runs. Where a sheet has the same leg in front twice, the other step is built from the same figure.
3. `trunk.py A trunk`: the brass case in every picture of the buyer and the captain that had the tan one.
4. `final1.py A out fin`, `left.py`, `final2.py A out fin`: strips on the game's canvas, the ones heading left (flower, pocket square and badge stay on his left side), the buyer looking back.
5. `final3.py A out fin`: poses. Legs, feet and clothes are the standing picture's own pixels wherever nothing acts. The flirty guest's half-turned view is made with `lockit=False`.
6. `mouths6.py A fin 2 1`, `guests6.py A fin`, `baronfix.py A fin`, `drive6.py A fin`: talking in a pose, the baron and the baroness, the Curator at the wheel.
7. Copy `fin/captain-hurry-away.png` to `fin/captain-run-away.png` and `trunk/*.png` to `fin/`, then `wire6.py <repo> fin` puts pictures and settings into the gala (`--json`: only the settings). `pal6.py <repo>` saves them small.
8. `lot13.py`, `lot13b.py`, `lot13c.py`: the buyer with the Lot 13 case, see `new-plot/buyer-turns-2/`.

To check: `usage.mjs <repo> [scenario] [pattern]` lists which picture shows in which scene, how long and from how near. `feed.sh` films scenes, `ba.py` puts two films under each other, `diffs.py` finds where they differ, `side6.py` makes the clip. `batch-5/flash.mjs` finds pictures that show for a moment only.

What was not used, and why:

| Picture | Why |
| --- | --- |
| C19, C20 (concierge) | his scene at the door is finished and has these poses; both long steps on C20 are the same leg |
| C23, fifth man | the case is in his other hand |
| C26, first three; C30, first three; C32 | the same as pictures the game already has |
| M6, fifth and sixth | the jacket is buttoned, in his other pictures it is open over a waistcoat |
| M6, first, third and fourth; M7, second to fourth; M8 and M9, first two, and the fifth of M9 | no moment in the story shows him or her like that |

Repaired: gold patches on the captain's shoulders on C25 (fourth and fifth), brown gloves of the Curator on C31, a ring on the wrong hand.

The Curator at the wheel: part 4 of Lot 13 places her in the car so that her hands rest on the wheel. Changing the size or crop of `curator-drive.png` moves them, so tell the thread "Build the car escape and time warp" first.

Garret's seated guests (pull request 69) are the standing ones cut at the waist, from before our repairs. `seated6.py <main art> <repaired art> <out>` cuts them again from the repaired ones. `heads.mjs <repo> <answers>` counts how many of their heads turn a second.

Bidders with a paddle: `onearm.py <art> <out>` takes the hanging arm out of the seated pictures (`-bidding`), `raised_arm.py <game folder>` writes the four models of a raised arm and gives both to the seven bidders. The raised arm is always the one further from the aisle, so the pictures of one side do for both. `soft` in `stage.json` lights a model like a person's picture.
