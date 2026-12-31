# How today's pictures, objects and scenes were made

The scripts that made what is in the game, as they were on the day. They are here so that somebody can look up **how** something was done, and copy the idea.

**Don't expect them to run.** They were written for one job each, on a computer that is gone. Paths that start with `/tmp/`, `WORK/`, `FILES/` or `PICTURES/` have to be changed first (`PICTURES/` is [`workshop/pictures`](../pictures)), and some start from pictures that have been replaced since. For new work take [the tools](../README.md) and [the guides](../../docs/README.md), which hold what was learned here. Where an old README says something else than the guides, the guides are right.

## Objects: `models/`

Each script writes 3D models as JSON. What a model looks like inside is in [`scenarios/README.md`](../../scenarios/README.md#3d-models).

| Look at | To learn how to |
| --- | --- |
| `gala/lib.py` | Write boxes, turned shapes and surfaces with a few helpers. Start here |
| `gala/a.py` | Make doors with panels and levers, ropes and lamps |
| `gala/b.py`, `gala/c.py`, `gala/d.py`, `gala/q5.py` | Make furniture, a grand piano, a chandelier, a crocodile and other large things |
| `gala/sunflower.py`, `gala/fish.py` | Make round and pointed shapes |
| `gala/banana.py`, `gala/signs.py`, `gala/doorsigns.py` | Make small things and lettering |
| `cars/suv.py`, `cars/street3d.py` | Make a car with real windows, and house fronts |
| `cars/parked/` | Make many different cars from their measures: `body.mjs` builds one from the outline of its side, its windows, lights and wheels, `cars.mjs` and `scooters.mjs` say what each looks like, and `street.mjs` says in which colors they come and where they stand. In JavaScript, and it runs as it is: `node workshop/archive/models/cars/parked/build.mjs scenarios/lot-13` |
| `other/sculptures.py`, `other/mirrors.py`, `other/levers.py` | Make statues, car mirrors and door levers |
| `lot-13/` | Make the cases, the compact, the wardrobe that builds itself, the sauna, the toy bricks and the courtyard |
| `lot-13/chandelier.mjs` | Make a lamp of crossed bars with strips of light that stay whole lines from far away. In JavaScript, and it runs as it is |
| `lot-13/city/` | Make a whole city at night to look at through a window, with far fewer triangles than it seems. `views.mjs` says what stands where and is the file to change, `skyline.mjs` has the sky, roofs, towers and hills, `windows.mjs` takes the painted panes out of a window. In JavaScript, and it runs as it is: `node workshop/archive/models/lot-13/city/build.mjs` |
| `lot-13/lobby/` | Furnish a whole room: walls with niches and pilasters (`shell-models.mjs`, measures in `shell-measures.mjs`), marble (`marble.py`, `marble_top.py`, `inlay.py`), the reception counter, computer and key machine (`counter.mjs`), sofas, armchairs, plants and rugs (`lounge.mjs`), glass globes in a spiral, a peeled sphere, vases, and the laps of people who sit (`laps.mjs`). They run as they are |
| `lot-13/elevator/` | Make an elevator that looks the same in three rooms, a doorway without a cab for one that never opens, and in `city/` the street and the city that sink behind its glass. They run as they are |
| `lot-13/sedan/` | Make a car that is one smooth body, from two photos: its outline is a few curves in `shape.mjs` that everything else is measured from, `outside.mjs` has the paint in two colors, the chrome and the wheels, `inside.mjs` the quilted seats, the leather and walnut dashboard with its screens and the doors. What is lit goes into models of its own, so that it can be put out. It also works out how each mirror has to be turned for whoever drives. In JavaScript, and it runs as it is: `node workshop/archive/models/lot-13/sedan/build.mjs scenarios/lot-13/models` |
| `lot-13/street/` | Make a palace, a street of old houses with lit rooms, a night sky with the real stars, and an asphalt street that runs on into a city: whole house fronts from a short description, and light that costs little. They run as they are, and [its README](models/lot-13/street/README.md) says what is what |
| `lot-13/white-rooms/` | **Turn a real painting into the game's pixels** (`paintings.py`: 20 works without copyright from the Metropolitan Museum, 83 pixels to a metre, 28 colours each) and make the wall with the arches: their surrounds, double doors that fill a round top, letters that stand off the wall, slim frames, and a golden sunflower (`models.py`). `cubist.py` paints the eight pictures of the Picasso room |
| `lot-13/globe-and-frame.py` | Make a globe with real continents as patches of a skin just above a ball, its stand with a brass ring on casters, and a picture frame that turns in a wheel. `python3 workshop/archive/models/lot-13/globe-and-frame.py scenarios/lot-13` |
| `lot-13/ice-titanic.py` | Make a ship carved out of ice, with four funnels, masts, rows of decks and a bed of crushed ice, the round table with a cloth under it, and a bed of shrimp on ice. `python3 workshop/archive/models/lot-13/ice-titanic.py scenarios/lot-13` |
| `lot-13/sculptures/` | Make art: the seven sculptures of the four-door room. Seams along a twisted surface, discs with round holes, ridges along a loop, stained glass. In JavaScript, and it runs as it is |

## People: `people/`

In the order they were made, so later is better.

| Folder | What it is good for |
| --- | --- |
| `guard_fist.py` | Turn one black glove into a bare hand with another cuff and sleeve |
| `bare-hands/` | **Turn all of Carter's gloves into a man's bare hands,** with nails, a shirt cuff and a jacket sleeve. It runs as it is. [How](people/bare-hands/README.md) |
| `batch-1/` | The first 53 pictures. `px.py` is where the way of making pixels comes from, `looks.py` recolours guests, `rooms.py` flattens walls and floors, `cream_joint.py` makes two wall pictures meet without a seam |
| `batch-2/` | `wardrobe.py`: eight people in many outfits, and who wears what |
| `batch-3/` | `puppet.py`, `walks.py`: steps built from a standing picture |
| `batch-4/` | **People looked bad after this one**: arms and heads were cut out and turned, and whole bodies swayed. Only `stride.py`, `front.py` and `away.py` are still of use, for walks |
| `batch-5/` | The repair. `lock.py` and `calmtalk.py`: only what acts may move. `peoplefix.py`: one person, one set of clothes |
| `batch-6/`, `batch-7/` | Carter's sleeves, and hands that close |
| `batch-8/` | `walk6.py`, `runs6.py`: walks and runs from sheets, also when both steps show the same leg. `onearm.py`, `raised_arm.py`: the bidders' arms |
| `pushing.py` | The buyer pushing the bed: a body from one sheet, and legs that bend at hip, knee and ankle so that no foot slides. It runs as it is: cut out and split sheets 05, C22 and C23 first |
| `slantwise.py` | **Somebody who walks or runs half-turned**, from their half-turned standing picture: the body stays, the legs bend at hip, knee and ankle and are seen at 45 degrees. For a new person, mark the hem, the hands and the joints of both legs. It runs as it is, once the sheets are cut out and split. It also makes the admirer's walk away from us |
| `admirer_sides.py`, `badge_left.py` | The side view and the back of the admirer, each from one step of his walk, and what belongs on somebody's left put back there after flipping |
| `auctioneer.py` | One body for every pose, with the arm of each picture on it, so that his jacket stays open. All in the game's own pixels, nothing turned or scaled. It runs as it is, once sheet M6 is cut out and converted |
| `cuffs.py` | Takes the pointed corners off the cuffs of Carter's gloves. It runs as it is |
| `steady_clothes.py` | Gives Lot 13's guests, the Baron and the admirer the clothes and skin of their standing picture in every pose, where a shadow had come out black or a stripe pale, or the jacket's colour had got into a bow tie or a hand. It runs as it is |
| `one_face.py` | **One head for every picture of somebody.** Puts the head of the admirer's standing picture on all his poses and steps, draws three mouths on it, and takes his side view from the sheet where he looks ahead. Start here when somebody looks like another person from one pose to the next. It wants the pictures as they were before |
| `dealer_face.py`, `auctioneer_face.py` | The same for the dealer and the auctioneer: one head in every pose from the front, and arms that stay still while they talk. They want the pictures as they were before |
| `speaking_faces.py` | The buyer, the museum guard and the Baron speak with their standing picture, on which only the mouth opens. It also puts the guard's standing head on his other poses and steps, and finds the place for it by itself. It wants the pictures as they were before |
| `seated.py` | Seated pictures of guests who had only standing ones, cut at the hips like the bidders. It runs as it is |
| `hand_with_card.py` | A small object put between Carter's finger and thumb, measured and not painted. It runs as it is |
| `valet_keys.py` | New poses out of pictures that are there already: an arm from one picture on the body of another, and a calm mouth, all in the game's own pixels. It runs as it is |
| `valet_suit.py` | Other clothes for somebody in all of his pictures: the valet’s bellhop jacket becomes a black suit with a white shirt and a tie, shaded like the jacket was, and his round cap a driver’s cap. It runs as it is |
| `guard_katana.py` | A guard draws a sword and cuts, put together from his own pictures: the fist of his walk goes on his raised arm, and only the sword is drawn. It runs as it is |
| `red.py` | Another colour for a uniform, and nothing else |
| `slim.py` | A slimmer side view: takes single pixels out where nobody misses them, and leaves the rest as it was |

## Moments where bodies and things touch: `takes/`

A take is worked out beforehand, one picture after the other, and the game only shows it. See ["Takes" in animation.md](../../docs/guides/animation.md#takes-when-bodies-and-things-touch).

| Folder | What happens in it |
| --- | --- |
| `concierge/` | The man at the door checks his list, lowers it and draws a pistol. The simpler one: read this first. `lot-13/` holds what is in Lot 13 now, where he stands behind the reception: `c19.py` makes his pictures, `takes_reception.py` the shot over the reception counter. `keys.py` lets him type: it bends both arms of his own picture down to the keys, and lays his forearms and hands on the counter as a picture of their own, worked out from where Carter stands. `looks.py` makes everything he does there since: his head goes up and down on one body, his right arm goes to the mouse as a panel of its own and draws the pistol, and he is seen from the side. `takes13.py` is the shot at the front door, from before he had a counter |
| `handbag/` | A Great Dane and a baroness pull at a handbag. A dog with a skeleton, cloth that falls (`cloth.c`), a leash, things that fly out of the bag |
| `banana/` | Carter peels a banana off a wall and eats it, and a guard tapes up another. A thing between palm and fingers, tape that bends, a guard whose arms reach real things on the wall |
| `katana_take.py` | Somebody draws a sword, takes a step and cuts, with the blade as a thing of its own, and makes the crescents of light behind it. The shortest way to make a take by hand |
| `ship_goes_down.py` | A ship made of ice slides off a table, falls and stands up on its bow. The shortest one, with nothing but gravity, a pivot and a landing. Its second part is a hand that pulls something loose, and holds it all the way |
| `held-items/` | Not a take worked out in Python, but the pictures for two that are written by hand: Carter's purse with a front and an inside, the auction paddle with four numbers, and her car keys. All flat |

## The rest

- `sounds/sounds.py`, `sounds/blade.py`, `sounds/ice.py`: sounds made by code, without recordings.
- `sounds/bed.py` and `sounds/bed.mjs`: the wheels of Lot 13's tanning bed, worked out from how fast it is pushed. Run them again when its way or the buyer's `pace` changes: `python3 workshop/archive/sounds/bed.py . scenarios/lot-13/audio/`.
- `map/`: drawing the floor plan, and moving rooms and doors on it. `ground-floor.mjs` puts a second floor under it (Lot 13's street, lobby and elevator), and `picture.cjs` saves an svg as a png. `white_rooms.py` redraws Lot 13's painters' rooms and the four-door room from `stage.json`.
- `sounds/elevator.py`: the bell, doors, hum and music of Lot 13's elevator, the card reader, the typing at the reception, and an alarm that is not in the game now. The music and the hum have to be as long as the ride: after a change of the words in "going up" run `node workshop/archive/sounds/elevator-ride-length.mjs .` and then `python3 workshop/archive/sounds/elevator.py scenarios/lot-13/audio --ride <length> --hum <moves> --only elevator-music,elevator-hum`.
- `sounds/drive.py`: the engine, a car that rushes past, one that slows down for a corner, the blinker and pulling in at the curb for the drive in Lot 13, and for the talk after it paper that rustles and fingers that drum: `python3 workshop/archive/sounds/drive.py scenarios/lot-13/audio`.
- `people/fingers_drum.py`: Carter’s drumming fingers, from the picture in which that hand rests on something.
- `sounds/hearts.py`: a heart that breaks and one that comes back, and for Lot 13 the horn, the burst tire, the airbag, glass that rings and breaks, the bulls, and steps in water: `python3 workshop/archive/sounds/hearts.py .`
- `models/lot-13/hearts.mjs`: the warning light, the airbag, the banana peel, the lock of hair and the empty elevator shaft of Lot 13's second endings. Only some of them are still in the game.
