# What is built, planned and missing

As of 24 December 2026, evening. **Change this page in the same pull request that changes what it says.** When it disagrees with the game, the game is right.

## The first mission exists three times

| Version | Where | Goal | State |
| --- | --- | --- | --- |
| "The Last Lot" | `scenarios/gala` | Find the buyer and stop a weapons shipment | **Playable** from start to end, 9 questions. Open `/?scenario=gala` |
| "Lot 13", gold compact | `scenarios/lot-13` | Bring home a small locked case. In it is a makeup compact that turns out to be a time machine | **Finished, being merged.** Until the folder is there, it isn't in yet. 9 questions, playable from start to end. Then open `/?scenario=lot-13`. Winning answers: B, D, A, C, B, D, B, A, C |
| "Lot 13", tanning bed | [the script](story/mission-1/script.md) | Bring home a tanning bed. Same machine, another shape | **Planned.** This is the newest story. It is being built outside this repository and isn't in any folder here |

`npm start` shows a button for each playable mission.

The plan is that the tanning bed version becomes *the* first mission, with Garret's questions word for word. How the versions are put together is Cashus's choice, so don't merge stories or delete a version by yourself.

**So where do changes go?** A mistake in a scene goes into the version it is in. If both have the scene, say so in the pull request: `lot-13` has its own copies of the gala's rooms, pictures and questions, and a change to one doesn't reach the other.

## About to be merged

These are finished and tested, and come in one after the other. The guides describe them already.

- **`scenarios/lot-13`**, and with it the moves `drop`, `fly`, `hang`, `pull`, `roll`, `steam`, `swallow`, `swell`, `warp`, and settings for weight, tunnels, puddles and steam.
- **The concierge's new question** in the gala: a greeting in one of ten languages. It brings takes (`act`) and phrases picked at random (`pools`). Until then the gala asks what "Qanoq ateqarpit?" means.
- **New pictures of people**: walks, runs and poses of the captain, the buyer, the dealer, the valet and the museum guard.
- **Repaired pictures of the seated bidders**, who then raise one arm and no longer three.
- **A quicker start.**

## Open work of others

Look at the [open pull requests](https://github.com/cashmandu/trivia-game/pulls) before you start. When this was written, Garret was rebuilding the gala's coatroom, with twelve separate delegates instead of four groups. The coatroom of the tanning bed version waits for that.

## Missing in the first mission

| What | Whose area | Until then |
| --- | --- | --- |
| Voices for everybody | Not decided who | Subtitles, with mouths that move for as long as the line takes |
| A sound for gunshots, and for a few other things. `npm run check` lists them as "to do" | Shared sounds: Granite | Silence |
| The auctioneer with an open jacket in every pose, and the buyer running left. [The exact words for them](../workshop/pictures/still-wanted.md) | Cashus makes the pictures | His jacket changes, the case changes hands |
| For the tanning bed: the buyer pushing it, [same page](../workshop/pictures/still-wanted.md#the-buyer-pushing-the-tanning-bed) | Cashus makes the pictures | He runs behind it with swinging arms |
| Questions that a version leaves out | Cashus says when | [Saved with all their lines](story/mission-1/saved-for-later.md) |

## Not built at all

- Every mission after the first. The opening of [mission 2](story/mission-2-ice-age.md) is written, the rest is ideas in [the whole game](story/whole-game.md).
- Typed answers and numbers. They go in `interface/question-types/`.
- A main menu, unlocking, and going from one mission to the next.
- Rules that change between missions.
- A version on the internet. The game runs from a small server on your own computer.

## What the engine can do since this week

Newer than most of the game, so older scenes don't use it yet. All of it works in any mission. Some of it comes with [what is about to be merged](#about-to-be-merged). How: [`scenarios/README.md`](../scenarios/README.md), [`moves/README.md`](../moves/README.md).

- **Takes:** moments worked out picture by picture, for bodies and things that touch.
- **A tunnel through time**, with a picture at its end, and the way in and out of it (`tunnel`, `warp`, `swallow`).
- **Real mirrors** on cars, **puddles** that reflect, **steam**, **stains** and things that fall and stay lying.
- **Weight:** cars that sink on their springs, things that dangle from a hand, curtains that gather, wheels that slip.
- **Carter's hands** close round door levers, wheels and small things, and her arms follow her shoulders.
- **People** turn through their side views, run, and look back over a shoulder.
- **Seated guests** in real chairs, seen from any side.
- **Phrases picked at random**, as at the museum door.
