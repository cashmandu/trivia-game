# Start here

Everything about this game, for a person or a Claude who has never seen it. Read this page first. It takes five minutes, and at the end you will have built something. **Then read [the shared standard](standard.md)**, one page with what everything we add has in common: how it moves, how fast it runs, and what to check.

## What this is

A dark comedy trivia game in the browser, in pixel art. **You sit at a desk, wearing a headset.** On the big screen is what someone else sees, live. They are out there in trouble, they are not very bright, and they do exactly what you say. When they need to know something, you pick an answer. If it is wrong, you watch what it does to them. The disasters are the fun part.

In the first mission you are the Director of the CIA. Agent Carter is at a museum gala in Barcelona and has to bring home "Lot 13", and nobody will tell her what that is.

**That mission exists twice for now:** as Lot 13 (`scenarios/lot-13`), which we are working on, and as the original (`scenarios/gala`). **Every change names its version. If nobody names one, it is Lot 13.** [The whole rule](../CLAUDE.md#which-version-lot-13-unless-someone-says-otherwise).

**The whole game:** each mission is in another time. Lot 13 turns out to be a time machine, Carter gets lost in history, and every mission brings her closer to home. What it is all really about comes out at the end: [the plot of the whole game](story/whole-game.md).

It is made by three people, Cashus, Garret and Granite, each with a Claude of their own. They may not know Git, so their Claudes run the commands.

## The ten things to know before you touch anything

1. **`CLAUDE.md` has the rules.** Where a page in `docs/` says something else, `CLAUDE.md` is right.
2. **The engine never knows about a story.** A mission is one folder in `scenarios/`. No story's name, person or room ever appears in `engine/`, `moves/` or `interface/`.
3. **Work on a branch of your own.** Never push to `main`. A pull request is merged only when your person says so.
4. **Three areas, three owners.** Who owns what is in `CLAUDE.md`. Ask before you change something in another area.
5. **Plain JavaScript.** No packages, no build step, Node 20 or newer.
6. **Everything that changes while the game runs lives in `Stage.state`** and is plain data. No clock, no `Math.random` in there. [Why](guides/mechanics.md#from-files-to-picture).
7. **Claude draws no people and no places.** Ask for pictures, all of a person's at once. Until they arrive, things show as boxes with labels, and the game is playable. [How](guides/pictures.md).
8. **People are calm.** Only what acts changes from one picture to the next. This went wrong once and is now the first rule of [animation](guides/animation.md).
9. **Nothing gives an answer away**, and every wrong answer has a disaster of its own. In Lot 13 it costs one of three hearts, so each disaster has two endings: [Hearts](../scenarios/README.md#hearts).
10. **Check with your eyes.** `npm run ready` finds mistakes, not ugliness. Film the scene and look at it.

And whatever you have fine-tuned by hand, [pass it on](standard.md#pass-on-what-you-learned), so that the next scene starts with it.

## What to read for your job

| You want to | Read |
| --- | --- |
| Change anything at all | [The shared standard](standard.md) |
| Know the first mission | [Summary](story/mission-1/summary.md), one page. [Whole script](story/mission-1/script.md) |
| Read the newest lines of Lot 13 | [Carter from the Bronx](story/mission-1/carter-script.md), every line and action with its seconds |
| Know where the story goes | [The whole game](story/whole-game.md), [mission 2](story/mission-2-ice-age.md) |
| Know what is built and what isn't | [Status](status.md) |
| Make a new mission from a script | [From a script to a finished mission](guides/new-mission.md), then [`scenarios/README.md`](../scenarios/README.md) for every setting |
| Change a scene | [How the game works](guides/mechanics.md), `scenarios/README.md`, [`moves/README.md`](../moves/README.md) |
| Animate people, animals, hands or things | [How everything is animated](guides/animation.md) |
| Order or convert pictures | [Pictures](guides/pictures.md) |
| Change what people say or do in Lot 13 | [Edit the lines](story/mission-1/edit-the-lines.md): **every script edit goes through the script page**, and this says how to open it |
| Write lines for someone | [Character sheets](characters/README.md) |
| Make the game in another art style | [Style guide](guides/style.md) |
| Add a move or a feature | [How the game works](guides/mechanics.md#adding-a-move) |
| Know why something is the way it is | [Decisions](decisions.md) |
| Bring back an old question or scene | [Saved for later](story/mission-1/saved-for-later.md) |
| Use the tools or the original pictures | [`workshop/README.md`](../workshop/README.md) |

## Where things are

| Folder | Holds |
| --- | --- |
| `engine/` | Drawing, camera, light, timing, sound and the player that runs scenarios |
| `moves/` | Everything that can happen, one file each: walk, fall, throw |
| `interface/` | Desk, question panel, timer, subtitles, endings |
| `scenarios/<name>/` | One mission: `script.md`, `scenario.json`, `stage.json`, `map/`, `art/`, `audio/`, `models/` |
| `shared/` | Sounds, models and art for more than one mission, Carter's arms too |
| `tools/` | Checker, previewer, local server |
| `tests/` | Run with `npm test` |
| `scenario-ideas/` | A page where the three collect ideas for the gala, each under their own name. Not everything there is built or agreed |
| `docs/` | These pages |
| `workshop/` | Not part of the running game: tools for filming and pictures, original pictures, old scripts |

## Build something in ten minutes

This makes a tiny mission of your own and breaks nothing. Do it before your first real task.

**1. Make sure everything works.**

```
npm run check -- _template
```

It should say `✓ _template: every route plays`. The "to do" lines under it are fine: they only say that there is no art yet.

**2. Copy the template and play it.**

```
npm run new-scenario -- my-test
npm start
```

Open `http://localhost:8080/?scenario=my-test`. No browser? Film it instead:

```
node workshop/tools/film.mjs my-test gate gate.png
```

`gate.png` is now a sheet with two pictures for each second of the scene.

**3. Change what happens.** Open `scenarios/my-test/scenario.json`. In the scene `shield`, the knight throws his shield. Let a bell fall on Pip instead. In `scenarios/my-test/stage.json`, add this to `things`:

```json
"bell": { "size": [1.2, 1.2, 1.2], "shape": "box", "at": [0, 5, 2.6], "color": "#bb7b44" }
```

and in `scenario.json`, replace the `beats` of `shield` with this:

```json
"beats": [
  { "speaker": "knight", "line": "Time is up." },
  { "move": "look", "at": "bell" },
  { "move": "swing", "thing": "bell", "degrees": 6, "times": 2, "seconds": 0.8 },
  { "move": "fall", "thing": "bell", "onto": "camera", "seconds": 0.9 },
  { "move": "cover", "with": "dark", "seconds": 0.2 },
  { "move": "tumble" }
]
```

**4. Check it and look at it.**

```
npm run check -- my-test
node workshop/tools/film.mjs my-test shield shield.png
node workshop/tools/timeline.mjs my-test shield
```

**5. Break it on purpose.** Change `"onto": "camera"` to `"onto": "nowhere"` and check again. The checker tells you what is wrong in plain words. That is how you work here: change, check, look.

**6. Clean up.** Delete `scenarios/my-test`, `gate.png` and `shield.png`. They were never committed.

## Commands

| Command | What it does | How long |
| --- | --- | --- |
| `npm start` | Runs the game at `localhost:8080`, with the previewer at `/tools/preview.html` | |
| `npm run check -- <name>` | Finds mistakes in one scenario and plays all its routes | Seconds for a small one, several minutes for a whole mission, over 20 on a slow cloud computer |
| `node workshop/tools/quick-check.mjs <name>` | The same check, much faster. Without a name: all scenarios | 1 to 2 minutes for a whole mission |
| `npm test` | Tests everything, all scenarios too | As long as checking all of them |
| `node --test --test-skip-pattern="has no errors" tests/*.test.js` | All tests but the ones that play every route | About a minute |
| `npm run ready` | **Before every pull request.** Runs every check on what you changed and on `main`, and lists only what your change made worse | About 7 minutes a mission |
| `node workshop/tools/film.mjs <name> "<scene>" <file>` | Films a scene as a sheet (`.png`) or a video (`.mp4`) | Seconds |
| `node workshop/tools/timeline.mjs <name> "<scene>"` | What happens when, second by second | Seconds |

On a cloud computer use the fast ones, `quick-check.mjs` without a name and the tests without the routes. Together they check the same.

## If you are stuck

- **A thing isn't there:** it is `hidden`, behind the camera, or in another room. Film the scene and look.
- **Everything is black:** the room has no lamp, or a `cover` with `dark` is still on. Going to a new `room` clears it.
- **Someone slides without moving their legs:** their picture has no `walk` or `cross` look.
- **It works in a test but not on screen:** what you added isn't in the `state` getter of `engine/stage.js`, so the painters never hear of it.
- **A hand stops short:** it is more than 0.65 m from the shoulder.
- **The checker complains about a turn:** two moves turn the view at once, or `seconds` is too short. Leave `seconds` out.
