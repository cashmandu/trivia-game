# The shared standard

One page for all three of us and our Claudes, so that everything anybody adds looks, moves and runs like the rest. Read [the start page](README.md) first. Read this before you change a picture, a movement, a scene or the engine.

## How we work together

- **Everybody's design ideas are welcome.** A new color, room, person, joke or ending from Cashus, Garret or Granite goes in as they meant it. Nobody redesigns it for them.
- **How it moves and how fast it runs follows this page.** Whoever builds it, builds it this way. If something comes in that doesn't fit yet, it is redone to fit: same design, our movement and speed. Whoever redoes it says so in the pull request.
- **Leave it as good as you found it.** Before a pull request, look at the open ones and at the newest `main`, and fit in.
- **Every change names its version:** Lot 13 or the original. If nobody names one, it is Lot 13. What you change in `engine/`, `moves/`, `interface/` or `shared/` reaches both, so check and film both. [The whole rule](../CLAUDE.md#which-version-lot-13-unless-someone-says-otherwise).

## Don't break these

1. No story in the code. A mission is a folder in `scenarios/`, and the engine, the moves and the desk never mention one.
2. Whatever changes while the game runs is plain data in `Stage.state`. No functions, no clock, no `Math.random`. Three painters work from copies of it, so anything that isn't in there is missing on screen, although the tests pass.
3. The same input always gives the same picture. That is what makes films, tests and restarts possible.
4. The screen is 480 x 270, the feed 320 x 180, 12 pictures a second. One solid color per pixel in all art.
5. No packages and no build step.
6. A question's right answer never shows before the player picks.
7. A test that fails is telling you something. Don't delete it.

## Movement

The whole guide is [animation.md](guides/animation.md), and the numbers are in [`moves/README.md`](../moves/README.md). These are the ones that were broken most often:

1. **Only what acts changes.** Every other pixel of a person stays the very same from one picture to the next. Start a pose from the standing picture and run `pixels.py lock` on it.
2. **Never cut a painted person up to turn the arms or the head.** It was tried, and people seemed to change shape. Take a figure from a sheet, or ask for one.
3. **While someone talks, only the mouth and the eyes move.**
4. Gestures and talking use 6 pictures a second. Walking, running and falling use 12.
5. **Nobody flips from front to back.** They turn through their side views.
6. **A walk is 8 pictures, a run 4 to 8**, with two different steps, tied to the ground with `stride`, so that feet don't slide. **Legs go as fast as real ones:** about 2 steps a second, and 3 when they run. So someone with steps of 60 cm needs a `pace` of 1.2 metres a second, not the 2.4 of the camera. `steps.mjs` finds everyone whose legs don't fit how fast and how far they go.
7. **The picture of a walk fits the angle they walk at, as Carter sees it.** Someone who comes straight at her shows the front. `angles.mjs` finds every walk that doesn't fit. If there is no picture for an angle, let them walk another way, or have one made.
8. Everything starts and stops gently, except impacts. On an impact, sound, flash, pieces and shake of whatever was hit come in the same picture.
9. One move at a time turns the view. Leave out `seconds` for `walk`, `look` and `slide`.
10. Things that are not alive are 3D models in real sizes. People are flat pictures, 150 pixels for 1.8 m.
11. Hands really touch what they hold. Look at the picture in which they do.

## Speed

Everything runs on an ordinary laptop, also on battery. These are the limits:

| What | Limit |
| --- | --- |
| Drawing one picture, on the player's computer | 166 ms. Three painters take turns, so later than that means dropped pictures |
| Any new scene | Not slower than the slow scenes that are there. Measure both, on the same computer |
| A change to the engine | No scene gets slower. If one does, find the time somewhere else |
| All pictures of people in one mission | 65 MB unpacked, 3 MB as files |
| One mission | About 12 MB |
| Lamps that reach one place | About 15 |

```
node workshop/tools/speed.mjs gala
```

Run it on `main` and on your branch in turn, twice each, with nothing else running. As a yardstick: on 24 December 2026 a picture of the gala took 133 ms in the middle and 193 ms for a slow one, on a cloud computer with four processors. A Mac laptop on power needs about half of that.

What costs the most, and what to do about it: [Keeping it fast](guides/mechanics.md#keeping-it-fast) and [the table in new-mission.md](guides/new-mission.md#speed). The short version: **work hard things out beforehand** and save the result, hide what a scene is done with, and store no picture twice.

## Pictures

The way from a painted sheet to the game's pixels is [pictures.md](guides/pictures.md). **Always use `workshop/tools/pixels.py`**, because it is what makes everybody look as if one hand had painted them. For someone who is in the game already, add `--colours-from` and `--like` with their standing picture.

Ask for every picture of a person in one batch, before you build. [What to ask for](guides/pictures.md#what-to-ask-for).

## Before every pull request

| Do | How |
| --- | --- |
| Bring in the newest `main` | `git fetch origin`, `git merge origin/main` |
| All routes of all missions play | `node workshop/tools/quick-check.mjs` |
| All other tests pass | `node --test --test-skip-pattern="has no errors" tests/*.test.js` |
| Everybody walks the way their picture shows | `node workshop/tools/angles.mjs <mission>` |
| Legs fit how fast and how far people go | `node workshop/tools/steps.mjs <mission>` |
| Nothing goes through anything else | `node workshop/tools/clashes.mjs <mission>`. Compare the list with the one from `main`, and film whatever is new on it |
| Nobody twitches or flips | `node workshop/tools/flash.mjs <mission>`. Compare the list with the one from `main` |
| It isn't slower | `node workshop/tools/speed.mjs <mission>` |
| **It looks right** | `node workshop/tools/film.mjs <mission> "<scene>" sheet.png --every 3`, and then really look at the sheet |
| The documents still tell the truth | A new move, setting or tool gets its line in the README next to it. Change [status.md](status.md) if something is built now |
| The others know | Say in the pull request what changed outside your area, and how to see it |

The first two checks do the same as `npm run check` and `npm test`, in about 5 minutes instead of 40. A check that was cut off hasn't passed.
