# How everything is animated

Read this before touching or ordering any picture of a person, an animal or a hand, and before you animate a new scene. The rules hold in every art style. Only the numbers marked "in this style" belong to today's look ([style.md](style.md)).

## The five rules behind everything

1. **Only what acts changes.** From one picture to the next, every pixel without a reason to move is the very same pixel. Copy the last picture and change a part. Never redraw the whole person.
2. **People are calm.** Body language is natural and sparing unless the story asks for more. Someone who stands about stands still.
3. **Few clear poses, held.** Get into a pose in one or two pictures, hold it for a second or more, come back.
4. **Everything has weight.** It gets going gently and stops gently. Only impacts are sudden.
5. **Every change has a cause.** A guard flinches because a gun went off. Nothing moves to look busy.

An earlier version broke the first rule: arms and heads were cut out and turned, and bodies leaned, nodded and breathed as a whole. It looked as if people twitched and changed shape when they talked. It was thrown out. Don't bring it back.

A scene may still ask for more, such as a nod or a bow. Then only that part moves, once, for a reason in the story, and never while the person talks.

## Timing

The screen shows 12 pictures a second. Not everything uses all of them:

| What | Pictures a second | Each picture stays |
| --- | --- | --- |
| Walking, running, falling, fights, everything thrown | 12 | 1/12 s |
| Gestures, talking, glances | 6 | 1/6 s |
| The view, doors, cars, props | 12 | 1/12 s |
| Breathing | a change every 2 to 3 s | |

No picture ever shows for a single 1/12 second between two others, except in a walk, a run or a fast action.

## People

People are flat painted figures that always face the camera, in a room that is 3D. Everything else is a 3D model: cars, doors, statues, props, furniture.

### Standing

- **Breath:** the chest and shoulders rise by one pixel (0.012 m in this style), hold, and drop again. Once every 4.6 to 6.2 seconds, everybody at a different time. Head and legs don't move.
- **Blink:** 1/6 second, about every 4 seconds.
- **A glance or a gesture:** one person in the room at a time, once in 10 to 24 seconds. Never within 2 seconds of walking, talking or posing. (`"settles": 2`, which people in new scenes have by themselves.)
- These happen by themselves (`engine/idle.js`). A gesture that the player must see is a `pose` in the scene. One that is only nice to see at the right moment is a `gesture`, and heads that turn to Carter are a `notice`.

### Talking

- **One picture of the body, 3 to 6 pictures of the mouth.** The outline doesn't change by a single pixel.
- Three mouths are enough: shut, half open, open. Store each once, and list the order they show in with `order`. The order in use is shut, half, open, half, open, shut, half, open, open, half, open, shut.
- The mouth is shut at the start, in pauses and at the end.
- **The first picture of a talk strip is the picture they stood in, pixel by pixel.** Talk pictures from another sheet are another drawing, and five people turned into somebody else as they opened their mouths. Take only the mouth from them and set it on the standing picture ([`speaking_faces.py`](../../workshop/archive/people/speaking_faces.py)). `tuning.mjs` names everybody for whom more than 1% changes.
- **An open mouth is small and soft.** The upper lip stays where it is and the lower lip goes down. Only about three pixels are dark, in a brown red and not black, with shades of the face round them. A wide dark bar right under the nose looks like a moustache. [`mouth.py`](../../workshop/archive/takes/concierge/lot-13/mouth.py) sets the concierge's pixel by pixel.
- **No head bob while talking.** A `nod` comes before or after the line: the head goes down 3.5 cm in front of the collar in a quarter of a second, the eyes shut, and it comes back up slower. Nothing else moves.
- One pose per line. It stays up for 0.8 seconds after the line, in case the person goes on.

### Gestures and poses

- A pose keeps the legs, feet and clothes of the standing picture, to the pixel. Only the arm, the hand and the head differ.
- A strip is: half way, held. The game plays it forwards, holds the last picture, and plays it backwards.
- **A new pose from pictures that are there: borrow whole arms.** Nobody has every gesture on their own sheets, but somebody else has it: look through all of `workshop/pictures` for the arm you need, painted in one piece from the shoulder seam to the fingertips. Cut it out along the seam, dye the cloth and the skin like those of the person who gets it, darken the jacket a little under it, make the result small with `pixels.py`, and put the standing picture back wherever no arm is or was. Then body and face are the same to the pixel. [delight.py](../../workshop/archive/takes/banana/guard/delight.py) does it for the museum guard with arms of the auctioneer, the captain and the man in purple. **From the front, never put a gesture together from an upper arm, a forearm and a hand that are cut apart and turned.** That was tried first: a painted arm that comes toward us is short and thick, and one that is turned stays long and thin, so his arms bent like hoops and didn't belong to his shoulders. Cashus: "Arms look horrible". The pictures on the way from one pose to the next need whole arms too.
- **Several cries, several poses:** give each cry a line of its own, so that the subtitle changes with the pose. In one long line nobody knows which words belong to which.
- **A gesture is there when its words are, so it begins half a second earlier.** A pose that starts together with its line looks late: it takes a quarter of a second to get there, and in the browser the feed shows two pictures after the subtitle, three on a slow computer (`engine/painters.js`). The museum guard's hand reached his heart 0.4 to 0.5 seconds after "How brave!" showed. So put the pose in a `together` with the line before, after a `pause` of that line's length minus the pose's `seconds` minus 0.25. A line lasts its words divided by 2.9, at least 1.1 seconds, plus 0.25. `tuning.mjs` finds poses that start with their words. **Films don't show the delay,** because `film.mjs` draws without painters: a gesture that is right in the game comes two or three pictures before its words in a film.
- **The eyes stay his own in every pose.** Don't paint them wider for a big feeling: at this size that takes two white pixels beside a dark one, and next to his usual shaded eyes he seems to stare. The arms and the words carry the feeling, and at most he shuts his eyes, with the picture of his blink.
- Say in the scene when it ends, with the pose `""`, and give the next thing a moment to breathe.

### Turning

- **In new scenes, whoever looks somewhere turns the head and not the body.** Up from a book, at a screen, at Carter, over to someone else: the body, the arms and the legs stay the very same picture, and what the hands were at goes on. Make a set of heads for one body, and join two of them with a strip in `changes`, such as the head half way with the eyes shut. For someone with hands on a table add `"keeps": true` to it, so that the hands stay too. The concierge in Lot 13 is the example: [`looks.py`](../../workshop/archive/takes/concierge/lot-13/looks.py). Nothing does this by itself, and the people who are in the game already stay as they are, unless someone asks for it.
- When the whole person turns: eyes, then head, then shoulders, 1/6 second each.
- Through the side views there are pictures for: front, half-turned, side, half-turned away, back. Never flip from front to back in one picture.
- When somebody sets off, 1/12 second for each side, during the first step. `slide` says which way they are about to go, so they have turned before they really move and never glide off while still facing us.
- Somebody who has had enough of Carter and walks off doesn't look back at her when they arrive. Give that `slide` `"stayTurned": true`, and they stay turned the way they went.

### Walking and running

- 8 pictures for a walk in this style, 4 to 8 for a run, at 12 a second.
- **Tie the steps to the ground covered, not to the clock.** `stride` is how many metres one step in the pictures covers, and a round of the strip has two. Measure it in the side view: how far the foot on the floor moves back from the picture where it lands to the one where it lifts. Feet then never slide, however fast the person goes.
- **Then choose how fast they go, so that the legs look real.** A real person takes 1.9 steps of 70 cm a second. In our pictures a step is 55 to 65 cm, so give people a `pace` of 1.1 to 1.3 metres a second: 2 steps a second. That also shows the pictures in an even rhythm. When they run, 3 steps a second: a `stride` of 1.3 goes with 3.4 to 3.9 metres a second. At the 2.4 metres a second of the camera their legs would whirl twice as fast as real ones.
- The body is lowest as a foot lands and highest as the legs pass each other.
- Arms swing opposite to the legs, elbows loose. The head and the body keep their shape.
- **The picture fits the angle.** What counts is the path and the line from that person to Carter, not where she looks. Straight at her is the front, 45 degrees off is half-turned, 90 is the side. The game picks the picture by itself (`walk`, `approach`, `cross`, `depart`, `leave`). Your part is a route they have pictures for. The simplest one: somebody who comes up to Carter walks straight along her line of sight.
- **A route past Carter shows many sides in a second.** Let it happen while she looks elsewhere, or keep it far from her.
- A half-turned walk can be made from a half-turned standing picture: the body stays, only the legs move ([slantwise.py](../../workshop/archive/people/slantwise.py)).
- **A walk from the side can be made from one standing picture from the side** ([stroll.py](../../workshop/archive/takes/banana/guard/stroll.py)), and looks better than a half-turned one, because legs and arms really turn in the plane of the picture. What makes it look real: a leg of true length (hip 0.93 m up, thigh 0.43, shin 0.42 for a man of 1.85 m), so that the leg he stands on is nearly straight. Arms that swing against the legs, 20 degrees forward and 15 back. A body that goes down a pixel or two as a foot lands. Knees that are always bent and arms that hang still look like sneaking.
- **Somebody who walks past Carter at a slant?** Let Carter step back first, to where the way is seen from the side, and wait there until they have passed. It looks polite, and the side view fits.
- **Nobody checks a walk inside a take.** `steps.mjs` and `angles.mjs` only know the moves. So count: 2 steps a second, 1.5 metres with getting going and stopping take about 2 seconds.
- In a side view, one leg is in front for half the round, then the other. If both halves show the same leg in front, it looks like limping. It is the most common mistake in generated pictures.
- Without a `pace`, somebody goes 2.4 m a second like Carter, and twice as fast in a hurry. Whatever is timed to a walk, such as a look that follows or a sound, has to be timed again when the pace changes.

### A fright

One picture to get there, 0.5 to 1 second held, a slow return. It happens by itself near anything that calls `stage.startle(at, power)`, from a power of 0.3. Nothing else makes people jump.

### Falling and being hit

A strip of 5 to 8 pictures at 12 a second. The last one stays. Move the thing with `slide` at the same time if the person ends up somewhere else. Bodies speed up until they land, and stop dead.

### Keeping one person the same person

- Same face, hair, clothes, colours and shoes in every picture. Put all of someone's pictures side by side on a bright plain background to check.
- All pictures of a person share one palette.
- **What they carry stays in the same hand** until they put it down or hand it over. Being mirrored doesn't count as handing over.
- A flower, badge, scarf or case on one side needs its own pictures for the other direction: `left`. Mirroring moves it to the wrong side.
- All pictures of a person have the same height, with the feet on the same line. They may be wider or narrower.
- No two people near each other share a face or the colour of their clothes.

## Carter's hands and arms

The player sees through Carter's eyes. When she does something with her hands in view, show it.

- Hands are flat pictures, in life size, on arms with real bones: shoulder, elbow, wrist. The game bends them so that the hand is where it has to be, and evens out their outline, so that it doesn't fray when the hand is held at an angle (`engine/arms.js`). Use `reach`, never `hold`, for her hands.
- In the original her sleeves are long, matte and black, tucked into the cuffs of shiny black gloves. A gold bracelet sits on the right wrist, in every shot. **In Lot 13 Carter is a man with bare hands,** a white shirt cuff and the black sleeve of a dinner jacket: the pictures in `scenarios/lot-13/art/hands/`. They are made from the gloves, and [`bare.py`](../../workshop/archive/people/bare-hands/README.md) makes a new one.
- **Hands rest while somebody only talks.** Cashus took every gesture out of the drive: both hands stay on the wheel, and only the horn takes one off it. A hand moves when it does something.
- An arm reaches 0.65 m from the shoulder. Stand about 0.6 m from a door, and look at the hand while it works.
- The hand moves first and fastest in the first third of the way, then slows down as it gets there. It takes 0.3 seconds, plus 1 second for every 1.5 metres.
- **A door by hand (`unlatch`):** the hand comes over the handle and presses, the handle is down after 0.4 seconds, the door gives just before, the hand pushes it along for a bit, lets go, and the door swings on alone. These times come from film of real people opening doors.
- **Nobody stops in front of a door.** The hand goes for the handle during the last steps, lands on it about 0.3 seconds before the feet stop, and the door gives as they arrive. Put the `reach` and the `unlatch` beside the walk, both with `"onward": true`. The numbers are in `scenarios/README.md`, under Hands and arms.
- Closed hands show in front of what they hold, so nothing pokes through the fingers.
- **Whoever talks with their hands** or points at somebody raises one hand, `inFront` of them at about `[0.2, -0.12, 0.46]`, **keeps it quite still, and lets it drop.** Cashus: "his hand shouldnt move while pointing or gesturing, it should just raise and then drop" (1 January 2027). So that is a `reach`, a `pause` of 0.9 seconds, or up to 1.4 for a long line, and a `reach` with `away`. Never a second `reach` a few centimetres further. `tuning.mjs` finds those, and hands that stay up for longer than 4 seconds. Hands that do something, such as throwing, eating or choking, do move. `drop` is an open hand that says "look at this", `pinch` makes a point, `point` warns. `cup` and `spread` held up like that look like "stop". In a car the left hand stays on the wheel.
- **Somebody who waits** drums on the table: `drum` for 0.5 seconds, then `press` with 0 seconds, as often as needed. The hand rests 10 cm above the top of the table, or it sinks in.

### What Carter holds

**What she only holds is a flat picture, with her hand drawn round it.** What lies, stands or falls in the room is a 3D model. So her keys are a picture on her fingers and turn into a model as they drop into the valet's hand, and her key card does it the other way round. A model stays right for what she takes over as it is, such as a clock that is thrown to her, and for what holds on to her.

- **A hand of its own for a thing that is always held the same way:** an `arm` with a `strip`, such as `hand with the paddle` or `hand with the banana` in Lot 13. A take with one picture for each state says which of them shows. Then `reach` with it, without a `pose`, because a `pose` goes back to the usual hands.
- **Something small that hangs from her fingers** is a card `on` the arm, with `"hangs": true` and `"dangles"`. It swings to the sides only, as it always faces us.
- **Going from flat to 3D**, or back, is a `hide` and an `appear` between two beats. Give both the same size, place and colours, and the model `"soft": true`, because lamps light a flat picture from every side. Otherwise it turns gray in that moment.
- **Something that a hand goes into,** such as her purse, has two pictures: the front in `art` and what is behind the hand in `inside`. The game draws them 9 cm apart, so a hand held about 5 cm further away than the purse is between them. In the pose `take` the fingers point away from her and the wrist is 5 cm nearer than they are, so there it takes 10 cm. Otherwise her sleeve lies on the front of the purse.
- **Whatever is longer than the purse is deep** would come through its bottom. Give it pictures that are cut off where the front hides them, and the whole one once it is far enough out ([banana.py](../../workshop/archive/takes/held-items/banana.py)).
- **What he pulls out of something shows where it comes from.** His car key sits in a lock with a rim and a slot, so one sees that it is in there, that he turns it and that it comes out. The hand is a strip of pictures with the key drawn between the fingers, and it plays from the moment they close. Fingers that lie beside a key that moves by itself look like a trick ([key_from_the_lock.py](../../workshop/archive/takes/held-items/key_from_the_lock.py)).
- **Nothing in his hand has the color of the hand.** A plain orange shrimp looked like one more finger. Make it paler, pinker or darker than skin, and give it edges or stripes.

## Things

| It should | Do this |
| --- | --- |
| Fall | `fall`: 9.8 m a second squared. 1 m takes 0.45 s, 5 m a full second |
| Fly in an arc | `throw`. Someone's hand lets go in the same frame |
| Break | Swap it for its broken state in the same frame as the `shatter` and the `burst`, and make the sound there too |
| Swing | `swing` with `settle`: big at first, then less and less |
| Roll | It turns exactly as far as it has travelled |
| Be pushed on wheels | `push`, never a `slide`. The front end leads and the rest trails after it. Whoever pushes stays behind it, hands on the rail in the looks `push` and `pushAway`, and it comes to rest as gently as it set off |
| Hang or lie in something that moves | `dangles`, `springs`, `slips`. They follow by themselves |
| Close, slam | Speeds up, stops dead, sound in the same frame |
| Flow, wave, burn | A strip that loops, 6 pictures a second |

- **What comes down on Carter comes down between his hands.** Both hands go up 24 cm to each side, so aim the last `look` before the fall at the thing itself. A look 15 degrees beside it puts it behind his own hand just as it falls.
- Pieces and drops are thrown by a formula from the moment they start. They land, bounce once or twice and lie still. They stay where they are: the room should look like what happened there.
- Cloth, crashes and struggles are worked out by a script before the game runs, never during it.
- Nothing hangs in the air. A lamp has a rod or a chain, a picture has a wall. Look at it from the side with `peek.mjs`.

### Handing something over

It takes about a second, and every part of it shows:

1. Whoever takes it puts out an open hand **before** the thing comes. For a person that is a pose with a flat hand at the height of the ribs.
2. Carter's hand moves toward that hand: aim at two thirds of the line from her eye to it, so that it stays in view. Her hand gets about 70 cm from her eyes. If that isn't enough, she takes a small step toward them while she holds it out.
3. Her fingers open, and the thing goes the rest of that line by itself, in 2 to 4 pictures. It is one thing all the way. If it has to be swapped for another one, such as the one in their picture, swap it in the same frame and the same place.
4. Her hand moves aside at once, or it hides the moment.
5. The other hand closes, and keeps the thing in sight until it is put away.

**Nobody has something all at once either.** Somebody who draws a weapon or a phone first brings it out, in 3 pictures of 2 frames: from behind the back, out of a jacket or off a table. The guard in Lot 13 pulls his katana out from behind him that way ([`guard_katana.py`](../../workshop/archive/people/guard_katana.py)).

**A blow with a sword is swift because of what is around it.** He stands still for half a second with his hand on the hilt. Then draw and swing are one movement of 3 pictures, with the blade a 3D model that comes past the lens, and what it hits moves in the very next picture. A blade that fast can't be seen in 3 pictures alone, so each of them has the crescent of light that it left behind, a model as well, as long as the blade came since the picture before. What follows is slow: he holds the sword where the swing ended, and the head falls for over a second. And whatever is in the way of the blade, such as Carter's hands, is out of the picture before it comes ([`katana_take.py`](../../workshop/archive/takes/katana_take.py)).

**When Carter pulls at something that sticks,** a take moves both: the thing, and his arm with `at` on the very spot he pinches and `pose` as `["pinch", 1]`. So the hand and the thing can't come apart. He pulls once in vain, and what comes loose jerks whatever it was stuck to ([`ship_goes_down.py`](../../workshop/archive/takes/ship_goes_down.py), the shrimp).

What went wrong before: a banana that jumped 31 cm from her glove to somebody's hip in one picture, while he never lifted a hand. And car keys that hung in the air 23 cm from her fingers, because her arm was too short for where they were. `tuning.mjs` finds both. Also look at the last pictures after a hand went down: whatever it held goes down with it and never stays behind at the edge of the picture.

### Hands at work on a table

A person is one flat picture, so somebody who stands behind a counter has their hands behind it as well, below its top. Someone who types, writes, deals cards or pours a drink there needs two pictures:

1. **Themselves with both arms bent, without the forearms.** It goes in `looks`, under a pose that is free, such as `grip`.
2. **Their forearms and hands,** a thing of its own: a `panel` with `"soft": true` and [`with` and `during`](../../scenarios/README.md#things-that-come-and-go-together), so that it comes and goes with that pose by itself. Its base is at the tips of the fingers, a finger's thickness over the keys, and `tip` leans it back to the elbows, about -75 degrees. So it lies where real forearms do, and the hands stay on the keys from wherever one looks.

Only the hands move, and the forearms a little with them, in 3 or 4 pictures at 6 a second, never both down at once for long. Put what they work on 20 to 30 cm from the edge on their side. A screen may hide the hands, but not the way to them: one has to see a forearm that comes over the edge of the table and goes on to the keys. Add pictures in between (`changes`) for the hands on the way there, and look at it from above with `workshop/tools/peek.mjs`, because from the front one can't tell whether the fingers are on the keys or beside them. The concierge in Lot 13 does all of this. [`keys.py`](../../workshop/archive/takes/concierge/lot-13/keys.py) made his pictures out of his own sleeves and gloves, and works out where the panel goes.

When a hand goes to something else on the table, such as a mouse, it has to end on it as seen from Carter's eye, and lie over it, not behind it. Don't stretch the panel with the forearms to get there: the hand is then seen from so flat an angle that it turns into a white ball. Give that arm **a panel of its own that stands upright** just this side of the mouse, with the arm drawn as Carter sees it from the counter, elbow to fingertips, larger towards the hand, and as dark at the elbow as the upper arm behind it. That works while she stands still. A take shows it and takes that arm off the keys in the same picture. [`looks.py`](../../workshop/archive/takes/concierge/lot-13/looks.py) does it for the concierge.

What went wrong before: he typed with an arm that hung down behind the counter, while his keyboard stood on top of it.

### Edges that stay whole

- An edge thinner than a pixel breaks up into dashes. Slope it by 3 cm or more, or make it thicker.
- Thin dark bars on something bright flicker as she walks. At least 1.5 pixels wide where they are seen from, and closer to it in color.
- A gap of 2 mm between two walls shows as specks of light. Let them overlap. Only surfaces that lie flat on each other need a gap, of 1 mm or more, or they flicker in stripes.

## The view

- Eyes at 1.6 m, 84 degrees. A scene adds no shake, no zoom and no change of lens, not even in an explosion. What a real body would do to the view, the game adds by itself in Lot 13 and in new missions: [weight, jolts, breath, dazzled eyes](../../moves/README.md#what-her-body-does-to-the-view).
- A walk bobs by 2.5 cm, once a second, lowest as every other foot lands. `walk` does it by itself.
- One move at a time turns the view. Fastest turn: 160 degrees a second.
- **Look before it happens.** Turn the view to where something will happen, wait a moment, then let it happen. The player should see the cause and the start of every disaster.
- When someone talks to Carter, she looks at them, level, from 1.2 to 2 metres away: `"look": "dealer's face"`.
- **A room is shown on a stroll, not from a tripod.** Standing still and looking round feels like a security camera. Let her walk slowly through it instead, at about 1.2 metres a second, with two to five `sights` on the way, none more than 45 degrees aside.
- The view tips only when she falls over or lies down: `tumble`, `keel`, `sink`, `recline`.

## A disaster in seconds

This is the marble bust, with its real times. Every disaster that works has this shape. To see the times of any scene, run `node workshop/tools/timeline.mjs gala bust`.

| Seconds | What happens | Why |
| --- | --- | --- |
| before | The reply is spoken, confident | Nothing gives away whether it is right |
| 0 to 11 | She walks there, opens the door by hand, goes in | A calm start |
| 11.5 to 20 | She talks to the bust, looks round, and last at the red button | The player sees everything that is about to matter |
| 23 to 24.4 | The hand comes up, stops for a quarter second, presses | The player's answer causes all that follows |
| 24.9 | She steps back and looks up at the head | The view is where it will happen, before it happens |
| 26 to 27.2 | The head wobbles by 4 degrees. "Aw, he's falling for me." | A second to understand it |
| 28 | The spring pops up, the head flies, the view follows | One sudden movement, straight at the player |
| 29.2 | Hit: sound, shatter, pieces, cracks, blood and fall, all in one picture | An impact is a single moment |
| 29.2 to 31.2 | On the floor, among the pieces | Time to see what happened |
| 31.2 | It gets dark, then black, then the ending | |

## Takes: when bodies and things touch

Moves place each thing on its own. When several of them touch the whole time, such as a dog and a lady pulling at one handbag, moves drift apart. A **take** solves that: one file that says, for each of the 12 pictures a second, where everything is and which picture it shows. The move `act` plays it. The game itself works nothing out.

What is in the file:

```json
{
  "framesPerSecond": 12,
  "count": 189,
  "marks": { "drag": [0, 60], "fight": [61, 100] },
  "things": {
    "dog": { "at": [[-61.9, 0, 19.4]], "picture": [0], "yaw": [270], "shown": [1] },
    "leash": { "at": [[-61.9, 0.9, 19.1]], "line": [[[0, 0, 0], [0, -0.1, 0.4]]] }
  }
}
```

Each list has one entry per picture, or starts later with `from`. `at` is the place, `picture` the number in the thing's strip, `yaw`, `roll`, `tip` and `twist` how it is turned, `shape` how much a model is bent towards its other shapes, `line` the points of a rope, and `shown` whether it is there. The room names the file under `takes`, and a scene plays a part of it with `{ "move": "act", "take": "tug of war", "part": "drag" }`.

How to make one:

1. **Write a timetable.** Which second, who does what, where the weight is. The handbag scene has four parts: the dog drags her along, they fight over the bag, it tears, the dog is off.
2. **Simulate the thing in the middle first.** The bag and its handles are pulled from both ends. Where the hands and the teeth must be follows from that.
3. **Put a skeleton under each body**, 12 times a second: feet planted on the floor, weight leaning against the pull, hips before shoulders before arms.
4. **Dress the skeleton with painted figures.** Cut the sheet's figures at the joints and bend them after the skeleton, large, and only then shrink them to pixels. Switch between two painted figures only while everything moves fast.
5. **Cloth last.** A skirt is the painted gown laid over a simulated cloth.
6. **Save:** a sheet of small pictures for each body, cropped tight, and the take.
7. **Film it and look at every picture.** Do hands and bag touch? Do feet slide? Does anything pop?

The scripts of that scene are in [`workshop/archive/takes`](../../workshop/archive/takes). Use a take only when bodies and things really touch. For everything else, moves are quicker to make and easier to change.

## Bringing everything over to a new scene

What a new scene gets without any work, as long as it is built from things and moves:

| You write | You get |
| --- | --- |
| A person with `views` | Breathing, blinking, glances, turning through their sides, facing the way they walk, a dark patch under each foot |
| `stride` and the pictures of a walk | Two steps a second, three when they run, tied to the ground, setting off and stopping gently |
| A `line` with a `speaker` | A moving mouth in a good rhythm, a clearer face, the pose held, the others looking over |
| `"like": "lobby/valet"` | Somebody from another room with everything that was measured for them |
| `walk`, `look` | Speed, bob, no turn too fast. With `"heels": true`, footsteps that fit |
| `"look": "valet's face"` | The right height for the eyes |
| `{ "through": "west door", "to": "inside" }` | The whole way through a door: hand, handle, sound, and no stop |
| `fall`, `throw`, `burst`, `shatter` with a bang | People near it flinch, pieces stay |
| `light` on lamps | Shadows, bright edges, bounce, moving light |

So a new scene needs three things: the pictures of any new person ([pictures.md](pictures.md#what-to-ask-for)), models of new things, and the beats. What it can't know is what to look at, and when. The timings to start from: [a disaster in seconds](#a-disaster-in-seconds).

Found something by hand that would be right in any scene? [Pass it on](../standard.md#pass-on-what-you-learned), so that this table gets longer.

## Before you call it finished

Look at it, picture by picture. The tools are in [`workshop/tools`](../../workshop/tools).

- [ ] `film.mjs` the scene. Does it read without sound?
- [ ] `npm run ready`: nothing on its list that isn't meant
- [ ] `heads.mjs`: every person has one face, one haircut and one collar in all of their pictures
- [ ] Is it framed well? Does Carter stand where a film would put the camera, and is what matters near the middle, large enough and lit?
- [ ] `pixels.py measure <strip> <how many pictures>`: outside the acting part, 0 pixels change. While talking, 7 to 14 do. Two different steps of a walk change more than 100%, and that is fine
- [ ] Clothes, colours, face and shoes match in all of a person's pictures
- [ ] What people carry stays in its hand
- [ ] Feet don't slide, and stand on the floor with a shadow under them
- [ ] Every impact, its sound and its flash are in the same frame
- [ ] The player saw the cause before the disaster
- [ ] `npm run ready -- <name> --speed`: no slower than before
