# From a script to a finished mission

Follow the steps in order. After step 4 the mission can be played from beginning to end with labelled boxes for everything. All later steps make it better, and it stays playable the whole time.

Two examples to look at while you work: `scenarios/_template` is the smallest scenario there is, two questions' worth of everything. `scenarios/gala` is a complete one, and `scenarios/lot-13` is the newest, which stops after the auction for now.

## 1. The script

Run this once, with a short name in lowercase:

```
npm run new-scenario -- ice-age
```

It copies the template to `scenarios/ice-age`. Put the script into `script.md`, **word for word**. If you only have an idea, write the script first and let your person read it before you build anything.

A script says, for each question:

| Part | Example |
| --- | --- |
| Where we are and what we see | *Four doors under white arches, a painter's name above each* |
| Why the question comes up | The informant called: "Behind the melting clocks." |
| The question and two to four options | Who painted the melting clocks? |
| What the player's character says for each | "Dalí. Last door on the right." Equally sure for all of them |
| What happens after each wrong one | Its own disaster, caused by that answer |
| A timer, if it is urgent, and what happens when it runs out | 10 seconds. The Curator's hand on her shoulder |
| The clue on the desk | The invitation with a clock over a branch |
| The dry line that gives the answer | |

Check it against the [story rules](#story-rules) before you go on. About five questions and two to three minutes of play is the right length, and scenes are short.

## 2. The map

Make a table of rooms, how they connect, and where each question and disaster takes place. Then draw a simple floor plan in metres. Things to settle now, because they are hard to change later:

- **One mission is one world.** Rooms that Carter walks between are one entry in `stage.json`, laid out side by side as they really are. A place that is only reached by a cut can be its own room.
- Doors about 1 m wide, 1.3 m if something large has to go through.
- High ceilings where something falls.
- About 0.6 m between Carter and anything she touches, 1.2 to 2 m between her and someone she talks to.
- Walls or corners between the lamps of one part and the next. About 15 lamps can reach one place.

## 3. The stage

Write `stage.json`: floors, walls, lamps, spots and things. Leave out `art` and `model`. Everything without a picture is a box with its name on it.

- Give people the same name as in `people`. Then the box shows who is talking.
- **Leave out whatever the game fills in by itself:** how people breathe, how fast they walk, how their mouths move, how clear their faces are. [The list](../../scenarios/README.md#what-you-dont-have-to-write).
- **Somebody or something that is there already** is one line: `"doorman": { "like": "lobby/valet", "at": [3, 2] }`.
- A door that Carter goes through needs a `swing`, a handle `on` it, and her arms in the room. Then `{ "through": "door", "to": "inside" }` does the rest.
- Name spots after what happens there: `"at the button"`.
- **Something that another mission has already:** if it must stay the same everywhere, like Carter's arms or her steps, it belongs in `shared/`. If one of the two may change it, copy it, and say in your `art/README.md` where it came from. That is how `lot-13` uses the gala's people and rooms.
- Every room needs a lamp, or it is black.

## 4. The scenes

Write `scenario.json`. Build one question at a time, with all its endings, and check after each:

```
node workshop/tools/quick-check.mjs ice-age
```

Look at it as you go. Run `npm start` and open `http://localhost:8080/tools/preview.html?scenario=ice-age`, or without a browser:

```
node workshop/tools/film.mjs ice-age "the gate" gate.png
```

Things that aren't obvious at first:

- **A thing as a target means its middle.** For somebody's face, write `"valet's face"`.
- **Carter's walks are silent** without `"heels": true`. A `hurry` has no footsteps of its own yet: play one of Lot 13's `heels-running-9-steps`, `-10-steps` or `-12-steps` beside it. Each step takes 0.27 seconds.
- **Answers that are places,** such as two doors, must be the same in everything but their name: the same model, the same distance from her, and nobody nearer to one of them.
- **The names of poses are slots.** Put any picture into one that is free. To turn somebody round, use a picture from behind. To lean them over, use `tilt`.
- **Films leave out the names on the boxes.** Add `--names` to see them.
- **A film ends when the question appears.** Add `--waiting 5` to see what happens during the first five seconds of thinking.
- **Lettering on walls is drawn last**, over steam and smoke. Keep it away from them.
- **A `loft` in a model is closed at both ends.** For something hollow, such as a bell, use two `skin`s, the inner one with its points the other way round.
- **Not in the script?** The report after winning and the words on the side monitors often aren't. Suggest some, and tell your person.

**The mission is now playable.** Show it to your person before you go on. Everything about the story is cheap to change now and expensive later.

## 5. Timing

- Print the times with `node workshop/tools/timeline.mjs ice-age "the gate"`.
- Compare with [a disaster in seconds](animation.md#a-disaster-in-seconds). Does the player see the cause? Is there a quiet beat before it?
- Cut whatever is slow. No scene should make a player wait who has seen it before.

## 6. Models and light

Replace the boxes of objects with 3D models, largest first. Then light each room: a few wide lamps that point at the ceiling, then narrow spots on what matters. See [style.md](style.md#light).

## 7. Pictures

Go through the whole script and write down every pose of every person. Then ask your person for all pictures at once, as in [pictures.md](pictures.md#what-to-ask-for). Go on with other steps while you wait. The game shows boxes until they are there.

When they arrive: check them, convert them, name them in `stage.json`, and list them in the scenario's `art/README.md`.

## 8. Movement of people

Walks, talking, poses and gestures, as in [animation.md](animation.md).

## 9. Sound and voices

- Footsteps, doors and phones are in `shared/sounds`. New sounds that others can use go there too, and it is Granite's area.
- Recordings of lines go in `audio/`, and into the beat as `voice`. The subtitle then stays exactly as long as the recording.

## 10. The desk

A picture for the desk, the two side monitors, and every letter. Check that each clue can be read, and that it really gives the answer to someone who looks closely.

## Story rules

- Every wrong answer has its own disaster, caused by that answer. Running out of time has its own too. A question where nobody dies is fine now and then, if the wrong answers lead to a different conversation.
- **Decide first whether the mission has hearts,** as Lot 13 does. With them, write two endings for every wrong answer: how the person gets away with it, with the right answer said in passing, and how they die. Put two easy questions before the first one that should be able to kill, start a chapter every three to four minutes, and let the last question take all hearts. [How](../../scenarios/README.md#hearts).
- The reply sounds just as confident, right or wrong.
- The situation raises the question before the panel appears.
- The clue is on the player's desk.
- Everyone takes ridiculous things seriously. Nobody winks at the player.
- One short, dry line after a disaster, together with the right answer.
- A timer only when it is urgent.
- How each person talks is on [their sheet](../characters/README.md).

## The test before it is finished

Start with `npm run ready -- <name> --everything`. It runs every check there is and says what the scenes still lack. Then work through the rest. Fix, and test again from the top of the part you changed.

### Errors

- [ ] `node workshop/tools/quick-check.mjs <name>` says "every route plays" with nothing to fix
- [ ] The tests pass
- [ ] Played once in the browser, all the way, with the browser's console open and no red lines in it. No browser? Say so in the pull request, and somebody else does it
- [ ] Every wrong answer chosen once. Every timer run out once. With hearts: once with a heart to spare, and once with the last one
- [ ] After each disaster, both ways back work: from the last words, and from the beginning
- [ ] Letters opened and closed during a question. The phone picked up late
- [ ] Escape pauses and goes on, also in the middle of a line and during a timer
- [ ] The menu that Escape opens lists every scene of the right way through, and none of their names gives an answer away

### Look

- [ ] `node workshop/tools/film.mjs` for each scene, looked at as a sheet
- [ ] `npm run ready -- <name> --everything` lists nothing you can't explain
- [ ] The list at the end of [animation.md](animation.md#before-you-call-it-finished)
- [ ] No box with a label left, unless it is on purpose

### Speed

Three pictures are drawn at once, so one may take 166 ms on the player's computer. A cloud computer is slower than a laptop, so **compare with `main` on the same computer** instead of looking at the number alone.

- [ ] `node workshop/tools/speed.mjs <name>`: no scene is much slower than the gala's slow ones, measured on the same computer
- [ ] Files: at most 3 MB for people, and the whole scenario around 12 MB
- [ ] It starts within a few seconds

| Too slow? | Try, in this order |
| --- | --- |
| Many lamps reach one place | Fewer lamps, smaller `reach`, `"bounce": 0` for narrow spots |
| Shadows | `"shadows": true` only for the few lamps where they show |
| Models with many parts | Fewer parts on what is far away. Hide what the scene is done with |
| Many people | Only those who can be seen |
| Glass and mirrors | One at a time in view |
| Memory | Fewer or smaller pictures, `order`, mirrored ones |

### Finishing

Finish as `CLAUDE.md` says under "Finishing": bring in the latest `main`, run both checks after that, push your branch, open a pull request, and say in it how to see the new mission.
