# Writing a scenario

A scenario is a folder with three files. `_template` is a small working example to copy.

- `script.md`: the story, written for people.
- `scenario.json`: who is in it, what is on the desk, and what happens in each scene.
- `stage.json`: the rooms, and where everything in them stands.

Its `map` folder holds a plan of all the rooms, for people. See [the gala's](gala/map/README.md).

`npm run check` explains mistakes in plain words, so check early and often.

## scenario.json

| Key | Meaning |
| --- | --- |
| `title` | Shown on its button on the start screen |
| `about` | A few words under the title on that button, optional, such as "The original mission" |
| `player` | Who the player is. This person speaks the answers |
| `onFeed` | Whose view is on the main monitor |
| `people` | Everyone who speaks: `name`, `color`, and an optional 26 x 26 `portrait`. For a portrait that lives, add `faces`. See [A live portrait](#a-live-portrait) |
| `desk.colors` | Any colours to change from `interface/theme.js` |
| `desk.art` | A picture of the whole desk. See [Pictures on the desk](#pictures-on-the-desk) |
| `desk.monitors` | `left` and `right`, each with a `title`, and `lines`, `art` or both |
| `desk.items` | Things on the desk, each on one `side`. The kinds are `phone` and `letter`. Letters can share a side: each one delivered takes the place of the last. `"aside": 12` moves a thing that many pixels nearer to its side, past the edge of the screen if need be |
| `pools` | Phrases picked at random, optional. See [Phrases picked at random](#phrases-picked-at-random) |
| `hearts` | How many wrong answers it takes to die, 1 to 5, optional. See [Hearts](#hearts) |
| `start` | The first scene |
| `scenes` | Every scene, by name |

A letter can have `text` and `art` (up to 148 x 110 pixels). Until the art exists, describe it in `pictureOf`.

### A live portrait

The person on the feed has their portrait in the corner. `faces` are more pictures of the same size, all optional:

```json
"faces": {
  "blink": "art/carter-blink.png",
  "talk": { "art": "art/carter-speaking.png", "frames": 4, "framesPerSecond": 8 },
  "worried": "art/carter-worried.png",
  "shocked": "art/carter-shocked.png"
}
```

They blink by themselves and talk during their own lines. The `face` move sets `worried`, `shocked`, `angry` or `calm`, which stays until the next one or another room.

### Scenes

```json
"doors": {
  "beats": [{ "speaker": "carter", "line": "Which room do I take?" }],
  "question": { },
  "explanation": "The dry line shown after a wrong answer."
}
```

`beats` play in order. The scene then does exactly one of these:

- **`next`** goes to another scene.
- **`question`** asks something. The scene also needs an `explanation`.
- **`result`** ends the run with `success`, `failure` or `unfinished`. A failure needs `explainFrom`, the scene that asked the question. A `report` is a list of lines to show at the end.

A `chapter` is a name for the part of the mission that begins here, such as `"the gala"`. See [Hearts](#hearts).

`room` and `spot` put the person somewhere at once. Leave both out to carry on from the scene before, exactly where things were.

### Restarting after a wrong answer

After a `failure` the player chooses to restart from the checkpoint or from the beginning. You do not set checkpoints. The game goes back to the last spoken line before the question they got wrong, with the room and the desk as they were then, or in a mission with [hearts](#hearts) to the beginning of the chapter. So end the lead-up to a question with a line that works as a way back in.

The menu during the game, and "Start from a checkpoint" on the start screen, list more checkpoints: every scene on the way through with the right answers, and the last words before each question. That list makes itself too. It shows the names of the scenes, except right after a question, so don't give an answer away in them. Its page "Deaths" starts the disaster of any wrong answer, and with [hearts](#hearts) the player picks there whether to begin with all of them or with one. How: [Checkpoints](../docs/guides/mechanics.md#checkpoints).

### Hearts

With `"hearts": 3` a wrong answer costs one heart instead of the whole run, and only the last one kills. They stand under the name of whoever is on the feed. A mission without `hearts` plays as it always did: every disaster is the end.

Every disaster then has two endings. The same scene serves for both:

```json
"bust": {
  "beats": [
    { "speaker": "carter", "line": "Aw, he’s falling for me." },
    { "move": "launch", "thing": "marble head", "onto": "camera" },
    { "spared": "nose to nose" },
    { "together": [{ "heart": "lose" }, { "move": "shatter", "thing": "marble head" }] },
    { "move": "cover", "with": "dark" }
  ],
  "result": "failure", "explainFrom": "doors"
},
"nose to nose": {
  "beats": [
    { "together": [{ "heart": "lose" }, { "move": "tumble", "turns": 0 }] },
    { "speaker": "carter", "line": "Okay. Let’s just be friends." },
    { "move": "rise", "to": "in front of it" }
  ],
  "next": "back outside"
}
```

- **`{ "heart": "lose" }`** breaks a heart. Put it in the very picture in which it hurts, never where the player picks. One question costs one heart at most.
- **`{ "spared": "nose to nose" }`** goes on in that scene if a heart will be left, no matter whether this one broke already or is about to. For the last heart the scene plays on, to its death. It stands by itself, not inside `together` or `inOrder`.
- **`{ "heart": "win" }`** gives one back, if one is missing. Once or twice in a mission, as part of the story.
- **`{ "heart": "all" }`** puts all of them at stake in the next question. Have somebody say so.
- **The same question isn't asked again.** Whoever is spared goes on to the next one, so let somebody say the right answer in passing.
- **Give the first scene a `chapter`, and one every three to four minutes.** Whoever loses the last heart starts again where the last one began, with all of them. The name stands on the button after "Back to", so it is short.
- With 3 hearts nobody can die before the third question. The checker names every ending that only somebody who begins with fewer hearts sees, from the "Deaths" list of the start screen, and every wrong answer that costs nothing.

The sound of a heart comes by itself. The rules are in `engine/hearts.js`, and how they look is in `interface/hearts.js`.

### Beats

| Beat | What it does |
| --- | --- |
| `{ "speaker": "carter", "line": "…", "voice": "audio/x.mp3" }` | Someone speaks. `voice` is optional |
| `{ "move": "fall", "thing": "piano", "onto": "camera" }` | Plays a move |
| `{ "through": "west door", "to": "inside" }` | The person on the feed walks up to a door, opens it by its handle and goes through, all in one movement. See [Doors](#doors) |
| `{ "together": [ … ] }` | Plays beats at once and waits for the slowest |
| `{ "inOrder": [ … ] }` | A sequence inside a `together` |
| `{ "background": [ … ], "until": [ … ] }` | People chat on in the background while something else goes on, such as a phone call. Their lines are small and dim, along the bottom of the feed. When the beats in `until` are over, they are cut off, even in the middle of a line. If they run out of things to say first, they fall silent, so write enough. Only lines, pauses, and the moves `pose` and `face` can be in the background |
| `{ "text": ["…", "…"] }` | Fades in lines on black, one every 2.2 seconds or every `secondsPerLine` |
| `{ "desk": "ring", "item": "phone" }` | A phone can `ring` or `hangUp`. A letter can `deliver` |
| `{ "waitFor": "phone.answered" }` | Also `<letter>.opened` and `<letter>.closed`. It counts if it already happened |
| `{ "sound": "audio/x.mp3" }` | A recording in the scenario, or a shared one such as `shared/sounds/door-open.mp3`. With `"loops": true` it goes on and on, also while the player thinks and after a restart, until the same one with `"loops": false` lets it die away. Make a loop as a `.wav`, because an `.mp3` has a gap at its end |
| `{ "pause": 0.5 }` | Waits, in seconds |
| `{ "heart": "lose" }` | Also `win` and `all`. See [Hearts](#hearts) |
| `{ "spared": "nose to nose" }` | Goes on in that scene if the person on the feed has a heart left. See [Hearts](#hearts) |

### Questions

```json
"question": {
  "prompt": "Which lot is XLIV?",
  "correct": "D",
  "timer": {
    "seconds": 10,
    "waiting": [{ "move": "swing", "thing": "auctioneer", "degrees": 4 }],
    "next": "sold out"
  },
  "options": [{ "id": "A", "label": "Lot 46", "reply": "Forty-six.", "next": "piano" }]
}
```

Use two to four options, each with its own `next`. An option can have a `voice` for its reply. Leave out `timer` and the room freezes until the player answers. The `waiting` beats repeat while the timer runs.

Short labels stand two by two. If one is longer than about 20 letters, all of them stand below each other over the full width, with room for about 45. One that is longer than that takes a second line.

### Phrases picked at random

For something that is different each time, such as a greeting in a random language, list the choices in a pool:

```json
"pools": {
  "greeting": [
    { "language": "Welsh", "text": "Noswaith dda, madam. Beth yw eich enw chi?", "voice": "audio/greeting-welsh.mp3" },
    { "language": "Basque", "text": "Gabon, andrea. Nola duzu izena?" }
  ]
}
```

Then name the pool and a key in braces wherever a scene has words:

```json
{ "speaker": "concierge", "line": "{greeting.text}", "voice": "{greeting.voice}" }
"prompt": "What does “{greeting.text}” mean?"
"explanation": "He was speaking {greeting.language}."
```

- It works in the `line` and `voice` of a beat, `text` beats, the `prompt` of a question, the `label`, `reply` and `voice` of an option, and the `explanation` and `report` of a scene. The keys are up to you.
- One entry is picked when the game first needs the pool. The rest of the run uses the same one, so everything agrees.
- Each new start picks again, and never the same entry twice in a row. After a restart from the checkpoint, anything picked before it stays. A greeting in the last spoken line before the question comes after it, so that is a new one.
- An entry without a `voice` plays without a recording, and the checker lists it as still to do.
- The checker tries the words and labels with every entry, and plays each entry once.

Tools and tests choose for themselves with `new Game({ …, pick: (name, entries) => 0 })`, which returns the number of the entry to use, counted from 0.

## Moves

| Move | Use it for |
| --- | --- |
| `walk`, `look` | The person on the feed goes somewhere, or turns to something. They look where they are going and round off the corners at `via`. On a long walk, `lookOver` 1 has them turn to `look` all along the last stretch, not just at its end. `sights` is a list of places they look at on the way, one after the other, for a stroll through a room worth seeing: give the walk `seconds` for about 1.2 metres a second. All get the same share of the time, so name a place twice to stay with it. They never look more than 45 degrees away from where they walk, so the rest of a bigger turn waits until they stop, or comes before they set off. A spot with a `floor` is climbed up or down to. The name of a thing means its middle. For somebody's face, write `"dealer's face"`. A `look` with `lean` tilts the head too: 90 is on its side, 180 upside down. |
| `fall`, `throw` | A thing drops, or hurtles through the air. Aim at `"camera"` to hit the lens. `lean` tips something solid forward as it falls, so it lands face first |
| `drop` | A thing is let go of or knocked off something. It falls as fast as a real one, bounces, rocks and lies still. `lean` 90 is on its front, `bounce` is 0.1 for a sack to 0.5 for a coin. What was held in a hand comes off it. See [Weight](#weight) |
| `roll` | Something round and flat rolls away on its edge, slows down, and goes round and round on its rim until it lies flat: a hubcap, a coin, a plate |
| `launch` | A spring, a kick or a blast throws a thing up, and it comes down under real gravity, turning evenly. More `seconds` throw it higher. Aim and `lean` work as for `fall` |
| `shatter` | A thing breaks into pieces of itself, which bounce and lie where they land. `from` is where it was struck: `"camera"` when it hits the lens. With `count` 1 it only comes loose, whole: for the planks of a collapsing bridge |
| `swarm` | A shoal of fish closes in on something and circles it. With `bite` they dart in one after another. See [Water and fish](#water-and-fish) |
| `spill` | Something spreads through water as a cloud, such as blood |
| `swell` | A thing grows or shrinks about its middle, and its light with it: a balloon, a flame, a lamp coming on. `"hits": true` for an airbag, which knocks her head back |
| `topple`, `swing`, `spin` | A thing tips over, swings and settles, or keeps spinning. With `"degrees"` a `spin` turns just so far and stands still again, in step with a `look` of the same `seconds`. With `"falls": true`, a `topple` goes the way something tall really does: hardly at first, then all at once, with a small bounce |
| `steam` | Steam or smoke shoots out, slows down, swells, rises, and rolls along a floor or ceiling |
| `ricochet` | Something spinning drops under real gravity, strikes the floor with its edge and is sent flying `to` a place, turned flat by the bounce. It strikes when its middle is `over` a spot on the floor: a saw blade, a wheel |
| `tilt` | Something in the air turns over about its own middle, drifting to a place if asked: a wheel laying itself flat. With `"evenly": true` it neither starts nor stops, for what is already drifting. A part does it on what it belongs to: a car window going down into its door |
| `flutter` | Something flat and light sinks like a sheet of paper, gliding from side to side, and lies down where you want it. Give it a thin `box` with a picture on its `top` |
| `slide` | A thing or character glides to a place, past the places in `via` if it has them |
| `charge` | A thing rushes along the ground and stops right at its target |
| `circle` | A thing goes round a place, closing in if asked |
| `bundle` | Somebody is wound up in cloth: a roller goes round and round them, the `cloth` comes off it and closes in until it is tight. See [Cloth](#cloth) |
| `drive` | A car drives to a place in smooth bends, past the places in `via`. Its wheels roll and steer, and its steering wheel turns to match. `facing` is how it stands in the end, `rollingIn` starts it already driving and `rollingOut` lets it drive on. With `"crashes": true` something stops it all at once at the end. Without `seconds` it goes 7 metres a second, or as fast as `speed` says, in kilometres an hour: 65 is fast for a town. Then it brakes harder, too, over 47 metres from 65. Leave the city it comes through long enough for that, and whatever repeats beside the road at least 3 metres apart, or it seems to run backwards. **Around a corner,** `bends` is how fast it goes in the tightest bend, such as 24: it slows down before that and speeds up behind it. With `rollingOut`, `onward` is how fast it still goes at the end, and the next `drive` goes on from there. `up` is how many metres it climbs at the end, such as 0.13 over a curb. `engine` is a recording that loops while it drives and dies away as it brakes, and `brakes` the one of it coming to a stop, or slowing down for a bend. See [Things with parts](#things-with-parts) |
| `cruise` | A car keeps driving straight on, at a steady `speed` in kilometres an hour, while people talk or the player thinks. The next `drive`, with `"rollingIn": true`, takes over from wherever it is then. With `ahead`, in metres, it never gets to the end of [an endless street](#a-street-that-never-ends). `engine` as in `drive` |
| `push` | Someone, or the person on the feed if you leave out `by`, pushes something on wheels, such as a trolley or a bed. `via` and `to` are where its front end goes, and the rest trails after it round the corners. Give the top and the foot of a ramp with their heights, such as `[4, 1, 2]` and `[8, 0, 2]`: it tips there and rolls down faster. `rollingIn` and `rollingOut` as for `drive` |
| `duck` | The person on the feed climbs out of something low, or into it, such as a car: they turn to the opening, go through with their head down and stand up or sit down. Then they turn to `look` |
| `recline` | The person on the feed, sitting, lies back until their head is at rest, or sits up again: a bed, a sofa, the grass. Use `duck` first to sit down there |
| `hang` | A car with `springs` is picked up, and swings from a chain as it is moved. See [Weight](#weight) |
| `carry` | A thing goes along with another thing or the camera. Leave out `thing` to carry the person on the feed, or `by` to let go |
| `pose` | Someone raises a hand, points, says stop or gives up. Shows the matching picture from `looks`, or says which on their stand-in box. The names are only slots: put any picture into one that is free. To turn somebody round, use a picture from behind. To lean them over, use `tilt` |
| `nod` | Someone nods, once: only their head goes down a little and comes back up. For a greeting, thanks or a yes, before or after their line and never during it. They need `eyes` |
| `notice` | Someone looks round at the person on the feed, or at the place in `at`, for `stay` seconds: a head that turns after a loud voice. Give it to two or three people, not to everybody. Nothing waits for it |
| `gesture` | Someone makes one of their own `gestures` now, such as a sip, instead of when they feel like it. `which` counts them from 1. Only from the side its pictures show. Nothing waits for it |
| `face` | The person on the feed looks worried, shocked, angry or calm in the portrait in the corner. See [A live portrait](#a-live-portrait) |
| `reach` | A hand of the person on the feed goes to something and takes hold of it, with the whole arm behind it. See [Hands and arms](#hands-and-arms) |
| `unlatch` | A hand opens a door or a lid by its handle: presses the handle, pushes or pulls, goes along and lets go. See [Hands and arms](#hands-and-arms) |
| `give` | What is held up gives way under a weight that lands in it, and comes back up. Use it `together` for both hands and for what they caught, as soon as it lands: `{ "move": "give", "thing": "right arm" }`. The hands must be held up with `inFront` |
| `hold` | A thing comes up in front of the lens and stays there, such as somebody else's hand or a map. For the hands of the person on the feed, use `reach`. `amount` 0 lowers it. Its art is copied onto the feed pixel for pixel, in the bottom middle, so draw it up to 320 x 180 Something with a `model` is held up as a solid, 0.6 m from the lens |
| `sink` | A thing drops straight down. Leave out `thing` to drop the person on the feed. Negative `metres` lift gently |
| `tumble` | The person on the feed is knocked down, or rolls down the stairs. For a shot or a punch from the front, `"turns": 0, "headBack": 40, "facing": 88` throws the head back at once, and they land on their back looking straight up |
| `keel` | The person on the feed slides off to one side, tips over and lands lying on that side, so the view ends up sideways. `look` is what they lie looking at |
| `behead` | The head of the person on the feed comes off, by a sword or a guillotine: it slides to one side by `slip` metres, drops, bounces once and rolls from one ear to the other, `to` a place, where it lies and `look`s at something. Never let it look back at the body. A pause before it is what makes it: nobody has noticed yet. `struck` is for a blow that one sees: the head comes off at that very moment, knocked up and aside, and with 3 to 4 `seconds` it falls in slow motion while somebody still talks |
| `rise` | The person on the feed gets up again after `tumble`, `keel` or `sink`: they push themselves up, look at the floor and stand. `to` is a step away at most, `look` what they face then |
| `open`, `shut` | Doors and lids. `amount` 0.1 opens only a crack. `falls` is for a heavy lid that drops open once it is past the top, `springs` for one that flies open, and `hits` for a door with something in its way. A slammed door rocks the car it belongs to: `rocks` 0.1 lets it click shut softly instead, and 0 leaves the car still |
| `burst` | Rubble, splinters, sparks or gore. `"wet": true` makes drops that are gone where they land, `lasts` is how many seconds sparks glow, `bounces` 0.6 is for gravel and `streaks` draws what flies fast as lines. `"form": "strip"` with `flutters` 1.1 is shredded paper: the air stops it, and it sinks and turns over. `"form": "shard"` is breaking glass, whose splinters spin and flash |
| `pull` | Something drags at everything loose around it: `litter`, bits and what `dangles`. `strength` 0 ends it |
| `swallow` | A thing comes loose, is sucked into a place, and is gone: a drain, a vacuum cleaner, a hole in time |
| `shower` | Paper, keys, snow or confetti rains down. For paper and leaves use `form` and `flutters`, as for `burst` |
| `flash` | A gunshot, lightning or explosion lights the room, or headlights sweep across it |
| `cover` | The lens goes `dark`, or gets `water`, `blood`, `cracks` or `fire` |
| `bag` | Somebody behind the person on the feed pulls a thin plastic bag down over their head. They see the room through it, crinkling with their breath, until the next room, or until `"off": true` takes it away while it is dark. `art` is two pictures side by side of the left fist that pulls, coming in from the left: all of it, and only the fingers and thumb. The middle of what it holds is 52 pixels from the right edge, half way up. The right fist is its mirror image |
| `warp` | The whole picture twists into one place, like water down a drain, and the tunnel of another room opens up there. See [Tunnels and warps](#tunnels-and-warps) |
| `fly` | The flight through a tunnel gets faster or slower, its ribs twist more or less, or its end comes nearer |
| `appear`, `hide` | A thing is suddenly there, or gone |
| `act` | Several things play a rehearsed scene together, frame by frame, such as a struggle over a bag. `part` plays one stretch of it. See [Takes](#takes) |

A `walk` is silent on its own. With `"heels": true` the person on the feed is heard walking: the game puts recordings together that fit the walk, a step every half second, also after you change it. There are none for a `hurry` yet. Older scenes play `shared/sounds/heels-<n>-steps.mp3` beside the walk by hand, which has to be fitted again each time the walk changes, so use `heels` in anything new.

To go through a door, use the beat `through`. See [Doors](#doors).

Most moves take `seconds`. For `walk`, `look` and a `slide` by a person, leave it out: everyone then moves at the same pace, and `"hurry": true` doubles it. The rules for smooth movement are in [moves/README.md](../moves/README.md). Each file in `moves/` lists its settings.

To see most of them in action, run `npm start` and open `http://localhost:8080/tools/preview.html?scenario=_moves`.

A disaster is a few moves with different things. A piano, a chandelier and a marble head can all use `fall`. Different art, sound and timing tell them apart. A hollow `box` that falls straight down over the person traps them inside, which makes a bell, a cage or a crate.

## stage.json

Sizes and places are in metres: `[east, north]` on the floor, or `[east, up, north]`.

### What you don't have to write

The game fills in what turned out right in the scenes before (`engine/finish.js`). Whatever you do write wins, so leave these out unless a scene needs something else:

| Who or what | Gets |
| --- | --- |
| Every person, that is a card with `views` or a `talk` picture | `idle`: breathing, blinking and glancing aside |
| Everyone who stands and is `idle` | `settles`: 2 seconds before they glance aside, after they walked, spoke or posed |
| Whoever has a line, except the player and the person on the feed | `crisp`: a clearer face |
| Somebody with a `stride` and pictures of a walk | `pace`: two steps a second when they walk and three when they run, so that their feet don't slide |
| A `talk` strip of 2, 3 or 4 pictures: shut, half open, open, eyes shut | The `order` of its mouths, at 6 pictures a second |
| A strip of a walk | `steps`: 2 |
| Every room | `soles`: a dark patch under each foot |
| Every room | `cinematic`: the light of a film |
| Every room | `lifelike`: the weight, breath and eyes of the person on the feed show in the view |
| The arms of the person on the feed | `bows`: they bend forward up to 13 cm for what is a little out of reach. Without it the hand stops short, and what it holds hangs in the air beside it. `steady`: a hand that is held up keeps quite still. Without it, it drifts about by 3 mm. In the look `point`, `ahead`: 18, so that the finger shows its whole length |
| Whatever has `floats` | `"flat"`: planks and railings that break off whole don't stand on end in the water |

What you still have to measure in each new picture of a person: `stride`, `eyes`, and `blink` or a fourth picture in `talk`. `npm run ready` names whoever lacks them.

**Something that is there already** doesn't have to be described again. `like` takes everything over from a thing in the same room, or in another one of the mission as `"room/thing"`, together with what is on it:

```json
"doorman": { "like": "lobby/valet", "at": [3, 2] },
"east door": { "like": "west door", "at": [4, 6] }
```

If the west door has a `west door handle`, the east door now has an `east door handle`. Its `at`, and whether it is `hidden`, `on` or `with` something, are never taken over. Anything else you write beside `like` wins. So measure a person once, and use them everywhere.

`"plain": true` at the top of `stage.json` turns all of this off, except `like`. The original has it, because it was tuned by hand before.

### Rooms

Each room can have:

- **`sky`, `ambient`**: the background colour, and light that is everywhere. Leave `ambient` at `#000000` indoors, so that all light comes from lamps. See [Light and shadow](#light-and-shadow).
- **`lights`**: light with no lamp of its own, such as from a window. It has `at`, `color` and `reach`, and can have the same settings as a lamp.
- **`floors`, `ceilings`**: an `area` of `[west, south, east, north]`, a `color`, a `height` and optional `tiles`. A `speckle` of a few colours, with a `grain` in metres, makes grass or gravel. `shine`, 0 to 1, polishes a floor so that lamps glint in it. `reflects`, 0 to 1, makes it show what stands on it and the lit walls behind, softly and upside down, as waxed stone does: 0.5 is a well-kept museum. It only shows what is in the picture anyway, so it costs a few milliseconds, and the person on the feed is never in it.
- **`walls`**: `from` and `to` on the floor, a `height`, a `color`, an optional `trim`, and `doorways` placed `along` the wall. Give a wall with a doorway a thickness: see [Thick walls](#thick-walls). `base` lets it start higher up, in metres.
- A floor, ceiling or wall can also have **`art`**, a flat picture that covers it. Add `repeat`, the `[width, height]` in metres of one copy, for stone, tiles or panelling. See [Pictures on walls and floors](#pictures-on-walls-and-floors).
- A floor or wall can have **`stones`** instead, for paving or a wall of cut stones. See [Walls and streets of stone](#walls-and-streets-of-stone).
- A floor, ceiling, wall or puddle that is there **`with`** a thing goes when that thing is hidden, and comes back when it appears. So can other things, and one `hide` then clears a whole street: see [Things that come and go together](#things-that-come-and-go-together).
- **`signs`**: lettering on a wall, which appears once it is close enough to read. `glow` lights it from inside. With `"font": "ornate"` it is in fancy capitals that fill the sign's `size` and look right from any distance. `color` is the lower half of the letters, `light` the upper half and `shade` their edge. `"plate": null` leaves out the plate, to write on a model, such as a carved board. With `"font": "either"` it is ornate from close by and in plain letters, which are clearer, from afar. The letters stand 4 cm in front of `at`. Lettering is drawn last, over steam and smoke, so keep it away from them. A sign that is `on` a thing, such as the number on a car, goes, turns and hides with it, and its `at` and `facing` are measured like those of [a part](#things-with-parts).
- **`water`, `shoals`**: ponds you can see into, and the fish in them. See [Water and fish](#water-and-fish).
- **`puddles`**: rain left on a street or a drink on a floor: `[{ "at": [1.9, -7.2], "size": [1.5, 1], "turn": 25 }]`, with a `height` if the floor has one. The edge is uneven and damp, and what stands around shows in it, people left out. A thing that falls in sends out rings, and so does every drop of a `burst` that is `wet`.
- **`litter`**: small loose things that lie about, such as leaves, paper or shavings: `[{ "area": [0, 0, 4, 3], "count": 40, "colors": ["#8a7a30"], "size": 0.05 }]`. They cost next to nothing until a `pull` or a bang moves them.
- **`tunnel`**: in place of a sky, a tunnel to fly through. See [Tunnels and warps](#tunnels-and-warps).
- **`soles`**: a small dark patch under each foot of people nearby, so that they stand on the floor more firmly than with their round shadow alone. Every room has it unless you say `false`.
- **`cinematic`**: the light of a film over the room: soft shade in corners and under things, a round side to people, a halo round lamps, the beams of spotlights, and darker, cooler places where no lamp reaches. Lamps shine as real ones do (see "Light and shadow"). It all follows from the lamps and things that are there, so there is nothing else to set. Every room has it unless you say `false`, which leaves out a room on purpose. The gala does without, because it is `plain`.
- **`lifelike`**: the view belongs to somebody with a body. It sinks as they stop, leans into the bends in a car, jolts when something bangs, breathes, and is dazzled for a moment when they come from the dark into the light. [All of it](../moves/README.md#what-her-body-does-to-the-view) follows from what happens, so there is nothing else to set. Every room has it unless you say `false`. The gala does without, because it is `plain`.
- **`endless`**: a street that goes on for as long as somebody drives. See [A street that never ends](#a-street-that-never-ends).
- **`spots`**: named places to stand. `look` sets which way to face.
- **`mixes`**: things that are different in every game, such as the cars parked along a street. See [Things that are different in every game](#things-that-are-different-in-every-game).
- **`takes`**: rehearsed scenes for the `act` move, each a name and a file. See [Takes](#takes).
- **`things`**: everything else, props and people alike.

A thing has a `size` of `[width, height]`, a place `at` the middle of its base, and a `color` for its stand-in box. It can also have:

| Key | Meaning |
| --- | --- |
| `shape` | `card` always faces the viewer (the default), and leans over when they look steeply up at it. `panel` is flat and fixed, like a door. `box` is solid and needs a third size, its depth. `model` is a 3D shape and needs a depth too. A `panel` can have a `model` as well, for a door or curtain that swings and keeps light out. See [3D models](#3d-models). `mirror` is flat too, and shows what is in front of it. See [Mirrors](#mirrors) |
| `round`, `wide` | For a `mirror`. See [Mirrors](#mirrors) |
| `facing` | `north`, `south`, `east` or `west`, for panels, boxes, models and people with `views`. Or degrees: 0 is south, 90 west, 180 north and 270 east |
| `model` | The file with the shape of a `model` |
| `art` | See below |
| `sides` | Pictures for the sides of a `box`: `front`, `back`, `left`, `right`, `top` and `bottom`, left and right as you face its front. Any left out show `art`, or the plain colour |
| `looks` | Other pictures, for when it is doing something. See below |
| `views` | Pictures of someone from other sides. With them, `"facing"` can also be `"camera"`. See below |
| `blink` | The front of someone again, with their eyes shut. See below |
| `idle` | Someone breathes, blinks and looks aside now and then while they stand still. People do it by themselves. `"seated"` for somebody on a chair, `false` for somebody who is stiff or dead. See below |
| `settles` | How many seconds someone who is `idle` stands before they glance aside, after they walked, spoke or posed: `2`. Without it they may look away for a moment between two things they do |
| `gestures` | What someone who is `idle` does now and then. See below |
| `stride` | Metres that one step covers in the pictures of them walking. See below |
| `pace` | How many metres a second they walk, or walk and hurry: `1.2` or `[1.2, 3.4]`. See below |
| `changes` | Pictures in between two others, such as someone turning round. See below |
| `eyes` | Where their eyes are on `art`. See below |
| `crisp` | The smoothing leaves their pixels clearer, so that their face can be read. Whoever has a line gets it by themselves, in every room they are in. `false` for somebody who only calls out from afar. Everybody else stays soft, and so stays in the background |
| `like` | Another thing to take everything over from. See [What you don't have to write](#what-you-dont-have-to-write) |
| `label` | The name on its stand-in box. If a thing has the same name as someone in `people`, the box also shows when they talk |
| `hidden` | Not there until the `appear` move |
| `floats` | `true` for wood and whatever else is light: pieces of it float when they end up in water. Something that breaks off whole, with `"count": 1`, then lies down flat and drifts round to a side |
| `catches` | `true` for a table, a crate or anything else with a flat top: loose bits from a `burst` or a `shower` that come down on it stay there. A number is how high up its flat part is, in metres, when something sticks out above it. Without it they fall through to the floor. For what stays where it is |
| `hangs` | Swings from its top instead of its middle |
| `tip`, `roll`, `spin` | How it starts out: leaning, turned or turning |
| `drifts` | `[degrees, seconds]`, for what hangs on a wire, such as a mobile: it slowly turns that far to and fro, about once in so many seconds. Hang one part `on` another, each with a time of its own |
| `on` | Makes it a part of another thing, which it goes along with. See [Things with parts](#things-with-parts) |
| `with`, `during` | Only there while another thing is, or while that person holds a pose, or one of several. See [Things that come and go together](#things-that-come-and-go-together) |
| `strip`, `shapes`, `rope`, `rim` | For things that play in a take. See [Takes](#takes) |
| `springs`, `dangles`, `slips` | It takes being moved the way a real one does. See [Weight](#weight) |
| `part`, `upright`, `covers` | For things with parts. See the same place |
| `inside` | It is darker inside it than outside, as in a car or a hut. See [Things with parts](#things-with-parts) |
| `hinge` | What it turns round on `open`: its `left` edge, like a door, or its `back` edge, like a lid, where `swing` 100 is a little past upright |
| `swing` | How far something with a `model` or `panel` turns on `open`, in degrees. Less than 0 is towards whoever stands in front of it |
| `gathers` | `left` or `right`, for a `panel` with the `model` of a curtain. `open` then draws it to that side, seen from its front, where its folds go into a few wide pleats, and its hem swings after it. `shut` draws it back |
| `glow` | Ignores the room's light. For lamps, screens and windows, and for ice, wax or milky glass, which light goes through: with the room's light alone, the side away from the lamps looks like steel. What glows dazzles, so make its colors about a third darker than they should look, and paint light and shade as parts of their own |
| `light` | Makes it a lamp. See [Light and shadow](#light-and-shadow) |

## Art

Point `art` at a file in the scenario folder, or start the path with `shared/`.

- **An image**, such as `art/bust.png`. For animation, put equal frames side by side and set `frames` and `framesPerSecond`. With `order`, such as `[0, 1, 2, 1]`, they show in that order and can come back.
- **Code**, such as `art/clock.js`. It exports a `size` in pixels and a `draw(surface, { time, thing })`. `size` is `[width, height]`, and `surface` can do `rect`, `frame`, `line`, `ellipse`, `polygon`, `text` and `textCentered` (`engine/surface.js`):

  ```js
  export const size = [40, 30];
  export function draw(surface, { time }) {
    surface.rect(0, 0, 40, 30, '#d8e4e2');
    surface.line(20, 15, 20 + 10 * Math.cos(time), 15 + 10 * Math.sin(time), '#3a6f7c');
  }
  ```


**People and hands** can have a picture for each thing they do, in `looks`:

```json
"dealer": {
  "size": [0.7, 1.8],
  "at": [-8.2, 10.7],
  "art": "art/dealer.png",
  "looks": {
    "talk": { "art": "art/dealer-talk.png", "frames": 2, "framesPerSecond": 6 },
    "raise": "art/dealer-raise.png"
  }
}
```

| Look | Shown while they are |
| --- | --- |
| `walk` | Walking toward the viewer |
| `approach` | Walking slantwise toward the viewer, half-turned. Drawn heading right, and can have a `left`. Optional: without it, `walk` or `cross` shows, whichever is nearer |
| `cross` | Walking sideways. Draw them heading right; it is flipped for left. Someone with a flower or a badge on one side needs a second strip, heading left, with it where it belongs, in `left`, such as `"left": "art/buyer-cross-left.png"` |
| `depart` | Walking slantwise away, half-turned. Drawn heading right, and can have a `left`. Optional: without it, `cross` or `leave` shows |
| `leave` | Walking away, seen from behind |
| `leap` | In the air, seen from behind, for a `slide` away from us with a `leap`. Without it they keep the stride they left the ground with |
| `run` | Running sideways, drawn heading right, above 3.2 metres a second. Without it, `cross` shows |
| `lookBack` | The same as `cross` or `run`, with their head turned to look behind them. Shows for two steps and a half out of seven |
| `push`, `pushAway` | Behind something they `push`, sideways and seen from behind, with their hands on its rail, 0.55 metres ahead of the middle of the picture. The sideways one is drawn heading right and can have a `left`. Without them, whoever pushes walks behind it with empty hands |
| `startled` | Hands up in fright. Shows for a moment when something heavy lands or breaks close by |
| `talk` | Speaking. The thing needs the same name as the person in `people` |
| `raise`, `palm`, `point`, `reach`, `grip`, `surrender` | In that pose, set by the `pose` move |

**Which one shows depends on the angle between their path and the line from them to the viewer**, wherever the viewer looks: `walk` at 0 degrees, `approach` at 45, `cross` at 90, `depart` at 135, `leave` at 180, each up to half way to the next one the person has. Round a corner they go from one to the next, a picture each. Someone who only has `approach` or `depart` uses it for straight up and straight away too, such as a runner who never does that. `node workshop/tools/angles.mjs <scenario>` lists every walk whose picture doesn't fit.

For a strip of someone walking, give `steps`, how many steps it shows, in place of `framesPerSecond`. It then goes on as they walk, so their feet keep time however fast they go. Four frames are the least: a step, the legs passing, the other step, the legs passing. Eight look smooth: at the usual pace the screen shows six or seven pictures in the time two steps take, so more only cost memory. Any picture of someone may be wider or narrower than `art`, such as for a long step or an arm held out, but must be as tall. Its middle stays where it is. A strip can have a `stride` of its own, such as for a run.

`stride` on the thing itself is how many metres one of those steps covers in the pictures. With it, a foot on the floor stays where it was put. It also sets how someone walks: a small one for quick little steps, a long one for a march.

`pace` is how fast they go when a `slide` or a `push` leaves out `seconds`. Real people take about 2 steps a second, and 3 when they run, so make it twice the `stride`: `"stride": 0.6, "pace": 1.2`. The second number is for `"hurry": true`, three times the `stride` of their run. Without it they hurry at one and a half times their pace, and without a `pace` they go as fast as Carter, 2.4 metres a second, which is too fast for the legs in most pictures. `node workshop/tools/steps.mjs <scenario>` lists everyone whose legs don't fit.

Give `talk` 6 `framesPerSecond`. Store each different mouth once, three to six of them, and say in `order` which one shows when, counting from 0, for two seconds or more. **Only the mouth and the eyes may differ from frame to frame**, so nobody changes shape while they talk. The first frame has the mouth shut: everyone starts there, and goes back to it for a moment after their last word.

A pose can have a strip of its own with the mouth moving, in `talk`. It shows when they speak in that pose:

```json
"looks": {
  "cross": { "art": "art/dealer-cross.png", "frames": 4, "steps": 2 },
  "point": { "art": "art/dealer-explain.png", "talk": { "art": "art/dealer-explain-talk.png", "frames": 3, "order": [0, 1, 2, 1, 0, 2, 2, 1, 2, 0, 1, 0], "framesPerSecond": 6 } }
}
```

`blink` on the thing itself is `art` again with the eyes shut, such as `"blink": "art/dealer-blink.png"`. It shows for a moment every few seconds, while they stand facing us and do nothing else.

All are optional. `cross` and `leave` fall back to `walk`, and everything falls back to `art`. Walking comes before a pose, and a pose before talking. Make every picture of one person the same size in pixels, with their feet in the same place.

**Pictures in between** take someone from one picture to another in steps, such as half-turned on the way round. Use whole pictures of them, not ones pieced together from cut-out arms, and leave them out if you have none. List them in `changes`, each with the two pictures it joins and a strip of what comes between, four frames unless `frames` says otherwise. `"keeps": true` is for a way on which only the head moves: hands that lie on a table [as a thing of their own](#things-that-come-and-go-together) stay there.

```json
"changes": [
  { "from": "art/dealer.png", "to": "art/dealer-back.png", "art": "art/dealer-turning.png", "frames": 3 }
]
```

One strip does for both ways: it plays backward to go back. It takes as long as the `pose` move does. It works for `art`, `looks`, `views` and the pictures in `gestures`, and any two that no strip joins change at once.

**People who face one way** can have a picture for each side they are seen from, in `views`. The game shows the one that fits where the person on the feed is standing, so guests in a group keep facing each other as someone walks past:

```json
"tall guest": {
  "size": [0.63, 1.84], "at": [2, 9], "facing": "west", "art": "art/tall-guest.png",
  "views": { "side": "art/tall-guest-side.png", "back": "art/tall-guest-back.png" }
}
```

`art` is the front. `views` can have `quarter` (half turned, front showing), `side`, `quarterBack` (half turned, back showing) and `back`. Draw the first three heading right; they are flipped for left. All are optional, and a missing one falls back to the nearest. While someone is in sight they never skip a side, so with only some of the pictures they keep the one they show until they are out of the picture. Someone who walks, poses, or talks towards us shows their `looks` instead.

**People who face us** and then go somewhere turn round on the way with `"facing": "camera"`. Give them `views` too. They face whoever is on the feed, and when they set off to a side or away, or stop, they turn through the pictures of the sides in between, one each frame, instead of flipping. With a `slide` they turn during the first step, before they have really moved. Once they are there they turn back to us, which suits somebody who only steps aside. **Whoever leaves for good gets `"stayTurned": true` on that `slide`:** they go on facing the way they went. Put them back in the pose `stand` as they set off, because a pose shows them from the front, and give them the view that they then show, mostly `back`. A view can have a picture for `left` too, for a flower or a badge that must not change sides: `"quarter": { "art": "art/buyer-quarter.png", "left": "art/buyer-quarter-left.png" }`. People who face their own way, with `facing` in degrees or a direction, turn through their sides in the same way.

Someone who faces a friend can also talk and pose without turning to us. Give that view its own `looks`, and `blink` if you have it, made from that side and flipped along with it:

```json
"views": {
  "quarter": {
    "art": "art/baron-quarter.png",
    "blink": "art/baron-quarter-blink.png",
    "looks": { "talk": { "art": "art/baron-quarter-speaking.png", "frames": 3, "order": [0, 1, 2, 1, 2, 0], "framesPerSecond": 6 }, "raise": "art/baron-quarter-sip.png" }
  },
  "back": "art/baron-back.png"
}
```

**People who wait about** come alive with `"idle": true`. They breathe slowly and, if they have `views`, glance aside once in a while, each in their own time. While they walk, talk or pose they don't even do that. With `"idle": "seated"` they are calmer still and only the top 30% of the picture moves, so draw the back of their chair lower than that. Give them `views` as well if the camera moves past them: they then stay as they sit, and only their head turns to look round. For the odd bigger gesture, add pictures and how many seconds each is held:

```json
"gestures": [
  { "view": "quarter", "steps": [["art/tall-guest-quarter-lift.png", 0.3], ["art/tall-guest-quarter-sip.png", 1.1], ["art/tall-guest-quarter-lift.png", 0.3]] },
  { "view": "front", "steps": [["art/tall-guest-laugh.png", 1.4]] }
]
```

A gesture only plays while its `view` is the side that shows, so make its pictures from that side and the same size. The game keeps them rare: one every 10 to 24 seconds, by someone in the picture and close enough to notice, and one person at a time. Give one where they laugh `"laugh": true`, and a friend beside them who has one too joins in a moment later.

**What everyone does by themselves.** You never write these in a scenario:

- They keep still. While they talk or hold a pose, their outline doesn't change at all.
- After a line they hold their pose for a moment, in case they go on.
- Whoever has a part in the conversation and stands within 3.5 metres looks at the one who speaks.
- Eyes go first, then the head, then the shoulders. For someone without `views` only the eyes can, so say where they are in `eyes`: for each, the pixel where its dark row starts and how many pixels it is long, such as `[[35, 10, 3], [40, 10, 4]]`.
- A few of them look up when the person on the feed comes close.
- They flinch and look round when something heavy lands, falls over, breaks, slams, flashes, bursts or charges, and recoil when someone rushes past them.
- Nobody does any of it at the same moment as anybody else.

### Hands and arms

The person on the feed has arms, so a hand never floats about on its own. An arm hangs from the shoulder and bends at the elbow and the wrist. It is flat pictures on real bones, drawn in the room at its true size, so the lamps light it and things can be in front of it. Its pixels are as large as those of the scene, however fine its pictures are. Give each room where you see them a `left arm` and a `right arm`:

```json
"right arm": {
  "shape": "arm", "hand": "right", "size": [0.252, 0.313], "at": [0, 0], "hidden": true,
  "art": "shared/art/carter-right-open.png", "limb": "shared/art/carter-arm-right.png",
  "looks": { "grip": { "art": "shared/art/carter-right-grip.png", "frames": 6, "holds": [-0.006, 0.076] } }
}
```

`art` is the open hand seen from their own eyes, with the wrist in the middle, 65% of the way down. `limb` is the arm in its sleeve, from the wrist to the shoulder. Each of the `looks` is a strip in which the fingers go from open to closed, and `holds` is the spot between the fingers where they hold something, as [right, up] in metres from the wrist. `ahead` is how many degrees the hand tips away from the viewer, as a hand does that reaches forward. At 50 a finger is a third shorter and looks stubby. The looks are `open`, `spread`, `point`, `grip`, `hold`, `pinch`, `take`, `press`, `steer`, `cup`, `drop`, `tug`, `palm` (something small lies in the hand), `pen` (held between finger and thumb to write or draw, or for a lipstick) and `drum` (four fingers that drum on a table one after the other, for someone who waits). An arm without pictures shows as a plain strip. Carter's arms, ready to copy, are in `shared/art/README.md`. **Bare hands** get `"soft": true` as well: lamps then reach their skin from every side, as they do faces. Without it, a hand in front of a bright wall is as dark as a glove.

The moves `reach` and `unlatch` do the rest. They are timed from films of real people opening doors. An arm is as long as a real one: a hand gets about 70 cm from the eyes. For anything further away, let them `walk` closer in the same moment. `tuning.mjs` names every hand that stops short.

- **A hand that points or goes with the words goes up, keeps still, and drops.** A `reach` with `inFront`, a `pause` of about a second, and a `reach` with `away`. It doesn't bob, and it goes down once the words are said. It starts with the words too, because it takes 0.8 seconds to get up there: when a line gets shorter, look at the `pause` before its hand. `tuning.mjs` names those that bob, stay up for 4 seconds or are only up when the words are over.
- **To throw or let go of something small,** go from `pinch` to `spread`, not to `open`, and put the hand `away` right after it. With `open` the fingers stay closed in a ring until the next `reach`, in front of the very thing that one should see fly.

#### Doors

To walk up to a door, open it and go through, write one beat:

```json
{ "through": "west door", "to": "inside", "look": "dealer's face", "heels": true }
```

It needs a door with a `swing`, a handle that is `on` the door, and an arm in the room. The game works out the rest from where they are: where they stop, which hand goes for the handle and when, the sound, and how they walk on while the door still swings open. The hand sets off a second before the feet arrive, and nobody stands still in between. All of that was tuned by eye on the four doors of the painters, and it is the same for every door.

- `via` is the way to the door, and `look` what they face once they are through. Leave out `heels` for somebody who isn't heard.
- `by` names an arm, `handle` a handle, and `degrees` how far it is pressed down, 40 if you leave it out.
- It is for a door that is pushed. If the door opens towards them, the checker's play-through says so: turn its `swing` round.

For a door that is pulled, a lid or a car, put it together yourself:

```json
{ "move": "reach", "thing": "right arm", "to": [-0.085, 0.12, -0.13], "on": "door handle", "pose": "grip" },
{ "together": [
  { "move": "unlatch", "thing": "door", "by": "right arm", "handle": "door handle", "degrees": 40, "lean": 0.75 },
  { "inOrder": [{ "pause": 0.75 }, { "move": "walk", "to": "inside" }] }
] }
```

That is somebody who already stands at the door. Somebody who comes walking doesn't stop first, so all of it goes beside the walk that leads there, with `onward`. This is what `through` does, written out:

```json
{ "together": [
  { "move": "walk", "to": "outside", "look": [-27, 1.22, 10.8] },
  { "inOrder": [
    { "pause": 6.9 },
    { "move": "reach", "thing": "right arm", "to": [-0.085, 0.12, -0.13], "on": "door handle", "pose": "grip", "onward": true },
    { "together": [
      { "move": "unlatch", "thing": "door", "by": "right arm", "handle": "door handle", "degrees": 40, "onward": true },
      { "inOrder": [{ "pause": 0.4 }, { "move": "walk", "to": "inside" }] }
    ] }
  ] }
] }
```

- The first `pause` is as long as the walk minus 1 second. `npm run check` says so if the second walk begins before the first is over, and `node workshop/tools/timeline.mjs <name> <scene>` shows how long each move takes.
- The spot "outside" is 0.42 m from the middle of the closed door, and 0.33 m from its centre line towards the handle, so that the door swings past them. They look at a point just above the handle.
- `onward` makes the hand quicker, because the walk brings it nearer. It stays open until it is almost there. The door opens a little faster too, so that it is out of the way.

What the settings do:

- `to` is where the hand goes: a thing, a spot or a place in the room. With `on` it is measured on that thing, and the hand goes along with it, as on a handle or a steering wheel. When that turns, the wrist gives way as a real one does: it goes part of the way round with the wheel, and the arm does the rest.
- The hand is quickest early on and slows down for the last bit. It opens on the way, comes over the thing, and closes once it is there. `over` changes how far it comes over it, in metres; less than 0 comes from underneath.
- `unlatch` opens something by the handle that the hand is on. Leave out `handle` if the handle is part of the door. With `degrees` it turns about its middle, like a lever, and without it opens on its own hinge. The hand goes along until the arm is too short or the door is nearly half open, and then lets go and drops out of sight, so no `away` is needed. `lean` is how much the body goes along. Let them walk on, or climb in, while the door is still opening, as people do.
- `inFront` holds the hand up in front of the eyes instead, as [right, up, ahead] in metres.
- `away` lets go and brings the hand down, out of sight. `down` lets the arm hang with whatever is in the hand, such as a case. It swings while they walk, and shows when they look down. `turn` bends the wrist.
- Leave out `seconds` and the hand takes its usual time. `hurry` is twice as fast, for a fright.
- An arm is as long as a real one, about 0.65 m from the shoulder to the wrist when it is stretched. So stand close enough: a hand that cannot get there stops short.
- To put something in a hand, set `"on": "right arm"` on it, measured from the spot the hand holds. A `grip` on something that hangs under it, such as a case, comes from above by itself. To pick something up, `carry` it `"by": "right arm"`.
- Look at what the hand does. Arms come from below, so what you see of them depends on where the person looks.

### Mirrors

A thing with the shape `mirror` shows the room in front of it, the way a real one does: what is in it moves as the person looking into it moves. Behind it goes a frame, or the housing of a car mirror, which is a thing or a part of a model.

```json
"mirror": { "shape": "mirror", "size": [0.235, 0.07], "round": true, "at": [0, 1.485, -0.442], "facing": -162, "tip": 8, "on": "van" }
```

- `facing` is the side it shows, as for a `panel`, and `tip` turns it up or down. To show someone what is straight behind them, turn it half way between them and that.
- `round` rounds its corners.
- `wide` is for one that bulges, such as the mirror on a car door: 2 shows twice as much, half as large.
- The person who looks into it never shows in it. Neither do other mirrors.
- The room is drawn once more for each mirror that shows, so keep them small, as on a car, and use only a few. One that is less than 8 pixels wide, or seen from behind, costs nothing and shows its frame.

### 3D models

A `card` always shows the same side, so a statue drawn as one seems to turn on the spot when someone walks past it. A `model` is solid, and lit like one:

```json
"silver flame": { "shape": "model", "size": [1.07, 2.1, 0.91], "at": [-6.8, 0.9, 11], "model": "models/silver-flame.json" }
```

**From a picture.** Leave out `model` and give it `art`: the cut-out picture is puffed up to the depth in `size`. It keeps the picture exactly and suits anything mostly seen from the front.

**From a model file**, a list of `parts` in metres. The whole is stretched to fit `size`, so keep the same proportions. To keep every part exactly where it is instead, give the file a `size` too, `[width, height, depth]` of a box around the middle: for a car door that must fit its car. The front faces south, towards smaller norths.

```json
{ "parts": [
  { "name": "egg", "ball": [0.9, 1.2, 0.9], "at": [0, 1, 0], "color": "#b8af9f", "shine": 0.3 },
  { "name": "stem", "loft": [[0, 0.7, 0.7], [0.1, 0.2, 0.2], [0.5, 0.4, 0.4]], "color": "#a56f40", "shine": 0.6 }
] }
```

| Part | Made from |
| --- | --- |
| `ball` | `[width, height, depth]` |
| `block` | `[width, height, depth]`, standing on its `at`. `taper` narrows the top |
| `vault` | `[width, height, depth]` of one bay of arched ceiling, seen from below. `at` is where its arches start |
| `loft` | Slices from the bottom up, each `[height, width, depth]`, and maybe how far east and north it sits. For pots, stems and bodies. `folds` `[how many, how deep]` hangs it like cloth, and `bumps` push it out or in, each `[east, up, north, reach, how far]`. Both ends are closed, so make something hollow, such as a bell, from two `skin`s, the inner one facing in |
| `tube` | Points along it, each `[east, up, north, thickness]`, and maybe degrees of twist. For limbs, ribbons and rings. `flat` squashes it, and `closed` joins the ends |
| `skin` | Rows of points, each `[east, up, north]`, from the bottom row up and from left to right as seen from outside. For anything the others can't make: car bodies, sails, curtains. It only shows from outside, so cloth needs a second one facing the other way |

Any part can have `at`, `turn` (degrees round east, up and north), `color`, `shine` (0 dull to 1 polished), `mirror` (0 to 1, for polished metal and glass: it seems to reflect a bright ceiling, dark walls and the floor) and `facets` (true for hard edges). `round` and `steps` set how finely it is cut. `mirrored` adds the same part on the other side, west for east, for wheels, arms and wings. Pale stone looks best in a mid tone such as `#b8af9f`, because lamps brighten it.

`lit` is the colour in which a lamp shines once it is on, such as `"#fff6de"` for a headlight and `"#ff3a2a"` for a back light. The part keeps its `color` as long as the lamps are off. **Whoever has driven or cruised has them on,** by itself, and `"lampsOn": true` on the thing turns them on from the start. A lamp that is on dazzles more than anything that only has `glow`, and never looks smaller than two pixels, so cars at night can be seen from the end of the street. It lights up nothing around it. That takes a lamp with a `light`, [as a part of the car](#things-with-parts).

For blossom, leaves, grass or wood, give a part a `speckle`: a list of a few colours, mixed in small cells. `grain` is the size of a cell in metres, one number or one each way (`[0.03, 0.05, 0.2]` makes streaks), and `holes`, 0 to 1, is the share of cells left open, to see through leaves.

A `skin` can be **leather** or **wood**, painted once while the game loads, so it costs next to nothing to draw. The dashboard in Lot 13's car (`models/sedan-body.json`) has both:

```json
{ "skin": […], "color": "#a06042", "leather": { "seams": [0.066], "thread": "#f3cda4" } },
{ "skin": […], "wood": ["#1f110a", "#3a2013", "#5a3520", "#7c4e30", "#93613d"] }
```

`leather` takes the part's `color`. All its settings are optional: `grain` is the size of its pebbles in metres (0.006), and `seams` are rows of stitches in the colour `thread`, each so many metres from the skin's first row. They follow that row when it bends. `wood` is a list of its colours, from dark to light, and its grain runs along the rows. Pebbles and stitches of their real size are too small to see on this screen, so both are drawn a little larger.

Give cords, rods, chains and window bars, as a `tube` or a `block`, `"thin": true`. They then stay an unbroken, thin line however far away they are. Without it, anything thinner than a pixel breaks up and flickers. A gap between two surfaces, such as the one round a door, breaks up in the same way: slope the edge beside it, 2 to 3 cm wide, so that a line stays in view (`models/arched-oak-frame.json` in Lot 13).

A part with `glass`, 0 clear to 1 black, is a pane you can see through. Tinted windows look dark from outside, with the street showing in them, and lighter to someone who sits behind them. Lamps shine through any tint. `stones` cuts a part out of stones, as below.

A part with `"art": true` shows the thing's own `art`, seen from the front and as wide and as high as the thing, so a carved or round-topped door can have the grain of a real one. Draw it at 80 pixels to a metre. Without a picture the part keeps its `color`. From behind it is mirrored.

A model that stands about in numbers, or that is seen from far away and close by, can have `"simpler": true` beside its `size`. Wherever a pixel is wider than 4, 8, 16 or 32 cm, the game then leaves out its parts that are narrower than that, and the points that make no difference from there. It does this once, while the game loads. The parked cars in Lot 13 have thousands of triangles close by and a few hundred in a mirror, and look the same. It isn't worth it for a model that is mostly seen from close by or behind other things: house fronts took as long as before.

### Things that are different in every game

Say what they can be in the room's `mixes`, and name the mix in every thing that belongs to it. Such a thing only needs a place, a direction and a `shape`:

```json
"mixes": {
  "parked cars": {
    "off": [0.22, 0.07, 1.2],
    "kinds": [
      { "model": "models/parked-taxi.json", "size": [2.2, 1.7, 4.62], "covers": [1.65, 4.32] },
      { "model": "models/parked-hatchback.json", "size": [2.18, 1.49, 4.05], "colors": ["#a3281f", "#d9d6cc", "#2f5d8c"] },
      { "gone": true }
    ]
  }
},
"things": {
  "parked car 1": { "label": "Car", "shape": "model", "mix": "parked cars", "at": [149.4, -0.13, -5.6], "facing": "west" }
}
```

- They are dealt like cards: no kind comes again before all have been, and none comes twice in a row. A kind that should be there more often has more `cards` in the deck, such as `"cards": 5`. Without it, it has one.
- A kind can have any setting of a thing. `colors` is a list to pick from, and the last three colours don't come again if there are others. `"gone": true` is an empty place.
- In a model, `"color": "own"` gives a part the colour that the thing has in `stage.json`, so one file does for every colour. It works for any thing, in a mix or not. If the light on a wall is painted on (`glow`), that part gets a `shade` too: the colour that a white wall would have there, such as `"shade": "#8f7a5a"` below a lamp. The game mixes the two.
- `off` is how far they may stand from their place: metres along, metres aside, and degrees. Leave enough room between two places for the longest kind and twice that.
- Every new game deals again. A restart from a checkpoint brings back what was there.
- The checker and all tools always get the same mix, the first of everything. To see others, pass `new Game({ …, pick })` a function that throws dice.

### Things with parts

A car is a body, wheels, a door and a steering wheel. Each part is a thing of its own, so any move can turn it, but it stays with the body and hides with it:

```json
"van": { "shape": "model", "size": [2, 2, 4.8], "at": [3, -5], "facing": "west", "covers": [1.6, 4.4], "model": "models/van-body.json" },
"van door": { "shape": "model", "size": [1.2, 1.9, 0.4], "on": "van", "at": [0.9, 0, -0.6], "facing": "east", "swing": -68, "model": "models/van-door.json" },
"front left wheel": { "shape": "model", "size": [0.7, 0.7, 0.2], "on": "van", "part": "front wheel", "at": [0.8, 0, -1.5], "facing": "east", "model": "models/van-wheel.json" }
```

- `at` and `facing` of a part are measured from the middle of what it is `on`, as if that faced south. So a car's nose is at smaller norths, and east is the driver's left.
- `part` tells `drive` what to turn: `"wheel"`, `"front wheel"`, `"steering wheel"` or `"needle"`. A needle is that of a dial: it goes up as the car speeds up, and falls back to where its `roll` puts it as the car stops. `fastest` is the speed at the far end of its dial, in kilometres an hour. Without it the needle turns 7 degrees for each metre a second. People drive at 15 to 25 in town, so a dial that ends at 40 to 60 shows it best, or 120 for a car that comes with a `speed`. `gears` makes it the needle of a rev counter: the speeds at which the car changes up, such as `[12, 30, 50, 75, 110]`. It climbs from where it idles, drops with each change of gear and climbs again. A car that drives at one speed all the time has needles that stand still, so let it pull away or stop where they can be seen.
- `covers`, `[width, depth]`, is the ground that the whole keeps in shadow. Any wide model needs it, because without it the shadow is a circle as wide as the model. `false` is for no shadow, such as for the front of a building with a doorway in it.
- A card can be a part, such as a hand on a steering wheel. `upright`, 0 to 1, is how much it stays the right way up while the wheel turns.
- A part can `slide` as well. The places are then measured like its `at`, so a hand that slides to a handle `on` a door goes along as the door opens.
- A lamp can be a part too. Headlights that light the road are a lamp `on` the car, with an `aim` at a hidden thing `on` the car in front of it. For all other cars that drive at night it is enough if their model has `lit` lamps.
- `inside` keeps the light of the street out of a car: `"inside": { "outline": [[0.2, 0.9, -1.3, 2], [1, 0.9, -1.3, 2], [1.45, 0.6, -0.3, 1.4]], "letsIn": 0.4 }`. Each row of the `outline`, from the bottom up, is a height, half as wide as the inside is there, and where its front and its back are, measured like the `at` of a part. `letsIn` is how much of the light around it gets in through the windows, 0 to 1. The car's own headlights light nothing in there, and those of another car no more than an ordinary lamp. A lamp that is inside, such as the glow of the dials, shines as usual. So does all light on the outside of the car. A door that opens gets lighter bit by bit as it turns away from the car.
- To look out from the driver's seat, stand the person there with a spot and `carry` them `by` the car.

The gala's black SUV and Lot 13's sedan have all of these.

### A street that never ends

A talk in a moving car lasts as long as its lines, and a question as long as the player thinks. So part of a street can be endless. Build it of equal blocks, at least two, and say in the room where they are:

```json
"endless": { "from": [46, -10], "to": [286, -10], "every": 48 }
```

- `every` is how long one block is. Everything that stands there gets `"passes": true`: houses, parked cars, and cars that come the other way. Only that goes along when somebody starts over.
- `{ "move": "cruise", "thing": "suv", "speed": 65, "ahead": 96 }` drives along it. Whenever less than 96 metres are left in front of the car, it is put back a block, with all that passes. Nobody can see that, as long as what stands beyond the blocks says so.
- **`"beyond": true`** belongs to all that stands past the end of the blocks and can be seen from there: the houses the street goes on with, their lamps, a tower, a bridge, the hills and the sky. It stays as far away as it is, and comes nearer only once the car has left for good. Without it a tower shrinks at once whenever the car is put back. People and small things there can go without. `workshop/tools/tuning.mjs` names what lacks it.
- Of the blocks, only what is nearer than the last of those 96 metres shows, so new houses come in sight bit by bit, and not a whole row of them at once. The game does that by itself, and lets the lamps there come up as slowly.
- **No stretch has to come twice.** Give what passes a [`mix`](#things-that-are-different-in-every-game). Whenever it goes from behind the car to the far end in front of it, it gets a new card, so another house or car comes in sight there. With single houses that is worth much more than with whole blocks: a street of whole blocks looked like a loop at once. A restart from a checkpoint brings the same row back.
- **Blocks that are not in a mix may be different too.** They change places with each other, and the first one comes again only after the last.
- Lamps that shine on the car stand in the same places in every block, or the light in the car changes. So they need no `passes`.
- Cars that come the other way `cruise` as well, without `ahead`. Give all of them on one lane the same speed, or they meet after a while.
- Whatever another car does near them, such as overtake, has to be over before the first time they start over, because a `drive` goes to a fixed place. Print where everything is with the tools, or watch it.
- **Then `drive` on** to where the street ends, with `"rollingIn": true`. Up to one block of the way is a matter of luck, so leave the talk 3 seconds of room.

Lot 13 begins on one: an avenue of 23 different buildings, which ends at a corner where Carter turns off. A turn is the best way to leave one, because what comes next may look like anything. `workshop/tools/clashes.mjs` knows about it.

### Things that come and go together

A whole street or the city outside a window is many things, walls and floors. Let them come and go `with` one of them, so that one move does it for all:

```json
"museum front": { "shape": "model", "size": [22.7, 8.65, 1.1], "at": [0, 0], "model": "models/museum-front.json" },
"house 1": { "shape": "model", "size": [13.2, 9.7, 0.88], "at": [39.6, -19.5], "with": "museum front", "model": "models/house-front-a.json" }
```

`{ "move": "hide", "thing": "museum front" }` takes the house away too, and every wall, floor and puddle with `"with": "museum front"`. Unlike a part, something `with` another thing keeps its own place and can move about, and a `hidden` of its own still counts. Do it where nobody can see it happen. It is for what would otherwise be in the way, such as a street right behind a window that looks out over the city, and it saves the time to draw what a scene is done with. What such a thing is `with` can't itself be `with` another.

With `during`, it is only there while the person it is `with` holds that pose, once they have got to it: `"with": "clerk", "during": "grip"`. Several poses go in a list, such as `["grip", "raise"]`, and with `"keeps": true` on the pictures in between, in the person's `changes`, it stays in sight on the way from one to the other too. That is for hands at work on a table, which are a picture of their own: see [Hands at work on a table](../docs/guides/animation.md#hands-at-work-on-a-table).

### Takes

Use a take when people, animals and props touch each other the whole time, as in a tug of war. Moves on their own drift apart there. A take fixes, for each of the 12 pictures a second, where everything is and what it looks like. Work it out with a script, name the file in the room, and play it with `act`:

```json
"takes": { "tug of war": "takes/tug-of-war.json" }
```

```json
{ "move": "act", "take": "tug of war", "part": "pull" }
```

The file has `framesPerSecond`, `count` (how many pictures), `marks` (the first and last picture of each part, counted from 0) and `things`. Each thing has lists with one entry a picture. `from` is the picture that the lists start at, and the last entry holds.

| List | What it sets |
| --- | --- |
| `at` | Its place, `[east, up, north]` |
| `picture` | Which picture of its `strip` shows. The strip is `{ "art", "frames", "rows", "size" }`: one image with all pictures side by side, in as many `rows` as you like, each `size` metres |
| `pose` | For an [arm](#hands-and-arms) of the person on the feed: one of its `looks` and how far it is closed, such as `["pinch", 0.5]`. `at` is then the spot that the fingers hold, and `roll` bends the wrist |
| `yaw`, `roll`, `tip`, `twist` | How it is turned. A picture with a `yaw` stays in one plane, so hands and props that touch stay together. `twist` turns a model round its own upright middle first |
| `shape` | How much of each of its `shapes` there is, 0 to 1. These are models with exactly the same parts as its `model`, such as the bag stretched, and the game blends them |
| `line` | The points of a `rope`, from its `at`. `rope` is how thick it is, in metres. Give it the `size` `[1, 1, 1]` and no model |
| `shown` | 1 if it is there, 0 if not |

An arm can have a `strip` too, for a hand that holds something you see change, such as a banana that is peeled and bitten. Its pictures may be taller than the other hands, with the extra height at the top, and wider, with the wrist still in the middle. `holds` on the strip is the spot between the fingers. For something that the other hand goes into, such as a purse, add `inside` to the strip: a second image of the same size and with as many pictures, with what is behind that hand. A hand held up about 5 cm further away than this one is then between the two. `ahead` on the strip says by how many degrees its fingers point away from the person instead of up. That is for a hand that works at something in front of it, such as a key in a lock: without it, `at` in a take puts the fingers in the wrong place. A `picture` of `null` goes back to the usual hands. The next `reach` with a `pose` does too.

People stay in the last picture of a take until something else shows them. A `picture` of `null` goes back to their usual pictures, and so does the next `pose`. So after a take that somebody lives through, give everyone who acted in it a `pose`, or they go on standing there with the pistol up.

`"rim": true` gives a model the bright edge that people have, so the two look lit alike. For an arm or a hand that belongs to somebody's picture, add `"soft": true`: lamps then reach it from every side, as they do people, and it has the same tone as the rest of them. A `panel` can be `soft` too, and then it keeps no light out, as other panels do.

### Weight

Three keys give a thing some weight. Nothing else has to be said: how it leans, swings or slides follows from how it, or what it is `on`, sets off, stops and turns. They cost nothing while everything stands still.

| Key | What it does |
| --- | --- |
| `"springs": true` | The body leans outward in bends, over and back once, and rocks when something hits it. It stays level as it sets off, brakes and drives, because there should be no bounce. For cars, carts and prams. Its `wheel` and `front wheel` parts stay on the road |
| `"dangles": true` | It hangs from the middle of its top and swings when that moves: keys, a lantern, a coat hanger, a case held by its handle. A number instead, 0 to 1, is how soon it hangs still: 0.07 is `true`, and 0.3 to 0.4 is for what a hand holds. A hand with the pose `grip` holds it back, so it swings less than half as far. It hangs straight down, even from a shelf that tips over. It needs a `model` or a `box`, or a flat picture with `"hangs": true`, which swings to the sides only |
| `"slips": [0.1, 0.2]` | It lies loose on what it is `on`, and slides up to so many metres to the sides and to the front and back when that brakes or turns hard |

A `drive` with `crashes`, an `open` with `hits` and anything that lands with a bang shake what `springs` or `dangles` close by. To let go of something that dangles, `drop` it. When a crane picks up a car with springs, `hang` it: then it swings from `chain` metres of chain until `hang` with a `chain` of 0 lets it go.

### Cloth

A length of cloth that comes off a roller is a thing without a model or a picture. It needs `cloth`: how deep its `folds` are, in metres, and the `speckle` and `grain` of what it is woven from, as in a model file. Its `size` is the box it moves in, and as high as the cloth.

```json
"canvas": { "shape": "model", "size": [3.6, 1.9, 3.6], "at": [-38.2, 0.15, 23.2], "color": "#d8ccb0", "cloth": { "folds": 0.05, "speckle": ["#d8ccb0", "#cec1a4"], "grain": 0.012 }, "covers": false, "hidden": true }
```

`{ "move": "bundle", "thing": "roller", "cloth": "canvas" }` winds the person on the feed up in it. Start the roller just out of view, about 1.5 metres away, so that nobody sees where the cloth begins. With two rollers, one on each side, it closes in from both; give both moves `"shows": 0.6` then, so that the layers nobody sees from inside aren't drawn.

`"soft": true` is right for a thin `box` of paper or cloth as well, which light shines through.

### Walls and streets of stone

```json
{ "from": [14, 0], "to": [27, 0], "height": 9.3, "color": "#c0a06a",
  "stones": { "size": [0.62, 0.31], "colors": ["#c0a06a", "#ab8d5a", "#d0b27c"], "gap": "#58452a", "rough": 0.35 } }
```

`size` is one stone, `[width, height]` in metres, and `colors` are the tones they come in. `joint` is the gap between two, in metres, and `gap` its colour. `rough` is 0 for smooth to 1 for hewn, and `uneven`, 0 to 1, is how much the widths differ. `"even": true` starts every row at the same place, for tiles. With `"uneven": 0` and a wide `joint` as well, the stones become the windows of a house far away: they melt together there instead of flickering. For a house, put a stone wall behind a model of its windows, doors and ledges, as in the gala's street.

### Water and fish

```json
"floors": [{ "area": [0, 0, 8, 6], "height": -1.5, "color": "#6fb5a8" }],
"water": [{ "area": [0, 0, 8, 6], "height": -0.1, "color": "#35c4c4", "clear": 3.4 }],
"shoals": {
  "piranhas": { "model": "shared/models/piranha.json", "count": 28, "size": [0.2, 0.3, 0.44], "area": [1, 1, 7, 5], "depths": [-0.8, -0.4] }
}
```

- `water` fills an `area` up to its `height`. The further away something in it is, the more it takes on the water's `color`; at `clear` metres about two thirds is lost. The room shows in the surface, and lamps light it. Put a floor under it for the bottom, and mounds along the edge for a natural bank.
- Someone who sinks below the surface sees it from underneath.
- A shoal swims about by itself inside its `area`, between its two `depths`, with the lowest first. Its model faces south, the way it swims. The fish are things named after the shoal, such as `piranhas 1`.
- `swarm` sends them after something. Without `bite` they only circle it, which is a good warning. `spill` colours the water, and `burst` adds splashes: bits that land in water sink.

### Tunnels and warps

A room with a `tunnel` shows it wherever nothing stands. They fly along it by themselves, so the room needs no walls or floors, only a spot and the things that float along:

```json
"time tunnel": {
  "sky": "#000000",
  "ambient": "#404040",
  "tunnel": { "speed": 12, "sun": "#fffbe6", "moon": "#dfe6f2", "stars": "#e8ecff", "light": 0.6, "end": { "size": 0.04, "colors": ["#bcd3e6", "#f9cfae"] } },
  "spots": { "flying": { "at": [0, 0], "look": [0, 1.6, 100] } },
  "things": {}
}
```

| Setting | Meaning |
| --- | --- |
| `colors` | The rings that rush past, in the order they come. The usual ones are a night, a dawn, a day and a dusk |
| `length` | Metres until the colours start again |
| `ribs`, `rib` | How many ribs go round the wall, and their colour |
| `twist` | Degrees the ribs turn for each metre, so they spiral |
| `bend` | Metres the tunnel snakes to either side |
| `speed` | Metres a second. Past four times the `length` it looks no faster |
| `end` | The light at the far end: its `size`, 0 out of sight to 1 all of the picture, and its `colors` from the top down. With `art` it is a picture of where the tunnel leads. Save that at 320 x 180, the size of the feed: it is small and round at first, comes nearer as the end does, and at 1 it fills the feed pixel for pixel. The haze round it takes the middle one of the `colors`, so pick those from the picture |
| `sun`, `moon`, `stars` | Their colours. Suns are on the lightest ring, moons on the darkest and stars on all dark ones. Leave them out for none |
| `light` | 0 to 1, how much of the light on things comes from the rings around them |
| `toward` | The place the end is at. North, level with the eyes, if left out |

`fly` changes the `speed`, the `twist` and the size of the `end` on the way.

`warp` gets someone into a tunnel and out again:

```json
{ "move": "warp", "at": "mirror", "through": "time tunnel", "near": 0.8, "seconds": 3 }
```

- The picture drains into `at`, and the tunnel opens there. With `near`, things closer than that many metres hold on longest, such as what is in their hands.
- End the scene there. The next one starts in the room of the tunnel, on a spot that looks at its end, and the flight goes on without a break.
- To come out somewhere, start that scene with `"seconds": 0`, and then the same with `"amount": 0`.
- `fly` works during a `warp` too.
- Lettering on walls cannot twist, so it goes as the warp begins.

### Pictures on walls and floors

```json
"walls": [{ "from": [-4, 0], "to": [-4, 16], "height": 5, "color": "#aa9885", "art": "art/stone.png", "repeat": [4, 5] }],
"floors": [{ "area": [-4, 0, 4, 16], "color": "#eae1c6", "art": "art/tiles.png", "repeat": [2, 2] }]
```

- Draw them flat and straight on, at about 83 pixels to a metre, the same as people. The wall above is 4 m wide and 5 m high, so its picture is 333 x 417.
- A repeating picture must join up with itself. Rows of copies start at the bottom of a wall, so a skirting board lands on the floor.
- The left of a wall's picture is at `from`. From behind, it is mirrored. For a different picture on each side, use two walls. See [Thick walls](#thick-walls).
- The top of a floor's picture is north. Copies start in the north-west corner.
- See-through pixels are holes, for arches and fences. `doorways` are cut out of the picture.
- `frames` and `framesPerSecond` work here too, for water.
- Doors, lamps, windows and curtains are better as `panel` things in front of the wall. A skyline is a wall or models far away with `glow`.
- The `color` is used until the picture exists.

### Thick walls

```json
{ "from": [-27, 7.2], "to": [-27, 32.8], "height": 6, "color": "#aa9885", "thick": 0.4, "facing": "east", "doorways": [{ "along": 3.2, "width": 1.34, "height": 3.2 }] }
```

Without `thick`, a wall is as thin as paper, which shows wherever someone looks through a doorway or past its end. `thick` is in metres, and `facing` is the way its front looks. The front stays on the line from `from` to `to`, and the rest of the wall is behind it.

- 0.2 to 0.3 suits a wall inside a house, 0.4 a museum, and 0.6 or more an outside wall.
- The inside of a doorway carries on the wall's picture. So let the wall run on past the doorway by at least its own thickness. Where it ends sooner, the picture runs out and the inside is one flat colour. It may overlap the next wall, if both have the same picture and it lines up.
- `"round": true` on a doorway makes its top a half circle, as wide as the doorway. Its `height` is to the highest point. A thin wall can have one too. Give a wall that shares it from behind the same.
- For a different picture on each side, use two walls that face away from each other and meet in the middle, each with half the thickness and the same doorways.
- Doors, signs and lamps go on the front of the wall, not on the middle of it.
- The walls of a hallway behind a doorway start where the thick wall ends, not on its front. Where both share the same place, they flicker in stripes.

### Pictures of damage and flying pieces

- **`cover`** takes `art`, a 320 x 180 picture of the water, blood, cracks or fire, see-through where the person can still see out. It comes into view by itself: water rises, blood runs down, cracks spread and fire climbs. `dark` has no picture. Under water, a thing nearer than 2 metres looms up through the picture, so something can still drift onto the lens.
- `burst` with `"form": "drop"` throws blood, wine or water: the drops are round, and each leaves a stain on the floor where it lands, drawn out the way it came in. With `"wet": true` as well they leave none. Add `"streaks": 0.04` for fast ones.
- **`burst`** and **`shower`** take `art`, a strip of different pieces side by side, and `frames`, how many there are. Each piece thrown is one of them, picked at random. Its `size` is the height of a typical piece in metres, so draw pieces at about 83 pixels to a metre, or larger if they pass close to the camera.

### Pictures on the desk

These are copied pixel for pixel, so sizes are exact. `npm run check` tells you when one is wrong.

| Setting | Picture | Pixels |
| --- | --- | --- |
| `desk.art` | The room, the desk and the monitor frames, with nothing on them | 480 x 270 |
| `art` of a monitor in `desk.monitors` | What is on that side monitor. The title goes over the top 11 rows | 64 x 96 |
| `looks` of a `phone` | `resting` (also between rings), `ringing`, `answered` | Up to 128 x 96 |
| `looks` of a `letter` | `sealed`, `ready` (just arrived), `read` | Up to 52 x 36 |
| `open` in the `looks` of a `letter` | The page held up to read. Its `art` and `text` go on top | Up to 300 x 176 |

In `desk.art`, leave room for the screens, which the game fills in: the main one at 80, 24 (320 x 180) and the side ones at 6, 44 and 410, 44 (64 x 96 each). The desk top starts at about 210, and the items lie at the two ends. A letter ends at row 258, centred at 40 or 440 across. A phone ends at row 266, 2 pixels from the side of the screen. A tall one stands in front of the corner of the feed there, which looks like dirt on every picture: `aside` moves it clear. Its `answered` picture ends at row 270, the edge of the screen, so that the cord can run off it to the player: draw the phone in it 4 pixels higher than in the others. Questions and subtitles are centred, and move over just enough to clear what is on the desk. They fit between a phone and a letter, but not between two phones.

An item without a picture for what it is doing shows its first one, and the drawn one if it has none.

### Light and shadow

Light comes from lamps you can see. Any thing becomes one with `light`:

```json
"painting spot": {
  "label": "Spot", "shape": "box", "size": [0.14, 0.2, 0.14], "at": [-11.6, 3.15, 10.2], "color": "#ffecd0", "glow": true,
  "light": { "reach": 6, "strength": 0.9, "aim": [-13.5, 1.5, 10.2], "spread": 56 }
}
```

| Setting | Meaning |
| --- | --- |
| `reach` | How far the light gets, in metres. It fades smoothly to nothing there |
| `strength` | 1 is full. Most lamps are 0.5 to 1 |
| `color` | The colour of the light, if it is not the colour of the thing |
| `aim`, `spread` | Makes it a spot, aimed at a place or a thing, which it follows, or `"down"`, `"up"` or `"front"`, the way the lamp faces. `spread` is how wide the beam is, in degrees. Never aim it at something that turns, such as a steering wheel, or the light swings away with it: aim at a small hidden thing beside it |
| `evenly` | The name of a painting, or a list of paintings that hang side by side. The lamp then lights all of it the same, from edge to edge and in the shape of its frame, as picture lamps in a museum do. `strength` is how bright that is, and 0.6 to 0.9 is usual. `aim` it at the painting too: `spread` is how far the light goes on the wall around it. The light goes along when the painting moves. If the painting leaves and the lamp should stay, such as when it sinks into its pedestal, name a hidden `box` of the same size in the same place instead |
| `up` | How high on the thing the light is, in metres. Usually its middle |
| `bounce` | How much of the light comes back off the room and softly fills it, 0 to 1. Usually 0.42 |
| `shadows` | `true` for crisp shadows of people, boxes and models. The lamp needs an `aim` |
| `within` | `[west, south, east, north]`: the light stays inside this area. For a strong lamp in a room with an open arch, which would otherwise throw a bright patch with hard edges on a wall of the next room. Through a door that swings, let it reach a door's width further, so that the open door stays lit |

- Walls, shut doors and other `panel` things stop light. Doorways let it through. So does a piece of wall that is less than 25 cm wide or high, such as one left over beside a doorway: put a `panel` 1 cm behind its front, inside the wall. A wall with a skirting of its own lets a thin line of light from the room behind it onto the floor: keep that lamp `within` its own room. Bright specks in a corner have the same cause, because within 2 cm of a wall its other side counts as in front of it: put a second wall 2.2 cm behind the first, where nobody sees it.
- Light moves with its lamp and goes out when the lamp is hidden.
- Hang lamps just under the ceiling. For a room to feel lit, use a wide ceiling light and add spots on what matters.
- Around 15 lamps can reach any one place before the game slows down. A narrow spot with `"bounce": 0` only counts where its beam falls, so there can be dozens of those.
- For a room lit by spots, point a few wide lamps at the ceiling to fill it softly, then add spots with `"bounce": 0, "shadows": true` on what matters. The gala's main hall does this.

In a `cinematic` room, lamps shine as real ones do:

- **Only where they point.** Behind and beside its beam a lamp with an `aim` lights nothing, and it has a halo only for someone it shines at. A sign has none unless it has `glow`. A lamp without one shines all round, like a bulb or a lantern. So give every lamp with a shade, a back or a housing an `aim`: `"down"` with a `spread` of 190 for a flat ceiling light, which also reaches the tops of the walls beside it, and about 130 for a table lamp. Turn the lamp itself the same way, with `facing` and `tip`.
- **From what glows on it**, wherever that is on the model, so `up` is not needed. A long one, such as a tube over a painting, lights along its whole length.
- **Weaker with the square of the distance.** `strength` is how bright it is at what it is aimed at, or where its beam lands. Nearer by it is brighter, further away soon dimmer, and `reach` is where it ends.
- **Back off what it hits.** `bounce` is how much light comes off the wall, floor or ceiling where the beam lands, in a little of the colour of that. Off a whole floor, some of it comes down again from the ceiling, so a stage or a table gets it too. Give a small spot `"bounce": 0`. Do not add a lamp by hand for light that comes off a wall.
- **Hardly through a curtain.** One that `gathers` stays dark deep in its folds, however bright it is behind it.

The game adds shadows: a soft dark patch on the floor under every person and prop, and a thin line of light on the sides facing the lamps. So draw things evenly lit, without a shadow of their own. Panels and things that `glow` get neither. In a `cinematic` room, something thin that hangs in the air, such as a rope between two posts or a picture on a wall, darkens the floor hardly at all: no `"covers": false` needed.

Anything not drawn stays see-through. There are no half-clear pixels.
