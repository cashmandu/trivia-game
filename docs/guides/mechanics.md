# How the game works

For a Claude (or a person) who is going to build, change or rebuild anything. It explains what every mechanic does, where it lives and how to add more. Three files go deeper, and this one doesn't repeat them:

- [`scenarios/README.md`](../../scenarios/README.md): every setting of every file, with examples. This is the reference while you write a scenario.
- [`moves/README.md`](../../moves/README.md): the rules and numbers of all movement.
- [`animation.md`](animation.md): how people, animals and hands are animated.

What is built, what is only planned and what is still missing is in [`status.md`](../status.md).

## What the player does

The player sits at a desk and never leaves it. On the big screen is a live view through the eyes of someone out in the world. They run into a question, the player picks an answer, the player's character says it out loud with full confidence, and the person on the feed acts on it. The player only finds out whether it was right by watching what happens.

| The player can | How |
| --- | --- |
| Answer | Click, or press A to D or 1 to 4 |
| Pick up the phone, open or close a letter | Click it, or press space or enter |
| Pause | Escape, or the Menu button in the corner. It also pauses when the tab is hidden |
| Start from a checkpoint | Pick one in the menu, or under the mission on the start screen |
| Restart after a disaster | Pick the last words before the question, or the beginning. In a mission with hearts, the beginning of the chapter in place of the question |

## The one big rule

**The engine never knows about a story.** Code never contains the name of a scenario, a person or a room. A story is data in `scenarios/<name>/`. If a story needs something new, build a general piece that any story could use, and give it a general name.

## From files to picture

| Step | What happens | Where |
| --- | --- | --- |
| 1 | The page fetches `scenario.json`, `stage.json` and every picture, model and recording they name | `engine/main.js`, `load.js`, `assets.js` |
| 2 | A `Game` holds four parts: the `Player` (story), the `Stage` (room), the `Desk` and the drawing | `engine/game.js` |
| 3 | 12 times a second the game moves on by 1/12 second. The player runs the current beat, and moves change the stage | `engine/player.js`, `beats.js`, `moves/` |
| 4 | The stage moves everything that goes on by itself: carried things, loose bits, fish, breathing, blinking | `engine/stage.js`, `idle.js`, `body.js` |
| 5 | The feed is drawn from the stage at 640 x 360 and averaged down to 320 x 180. Whoever is `crisp` stays clearer | `engine/renderer.js`, `smooth.js`, `crisp.js` |
| 6 | Desk, monitors, feed, question and subtitles go together on one 480 x 270 screen, which is scaled by whole numbers | `interface/draw.js`, `engine/screen.js` |

Drawing a picture takes longer than 1/12 second, so three painters draw at the same time, each in a web worker of its own. Every picture is shown two pictures after its moment, or three on a slow computer. That keeps movement even (`engine/painters.js`). If workers can't start, the game draws the feed itself, unsmoothed.

The same `Game` runs in the browser, the previewer, the checker and the tests. That only works because of these rules:

- **Everything that changes lives in `Stage.state`** and is plain data: numbers, strings, lists, maps. It is copied to the painters with `structuredClone`, and copied again for checkpoints. No functions, no references to files.
- **Nothing depends on the real clock or on `Math.random`.** Use `stage.time`, and `scatter(seed, n)` from `engine/lens.js` for numbers that look random. The same moment then always gives the same picture, in every painter.
- **Nothing in `engine/`, `moves/` or `interface/` needs a browser**, except the few files that say "Browser only" at the top.
- **Plain JavaScript, no packages, no build step.**

## The story

A scenario is a set of named scenes. A scene plays its `beats` in order and then does one thing: goes to the `next` scene, asks a `question`, or ends with a `result`.

| Mechanic | How it behaves |
| --- | --- |
| **Lines** | Subtitles show for as long as the recording lasts, or 2.9 words a second without one. A quarter second of silence follows each |
| **Moves** | Something in the room happens. See [What the world can do](#what-the-world-can-do) |
| **Together, in order** | Beats can run at the same time. The next one waits for the slowest |
| **Background chatter** | People chat on, small and dim, until something else is over, such as a phone call. How much is heard depends on how fast the player is |
| **Waiting for the player** | `waitFor` holds the story until the phone is picked up or a letter was read. It counts if that already happened |
| **Text on black** | The silent opening, line by line |
| **Random phrases** | A pool of lines, such as a greeting in one of ten languages. One is picked per run, and everything that mentions it agrees |

### Questions

- **No timer:** the room freezes completely until the player answers.
- **Timer:** starts after the last word, with a number and a bar. The room goes on, and the `waiting` beats repeat so that people look impatient. When time is up, it goes to a scene of its own, which counts as a wrong answer.
- **After an answer** the player's character says the `reply`. It is delivered in exactly the same way whether it is right or wrong.
- **Each option goes to a different scene.** The checker insists on it, because every wrong answer has a disaster of its own.
- Multiple choice, two to four options, is the only kind so far. A new kind is a new file in `interface/question-types/` with the same functions as `multiple-choice.js`: `resolve`, `correctAnswer`, `allAnswers`, `problems`, `layout`, `draw`, `click` and `key`.

### Endings and restarting

- `failure` cuts to black for 1.2 seconds, then shows the question, the right answer and one dry line (`explanation`).
- Then the player picks between the checkpoint and the beginning. The checkpoint is set by itself: the last spoken line before the question, with the room and the desk exactly as they were. So end every lead-up with a line that works as a way back in.
- `success` shows its `report`. `unfinished` is for a story that isn't written to the end yet.
- A question where nobody dies has all its options lead on to the same later scene, through a scene of their own.

### Hearts

A mission can say `"hearts": 3`. Then a wrong answer costs one heart, and only the last one ends the run. Without it nothing changes.

| What | How | Where |
| --- | --- | --- |
| The rules | A heart breaks when a `heart` beat says so. One question costs one at most. `all` puts every heart at stake in the next question. They are part of every checkpoint | `engine/hearts.js` |
| Two endings for one disaster | The beat `spared` leaves the scene for another one if a heart will be left. Otherwise the scene plays on to the death | `engine/beats.js`, `Player.play` |
| Where to start again | At the last scene with a `chapter`, with all hearts | `Player.tryAgain` |
| How they look | A heart goes white in the picture of the blow, cracks, and its halves fall off the feed. The last one beats, faster while a timer runs. One that comes back fills up from the bottom | `interface/hearts.js` |
| The sound | `shared/sounds/heart-breaks.mp3` and `heart-comes-back.mp3`, by themselves | |
| Checking | The checker loses enough hearts on the way to play every ending. Where too few questions come before one of them, it begins with fewer. It names those, and wrong answers that cost nothing | `engine/autoplay.js` |

How to write them: [Hearts](../../scenarios/README.md#hearts).

### Checkpoints

The menu lists every scene of the right way through, and the last words before each question. There is a line for each question, with what follows it.

- **Nobody keeps the list.** It is worked out from `next` and the right answers in `scenario.json` (`checkpointsOf` in `engine/checkpoints.js`), so it follows when a scene is added, moved or renamed.
- **Everything is where it would be.** A second game without sound or picture plays the mission up to there, with the right answers, and keeps a copy of how everything stands at each checkpoint. A test plays on from each of them and compares.
- Getting to the end of a long mission takes a few seconds, once after loading. It is only worked on while the list or the menu is open, so it never slows the running game down.
- **The menu gives no answers away.** The scene right after a question is called "Right answer". All others show their names, so don't give an answer away in one.
- **"Deaths" at the top turns to every wrong answer.** A click starts the disaster at once, just as if the player had answered wrong there. It is red where the person on the feed dies, and the line at the bottom says which answer it is. This page makes itself too (`mistakesOf`). It names scenes and not answers, but whoever looks through it can work out what is right.
- **The hearts next to that say with how many to start:** all of them or one. Scenes start with all and deaths with one, until somebody picks. So the same button shows both endings of a disaster, one with one heart and the other with three. A disaster with no death yet says so: with one heart, the story goes on there with none left.

## The desk

| Thing | What it does | Where |
| --- | --- | --- |
| **Phone** | Rings until it is clicked. The story can wait for `phone.answered`, and hang up | `interface/desk-items/phone.js` |
| **Letter** | An invitation, a file, a page of a catalogue. Arrives, blinks, opens and closes as often as wanted | `interface/desk-items/letter.js` |
| **Start screen** | A button for every scenario on the big screen, one for its checkpoints under it, and the side monitors of the one that is chosen. The words are its `title` and `about` | `interface/start-screen.js` |
| **Menu** | The checkpoints of the mission, while the game stands still | `interface/checkpoint-menu.js` |
| **Side monitors** | A title and a few lines or a picture. Background only | `interface/draw.js` |
| **Portrait** | The person on the feed, in its corner | `interface/portrait.js` |
| **Question, subtitles** | At the bottom, moved aside just enough to clear what is on the desk | `interface/draw.js` |

Letters can share a side of the desk, and a new one takes the place of the last. A phone needs its side for itself. A new kind of item is a new file in `interface/desk-items/`, listed in its `index.js`.

**Clues belong on the desk**, never in the hands of the person on the feed. That is what makes the player needed.

## What the world can do

Places are in metres, `[east, up, north]`. The eyes are 1.6 m up with an 84 degree view, and both are the same everywhere.

| You need | Use | Good to know |
| --- | --- | --- |
| Someone goes somewhere, looks at something | `walk`, `look` | Leave out `seconds`. One `walk` with `via` for corners |
| Hands that do something | `reach` with the two arms | The hand comes with its whole arm, 0.65 m long. Stand close enough |
| Something heavy lands in their hands | `give` for each hand and for the thing | They go down 6 cm at once and come back up slower. Start it in the very picture after the landing: a stop in between looks like a hitch |
| A door opens by hand | `unlatch` | Hand, handle and door in one move |
| A doorway with a round top | `"round": true` on the doorway | The four painters' doors of Lot 13. The door is a model with the same curve |
| A window with a view | a `doorways` opening in the wall, a window model without its panes, and models with `glow` outside | All windows of Lot 13. In a wall 10 cm thick (`thick`), or its dark inside shows in the arch. Far houses are single walls with `stones` that are `even`, so that hundreds of windows cost one surface. [How the city is made](../../workshop/archive/README.md#objects-models) |
| A place that has to go while another is seen | `with` on its things, walls and floors, then `hide` and `appear` one thing | In Lot 13's "to the elevator" the street and the city behind the elevator's glass come when the card reader turns green, while the doors are still shut |
| Somebody else walks, runs, charges | `slide`, `charge` | Their pictures pick themselves from how they move |
| Somebody takes up a pose | `pose` | Hold one pose for a whole line |
| Somebody says hello, thanks or yes without a word | `nod` | Only the head moves, down in front of the collar, and the eyes shut for a moment. Before or after a line, never during it |
| People in a room react to her | `notice` for two or three of them, `gesture` for one sip or laugh | In "the lobby" of Lot 13 a woman drinks as Carter comes in, and the woman in red turns her head to her as she passes. Time it to when she looks there. From more than 5 m away only a head or an arm shows, no smile |
| Somebody waits for her | Let them arrive: `slide` them there while she does something else | The valet of Lot 13 starts inside the museum and walks out as the car pulls up, so that he stands there when she gets out |
| A car drives | `drive` with `via` | Wheels and steering wheel turn by themselves. `carry` puts the camera in the driver's seat |
| Something on wheels is pushed, such as a bed or a trolley | `push` with `via` | By somebody, or by the person on the feed if you leave out `by`. The front end leads, the rest trails round the corners, and on a ramp it tips and speeds up |
| Getting in or out of a car, sitting down, lying back | `duck`, `recline` | `duck` to sit down first, then `recline` |
| Something falls, is thrown, is launched | `fall`, `throw`, `launch`, `drop` | Aim at `"camera"` to hit the lens |
| Something breaks | `shatter`, `burst`, `shower` | Pieces bounce, land and lie there. In water some float. Loose bits lie on the floor, and on things that have `catches` |
| Glass | `burst` with `"form": "shard"` and `bounces` 0.35, in the picture in which the whole thing is hidden | Splinters spin, flash as they turn, and stay on the floor. 120 of 4 to 5 cm are a lamp the size of a head |
| Paper, leaves, feathers | `burst` and `shower` with `flutters`, `flutter` for one sheet | The air stops them at once, and they sink about a metre a second, turning over |
| Something tips, swings, spins, rolls | `topple`, `swing`, `spin`, `tilt`, `ricochet`, `roll` | |
| The person on the feed is knocked over | `tumble`, `keel`, `sink`, `behead` | |
| They get up again | `rise` | A line fits well before it, while they lie there |
| The lens gets dark, wet, bloody, cracked or burnt | `cover` | |
| A plastic bag goes over their head | `bag` | They look out through it, and it crinkles with every breath |
| A shot, lightning, headlights | `flash` | |
| Something is held up to the lens | `hold` | For somebody else's hand or a map. Carter's own hands use `reach` |
| Going along with something | `carry`, `hang` | A thing by a thing, or the camera by a car, a hook, a crate |
| Water, fish | `water` and `shoals` in the room, `swarm`, `spill` | |
| Light | `light` on any thing | Only lamps you can see give light |
| A number or a name on a thing | `signs` with `on` | It goes, turns and hides with the thing. `"font": "ornate"` paints the letters on it, so that they turn and tilt with it, and reads well up to about 7 m away if the sign is a metre wide. `"either"` swaps to plain letters from afar, and the swap shows when the thing or Carter moves |
| A display that counts | one thin thing for each number, all in the same place, with its `sign`, then `hide` one and `appear` the next | Plain letters stay sharp on something held still. Lot 13's timer on the clock does it ("think quick"). Run it `together` with what is said, so that the end waits for both |
| People who stand firmly on the floor | the room's `soles` | A dark patch under each foot |
| The light of a film: shade in corners, lamps that glow, beams, cool dark places | the room's `cinematic` | In every room of Lot 13. `engine/cinematic.js` lays it over the smooth picture, under the lettering, in about 5 ms. A room that is too dark needs a lamp, not this. `engine/real-light.js` turns each lamp into what it shines at and what comes back off that; both are ordinary lamps, so shadows, doors and memory work with them. Here models also get their light by their real shape, so mouldings, vases and folds look round (`turnSlopes` in `engine/renderer.js`), and a `box` thinner than 2 mm, such as a picture that was cut out, has no edges. In a `plain` mission both stay as they were |
| A polished floor that shows the room | `reflects` on the floor | In the four-door room of Lot 13. Soft, and only what is in the picture shows in it |
| Mirrors, puddles, steam, sparks, tunnels, a time warp | `"shape": "mirror"`, `puddles`, `steam`, `burst` with `streaks`, `tunnel`, `warp`, `fly` | |
| A curtain that is pulled, a thing that swells or is swallowed | `gathers` with `pull`, `swell`, `swallow` | |
| Somebody is wound up in cloth | `cloth` on the thing, `bundle` | It comes off a roller and closes in |
| People, animals and things that touch the whole time | a take, played with `act` | See [animation.md](animation.md#takes-when-bodies-and-things-touch) |

**First combine what there is.** Almost every disaster so far is a handful of these moves with different things.

### What is round her

A frame, a hood, a cage or a window that she looks out of only shows when it is far enough in front of her eyes, because the view is 84 degrees wide and 54 high:

- **Its sides:** more than 1.1 times as far in front of her as they are to the side of her. An opening 94 cm wide, 47 cm to each side, needs 55 cm or more. At 65 cm the frame takes up a tenth of the picture on the left and on the right.
- **Its top and bottom:** twice as far in front of her as they are above and below.
- If it is nearer, or if she stands in the middle of it, nothing of it is in view, and what happens to her looks as if it happened to the room.
- Give it a back and sides behind her, so that something holds her, and leave 15 cm or more between her eyes and the back.
- The model's `size` holds all of it, back included, with its middle in the middle. Then the checks know that she is inside, and that people can see her through the opening.

## How the disasters are built

Recipes from the gala, to copy for other stories. Scene names are those in `scenarios/gala/scenario.json`. To watch one, run `npm start` and open the previewer at `/tools/preview.html?scenario=gala`.

| Scene | What happens | Recipe |
| --- | --- | --- |
| `piano` | A piano drops on her | She walks under it, looks up; the piano is swapped for its view from below; `swing`, then `fall` onto the camera with both hands up; `cover` dark, `tumble`, a `shower` of keys, and one last key falls |
| `bust` | A marble head hits her | She presses a button (`reach`, `slide`); `swing` for a wobble; `launch` at the camera; `shatter`, `burst`, `cover` cracks, `tumble` |
| `sunflower` | A saw blade cuts her in half | Petals `slide` out one by one, then one wheel takes their place; `spin`; `ricochet` off the floor; `keel` turns the view on its side, her own legs appear in front of it, and small `burst`s of blood follow |
| `lilies` | The bridge breaks and piranhas come | Planks `sink` a little and hold; then each one `shatter`s; `sink` for the camera; `swarm` with `bite`; `spill` colours the water; up once for a line, and down again |
| `canvas` | She is rolled in canvas | Two rollers come out of the wall and go round her twice. `bundle` lets a length of cloth come off each, which closes in on her while it gets dark. The next scene starts on another spot, high up on the wall |
| `paper press` | Her hands are caught | A plate `fall`s in front of her while both hands are under it; `burst` and `shower` of paper strips that stay lying on the press, which `catches` them; the flat print of her hands `flutter`s down onto it, and she steps closer to see |
| `over her head`, in Lot 13 `over his head` | Put to sleep | Somebody behind her pulls a plastic `bag` over her head; `cover` dark comes and goes like eyelids; `keel` |
| `think quick` | A bomb | `throw` at the camera and `carry` in the hands; `flash`, `burst`, `cover` fire; on her back under a swinging chandelier |
| `crocodile` | A crocodile | The crate's lid rattles (`swing`) and opens; a low `throw`, a `slide` up the aisle, a `throw` at the camera |
| `claim ticket` | Hung up among coats | She is `carry`ed by an invisible hook that `slide`s along; coats are carried by the same hook |
| `slingshot` | Shot through the skylight | The rope is held in front of the lens and stretches as she walks; then she is carried by something that is thrown up. The next scene starts on the roof |
| `the pier` | Boarded up in a crate | Planks `appear` one by one, the lamp goes out, two eyes open |
| `crane magnet`, `the crusher` | A crane lifts the car into a crusher | She sits in the car (`carry` by the car), and the car is carried by the magnet. Walls `slide` in from three sides |
| `reversing` | The car runs her over | The car `drive`s round, headlights `flash` across, a short pause, `charge` |

Lot 13 has the same disasters, some of them built anew, and these scenes of its own. Their names are those in `scenarios/lot-13/scenario.json`:

| Scene | What happens | Recipe |
| --- | --- | --- |
| `to the elevator`, `going up`, `arrival` | An elevator ride from one floor to another | The same elevator stands in three rooms: `lobby`, `elevator` for the ride, and `museum`. All its pieces are `on` one thing called `elevator`, so only the place of that one differs. The doors `slide` shut, and the room changes while she looks at them. For that to stay unseen, the elevator, its lamps and her place in it are exactly the same in all three, and so is the street behind the glass in the first two. The elevator never moves: everything outside is `on` or stands with one thing called `city`, which `slide`s 25 m down, as far as the museum's top floor is over the street. The number over the doors is one thing for each floor. When the words of the ride change, make that `slide` and the pauses between the floors fit them, and [make the music and the hum again](../../workshop/archive/README.md#the-rest) |
| `hot brakes` | An airbag | `swell` from a tenth with `hits`, in two pictures, and the lamp in the car's roof comes on. Then `swell` down slowly, with `steam` |
| `show me` | A marble globe falls on her | Stand and globe are two things that `slide` together. The globe `spin`s under her hand, the way the hand goes: with less than 0 its near side goes down. Then the stand `topple`s while the globe, which never stopped turning, `launch`es `onto` a spot in front of her, and `charge`s from there. How far it turns while it rolls is how far it goes, divided by half its width, times 57 degrees. The world map in it is made by `workshop/archive/models/lot-13/globe-and-frame.py`. It rolls over him and stays on his chest: `slide` with a `via` that follows his body, and a `spin` with `degrees`, so that the same country is always in front of his nose. A small hidden lamp at floor level (`light off the floor`) lights it from below |
| `tell my mother` | A guard cuts his head off | A take in three parts, `draw`, `cut` and `after`. The guard has a second self with a `strip` of pictures (sword at his hip, half drawn, raised, after the cut), which takes his place when the take begins. While the sword moves, his fist is empty and the sword is a model, so that it can go past the lens, and `shine of the katana` is the crescent of light behind the blade. In the picture after the blade is at the lens, `behead` with `struck` begins, and Carter's line plays over the fall |
| `have a shrimp`, `on the necklace` | A ship carved out of ice lands on him, bow first | The ship slides off its table and stands on its bow in one take, worked out with real gravity by [`ship_goes_down.py`](../../workshop/archive/takes/ship_goes_down.py), in four parts: `falls`, `stands up`, `stands` for as long as people talk, and `goes over`. A `tumble` to where the bow lands plays beside the first. The puddle is `with` a hidden thing, so it is only there, and only costs time, when he slips in it. `light off the ice` is a small hidden lamp at floor level: what lies above him would be dark without it. The ice itself has `glow`, or its far side would look like steel |
| `the handbag` | A dog and a lady fight over a bag | One take in four parts, played with `act`. [How takes are made](animation.md#takes-when-bodies-and-things-touch) |
| `the banana`, `a man of taste`, `the tape` | A banana is peeled off a wall and eaten, and a fresh one is taped up | Two takes. In the first, both of Carter's arms play, with a `pose` for each picture, and an arm with a `strip` of its own holds the banana while it is peeled and bitten. The tape is a model with `shapes` from flat to peeled off. In the second, the guard's `strip` plays in the plane of the wall, and the banana and the tape are models that go from his hand to the canvas. The guard gets the fresh one out of his own jacket: `over to the canvas`, then `taping up his own`, beside whatever is said meanwhile. Not in use any more, but there for whoever needs them: `putting one back`, the start of the first take backwards, for Carter taping one up, and `her purse`, a take that has only pictures, in parts for the flap that opens, the front that bulges, the banana that comes out and the flap that shuts, while the scene moves both hands with `reach` |
| `still eating`, `on his fingers` | He chokes, or his heart gives out | Only his own hands tell it, before anything falls: the left one goes to his throat or chest (`reach` `inFront` with `grip` and a `turn` of about 50), the other one out for help with `spread`. A short hold, then `tumble` or a slow `keel`, and the arms go `away` during the fall |
| `right over there` | The globe comes while he looks elsewhere | The view stays on the ceiling with one finger up, and the globe only shows at the edge of it: the stand `topple`s by 7 degrees and back, then by 14. The view turns to it as late as possible, with the first step back |
| `not a scratch` | Keys are tossed to somebody | `reach` three times: up, a little back, and out with `hurry`. In the picture in which the hand opens, the flat keys in it `hide` and the model `appear`s in the same place, and flies with `launch` `onto` the open hand. The other one closes it in the picture in which they arrive. He never stops for it: the `walk` goes on past the valet while he looks at him, throws and talks, and the scene leads straight to the reception |
| `sold`, `gone with the bed` | The buyer steals the bed | He `slide`s onto the stage with a `leap`, then `push` `by` him, with heights in `via` for the ramp and `rollingOut` at the end. The next room picks the bed up with `rollingIn` |
| `piano` | A piano drops on her | Its number, straps and cable are `on` the piano, so one `slide`, `swing` and `fall` moves everything. Behind the `dark` it `shatter`s from a point under it, and she lies among the pieces |
| `sold`, `piano`, `think quick`, `crocodile` | She bids on the lot the player named | Paddle and hand are one flat picture, the arm `hand with the paddle`. Its strip has one picture for each number, and each scene picks its own with the take `the number on her paddle` |
| `auction` | A crate opens | Its lid `slide`s aside in front of it. The crocodile stands far enough inside for the walls to hide its tail, and `appear`s while the lid is still shut |
| `think quick` | A clock with explosives | The auctioneer `slide`s over to its stand, walking, and `reach`es out beside him, where the clock then `slide`s up into his open hand. So stand someone where the picture's hand meets the thing. Its flight is a take, so it turns over in the air and lands in both hands (`reach` with the pose `cup`), which `give` way under it, and from there it is `carry`ed by the camera. `flash`, `shatter` and `burst`s with `streaks` from where the clock is, on her back under a swinging chandelier |

The next ones are out of Lot 13 since 25 December 2026. They are in the version from before: `git worktree add ../lot-13-before 604f7d1`.

| Scene | What happens | Recipe |
| --- | --- | --- |
| `claim ticket` | Rammed with the bed | `push` straight at her with `hurry` and `rollingOut`. As it arrives, the camera is `carry`ed by an invisible hook, which is `throw`n over the counter and then `slide`s along the rail |
| `norway` | The bed is found | It stands there all along under a heap of coats. The heap is one thing, and a short `throw` lets it slide to the floor |
| `the way out` | Carter pushes the bed herself | Both arms `reach` for the rail `on` the bed with the pose `grip`, then one `push` without `by`, 22 seconds long, with the whole route in `via` |
| `five minutes` | She lies down in it | The bed is swapped for a base and a lid with its `hinge` at the back. Both hands `take` the lid, `open`, `duck` to sit, `recline`, `shut` |
| `warming up` | The machine starts | Tubes `appear`, go out and come on for good, one after the other, each with a sound. The light `swell`s, a needle `spin`s, a counter is swapped from number to number, and `warp` drains the picture into the room of the tunnel |
| `the time warp` | The flight through time | Loose things `tilt` `evenly` past her, `fly` changes the speed twice and brings the `end` up to 1, where a picture fills the feed |

To see the exact timing of any scene, second by second:

```
node workshop/tools/timeline.mjs gala bust
```

Patterns worth copying:

- **Swap the thing for its next state.** Hide one, show the other in the same place in the same frame: whole and broken, from the side and from below.
- **Give it a beat of quiet** before the thing happens. The wobble, the creak, the raised eyebrow.
- **Fade to dark, then change the room.** A `cover` that is dark carries over nothing, so the next scene can start anywhere.
- **High ceilings where things drop.** They hang 4 to 6 m above the eyes and 1.5 to 3 m ahead, so that the player sees them the whole way down. A fall takes about a second.

## Adding a move

1. Try to combine moves that exist. If that fails, say why in the pull request.
2. Copy a similar file in `moves/` and give it a general name: `fall`, not `pianoDrop`.
3. List it in `moves/index.js`. It then works in every scenario, the checker and the previewer.
4. If it changes a number that things don't have yet, add the number in `makeThing` in `engine/stage.js`. The painters get it by themselves. Then let `engine/renderer.js` show it. For something that people do, that is `lifeOf` and `alive` in `engine/idle.js`, and `isAtEase` there has to know about it, or they glance aside in the middle.
5. Speeds and times go into `moves/pace.js`, and into the table in `moves/README.md`.
6. Describe it in `scenarios/README.md`, and show it in the `_moves` scenario.
7. Write a test. `tests/moves.test.js` has helpers that play a move and look at every frame.

A new move is a pull request of its own, before the mission that needs it, because it is in another area.

This is all there is to one:

```js
import { between, smooth } from './ease.js';

export default {
  name: 'spin',
  about: 'A thing starts spinning like a wheel and keeps going until something stops it.',
  settings: {
    thing: { type: 'thing', required: true },
    speed: { type: 'number', default: 180, about: 'degrees per second; 0 stops it' },
    seconds: { type: 'seconds', default: 0.5, about: 'time to reach that speed' },
  },
  start(stage, { thing: name, speed }) {
    const thing = stage.thing(name);
    const from = thing.spin; // from where it is now, not from where it should be
    return (t) => {
      thing.spin = between(from, speed, smooth(t)); // t goes from 0 to 1
    };
  },
};
```

- The types a setting can have are in `checkMove` in `tools/check-scenario.js`: `thing`, `number`, `seconds`, `place` and so on.
- `t` is always shaped by something from `ease.js`. Plain `t` starts and stops with a jerk.
- A move that people make has a `pace()` instead of default `seconds`, so that everyone moves at one speed.
- A move that ends in a bang calls `stage.startle(at, power)`, and people near it flinch. A car that it hits rocks on its springs. A third number says how much of the bang the car feels, for one that should stay still.

## Adding something to the engine

- One subject, one file, with a comment at the top that says what it is for. Look at `engine/water.js` or `engine/glass.js`.
- New state goes into `Stage`: in `reset()`, in the `state` getter, and in `enter()` if a new room should clear it. If you forget the getter, it works in tests and is missing on the feed.
- It must cost nothing in rooms that don't use it.
- New settings go into the checker, `tools/check-scenario.js`, with a message in plain words, and into `scenarios/README.md`.
- If it looks like a change to `engine/config.js` or to the scenario format, agree on it with everyone first.

## Keeping it fast

The person must never notice that a computer is working. What has been learned:

- **A picture has 166 ms**, because three painters take turns at 12 a second and may be two late. More than that and pictures are left out.
- **Lamps cost the most.** Around 15 may reach one place. Give narrow spots `"bounce": 0`.
- **Work out hard things before the game, not while it runs.** Cloth, tug of war and crashes are simulated by a script once and saved as numbers.
- **Pictures cost memory, not time.** All people of one scenario together: at most 65 MB unpacked and 3 MB of files. Store each different picture once and let `order` repeat it.
- **What is small needs few triangles.** Mirrors draw a whole street once more, at the size of a stamp. Models of which many stand about get `"simpler": true` ([how](../../scenarios/README.md#3d-models)).
- **No surprises for the browser.** It draws fast because it has guessed what every value on the stage is like. The first time that a guess is wrong, such as a fraction where there were only whole numbers, or a thing with a key that others don't have, it prepares its drawing code again. That picture takes twice as long, once for each painter, and the view stands still and jumps. So give every thing all its keys in `makeThing`, with `null` for what comes later, and never add one while the game runs. `engine/loosen.js` shows the browser fractions before the mission starts.
- **Hidden things should cost nothing.** A thing nobody can see is skipped, so hide what a scene is done with.
- **What covers the whole view is worked out for every pixel,** such as the plastic bag. So leave out the rows that shut eyes hide (`openRows` in `engine/lens.js`), keep what stays the same from one picture to the next, and use the same lists of numbers again. For every pixel, `Math.hypot` and `Math.pow` are slow: multiply, and take one `Math.sqrt`. That made the bag twice as fast without changing one pixel.
- Measure before and after with [`workshop/tools/speed.mjs`](../../workshop/tools/speed.mjs), on the same computer, twice each, in turn.

## What the checker catches

`npm run check -- <name>` reads the files, explains mistakes in plain words, and then plays every route without a screen. It finds wrong names, missing pictures, words that don't fit their button, letters the font doesn't have, options that share a scene, moves that fight over the view, and turns that are too fast. It can't see whether something looks good. For that, look at it: in the previewer, or with [`workshop/tools/film.mjs`](../../workshop/tools/film.mjs).
