# How everything moves

The rules for all movement, in every scenario. The moves in this folder follow them by themselves, and `npm run check` finds the places where a scene breaks them.

## The rules

1. **Everything gets going gently and stops gently.** Nobody is at full speed in one frame and still in the next.
2. **People have two speeds: usual and hurry.** Carter walks 2.4 metres a second, and `"hurry": true` is twice as fast, for running or whipping round. Whoever we see walking has a `pace` of their own in `stage.json`, so that their legs go at a natural rate: about 2 steps a second, and 3 when they run.
3. **Leave out `seconds` for `walk`, `look` and `slide`.** The game works out the time from the distance or the angle. Give `seconds` only to go slower, or to move a prop.
4. **Carter's head turns like a real one.** Off at once, slower towards the end, a hair too far and back. A small turn takes a third of a second, a quarter turn two thirds and a half turn 1.1. That is how it is in every room that is `lifelike`: Lot 13 and all new missions. In a `plain` mission, the original, turns are even and take about twice as long. `seconds` on a `look` doesn't make it a slow one: her eyes are there as soon as ever and stay on the thing, wherever it goes. So to follow somebody, `look` at them by name for as long as they move.
5. **People look where they walk,** 3 metres ahead in a `lifelike` room and 5 when they run, so that a winding way doesn't swing the view back and forth. They never look more than 45 degrees to the side while walking. The rest of a big turn happens standing still, before setting off or after stopping.
6. **Corners are round.** Put the places on the way in `via` and use one `walk` or `slide`. Two in a row stop in between.
7. **Cars bend, too.** Use one `drive` with `via`, never a `slide`. If the steering wheel turns more than an eighth of a turn, the bend is too sharp: start it earlier. Whatever is pushed on wheels needs a `push`.
8. **One move at a time turns the view.** The same goes for the place of a thing. A `look` waits until the `walk` is over.
9. **Sudden things stay sudden.** Drops, throws, crashes, slams and gunshots speed up until they hit, and stop dead. Use `fall`, `drop`, `throw`, `launch`, `ricochet`, `roll`, `charge`, `topple`, `shut`, `tumble` and `keel` for these, a `drive` that `crashes` or an `open` that `hits`, never a quick `slide` or `look`. Whoever gets up again after a fall does it with `rise`, which takes its time.
10. **The view moves as a body would move it.** The view goes 2.5 centimetres up and down, lowest as every other footstep lands, once a second, in time with the heels recordings. Someone who runs dips a little deeper, almost twice as often. `walk` does this by itself. In a `lifelike` room [her body adds a little more](#what-her-body-does-to-the-view), also by itself. No scene adds any bob, shake or zoom of its own.
11. **People are calm, and their body language is natural.** Somebody who stands about keeps still: slow breathing, a blink, once in a while a glance or one gesture. They don't sway, lean, nod or fidget. Only make them do more when the story says so: a `nod` for a greeting, a `notice` or a `gesture` when something happens near them. The game does all of this by itself, so no scene spells it out. A move that ends in a bang calls `stage.startle(at, power)`, and people near it flinch.
12. **Only the part that acts changes.** From one picture to the next, every pixel that has no reason to move stays exactly the same. A pose keeps the legs, feet and clothes of the standing picture, and only the arm and the head differ. A breath lifts the chest and shoulders by one pixel, holds, and lets go. This doesn't go for walking, running and falling, where all of someone moves.
13. **Nobody changes shape while they talk.** Their outline and size stay exactly the same: only the mouth moves, and now and then they blink. One clear pose, held still, is enough for a line.
14. **Gestures and talking run at 6 pictures a second, walking and fast moments at 12.** The screen shows 12, so each picture of a gesture stays for two. A gesture is a few clear poses, not many in-betweens: go there quickly, hold the pose for a second or more, and come back. Never piece a pose together from arms and heads that were cut out and turned.

## The numbers

They are in `pace.js`, for heads in `head.js`, and for cars in `drive.js` and `duck.js`, so changing one changes the whole game.

| | Usual | Hurry |
| --- | --- | --- |
| Walking | 2.4 metres a second, plus 0.6 seconds to get going and stop | Twice as fast |
| Turning the head | 0.22 seconds, plus 1 second for every 200 degrees | 1.4 times as fast |
| The same in a `plain` mission | 0.35 seconds, plus 1 second for every 100 degrees | Twice as fast |
| A hand reaching for something | 0.3 seconds, plus 1 second for every 1.5 metres; quickest after a third of the time. For somebody who comes walking (`onward`) 1 second for every 3 metres | Twice as fast |
| A hand opening a door | The handle is down after 0.4 seconds and the door gives just before; then 0.35 seconds, plus 1 second for every 75 degrees. For somebody who comes walking (`onward`) 1.3 times as fast | Twice as fast |
| Fastest turn at any moment | 360 degrees a second, `plain` 160 | 504, `plain` 320 |
| Driving | 7 metres a second, 3.5 seconds to get going or stop. With `speed`, that many kilometres an hour, and it gains or loses 3.5 metres a second each second | Twice as fast |
| Climbing out of a car | 1.7 seconds, after turning to the door | Twice as fast |
| Biggest change in turning from one frame to the next | 200 degrees a second, `plain` 60 | 392, `plain` 240 |

| Walk | Seconds | Turn | Seconds | In a `plain` mission |
| --- | --- | --- | --- | --- |
| 2 m | 1.4 | 15 degrees | 0.3 | 0.5 |
| 5 m | 2.7 | 45 degrees | 0.45 | 0.8 |
| 10 m | 4.8 | 90 degrees | 0.7 | 1.3 |
| 20 m | 8.9 | 180 degrees | 1.1 | 2.2 |

A walk takes longer if it starts or ends with a big turn. To time a sound, a ringing phone or a line to a walk, count back from these.

The turns are as fast as those of people who look round without any haste: in measurements they reached 280 degrees a second in a quarter turn and 430 in a half one ([Anastasopoulos and others, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4369292/)).

## What her body does to the view

In every room that is `lifelike`, `engine/lifelike.js` works out what a neck, a weight and lungs would make of what she does. It is only added to the picture. No scene asks for any of it, and moves don't notice it.

| When | What the view does | At most |
| --- | --- | --- |
| She stops, sits down or stands up | Sinks and nods forward, and comes back within half a second | About 3 cm and 1.2 degrees after a walk, 5 cm and 2 degrees after a run |
| The car brakes or goes round a bend | Tips forward, and leans into the bend with her head | 1.7 degrees when she brakes hard, 1.4 in the swing to the curb |
| The road | A small push every 5 to 14 metres, stronger the faster she drives | 4 mm |
| Something falls, breaks, goes off or slams within 9 metres | One short jolt away from it, over after a third of a second. Several at once are one | 1.5 degrees |
| She runs into a bend | Leans into it | 2 degrees |
| She stands about | Breathes, half a pixel up and down. The picture is only moved for that and not drawn again | 0.12 degrees |
| She ran | Breathes faster and deeper, and calms down over about 20 seconds | 0.4 degrees |
| She lies on the ground after `tumble` or `keel` | Holds her breath until she gets up | |
| She comes from the dark into the light, or the other way | Everything is too bright for about a second, or a little too dark | Twice as bright |

A move that ends in a bang calls `stage.startle(at, power)`, which jolts her too. `{ jolts: 0 }` is for what is loud but light. `stage.jolt(at, power)` is a blow that only she feels, and `stage.hitGround()` is for when she lands on the floor herself.

## Writing a new move

- Take the time from `t`, which goes from 0 to 1, and shape it with `ease.js`: `smooth` for a short movement, `steady` for a journey, `gravity` for a drop and `settle` for something knocked over. Never use plain `t` for something that starts or ends standing still.
- If a person makes the move, give it a `pace(stage, settings)` that returns the usual seconds from `pace.js`, or for a head from `headIn(stage.room)` in `head.js`, and leave its `seconds` without a default.
- If it makes a sound that has to fit how long it takes, as heels fit a `walk`, give it `sounds(stage, settings)`, a list of `[second, file]`, and `recordings(settings)`, the files it may need.
- Start from where things are now, never from where they ought to be.
