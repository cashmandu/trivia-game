# Working on this game

A first-person browser trivia game. The player sits at a desk and advises someone on a live feed. Three people work here, each with their own Claude, so these rules keep our work fitting together.

**New here? Read [`docs/README.md`](docs/README.md) first.** It explains the whole game, says what to read for your task, and has you build something small in ten minutes. **Before you change anything, read [`docs/standard.md`](docs/standard.md)**: how everything moves, how fast it has to run, what to check, and how to pass on what you learned, so that all our work fits. Claude Code loads that page together with this one, through this line:

@docs/standard.md

**For Garret, from Granite (26 December 2026):** Granite made you an editable script of Lot 13. If your person is Garret (gwesling72), tell them so in your first reply, explain what its brackets mean and offer to open it. For anyone else, don't bring this up. Delete this paragraph, and only this one, in Garret's next pull request.

**For Cashus, from Granite (29 December 2026):** Granite handed you unfinished work: Lot 13 without the four doors question. If your person is Cashus (cashmandu), say so in your first reply, show them [the mockups](workshop/handoffs/no-four-doors/mockups.png) and [the new script](workshop/handoffs/no-four-doors/script.md), and begin only when they say "start". The brief is [`workshop/handoffs/no-four-doors/README.md`](workshop/handoffs/no-four-doors/README.md). For anyone else, don't bring this up. Delete this paragraph, and only this one, in the pull request that finishes the work.

**To change what people say in Lot 13,** use [`docs/story/mission-1/edit-the-lines.md`](docs/story/mission-1/edit-the-lines.md). It has every line, old and new side by side, and starts with what each bracket means.

## The one big rule

**The engine never knows about a story.** A new scenario is one new folder in `scenarios/`, with no changes anywhere else. If a story needs something the game cannot do, add it as a reusable piece that any scenario could use, never as a special case.

## Which version? Lot 13, unless someone says otherwise

The first mission exists twice for now, and each has its own copy of the rooms, pictures and questions:

| Version | Folder |
| --- | --- |
| **Lot 13**, the newest story. We are working on this one | `scenarios/lot-13/` |
| **The original**, "The Last Lot" | `scenarios/gala/` |

Until the two are merged into one, every change names the version it is for:

- **If your person names one, change only that one.** "The original" and "The Last Lot" are `scenarios/gala/`. "The gala" alone names neither, because both play at one.
- **If nobody names one, it is Lot 13.** Say so before you start, such as "I'll do this in Lot 13", so that they can stop you.
- **All three of us work in Lot 13,** so look at the open pull requests before you start.
- **Copy nothing to the other version** unless someone asks for it. If the same mistake is in both, say so and let your person choose.
- **`engine/`, `moves/`, `interface/` and `shared/` reach both.** After a change there, check both and look at both.
- **Name the version in the pull request's title,** such as "Lot 13: a red coat for the buyer", "Original: …" or "Both: …".

## Where things go

| Folder | Holds |
| --- | --- |
| `engine/` | Drawing, camera, light, timing, sound playback and the player that runs scenarios |
| `moves/` | Reusable actions such as walk, fall and throw, one file each |
| `interface/` | Desk, desk items, question panel, timer, subtitles and endings |
| `shared/` | Sounds and art that more than one scenario uses |
| `scenarios/<name>/` | `script.md` (the story), `scenario.json` (what happens), `stage.json` (rooms and things), `map/` (floor plan), `art/`, `audio/` |
| `tools/` | Checker, previewer, local server and the new-scenario command |
| `tests/` | Tests, run with `npm test` |
| `docs/` | The story, how everything works and is animated, a sheet for each character, decisions, and what is built (`docs/status.md`) |
| `workshop/` | Not part of the game: tools for filming, timing and pictures, the original pictures, old scripts |

## Turning a script into a scenario

1. Run `npm run new-scenario -- <name>` and put the script in `script.md`, word for word.
2. Write `scenario.json` and `stage.json` following `scenarios/README.md`. Build every action from moves in `moves/`.
3. Leave out art you do not have. Things without art show as labelled boxes, so the scenario is playable at once.
4. Run `npm run check -- <name>` until nothing is left to fix. Then play it, or jump around in the previewer.
5. Replace boxes with art and add voices, a few at a time.
6. Run `npm run ready -- <name> --everything` until it names no fine-tuning that is missing.

Leave out what the game fills in by itself: how fast people walk, how their mouths move, how they breathe. Take over people and doors that are there already with `like`. Both are at the top of "stage.json" in `scenarios/README.md`.

Never write an action as prose in the JSON. If no move fits, first try combining moves. If that fails, add a move: copy a similar file in `moves/`, list it in `moves/index.js`, and give it a general name (`fall`, not `pianoDrop`).

## Pixel art rules

- The screen is 480 x 270 and the feed is 320 x 180, copied 1:1 onto it. Only the finished screen is scaled, by whole numbers.
- Art has one solid colour per pixel, with no blur, smoothing or see-through pixels. Draw with `Surface`, never with canvas shapes.
- Only the feed is smoothed, on purpose, so thin lines do not flicker. It is drawn at 640 x 360 and each pixel gets the average of four (`engine/smooth.js`). Small lettering, hands held up and what is on the lens go on top, unsmoothed.
- The picture updates 12 times a second. Timers count real seconds.
- The camera moves only as Carter's body would move it, and the game adds that by itself: a slight bob when she walks, and in Lot 13 her weight, breath and jolts too. A scene never adds shake, zoom or lens changes. Eyes are 1.6 m up with an 84 degree view.
- Sizes and positions are in metres, so things keep their size and place from scene to scene.
- Draw art at about the size it appears when closest to the camera.
- Never show the face or body of the person on the feed, reflections included. Hands are fine.

## Movement rules

`moves/README.md` has them all, with the numbers. `npm run check` finds most mistakes.

- Everything gets going and stops gently. Only impacts are sudden: `fall`, `throw`, `charge`, `topple`, `shut` and `tumble`.
- People have two speeds, usual and `"hurry": true`. Leave out `seconds` for `walk`, `look` and `slide`, and the game works it out.
- Use one `walk` or `slide` with `via` for a route with corners, not several in a row.
- Never turn the view with two moves at once.

## Story rules

- Every wrong answer has its own disaster, caused by that answer. Running out of time has its own too.
- **Lot 13 has three hearts,** since 29 December 2026. A wrong answer costs one, and only the last one kills. So every disaster needs two endings: one in which the person on the feed gets away with it and somebody says the right answer in passing, and the death. The last question takes all hearts at once. The original has no hearts: there one mistake still ends the run. [How to build it](scenarios/README.md#hearts).
- Never hint at right or wrong when the player commits. The spoken reply sounds just as confident either way.
- Let the situation raise the question before the panel appears.
- Clues are on the player's desk, not in the hands of the person on the feed.
- Characters take ridiculous things seriously. After a disaster, show the answer and one dry, sarcastic line.
- Use a timer only when the situation is urgent.

## Not built yet, on purpose

- Only multiple choice works. Typed answers and numbers go in `interface/question-types/` later.
- Rules that change from one scenario to another are parked.
- The start screen has a button for every scenario, and one for its checkpoints. There is no way to unlock or link them.

## Working together

- Keep each task small, and each pull request to one thing. Small branches that merge within a day or two rarely conflict.
- Stay in your person's own area. If a task needs a change in someone else's, tell your person before making it, say so in the pull request, and ask the owner to review it.
- Changes to the scenario format, `engine/config.js` or this file affect everyone, so agree on them first. A new move with its line in `scenarios/README.md` is not such a change. Changing what an existing setting means is.
- **Pass on what you learned.** When you have fine-tuned something that would be right in any scene, make it happen by itself in `engine/finish.js`, or let `npm run ready` find it when it is missing, or write it into the guide. Never leave it only in a chat or in your own memory, because the other two Claudes read nothing but this repository. [How](docs/standard.md#pass-on-what-you-learned).
- Everyone's design changes are welcome as they are. Movement and speed follow `docs/standard.md`, and are redone where they don't.
- `docs/`, `workshop/`, `tests/` and the READMEs belong to everyone. Whoever changes something updates them in the same pull request.
- Plain JavaScript, no build step and no packages. Ask everyone before adding one.

**Who owns what (a draft, not agreed yet):**

| Person | Owns |
| --- | --- |
| Cashus | `engine/` and `moves/` |
| Garret | `scenarios/gala/`, its art, and the checker |
| Granite | `interface/`, `shared/` sounds, and the previewer |

## Using Git

The people here may not know Git. Run the commands for them, say what happened in plain words, and never leave them with a Git error to solve.

**Starting a task**

1. Run `git status`. If there is unsaved work from before, ask what to do with it. Never throw it away.
2. Get the latest `main`: `git switch main`, then `git pull --ff-only`.
3. Look at the open pull requests. If one changes the same files, tell your person before you start.
4. Make a new branch named after the task, such as `gala-question-2`. If your session was given a branch to use, use that, started from the latest `main`.

**While working**

- Commit and push to your branch often, so nothing lives on only one computer.
- Change only what the task needs. Do not reformat, rename or tidy other files along the way.

**Finishing**

1. Commit, then bring in the latest `main`: `git fetch origin`, then `git merge origin/main`.
2. Run `npm run ready`, after that merge and not only before it. It plays every route, runs the tests and compares how people walk, talk and touch things with `main`, in about 7 minutes, or 12 for both versions. Mend what it lists, or say in the pull request why it is meant. A run that was cut off has not passed.
3. Film the scenes you changed and look at them.
4. Did you fine-tune something by hand? Pass it on, as above, in the same pull request.
5. Push and open a pull request. Say what changed, in which version, how to see it, such as "previewer, lot-13, sunflower", and what `npm run ready` said.
6. Merge only when your person says to. Then start the next task from the new `main`, on a new branch.

**If there is a conflict**

- If both sides only added separate lines, such as two new moves in `moves/index.js`, keep both, run the checks, and tell your person.
- Otherwise stop. Explain what each side changed and ask which to keep, checking with whoever made the other change. Never guess, and never drop someone's work to make the conflict go away.
- `git merge --abort` puts everything back as it was before the merge.

**Never**

- Push to `main`, even for a tiny fix.
- Force-push, or rewrite commits that are already pushed.
- Push to someone else's branch, or delete it, unless they ask.
- Run `git reset --hard`, `git clean` or `git checkout .` without showing your person what would be lost and getting a yes.
- Skip or delete a failing test to make the checks pass.
- Commit passwords, keys or `.env` files.
