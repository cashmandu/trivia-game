# The workshop

What the game is made with. **Nothing here is part of the game**: it never loads these files, and it runs without them.

| Folder | Holds |
| --- | --- |
| `tools/` | Filming, timing, speed, twitch and checking tools, and the tools that turn a picture into the game's pixels |
| `script-page/` | The newest script of Lot 13, line by line, and what [the script page](script-page/README.md) is made from, on which everybody edits it |
| `pictures/` | The original pictures of everybody and everything, and the words they were made with |
| `archive/` | The scripts that made what is in the game today, to read and learn from |

## The tools

Run them from the game's folder. All but the last two need only Node, version 20 or later, like the game.

**Before a pull request, one command runs all the checks: `npm run ready`.** It lists only what your change made worse, compared with `main`.

| Command | Does | Takes about |
| --- | --- | --- |
| `node workshop/tools/timeline.mjs gala bust` | Lists every move, line and sound of a scene with its second | 1 second |
| `node workshop/tools/quiet.mjs lot-13` | Finds every stretch in which nobody talks, and what goes on meanwhile. For after lines were taken out: their seconds have to be gone too. `--save times.json` keeps how long it is from each line to the next | 45 seconds |
| `node workshop/tools/film.mjs gala bust sheet.png --from 26 --to 31` | A sheet of pictures, exactly as the game shows them | 10 seconds |
| `node workshop/tools/film.mjs gala bust bust.mp4` | A film. Needs `ffmpeg` | 1 minute |
| `node workshop/tools/film.mjs gala doors wait.png --waiting 3` | Also what happens while the player thinks. `--names` writes on boxes what they are | 10 seconds |
| `npm run ready` or `node workshop/tools/ready.mjs lot-13` | All the checks below that find something, on your version and on `main`, and the tests. `--everything` lists what was there before you too, for a new mission or a review. `--speed` also compares how fast it draws | 7 minutes a mission |
| `node workshop/tools/tuning.mjs lot-13` | Finds the fine-tuning a scene still lacks: walks nobody hears, still mouths, people who never blink, things that jump from hand to hand or pop up, doors that open by themselves, cars that stand still for a picture between two drives, steering wheels that first turn the wrong way, hands that stop short of what they reach for, that bob while he points or gestures, that stay up too long or only come up when the words are over, towers that shrink at the end of an endless street, faces in the dark, speakers with something in front of their face, people who turn into another drawing as they begin to talk, replies that give the answer away. `--scenes "arrival,bust"` for only some | 1 minute |
| `node workshop/tools/heads.mjs lot-13 dealer heads.png` | All heads of one person side by side, to find a face or a collar that changes. `--whole` for whole figures | 1 second |
| `node workshop/tools/peek.mjs lot-13 salon 5 out.png "-20,3,12 > -26,1,20"` | Looks at second 5 of a scene from anywhere, for a lamp that hangs in the air or a hand that may not touch | 5 seconds |
| `node workshop/tools/flash.mjs gala` | Finds people who twitch or flip | 1 minute |
| `node workshop/tools/angles.mjs gala` | Finds people whose picture doesn't fit the way they walk. `--scenes "arrival,salon"` for only some, `--all` for every walk | 1 minute |
| `node workshop/tools/steps.mjs gala` | Finds people whose legs go too fast for a real person, or whose feet slide. `--all` for every walk | 1 minute |
| `node workshop/tools/clashes.mjs lot-13` | Finds things that go into each other, Carter's eyes or body going through something, people walking through walls, things that sink into the floor or jump, falls at the wrong speed, and parts of a car that stand still in front of its turning steering wheel. `--scenes "hired,sold"` for only some | 1 to 2 minutes, 10 seconds for one scene |
| `node workshop/tools/lines.mjs lot-13` | Compares what the game says with the script page: lines that were changed past it, and lines that wait to be built | 1 second |
| `node workshop/tools/speed.mjs gala` | How long pictures take to draw, and how much is loaded | 1 to 3 minutes |
| `node workshop/tools/same.mjs gala --than <folder>` | Whether every scene still looks exactly as it does in another version of the game, for a change to the engine that should not show. `--without cinematic` leaves a room setting out first | 1 minute |
| `node workshop/tools/quick-check.mjs gala` | The same check as `npm run check -- gala`, much faster. Several names, or none for all scenarios | 1 minute a mission |
| `node workshop/tools/bend.mjs 54.4,14 54.4,-8.4 38,-8.4 13.4` | Plans the `via` of a `drive` round a corner, or into a parking space, so that the steering wheel goes one way and back, once | 1 second |
| `node workshop/tools/cut.mjs cut sheet.png` | Takes the background away from a picture | 10 seconds a picture |
| `python3 workshop/tools/pixels.py` | From a cut-out picture to the game's pixels: split, convert, strip, lock, talk, measure, small | a few seconds |

How long things take was measured on a cloud computer with four processors. Every tool explains itself in its first lines.

`game.mjs` is what the others share: it runs the real game without a browser. Use it for a tool of your own. `playEveryScene` in it plays every scene once from beginning to end.

**A tool of your own that finds mistakes** prints one line for each with `--short`, the scene first, and gets its name in `TOOLS` in `ready.mjs`. Then everybody's changes are checked by it.

### Setting up the two for pictures

The game needs no packages, and neither do most tools. Only the last two do, and **they are installed outside the game's folder**, so that nothing gets into the game:

```
pip install numpy scipy scikit-image scikit-learn pillow
mkdir ../cutter && cd ../cutter && npm init -y && npm install @imgly/background-removal-node@1.4.5 && cd -
CUTTER=../cutter node workshop/tools/cut.mjs cut sheet.png
```

The second one is 760 MB, because the program that finds the people is in it. It works without the internet afterwards.

Which tool to use when: [pictures.md](../docs/guides/pictures.md) and [animation.md](../docs/guides/animation.md).
