# What is built, planned and missing

As of 24 December 2026, evening. **Change this page in the same pull request that changes what it says.** When it disagrees with the game, the game is right.

## The first mission exists twice

| Version | Where | Goal | State |
| --- | --- | --- | --- |
| **"Lot 13"**, the newest story | `scenarios/lot-13`<br>http://localhost:8080/?scenario=lot-13 | Bring home a tanning bed that turns out to be a time machine | **Playable** from start to end, 9 questions |
| "The Last Lot", the first story | `scenarios/gala`<br>http://localhost:8080/?scenario=gala | Find the buyer and stop a weapons shipment | **Playable** from start to end, 9 questions |

Run `npm start`, open http://localhost:8080 and choose one. The addresses in the table go straight to it. The winning answers are the same in both: B, D, A, C, B, D, B, A, C.

The game opens on a start screen with a button for each folder in `scenarios/`. Reload the page to come back to it.

**Lot 13 brings both stories together:** the new plot, and the questions of "The Last Lot". Garret's questions are in it word for word. [The whole script](story/mission-1/script.md), and [one page about it](story/mission-1/summary.md).

**So where do changes go?** Lot 13 has its own copies of the gala's rooms, pictures and questions, so a change to one doesn't reach the other.

- A mistake that is in both: mend it in both, in the same pull request.
- A new idea for the first mission: Lot 13, because that is the newest story. Which plot wins is Cashus's choice, so ask before you change the story itself.
- `scenarios/gala` stays in the repository as the first story. Don't delete it, and don't turn it into Lot 13.

There was an earlier Lot 13 with a gold makeup compact in a small case instead of the bed. It isn't in this repository and won't come in. What it had and the bed version doesn't is [saved with all its lines](story/mission-1/saved-for-later.md#dropped-from-lot-13).

## Open work of others

Look at the [open pull requests](https://github.com/cashmandu/trivia-game/pulls) before you start.

## Missing in the first mission

| What | Whose area | Until then |
| --- | --- | --- |
| Voices for everybody | Not decided who | Subtitles, with mouths that move for as long as the line takes |
| A sound for gunshots, and for a few other things. `npm run check` lists them as "to do" | Shared sounds: Granite | Silence |
| The auctioneer with an open jacket in every pose, and the buyer running left. [The exact words for them](../workshop/pictures/still-wanted.md) | Cashus makes the pictures | His jacket changes, the case changes hands |
| For Lot 13: the buyer pushing the bed, [same page](../workshop/pictures/still-wanted.md#the-buyer-pushing-the-tanning-bed) | Cashus makes the pictures | He runs behind it with swinging arms |
| Questions that a version leaves out | Cashus says when | [Saved with all their lines](story/mission-1/saved-for-later.md) |

## Not built at all

- Every mission after the first. The opening of [mission 2](story/mission-2-ice-age.md) is written, the rest is ideas in [the whole game](story/whole-game.md).
- Typed answers and numbers. They go in `interface/question-types/`.
- Unlocking, and going from one mission to the next. The start screen only lists what is there.
- Rules that change between missions.
- A version on the internet. The game runs from a small server on your own computer.

## What the engine can do since this week

Newer than most of the game, so older scenes don't use it yet. All of it works in any mission. To see most of it at work, play Lot 13. How: [`scenarios/README.md`](../scenarios/README.md), [`moves/README.md`](../moves/README.md).

- **Takes:** moments worked out picture by picture, for bodies and things that touch.
- **A tunnel through time**, with a picture at its end, and the way in and out of it (`tunnel`, `warp`, `swallow`).
- **Real mirrors** on cars, **puddles** that reflect, **steam**, **stains** and things that fall and stay lying.
- **Pushing things on wheels**, round corners and down ramps, by somebody else or by Carter with both hands (`push`), and **lying back** (`recline`).
- **Numbers and names on things** that move with them (`signs` with `on`), and lettering that is ornate up close and clear from afar.
- **Dark patches under people's feet** (`soles`), so they stand on the floor and not over it.
- **Weight:** cars that sink on their springs, things that dangle from a hand, curtains that gather, wheels that slip.
- **Carter's hands** close round door levers, wheels and small things, and her arms follow her shoulders.
- **People** turn through their side views, run, and look back over a shoulder.
- **Seated guests** in real chairs, seen from any side.
- **Phrases picked at random**, as at the museum door.
