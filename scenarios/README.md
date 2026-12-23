# Writing a scenario

A scenario is a folder with three files. `_template` is a small working example to copy.

- `script.md`: the story, written for people.
- `scenario.json`: who is in it, what is on the desk, and what happens in each scene.
- `stage.json`: the rooms, and where everything in them stands.

`npm run check` explains mistakes in plain words, so check early and often.

## scenario.json

| Key | Meaning |
| --- | --- |
| `title` | Shown on the start button |
| `player` | Who the player is. This person speaks the answers |
| `onFeed` | Whose view is on the main monitor |
| `people` | Everyone who speaks: `name`, `color`, and an optional 26 x 26 `portrait` |
| `desk.colors` | Any colours to change from `interface/theme.js` |
| `desk.monitors` | `left` and `right`, each with a `title` and `lines` |
| `desk.items` | Up to two items, one on each `side`. The kinds are `phone` and `letter` |
| `start` | The first scene |
| `scenes` | Every scene, by name |

A letter can have `text` and `art` (up to 148 x 110 pixels). Until the art exists, describe it in `pictureOf`.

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

`room` and `spot` put the person somewhere at once. Leave both out to carry on from the scene before, exactly where things were.

### Beats

| Beat | What it does |
| --- | --- |
| `{ "speaker": "carter", "line": "…", "voice": "audio/x.mp3" }` | Someone speaks. `voice` is optional |
| `{ "move": "fall", "thing": "piano", "onto": "camera" }` | Plays a move |
| `{ "together": [ … ] }` | Plays beats at once and waits for the slowest |
| `{ "inOrder": [ … ] }` | A sequence inside a `together` |
| `{ "text": ["…", "…"] }` | Fades in lines on black |
| `{ "desk": "ring", "item": "phone" }` | A phone can `ring` or `hangUp`. A letter can `deliver` |
| `{ "waitFor": "phone.answered" }` | Also `<letter>.opened` and `<letter>.closed`. It counts if it already happened |
| `{ "sound": "thud" }` | A name from `shared/sounds`, or a file such as `audio/x.mp3` |
| `{ "pause": 0.5 }` | Waits, in seconds |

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

## Moves

| Move | Use it for |
| --- | --- |
| `walk`, `look` | The person on the feed goes somewhere, or turns to something |
| `fall`, `throw` | A thing drops, or hurtles through the air. Aim at `"camera"` to hit the lens |
| `topple`, `swing`, `spin` | A thing tips over, swings and settles, or keeps spinning |
| `slide` | A thing or character glides to a place |
| `charge` | A thing rushes along the ground and stops right at its target |
| `circle` | A thing goes round a place, closing in if asked |
| `carry` | A thing goes along with another thing or the camera. Leave out `thing` to carry the person on the feed, or `by` to let go |
| `pose` | Someone raises a hand, points, says stop or gives up. Works on people made as described under Art |
| `hold` | A thing comes up in front of the lens and stays there, such as the hands of the person on the feed. `amount` 0 lowers it |
| `sink` | A thing drops straight down. Leave out `thing` to drop the person on the feed |
| `tumble` | The person on the feed is knocked down, or rolls down the stairs |
| `open`, `shut` | Doors and lids |
| `burst` | Rubble, splinters, sparks or gore |
| `shower` | Paper, keys, snow or confetti rains down |
| `flash` | A gunshot, lightning or explosion lights the room, or headlights sweep across it |
| `cover` | The lens goes `dark`, or gets `water`, `blood`, `cracks` or `fire` |
| `appear`, `hide` | A thing is suddenly there, or gone |

Most moves take `seconds`. Each file in `moves/` lists its settings.

To see most of them in action, run `npm start` and open `http://localhost:8080/tools/preview.html?scenario=_moves`.

A disaster is a few moves with different things. A piano, a chandelier and a marble head can all use `fall`. Different art, sound and timing tell them apart. A hollow `box` that falls straight down over the person traps them inside, which makes a bell, a cage or a crate.

## stage.json

Sizes and places are in metres: `[east, north]` on the floor, or `[east, up, north]`.

Each room can have:

- **`sky`, `ambient`, `lights`**: the background colour, the light that is everywhere, and lamps with `at`, `color` and `reach`.
- **`floors`, `ceilings`**: an `area` of `[west, south, east, north]`, a `color`, a `height` and optional `tiles`.
- **`walls`**: `from` and `to` on the floor, a `height`, a `color`, an optional `trim`, and `doorways` placed `along` the wall.
- **`signs`**: lettering on a wall, which appears once it is close enough to read.
- **`spots`**: named places to stand. `look` sets which way to face.
- **`things`**: everything else, props and people alike.

A thing has a `size` of `[width, height]`, a place `at` the middle of its base, and a `color` for its stand-in box. It can also have:

| Key | Meaning |
| --- | --- |
| `shape` | `card` always faces the viewer (the default). `panel` is flat and fixed, like a door. `box` is solid and needs a third size, its depth |
| `facing` | `north`, `south`, `east` or `west`, for panels and boxes |
| `art` | See below |
| `label` | The name on its stand-in box |
| `hidden` | Not there until the `appear` move |
| `hangs` | Swings from its top instead of its middle |
| `tip`, `roll`, `spin` | How it starts out: leaning, turned or turning |
| `glow` | Ignores the room's light |

## Art

Point `art` at a file in the scenario folder, or start the path with `shared/`.

- **An image**, such as `art/bust.png`. For animation, put equal frames side by side and set `frames` and `framesPerSecond`.
- **Code**, such as `art/sunflower.js`. It exports a `size` in pixels and a `draw(surface, { time, thing })`.

**People** are easiest as code. `shared/art/person.js` draws someone from a short description: colours, build, hair, and a `wear` function for what makes them unique. Copy one from `scenarios/gala/art/`, such as `dealer.js`. They breathe and blink by themselves, walk whenever `slide` or another move takes them across the floor, and turn their back when leaving. Give the thing the same name as the person in `people` and their mouth moves when they speak.

**The hands of the person on the feed** come from `shared/art/hands.js`. Copy `scenarios/gala/art/carter-hands.js`, make them a `hidden` thing in every room that needs them, then use `hold` to show them and `pose` to change what they do.

Anything not drawn stays see-through. There are no half-clear pixels.
