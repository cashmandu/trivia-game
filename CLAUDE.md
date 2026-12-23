# Working on this game

A first-person browser trivia game. The player sits at a desk and advises someone on a live feed. Three people work here, each with their own Claude, so these rules keep our work fitting together.

## The one big rule

**The engine never knows about a story.** A new scenario is one new folder in `scenarios/`, with no changes anywhere else. If a story needs something the game cannot do, add it as a reusable piece that any scenario could use, never as a special case.

## Where things go

| Folder | Holds |
| --- | --- |
| `engine/` | Drawing, camera, light, timing, sound playback and the player that runs scenarios |
| `moves/` | Reusable actions such as walk, fall and throw, one file each |
| `interface/` | Desk, desk items, question panel, timer, subtitles and endings |
| `shared/` | Sounds and art that more than one scenario uses |
| `scenarios/<name>/` | `script.md` (the story), `scenario.json` (what happens), `stage.json` (rooms and things), `art/`, `audio/` |
| `tools/` | Checker, previewer, local server and the new-scenario command |
| `tests/` | Tests, run with `npm test` |

## Turning a script into a scenario

1. Run `npm run new-scenario -- <name>` and put the script in `script.md`, word for word.
2. Write `scenario.json` and `stage.json` following `scenarios/README.md`. Build every action from moves in `moves/`.
3. Leave out art you do not have. Things without art show as labelled boxes, so the scenario is playable at once.
4. Run `npm run check -- <name>` until nothing is left to fix. Then play it, or jump around in the previewer.
5. Replace boxes with art and add voices, a few at a time.

Never write an action as prose in the JSON. If no move fits, first try combining moves. If that fails, add a move: copy a similar file in `moves/`, list it in `moves/index.js`, and give it a general name (`fall`, not `pianoDrop`).

## Pixel art rules

- The screen is 480 x 270 and the feed is 320 x 180, copied 1:1 onto it. Only the finished screen is scaled, by whole numbers.
- One solid colour per pixel. No blur, smoothing or see-through pixels. Draw with `Surface`, never with canvas shapes.
- The picture updates 12 times a second. Timers count real seconds.
- The camera is steady: no head bob, shake, zoom or lens changes. Eyes are 1.6 m up with a 76 degree view.
- Sizes and positions are in metres, so things keep their size and place from scene to scene.
- Draw art at about the size it appears when closest to the camera.
- Never show the face or body of the person on the feed, reflections included. Hands are fine.

## Story rules

- Every wrong answer has its own disaster, caused by that answer. Running out of time has its own too.
- Never hint at right or wrong when the player commits. The spoken reply sounds just as confident either way.
- Let the situation raise the question before the panel appears.
- Clues are on the player's desk, not in the hands of the person on the feed.
- Characters take ridiculous things seriously. After a disaster, show the answer and one dry, sarcastic line.
- Use a timer only when the situation is urgent.

## Not built yet, on purpose

- Only multiple choice works. Typed answers and numbers go in `interface/question-types/` later.
- Rules that change from one scenario to another are parked.
- There is no main menu, and no way to unlock or link scenarios.

## Working together

- Work on a branch and open a pull request. Do not push to `main`.
- Keep each pull request to one thing, and say how to see it, such as "previewer, gala, sunflower".
- Before opening it, run `npm run check` and `npm test`. Both must pass.
- Changing something another person owns is fine when needed. Say so in the pull request and ask them to review it.
- Changes to the scenario format, `engine/config.js` or this file affect everyone, so agree on them first.
- Plain JavaScript, no build step and no packages. Ask everyone before adding one.

**Who owns what (a draft, not agreed yet):**

| Person | Owns |
| --- | --- |
| Cashus | `engine/` and `moves/` |
| Person 2 | `scenarios/gala/`, its art, and the checker |
| Person 3 | `interface/`, `shared/` sounds, and the previewer |
