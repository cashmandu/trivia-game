# The shared standard

One page for all three of us and our Claudes, so that everything anybody adds looks, moves and runs like the rest. Read [the start page](README.md) first. Read this before you change a picture, a movement, a scene or the engine.

## How we work together

- **Everybody's design ideas are welcome.** A new color, room, person, joke or ending from Cashus, Garret or Granite goes in as they meant it. Nobody redesigns it for them.
- **How it moves and how fast it runs follows this page.** Whoever builds it, builds it this way. If something comes in that doesn't fit yet, it is redone to fit: same design, our movement and speed. Whoever redoes it says so in the pull request.
- **Leave it as good as you found it.** Before a pull request, look at the open ones and at the newest `main`, and fit in.
- **Pass on what you learned.** Whoever fine-tunes something by hand makes sure that nobody has to do it again. [How](#pass-on-what-you-learned).
- **Every edit of Lot 13's script goes through one page,** also when it is only a word. [How](story/mission-1/edit-the-lines.md).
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
3. **While someone talks, only the mouth and the eyes move.** In new scenes, **whoever looks somewhere turns the head and not the body** ([how](guides/animation.md#turning)). Leave the people who are there already as they are.
4. Gestures and talking use 6 pictures a second. Walking, running and falling use 12.
5. **Nobody flips from front to back.** They turn through their side views.
6. **A walk is 8 pictures, a run 4 to 8**, with two different steps, tied to the ground with `stride`, so that feet don't slide. **Legs go as fast as real ones:** about 2 steps a second, and 3 when they run. So someone with steps of 60 cm needs a `pace` of 1.2 metres a second, not the 2.4 of the camera. `steps.mjs` finds everyone whose legs don't fit how fast and how far they go.
7. **The picture of a walk fits the angle they walk at, as Carter sees it.** Someone who comes straight at her shows the front. `angles.mjs` finds every walk that doesn't fit. If there is no picture for an angle, let them walk another way, or have one made.
8. Everything starts and stops gently, except impacts. On an impact, sound, flash, pieces and shake of whatever was hit come in the same picture.
9. One move at a time turns the view. Leave out `seconds` for `walk`, `look` and `slide`. Carter's weight, her breath and every bang [show in the view by themselves](../moves/README.md#what-her-body-does-to-the-view). **Nothing bounces while somebody drives:** car and view lean in a bend, over and back once, and that is all.
10. Things that are not alive are 3D models in real sizes. People are flat pictures, 150 pixels for 1.8 m. **What Carter only holds is a flat picture too,** drawn with her hand round it, and 3D only while it lies, stands or falls in the room. [How](guides/animation.md#what-carter-holds). `tuning.mjs` finds what is still 3D in her hands.
11. Hands really touch what they hold. Look at the picture in which they do. Hands at work on a table, such as on a keyboard, are [a picture of their own](guides/animation.md#hands-at-work-on-a-table).
12. **Nothing changes hands in a jump.** Whoever takes something puts out a hand first, and the thing goes the whole way between the two. [How](guides/animation.md#handing-something-over).
13. **Carter is heard walking.** `"heels": true` on every `walk` of more than a step.
14. **Doors are opened by hand,** with the beat `through`, while she keeps walking.

Most of the numbers for this are filled in by the game itself: [what you don't have to write](../scenarios/README.md#what-you-dont-have-to-write).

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
| **Every check at once** | `npm run ready`. It finds out which missions you changed, runs everything on them and on `main`, and lists only what your change made worse. For a new mission, `npm run ready -- <mission> --everything` |
| Everything on its list is mended, or meant | Film the second it names. What is meant gets a line in the pull request that says why |
| It isn't slower | `npm run ready -- <mission> --speed`, with nothing else running |
| **It looks right** | `node workshop/tools/film.mjs <mission> "<scene>" sheet.png --every 3`, and then really look at the sheet |
| The documents still tell the truth | A new move, setting or tool gets its line in the README next to it. Change [status.md](status.md) if something is built now |
| The others know | Say in the pull request what changed outside your area, and how to see it |

`npm run ready` takes about 7 minutes for one mission and 12 for both, on a cloud computer. A check that was cut off hasn't passed. It runs these, and each can also be run alone, for one scene while you work on it:

| Tool | Finds |
| --- | --- |
| `quick-check.mjs` | Routes that don't play. The same as `npm run check`, much faster |
| The tests in `tests/` | What broke in the engine |
| `tuning.mjs` | Walks nobody hears, still mouths, people who never blink, things that jump from hand to hand or pop up, doors that open by themselves, hands that stop short of what they reach for, that bob while he points or gestures, that stay up too long or only come up when the words are over, gestures that come later than their words, towers that shrink at the end of an endless street, cars that stand still for a picture between two drives, steering wheels that first turn the wrong way, faces in the dark, people who turn into another drawing as they begin to talk, replies that give the answer away, 3D things in Carter's hands |
| `angles.mjs`, `steps.mjs` | People who walk one way and show another, legs that go too fast, feet that slide |
| `flash.mjs` | People who twitch or flip |
| `lines.mjs` | Lines that were changed in the game but not on [the script page](story/mission-1/edit-the-lines.md) |
| `clashes.mjs` | Things that go through each other, or fall wrongly, and parts of a car that stand still in front of its steering wheel |

## Pass on what you learned

A new scene should start where the last one ended. Everything we have fine-tuned by hand is worth nothing to the next scene if it only stands in that one's files. So when you have found something that would be right in **any** scene, a time, a distance, a size, a way to do it, take the first of these that is possible, in the same pull request:

1. **Make it happen by itself.** Add it to [`engine/finish.js`](../engine/finish.js), which fills in what a scene leaves out, or to the move or beat that does it. That is how walking speeds, mouths, clearer faces, footsteps and doors got there.
2. **Make a tool find it when it is missing.** Usually a few lines in [`workshop/tools/tuning.mjs`](../workshop/tools/tuning.mjs).
3. **Write it down here or in the guide it belongs to,** with the number and the reason.

Never leave it only in a chat, in a Claude's own memory or in a pull request: the other two Claudes read this repository and nothing else. And when your person corrects something, ask yourself which of the three would have saved them from it.

What already looks the way it should must not change by it. `"plain": true` keeps an older mission as it is.
