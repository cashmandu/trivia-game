# What is built, planned and missing

As of 30 December 2026. **Change this page in the same pull request that changes what it says.** When it disagrees with the game, the game is right.

## The first mission exists twice

| Version | Where | Goal | State |
| --- | --- | --- | --- |
| **"Lot 13"**, the newest story | `scenarios/lot-13`<br>http://localhost:8080/?scenario=lot-13 | Win a tanning bed that is a time machine, which nobody says | **Playable up to the chase** after the auction, 8 questions and 3 hearts. The rest is cut for now, and [kept](story/mission-1/after-the-chase.md) |
| "The Last Lot", the first story | `scenarios/gala`<br>http://localhost:8080/?scenario=gala | Find the buyer and stop a weapons shipment | **Playable** from start to end, 9 questions |

Run `npm start`, open http://localhost:8080 and choose one. The addresses in the table go straight to it. The winning answers are A, B, D, B, C, B, D in Lot 13, and B, D, A, C, B, D, B, A, C in the original.

The game opens on a start screen with a button for each folder in `scenarios/`. Reload the page to come back to it.

**To see one scene, nobody has to play up to it.** "Start from a checkpoint" is under each mission on the start screen, and Escape or the Menu button lists the same checkpoints during play: every scene of the right way through, and the last words before each question. "Deaths" at the top of that menu starts any disaster at once, and the hearts next to it say whether to start with three or with one. [How it works](guides/mechanics.md#checkpoints).

**Lot 13 has three hearts** since 29 December 2026. A wrong answer costs one, and only the last one kills Carter, so every disaster has two endings. Two easy questions are new, one in the car and one in the lobby. The admirer, the banana and the couple can kill her now. Without hearts the player goes back to the car, the gala or the salon. [The rules and why](decisions.md#three-hearts-in-lot-13), [how to build it](../scenarios/README.md#hearts). Any mission can have hearts, and one without them plays as it always did, the original too.

**Lot 13 has a beginning of its own** since 25 December 2026, and it is built. Carter gets out of the car, tosses the keys to a valet without stopping, walks into a fancy lobby and gives a name at the reception. With the right answer there is a key card. In the elevator Carter asks the Director why he of all people was picked. The doors open upstairs in the museum hall, and from there on everything is as before. In the original the concierge still stands at the front door, and behind it is the hall.

**No choice of doors in Lot 13 any more** since 29 December 2026, after a design by Granite. A guard stands at the only doors, to the Dalí gallery, and lets Carter in. The Van Gogh, Picasso and Monet rooms are white now, stand open and have real paintings in them, and a hallway with two Klimts is new. Nobody goes into those four yet. [Why](decisions.md#the-dalí-doors-in-lot-13).

**Carter's car in Lot 13** is a long sedan, black above and tan below, with quilted tan seats and a dashboard of stitched leather and walnut, modelled after two photos from Cashus. It is dim inside, with light only from the screens, a small reading light over the wheel and a little of the street's. The mission starts with her in it, at 65 km/h in the middle of the city, and she brakes only for the museum. Both dials work: one shows how fast the car really drives, the other how fast its engine turns, gears included. Its lamps, dials and screens are things of their own: they go out then, and leave black screens. The original keeps its black SUV. [How it was made](../workshop/archive/README.md#objects-models).

**The museum is six floors high** since 25 December 2026: a golden palace, which Carter looks up at when she gets out of the car. The elevator climbs 25 m past an old town, and one night sky with a moon, thin clouds and Barcelona's stars is over the street, behind the elevator's glass and in the windows upstairs. [How they were made](../workshop/archive/models/lot-13/street/README.md).

**The street in front of the museum is a city street** since 25 December 2026: asphalt with markings, drains and a crosswalk, curbs, and granite sidewalks. It runs on into the city at the west end, and at the east one it meets the avenue that Carter comes from. There are shops, side streets, trees, traffic, a lit bell tower and hills far off, and the stone bridge still crosses it. The narrow street across from the elevator has the same asphalt. Everything on the road stands 13 cm lower than the sidewalk (`height` -0.13), Carter too, until she steps onto the red carpet. [How it was made](../workshop/archive/models/lot-13/street/README.md#the-street-and-the-city-beyond).

**Lot 13 begins with a talk in the moving car** since 29 December 2026, and with the first two questions, which are asked while Carter drives: a wide avenue is [a street that never ends](../scenarios/README.md#a-street-that-never-ends). Its 23 different buildings, from a cinema and a church to a fire station, are dealt anew as they come round, so no stretch comes twice. At its end stands the Sagrada Família with its cranes, since 2 January 2027, which the second question is about. After that answer the car blinks, slows down and turns right onto the museum's street. Cars that drive have their headlights and back lights on (`lit`). Carter's hands are a man's and bare, and only the horn takes one off the wheel.

**Carter is a hot-headed New Yorker in all of Lot 13** since 29 December 2026: every line, every answer, and what people say to him. With a heart to spare, a wrong answer is only talk now, except in the dealer's room, which stays as Granite made it. Every question has a timer, 15 seconds and 10 for the last one, set in `timer` in `scenario.json`, and running out of time has its own words and its own way to die. All three of us edit the script on [one page](story/mission-1/edit-the-lines.md), and what is saved there comes into the game. Still the old Carter's: the portrait. [What was said before](story/mission-1/before-the-new-yorker.md) is kept.

**The cars parked along it are different in every game** since 29 December 2026: 13 kinds, from a Barcelona taxi and a camper van with a surfboard to three scooters in one space, in many colors, with a gap here and there. They stay the same after a restart from a checkpoint. A new kind is one short piece in [`cars.mjs`](../workshop/archive/models/cars/parked/cars.mjs) and a line in `street.mjs` next to it.

**The sounds of that beginning** were made by code: the typing, the key card machine, the card reader, and the elevator with its bell, doors, hum and music. Nobody has listened to them yet. The music lasts exactly as long as the scene `going up`, and the hum as long as the elevator moves in it, so whoever changes the words there or records voices for them makes both again. [How](../workshop/archive/README.md#the-rest).

**Lot 13 brings both stories together:** the new plot, and the questions of "The Last Lot". Garret's questions are in it word for word, except "Which country is Oslo in?" and "¡No subas al coche!", which went out with the end of the story and are [kept word for word](story/mission-1/after-the-chase.md), and "Who painted the melting clocks?", which is [kept too](story/mission-1/saved-for-later.md#who-painted-the-melting-clocks). [The whole script](story/mission-1/script.md), and [one page about it](story/mission-1/summary.md).

**So where do changes go? Into Lot 13, unless someone names the original.** Every change says which version it is for, until the two are merged into one. Each has its own copies of the rooms, pictures and questions, so a change to one doesn't reach the other, and nothing is copied over unless someone asks. Changes to `engine/`, `moves/`, `interface/` and `shared/` reach both, so check both. [The whole rule](../CLAUDE.md#which-version-lot-13-unless-someone-says-otherwise).

Don't delete `scenarios/gala`, and don't turn it into Lot 13. How the two become one is Cashus's choice.

There was an earlier Lot 13 with a gold makeup compact in a small case instead of the bed. It isn't in this repository and won't come in. What it had and the bed version doesn't is [saved with all its lines](story/mission-1/saved-for-later.md#dropped-from-lot-13).

## Open work of others

Look at the [open pull requests](https://github.com/cashmandu/trivia-game/pulls) before you start.

## Missing in the first mission

| What | Whose area | Until then |
| --- | --- | --- |
| Voices for everybody. Nothing has voices yet, the new beginning of Lot 13 included | Not decided who | Subtitles, with mouths that move for as long as the line takes |
| A sound for gunshots, and for a few other things. `npm run check` lists them as "to do" | Shared sounds: Granite | Silence |
| Somebody who listens to the sounds of Lot 13's new beginning, and to those of the hearts and the new endings | Not decided who | The sounds as the code made them |
| Fewer words before the melting watches and before the last question, 21 and 18 seconds over the limit | Cashus marks what goes, on [the script page](../workshop/script-page/README.md) | The questions come a little late there |
| How Lot 13 goes on after the chase | Cashus | The picture goes black, and one can start again |
| Pictures for the six paintings in Lot 13's art hallway | Cashus makes the pictures | Frames with a number on them |
| The buyer running left. [The exact words for it](../workshop/pictures/still-wanted.md) | Cashus makes the picture | In the original the case changes hands |
| Questions that a version leaves out | Cashus says when | [Saved with all their lines](story/mission-1/saved-for-later.md) |

## Not built at all

- Every mission after the first. The opening of [mission 2](story/mission-2-ice-age.md) is written, the rest is ideas in [the whole game](story/whole-game.md).
- Typed answers and numbers. They go in `interface/question-types/`.
- Unlocking, and going from one mission to the next. The start screen only lists what is there.
- Rules that change between missions.
- A version on the internet. The game runs from a small server on your own computer.

## What the engine can do since this week

Newer than most of the game, so older scenes don't use it yet. All of it works in any mission. To see most of it at work, play Lot 13. The tunnel, the car's mirrors in motion and `recline` were in [the part that is cut](story/mission-1/after-the-chase.md). How: [`scenarios/README.md`](../scenarios/README.md), [`moves/README.md`](../moves/README.md).

- **A street that never ends** (`endless`, `cruise`, and `beyond` for the towers and hills at its end), for a talk or a question in a moving car, and **sounds that go on** (`loops`), such as its engine.
- **Hearts** (`hearts`, `heart`, `spared`, `chapter`): a number of lives, a second ending for every disaster in the same scene, and parts of the mission to go back to. The checker finds endings that nobody with all hearts would ever see. Also new with them: **getting up again** (`rise`), and a head that leans to the side (`lean` in `look`).
- **New scenes start fine-tuned.** What a scene leaves out is filled in with what turned out right before: walking speed, mouths, breathing, clearer faces, feet on the floor. `like` takes a person or a door over from another room with everything that was measured. [What you don't have to write](../scenarios/README.md#what-you-dont-have-to-write).
- **Doors in one line** (`through`): she walks up, opens it by the handle and walks on, without a stop. **Footsteps in time** with any walk (`heels`), and **faces to look at** (`"dealer's face"`). Lot 13's older doors and most of its walks still spell all this out by hand, which looks the same.
- **One command for every check** (`npm run ready`), which lists only what a change made worse.
- **Takes:** moments worked out picture by picture, for bodies and things that touch. Carter's own hands can play in them too, as when she eats the banana.
- **A tunnel through time**, with a picture at its end, and the way in and out of it (`tunnel`, `warp`, `swallow`).
- **Real mirrors** on cars, **puddles** and **polished floors** that reflect (`reflects`), **steam**, **stains**, things that fall and stay lying, and **paper** that sinks, turns over and lies on tables as well as on the floor.
- **Pushing things on wheels**, round corners and down ramps, by somebody else or by Carter with both hands (`push`), and **lying back** (`recline`).
- **Things that are different in every game** (`mixes`), such as parked cars, and models that get `simpler` from afar.
- **Things that come and go together** (`with`): one `hide` clears a whole street, its walls and floors included. A lamp can stay `within` an area, and `stones` can be `even`, as the windows of a house. In Lot 13 all three make the city outside the windows.
- **Leather and wood** on models (`leather`, `wood`), with a grain and rows of stitches, painted once while the game loads. In Lot 13 the dashboard of Carter's car has both.
- **Numbers and names on things** that move with them (`signs` with `on`), and lettering that is ornate up close and clear from afar.
- **Dark patches under people's feet** (`soles`), so they stand on the floor and not over it.
- **A view with a body** (`lifelike`), in all of Lot 13: Carter's weight, the car, bangs, her breath and bright light [show in the view](../moves/README.md#what-her-body-does-to-the-view).
- **The light of a film** (`cinematic`), in all of Lot 13: soft shade in corners and under things, people with a round side, halos round lamps, beams of spotlights, and darker, cooler places where no lamp reaches. Its lamps shine as real ones do: only the way they point, from the bulb, weaker the further away, and back off the place where the beam lands.
- **Weight:** cars that lean over in a bend, things that dangle from a hand, curtains that gather, wheels that slip, cloth that comes off a roller and wraps somebody up (`bundle`).
- **What Carter holds** is a flat picture with a hand round it: keys, key card, auction paddle and banana. There is a purse too that can be opened, felt about in and shut (a stand-in, which no scene shows now).
- **Carter's hands** close round door levers, wheels and small things, and her arms follow her shoulders.
- **People** turn through their side views, run, and look back over a shoulder. The picture of a walk follows the real angle to Carter, half-turned ones included (`approach`, `depart`).
- **Speakers with clearer faces** (`crisp`): the smoothing of the feed leaves them alone by a little over half. In Lot 13 that is the valet, the concierge, the admirer, the red guard, the Baron, the Baroness, the dealer and the auctioneer.
- **Seated guests** in real chairs, seen from any side.
- **Phrases picked at random**, as when the concierge greets Carter, and questions whose city and answers change with them.
