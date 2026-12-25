# The gala's pictures

Made from the numbered reference images. Each one is ready to use: name it in `stage.json` or `scenario.json` as `art/<name>.png`, with the size given here so that it keeps its shape.

- People stand 1.8 m tall at 150 pixels. All the pictures of one person share a size, so their feet stay put.
- `nothing.png` is empty. Give it to the sides of a box that should not show.
- For something with holes to see through, such as a door frame or a railing, use a thin box with the picture on its `front`. A `panel` stops light as if it had no holes.
- Things such as the cars, doors, curtains, chairs, piano and chandelier are 3D models in `models/` now, so their pictures here are spare.
- Walls, floors and ceilings: the size is what goes in `repeat`, so the pieces fit a room of any size. Stack the pieces of a wall from the floor up, each with its own `base`.

## Frames every new character needs

Ask for all of a character's pictures at once, on one sheet, before any of them is used. What Claude makes from them is not asked for.

### Every picture of one character

- One sheet, in the same painted style, on a plain light grey background with no shadow and no text.
- The same face, hair, outfit, light (soft, from the upper left) and height. At least 600 pixels tall, feet on one line.
- Whole figure, nothing cut off, clear gaps between figures. Arms and legs clear of the body where the pose allows, so they can be cut at the joints.
- Mouth closed unless the picture is of talking. Sideways and half-turned pictures face right.

### Guest in the background

| Ask for | Claude makes from it |
| --- | --- |
| Standing: front, half-turned to us, side, half-turned away, back | the same facing left, blinks, breathing, other clothes and hair |
| If they gesture, half-turned to us: glass raised, sipping, laughing, talking | standing again |

### Character who speaks

| Ask for | Claude makes from it |
| --- | --- |
| Front, standing | blinks |
| Front, talking, mouth open, one hand moving | a moving mouth, in every other pose too |
| Side, in the middle of a long step, both arms swinging clear | the legs passing, the other step, facing left |
| Front, walking to us, one foot ahead | the other step |
| Back, walking away, one foot lifted so its sole shows | the other step |
| Half-turned to us and half-turned away, standing | turning round |
| Each pose of the story: half way into it, and held | the mouth while they speak in it |
| Startled, front | |
| Only if they run: side, one leg folded behind, arms bent | the other three pictures of the run |

Whatever they carry is in their hands in every picture. A group is drawn with a gap between people.

### Someone on a chair

From where we see them, chair drawn too, each time in the same place: still, head turned, and each pose, such as a paddle down, half way and up. Claude makes the breathing and other clothes and hair.

### Carter

- **Portrait**, one still picture with her mouth closed. It never blinks, talks or changes, as Granite wants it.
- **Hands**, for each thing they do: starting, half way and holding, seen from her eyes, same glove, bracelet on the right wrist, forearm running off the bottom edge.
- **Legs**, only if we see them: from behind or from her eyes, standing and one step.

### Words for the image generator

> Character sheet of one person on a plain light grey background, no shadows, no text. [Who they are, age, hair, face, outfit, what they carry.] The same person [number] times in a row, identical face, clothes, light and height, feet on one line, clear gaps between figures, whole body visible, arms and legs clear of the body. Detailed painted illustration, soft light from the upper left. From left to right: 1. [view, what the legs do, what the arms do, mouth closed or open]. 2. ...

Say what each leg and arm does in every picture, or the generator repeats the same step.

Strips of someone walking, and the pictures with moving mouths and shut eyes, are built this way from the pictures below.

- **Walking:** strips of 6 to 8, two steps long: foot lands, foot lifted, legs pass, and the same with the other leg. A run needs only 2 to 4. A step, a held-out arm or a case can make a picture wider than the size given here, or narrower, but never taller: the middle stays where it is.
- **Talking:** a strip with each different mouth once, and in some a blink. `order` in `stage.json` says which shows when, 6 a second. The rest is one of the pictures below, the same in every frame. The first has the mouth shut.
- **Poses** are whole pictures, and nothing is pieced together between them. Where a pose has the same legs, feet and clothes as the standing picture, those are the very same pixels, so only the part that acts changes. Ask for new poses that way: the same person in the same stance, with only the arm and head different.

## Concierge

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `concierge-list` | 0.94 x 1.80 | standing, one arm bent to hold the clipboard | `art` |
| `concierge-list-talk` | 0.94 x 1.80 | talking, a strip of 4 | look `talk` |
| `concierge-list-blink` | 0.94 x 1.80 | standing, eyes shut | `blink` |
| `concierge-list-palm` | 0.94 x 1.80 | free hand raised: stop | look `palm` |
| `concierge-list-palm-talk` | 0.94 x 1.80 | the same, talking, a strip of 4 | `talk` of look `palm` |
| `concierge-list-to-palm` | 0.94 x 1.80 | the hand on its way up, a strip of 2 | `changes` |
| `concierge-list-reach` | 0.94 x 1.80 | welcoming with his free hand | look `reach` |
| `concierge-list-to-reach` | 0.94 x 1.80 | that arm just leaving his side | `changes` |
| `concierge-list-read` | 0.94 x 1.80 | head and eyes down on his list | look `grip` |
| `concierge-acts` | 0.94 x 1.80 | a strip of 9 for the takes: stands, palm, arm lowered, reaches behind his hip, pistol by the hip, on its way up, aimed, and two of the kick. **A strip must have pictures as wide as the ones above**, or he looks wider while he shoots | `strip` |
| `concierge-grip` | 0.13 x 0.11 | the glove that holds the clipboard, a card of its own in front of it | `art` |

He stands beside the door all the time and never walks. Both his arms, his open mouth and his lowered head come from `C19`, Cashus's picture of him at the door. Only the open palm and the arm behind his hip are the valet's, in his crimson and white. His mouth is dark red inside, without teeth: at this size teeth turn it grey, and it looks like a bar across his face. In all pictures his face, legs and coat are the very same pixels; only the arm that acts differs.

## Dealer

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `dealer` | 0.84 x 1.82 | standing | `art` |
| `dealer-talk` | 0.84 x 1.82 | talking, a strip of 3 | look `talk` |
| `dealer-blink` | 0.84 x 1.82 | standing, eyes shut | `blink` |
| `dealer-cross` | 0.84 x 1.82 | walking sideways, a strip of 6 | look `cross` |
| `dealer-leave` | 0.84 x 1.82 | walking away, a strip of 8 | look `leave` |
| `dealer-depart` | 0.84 x 1.82 | walking slantwise away, a strip of 8 | look `depart` |
| `dealer-quarter` | 0.84 x 1.82 | half-turned to us | view `quarter` |
| `dealer-side` | 0.84 x 1.82 | from the side | view `side` |
| `dealer-quarter-back` | 0.84 x 1.82 | half-turned away | view `quarterBack` |
| `dealer-startled` | 0.84 x 1.82 | hands up in fright | look `startled` |
| `dealer-raise` | 0.84 x 1.82 | with his loupe | look `raise` |
| `dealer-reach` | 0.84 x 1.82 | parting the curtain | look `reach` |
| `dealer-loupe` | 0.84 x 1.82 | lowering his loupe | look `grip` |
| `dealer-glove` | 0.84 x 1.82 | straightening his glove | look `surrender`, and a gesture, view `front` |
| `dealer-explain` | 0.84 x 1.82 | explaining, a finger up | look `point` |
| `dealer-explain-talk` | 0.84 x 1.82 | the same, talking, a strip of 3 | `talk` of the look `point` |
| `dealer-bow` | 0.84 x 1.82 | a small bow | look `palm` |
| `dealer-bow-talk` | 0.84 x 1.82 | the same, talking, a strip of 4, the last one a blink | `talk` of the look `palm` |

## Auctioneer

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `auctioneer` | 1.01 x 1.88 | standing | `art` |
| `auctioneer-talk` | 1.01 x 1.88 | talking, a strip of 3 | look `talk` |
| `auctioneer-cross` | 1.01 x 1.88 | walking sideways | look `cross` |
| `auctioneer-leave` | 1.01 x 1.88 | walking away, a strip of 8 | look `leave` |
| `auctioneer-raise` | 1.01 x 1.88 | gavel up | look `raise` |
| `auctioneer-raise-talk` | 1.01 x 1.88 | the same, talking, a strip of 3 | `talk` of the look `raise` |
| `auctioneer-reach` | 1.01 x 1.88 | right hand held out to the side, open, the gavel in his left | look `reach` |
| `auctioneer-reach-talk` | 1.01 x 1.88 | the same, talking, a strip of 3 | `talk` of the look `reach` |
| `auctioneer-tap` | 1.01 x 1.88 | the gavel on the desk | look `grip` |
| `auctioneer-tap-talk` | 1.01 x 1.88 | the same, talking, a strip of 3 | `talk` of the look `grip` |
| `auctioneer-swing` | 1.01 x 1.88 | the gavel on its way down | in `changes`, from `auctioneer-raise` to `auctioneer-tap` |
| `auctioneer-throw` | 1.01 x 1.88 | an underarm throw with his right, the gavel in his left | look `point` |
| `auctioneer-throw-talk` | 1.01 x 1.88 | the same, talking, a strip of 3 | `talk` of the look `point` |
| `auctioneer-sweep` | 1.01 x 1.88 | an arm swept over the room | look `palm` |
| `auctioneer-sweep-talk` | 1.01 x 1.88 | the same, talking, a strip of 3 | `talk` of the look `palm` |
| `auctioneer-laugh` | 1.01 x 1.88 | laughing | look `surrender` |
| `auctioneer-quarter` | 1.01 x 1.88 | half-turned to us | view `quarter` |
| `auctioneer-quarter-left` | 1.01 x 1.88 | the same to the left, with the gavel and the pocket square where they were | `left` of the view `quarter` |
| `auctioneer-quarter-back` | 1.01 x 1.88 | half-turned away | view `quarterBack` |

## Buyer

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `buyer` | 1.25 x 1.87 | standing | `art` |
| `buyer-talk` | 1.25 x 1.87 | talking, a strip of 2 | look `talk` |
| `buyer-blink` | 1.25 x 1.87 | holding the case, eyes shut | `blink` |
| `buyer-cross` | 1.25 x 1.87 | running with the case, a strip of 2 | look `cross` |
| `buyer-cross-left` | 1.25 x 1.87 | the same heading left, with the flower and the pocket square on his left, a strip of 2 | `left` of the look `cross` |
| `buyer-leave` | 1.25 x 1.87 | walking away, a strip of 8 | look `leave` |
| `buyer-quarter` | 1.25 x 1.87 | half-turned to us | view `quarter` |
| `buyer-quarter-left` | 1.25 x 1.87 | the same to the left, with the flower and the case where they were | `left` of the view `quarter` |
| `buyer-side` | 1.25 x 1.87 | from the side | view `side` |
| `buyer-quarter-back` | 1.25 x 1.87 | half-turned away | view `quarterBack` |
| `buyer-cross-back` | 1.25 x 1.87 | running with the case, looking behind him, a strip of 2 | look `lookBack` |
| `buyer-cross-back-left` | 1.25 x 1.87 | the same heading left, with the flower and the pocket square on his left, a strip of 2 | `left` of the look `lookBack` |
| `buyer-leave-case` | 1.25 x 1.87 | walking away with the case, a strip of 8 | look `leave` in the cloakroom |
| `buyer-grip` | 1.25 x 1.87 | holding the case | look `grip` |
| `buyer-grip-talk` | 1.25 x 1.87 | the same, talking, a strip of 2 | look `talk` while he has the case |
| `buyer-raise` | 1.25 x 1.87 | swinging the case | look `raise` |
| `buyer-bolt` | 1.25 x 1.87 | the same, heading left | look `bolt` |
| `buyer-push` | 1.54 x 1.87 | pushing the bed, both hands on its rail, a strip of 8 | look `push` |
| `buyer-push-left` | 1.54 x 1.87 | the same heading left, with the flower and the pocket square on his left, a strip of 8 | `left` of the look `push` |
| `buyer-push-away` | 1.39 x 1.87 | pushing it away from us, hands in front of him, a strip of 4 | look `pushAway` |
| `buyer-run-away` | 1.39 x 1.87 | running away with empty hands, a strip of 4 | look `leave` in the auction |
| `buyer-run-up` | 1.49 x 1.87 | running slantwise toward us with empty hands, a strip of 8 | look `approach` in the auction |
| `buyer-run-off` | 1.49 x 1.87 | running slantwise away with empty hands, a strip of 8 | look `depart` in the auction |
| `buyer-stroll` | 1.25 x 1.87 | walking sideways without the case | spare, for look `cross` |
| `buyer-surrender` | 1.25 x 1.87 | giving up, hands raised | look `surrender` |
| `buyer-smug` | 1.25 x 1.87 | a smug smile | a gesture, view `front` |
| `buyer-tie` | 1.25 x 1.87 | straightening his tie | a gesture, view `front` |
| `buyer-away` | 1.25 x 1.87 | running away with the case, a strip of 2 | look `leave` |
| `buyer-swung` | 1.25 x 1.87 | the case swung through | look `reach` |

## Captain

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `captain` | 0.82 x 1.86 | standing | `art` |
| `captain-talk` | 0.82 x 1.86 | talking, a strip of 3 | look `talk` |
| `captain-walk` | 0.82 x 1.86 | walking toward us, a strip of 8 | look `walk` |
| `captain-blink` | 0.82 x 1.86 | standing, eyes shut | `blink` |
| `captain-cross` | 0.82 x 1.86 | walking sideways, a strip of 6 | look `cross` |
| `captain-leave` | 0.82 x 1.86 | walking away, a strip of 8 | look `leave` |
| `captain-run-away` | 0.82 x 1.86 | running away, a strip of 2 | look `leave` in the cloakroom |
| `captain-quarter` | 0.82 x 1.86 | half-turned to us | view `quarter` |
| `captain-quarter-left` | 0.82 x 1.86 | the same to the left, with the badge where it was | `left` of the view `quarter` |
| `captain-side` | 0.82 x 1.86 | from the side | view `side` |
| `captain-quarter-back` | 0.82 x 1.86 | half-turned away | view `quarterBack` |
| `captain-run` | 0.82 x 1.86 | running, a strip of 4 | look `run` |
| `captain-run-left` | 0.82 x 1.86 | the same heading left, with the badge on his left, a strip of 4 | `left` of the look `run` |
| `captain-raise` | 0.82 x 1.86 | showing his badge | look `raise` |
| `captain-raise-talk` | 0.82 x 1.86 | the same, talking, a strip of 4 | `talk` of the look `raise` |
| `captain-point` | 0.82 x 1.86 | pointing | look `point` |
| `captain-raise-case` | 0.82 x 1.86 | the same, with the case in his other hand | look `raise` in the cloakroom |
| `captain-grip` | 0.82 x 1.86 | holding the case in his left hand, so his right one stays free | look `grip` |
| `captain-badge` | 0.82 x 1.86 | taking his badge out, the case in his other hand | look `reach` |
| `captain-radio` | 0.82 x 1.86 | speaking into his radio, the case in his other hand | look `palm` |
| `captain-radio-talk` | 0.82 x 1.86 | the same, talking, a strip of 3 | `talk` of the look `palm` |
| `captain-sigh` | 0.82 x 1.86 | pushing his cap up | a gesture, view `front` |
| `captain-startled` | 0.82 x 1.86 | hands up in fright | look `startled` |

## Valet

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `valet` | 0.91 x 1.81 | standing | `art` |
| `valet-talk` | 0.91 x 1.81 | shouting, palm up, a strip of 4 | look `talk` |
| `valet-blink` | 0.91 x 1.81 | standing, eyes shut | `blink` |
| `valet-cross` | 0.91 x 1.81 | walking sideways, a strip of 6 | look `cross` |
| `valet-leave` | 0.91 x 1.81 | walking away, a strip of 8 | look `leave` |
| `valet-quarter` | 0.91 x 1.81 | half-turned to us | view `quarter` |
| `valet-side` | 0.91 x 1.81 | from the side | view `side` |
| `valet-quarter-back` | 0.91 x 1.81 | half-turned away | view `quarterBack` |
| `valet-startled` | 0.91 x 1.81 | hands up in fright | look `startled` |
| `valet-palm` | 0.91 x 1.81 | out of breath, palm up | look `palm` |
| `valet-calm` | 0.91 x 1.81 | talking calmly | spare, for look `talk` |
| `valet-run` | 0.91 x 1.81 | running toward us, a strip of 8 | look `walk` |
| `valet-knees` | 0.91 x 1.81 | out of breath, hands on his knees | look `grip` |
| `valet-look-back` | 0.91 x 1.81 | looking back over his shoulder | look `reach` |

## Curator

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `curator` | 0.82 x 1.81 | standing | `art` |
| `curator-talk` | 0.82 x 1.81 | talking, a strip of 3 | look `talk` |
| `curator-cross` | 0.82 x 1.81 | walking sideways | look `cross` |
| `curator-leave` | 0.82 x 1.81 | seen from behind | look `leave` |
| `curator-walk` | 0.82 x 1.81 | walking toward us, a strip of 8 | look `walk` |
| `curator-grip` | 0.82 x 1.81 | pulling the rope | look `grip` |
| `curator-grip-talk` | 0.82 x 1.81 | the same, talking, a strip of 3 | `talk` of the look `grip` |
| `curator-surrender` | 0.82 x 1.81 | hands up | look `surrender` |
| `curator-ring` | 0.82 x 1.81 | turning her signet ring | look `palm` |
| `curator-smile` | 0.82 x 1.81 | a thin smile | look `reach` |

## Guests

45 men and 45 women, recoloured from eight people, so that those who stand near each other look different. Each of the eight has a size of their own, 0.53 to 0.76 m wide and 1.59 to 1.89 m tall, and all the pictures of one guest share it.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `guest-man-<number>`, `guest-woman-<number>` | facing us | `art` |
| the same with `-quarter`, `-side`, `-quarter-back` or `-back` | seen from there, heading right | the view of that name |
| the same with `-quarter-lift`, `-quarter-sip`, `-quarter-laugh` or `-quarter-talk` | raising a glass, sipping, laughing, talking | a gesture, view `quarter` |
| `guest-man-42-quarter-speaking`, `guest-woman-23-quarter-speaking` | talking, a strip of 3, for the baron and baroness | `talk` in the `looks` of the view `quarter` |
| `guest-man-42-quarter-watch`, `guest-man-42-quarter-aside` | looking at his watch, looking round, for the baron | gestures, view `quarter`; the watch is also the look `reach` of that view |
| `guest-woman-23-quarter-hair`, `guest-woman-23-quarter-aside` | touching her hair, looking round, for the baroness | gestures, view `quarter`; the hair is also the look `point` of that view |
| the same two with `-quarter-blink` | eyes shut | `blink` of the view `quarter` |

Only the guests recoloured from two of the eight, a clean-shaven man with short hair and a woman in a sleeveless gown, have the gestures.

### The names on the four doors

`name-picasso`, `name-van-gogh`, `name-dali` and `name-monet` are the hand-drawn letters on the signs over the doors. They go on the front of a thin box inside the sign's frame.

### The admirer

The guest who stops Carter in the museum hall. All pictures are 76 x 154 pixels, a strip of two is twice as wide. No other guest looks like him.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `admirer` | standing | `art` |
| `admirer-talk` | talking, a strip of 4 | look `talk` |
| `admirer-blink` | standing, eyes shut | `blink` |
| `admirer-walk` | walking toward us, a strip of 8 | look `walk` |
| `admirer-cross` | walking sideways, a strip of 8 | look `cross` |
| `admirer-leave` | walking away, a strip of 8 | look `leave` |
| `admirer-bow-half` | half way into his bow | look `grip` |
| `admirer-bow` | bowing | look `reach` |
| `admirer-curious` | an inquisitive face | look `raise` |
| `admirer-curious-talk` | the same, talking, a strip of 3 | `talk` of the look `raise` |
| `admirer-scoff` | scoffing | look `palm` |
| `admirer-scoff-talk` | the same, talking, a strip of 3 | `talk` of the look `palm` |
| `admirer-quarter` | half-turned to us | view `quarter` |
| `admirer-quarter-left` | the same to the left, with the pocket square on his left | `left` of the view `quarter` |
| `admirer-side` | from the side | view `side` |
| `admirer-quarter-back` | half-turned away | view `quarterBack` |
| `admirer-cuff` | straightening his cuff | look `point`, and a gesture, view `front` |

### The banana and its guard

All pictures of the guard are 78 x 154 pixels, only his walk is 58 wide. A strip of two is twice as wide. The banana, its tape and the peeled one in Carter's hand need no pictures: they are 3D models in `../models/`.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `guard` | standing | `art` |
| `guard-walk` | hurrying toward us, a strip of 4 | look `walk` |
| `guard-talk` | talking, a strip of 4 | look `talk` |
| `guard-blink` | standing, eyes shut | `blink` |
| `guard-palm` | horrified, one hand up | look `palm` |
| `guard-palm-talk` | the same, talking, a strip of 4 | `talk` of the look `palm` |
| `guard-reach` | taping a banana to the wall on his right, seen from the side | look `reach` |

### Carter's legs

`carter-legs`, 0.43 x 1.05 m, seen from behind with blood along the top, is what stays standing at the end of `sunflower`.

## Bidders

A letter at the end is the same person with other clothes, hair and skin. They go in `art`. Each has a second picture ending in `-turn`, with their head turned, or for the two with a paddle, with the paddle down. Those are for a gesture, view `front`.

| Picture | Size in metres | Shows | Also as |
| --- | --- | --- | --- |
| `bidder-1` | 0.55 x 1.32 | grey hair, blue dress | `-a`, `-b`, `-c`, `-d` |
| `bidder-2` | 0.61 x 1.52 | man with his paddle up | `-a` |
| `bidder-3` | 0.58 x 1.37 | green dress | `-a`, `-b`, `-c`, `-d`, `-e` |
| `bidder-4` | 0.57 x 1.36 | white hair | `-a`, `-b`, `-c`, `-d` |
| `bidder-5` | 0.58 x 1.51 | woman with her paddle up | `-a`, `-b` |
| `bidder-6` | 0.56 x 1.34 | man in plum | `-a`, `-b`, `-c`, `-d` |

The auction does not use these any more. Their chair is part of the picture, so it turned along with the camera. They are spare.

## Seated guests

`seated-man-<number>` and `seated-woman-<number>` are the guests with the same number from the waist up, for someone on a chair, with the same five sides (`-quarter`, `-side`, `-quarter-back`, `-back`). There are 15 men and 15 women. Each picture is as big as the standing one and empty below the waist, so:

- Give it the same `size`, and put it 0.245 times its height under the floor, in the middle of the seat. The head is then where it is on someone sitting.
- The chair and the lap (`models/lap-trousers.json`, `models/lap-gown-<colour>.json`) are 3D models at the same place, facing the same way.
- Whoever bids holds up an arm with a paddle, which is a model too: `models/raised-paddle-<sleeve>.json` for the left arm, and the same with `-right`. Give it `"rim": true, "soft": true`. `seated-man-16`, `seated-woman-1` and `seated-woman-15` have pictures without the arm that would hang on that side, called `-bidding`, `-bidding-quarter`, `-bidding-quarter-back` and `-bidding-back`. From the side it doesn't show, so `-side` stays.
- Raise the arm that is further from Carter: the right one for whoever she sees from their left. Those have `-bidding-left` as their `art`, the front the other way round.

## Delegations

Twelve delegates, each a figure of their own who can turn: `delegate-swede-1` to `-3`, `delegate-finn-1` to `-3`, `delegate-dane-1` to `-3` and `delegate-norwegian-1` to `-3`. All pictures are 64 x 156 pixels, 0.77 x 1.875 m; the men's `-cross` is 92 wide, for their stride. Their briefcases are 3D models, so nobody holds anything.

The fronts are cut from pictures E1 to E3 of the image list, the Norwegians from their group picture. All else is made from Cashus's pictures in each delegate's own colours: the men from the dealer (standing and from behind) and the flirty guest (walking sideways), the women from the two in the Finnish delegation walking away, the guests with the bun and with the bob, and the stride of the woman in red.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `delegate-<who>` | facing us | `art` |
| the same with `-quarter`, `-side` or `-quarter-back` | seen from there, heading right | the view of that name |
| the same with `-walk`, `-cross` or `-leave` | walking toward us, sideways or away, a strip of 8 | the look of that name |
| any of these with `-left` | the same heading left | `left` of that view or look |

- A sash goes from the right shoulder to the left hip, so it looks different from the left than from the right. Whoever is seen from both sides has a `-left` picture too. Whoever is seen from their left only has that picture under the plain name, and the game turns it round.
- Only what the scenes show is here. If a scene shows someone from a new side, that picture has to be made; until then the nearest one is used, and the sash may be on the other shoulder.

The groups of three in one picture are spare now: `delegation-sweden`, `delegation-finland`, `delegation-denmark` and `delegation-norway`, each also with `-walk`, `delegation-sweden-leaving`, `delegation-finland-leaving` and `delegation-finland-turning`.

## Hands

Carter's arms and gloved hands are in `shared/art/`, because every scenario she is in can use them. The pictures here whose names begin with `carter-hand` are spare since she has them.

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `carter-hands-palm` | 212 x 162 pixels | pushing a door | `art` and look `palm` |
| `carter-hands-palms` | 177 x 146 pixels | both palms up | a thing that is brought up with `hold` |
| `carter-hands-grip` | 212 x 162 pixels | holding a rail | look `grip` |
| `carter-hands-point` | 212 x 162 pixels | pointing | look `point` |
| `carter-hands-surrender` | 212 x 162 pixels | hands up | look `surrender` |
| `carter-hands-raise` | 212 x 162 pixels | raising the paddle | look `raise` |
| `carter-hands-press` | 212 x 162 pixels | under the press plate | look `reach` |
| `carter-hands-drop` | 128 x 106 pixels | letting go of the keys | a thing that is brought up with `hold` |
| `carter-hands-wheel` | 320 x 180 pixels | driving, fills the feed | a thing that is brought up with `hold` |
| `carter-hand-wheel-left`, `carter-hand-wheel-right` | 0.28 x 0.56 | one hand each, with its forearm, cut from `carter-hands-wheel` and `carter-hands-grip`; the grip is in the middle of the picture | a card `on` a steering wheel |
| `carter-hands-ignition` | 320 x 180 pixels | turning the key, fills the feed | a thing that is brought up with `hold` |
| `carter-hand-door` | 0.33 x 0.33 | her left hand with hooked fingers, and the cuff of the glove; the forearm ends there, so it should leave the feed at the cuff | a card `on` a door |
| `carter-hand-ignition` | 320 x 180 pixels | only the hand, the key and the lock, cut from `carter-hands-ignition` | a thing that is brought up with `hold` |
| `carter-hands-taking` | 232 x 143 pixels | reaching for something, her fingers in the middle of the feed | a thing that is brought up with `hold` |
| `carter-hands-catching` | 121 x 143 pixels | both palms up, side by side | a thing that is brought up with `hold` |
| `carter-hands-shielding` | 198 x 136 pixels | both hands up against something that falls | a thing that is brought up with `hold` |
| `carter-hands-glove` | 180 x 149 pixels | tugging at a glove | a thing that is brought up with `hold` |
| `curator-fist` | 0.18 x 0.13 | the signet ring | a thing that is brought up with `hold` |
| `curator-palm` | 0.24 x 0.23 | reaching for the lens | a thing that is brought up with `hold` |

## Car

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `suv-front` | 2.05 x 1.70 | front | `sides` of a box |
| `suv-back` | 1.98 x 1.70 | back | `sides` of a box |
| `suv-left` | 4.30 x 1.70 | left as you face the front | `sides` of a box |
| `suv-right` | 4.32 x 1.70 | right as you face the front | `sides` of a box |
| `suv-door-open` | 3.60 x 1.70 | driver’s door open | `art` |

## Question 1

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `door` | 1.09 x 2.60 | door | `art` |
| `door-frame` | 1.36 x 2.76 | its frame | `art` |
| `double-door` | 2.93 x 3.30 | stand-in for the ornate door at the end of the hallway, made of `door` and `door-frame` | `front` of a box |
| `hallway-rug` | 9.00 x 3.00 | the rug in the hallway | `top` of a box |
| `cubist-portrait` | 1.50 x 1.90 | the large painting in the Picasso room | `front` of a box |
| `cubist-still-life` | 1.40 x 1.00 | the small painting in the Picasso room | `front` of a box |
| `bronze-loop` | 0.89 x 2.00 | bronze loop | `art` |
| `marble-head` | 0.89 x 1.40 | marble head | `art` |
| `marble-head-tilt` | 1.35 x 1.40 | tipping off its block | `art`, on a thing that appears in place of the first |
| `marble-head-side` | 0.88 x 1.40 | from the side | `art`, on a thing that appears in place of the first |
| `marble-rubble` | 1.66 x 0.70 | broken on the floor | `art`, on a thing that appears in place of the first |
| `pedestal` | 0.90 x 1.30 | pedestal | `sides` of a box |
| `pedestal-low` | 0.90 x 1.00 | a lower one | `sides` of a box |
| `sunflower` | 1.50 x 1.50 | brass sunflower | `art` |
| `sunflower-half` | 1.03 x 1.50 | turned halfway | `art`, on a thing that appears in place of the first |
| `sunflower-edge` | 0.48 x 1.50 | from the edge | `art`, on a thing that appears in place of the first |
| `sunflower-stem` | 0.41 x 1.65 | its stem | `art` |
| `bridge-deck` | 383 x 67 pixels | the deck from above, 4.6 x 0.8 m | `sides` of a box |
| `bridge-rail` | 4.61 x 1.26 | one railing | `art` |
| `bridge-broken` | 8.75 x 1.20 | the whole bridge, broken | `art`, on a thing that appears in place of the first |
| `lily-pad` | 0.91 x 0.90 | lily pad from above | `art` |
| `lily-pad-under` | 0.90 x 0.90 | and from below | `art` |
| `lily` | 0.31 x 0.30 | lily flower | `art` |

## Question 0

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `guest-list` | 0.24 x 0.32 | the concierge's clipboard from the back | spare |
| `pistol-front` | 0.27 x 0.36 | his pistol aimed at us, with his glove and sleeve | spare |
| `pistol-side` | 0.28 x 0.20 | the pistol from the side | spare |

## Question 2

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `easel` | 0.80 x 1.90 | the Mona Lisa on an easel | `art` |
| `mona-lisa` | 0.74 x 1.00 | the painting on its own | `art` |
| `desk-lamp` | 0.35 x 0.55 | brass desk lamp | `art` |
| `rollers` | 1.76 x 1.90 | canvas rollers | `art` |
| `rollers-loose` | 1.88 x 1.95 | canvas flying off | `art`, on a thing that appears in place of the first |
| `roller` | 0.39 x 2.20 | one roller | `art` |
| `canvas` | 1.30 x 2.00 | a stretch of canvas | `art` |
| `press` | 1.44 x 1.70 | paper press, open | `art` |
| `press-shut` | 1.51 x 1.45 | slammed shut | `art`, on a thing that appears in place of the first |
| `press-iron` | 0.88 x 0.88 | its iron, for the top and bottom of the plate | `sides` of a box |
| `press-edge` | 0.88 x 0.20 | the edge of its plate | `sides` of a box |
| `press-post` | 0.10 x 2.30 | one post | `art` |
| `bell` | 1.45 x 1.90 | copper bell | `art` |
| `bell-inside` | 1.45 x 1.45 | the bell from below | `sides` of a box |
| `bell-wall` | 1.20 x 2.30 | its wall from inside | `sides` of a box |
| `clapper` | 0.35 x 1.20 | its clapper | `art` |
| `curtain-black` | 1.60 x 2.70 | the curtain into the auction, `curtain` in black | `art` |
| `wooden-back` | 0.75 x 1.00 | the back of the Mona Lisa | `art` |
| `ceiling-painting` | 3.70 x 3.70 | the salon's carved and painted ceiling | `bottom` of a box |
| `plate-1`, `plate-2`, `plate-3` | 0.40 x 0.40 | plates on the salon shelf | `art` |
| `glove-prints` | 0.80 x 0.60 | what the paper press leaves of Carter's gloves | `art` |

## Question 3

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `lectern` | 0.61 x 1.20 | lectern | `art` |
| `handbell` | 0.15 x 0.30 | handbell | `art` |
| `paddle` | 0.25 x 0.40 | blank paddle | `art` |
| `seat-row` | 3.43 x 1.00 | six chairs from behind | `sides` of a box |
| `chair` | 0.62 x 1.00 | chair | `art` |
| `chair-back` | 0.56 x 1.00 | chair from behind | `art` |
| `piano` | 2.09 x 2.10 | piano on its straps | `art` |
| `piano-straps` | 179 x 137 pixels | the straps above it, as long as the room needs | `art` |
| `piano-key` | 0.14 x 0.50 | one key | `art` |
| `piano-below` | 2.35 x 2.10 | the piano from below | `art`, on a thing that appears in place of the first |
| `piano-smashed` | 2.62 x 1.20 | smashed | `art`, on a thing that appears in place of the first |
| `chandelier` | 1.51 x 1.78 | chandelier | `art` |
| `chandelier-chain` | 20 x 83 pixels | its chain, as long as the room needs | `art` |
| `chandelier-below` | 1.80 x 1.80 | from below | `art`, on a thing that appears in place of the first |
| `chandelier-crashed` | 1.83 x 1.10 | crashed | `art`, on a thing that appears in place of the first |
| `crystal` | 0.14 x 0.25 | one crystal | `art` |
| `crocodile-crate-front` | 1.80 x 1.30 | crate, its front | `art` |
| `crocodile-crate-inside` | 1.80 x 1.30 | the inside, seen with the front off | `sides` of a box |
| `crocodile-crate-end` | 1.20 x 1.30 | one end | `sides` of a box |
| `crocodile-crate-top` | 1.80 x 1.20 | the top | `sides` of a box |
| `crocodile` | 1.70 x 1.20 | crocodile, head on | `art` |
| `crocodile-cross` | 2.57 x 0.60 | crocodile from the side | look `cross` |
| `crocodile-walk` | 1.70 x 1.20 | crocodile charging, a strip of 12 | look `walk` |
| `c4` | 0.34 x 0.22 | a block of C4 with three seconds left | `art` |

## Question 4

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `brass-case` | 0.57 x 0.50 | brass case | `art` |
| `brass-case-end` | 0.19 x 0.50 | its end | `art`, on a thing that appears in place of the first |
| `brass-case-open` | 0.58 x 0.55 | open | `art`, on a thing that appears in place of the first |
| `cloakroom-ticket` | 0.15 x 0.10 | blank ticket | `art` |
| `rope` | 0.92 x 1.00 | velvet rope | `art` |
| `rope-low` | 0.91 x 1.00 | pulled low | `art`, on a thing that appears in place of the first |
| `rope-post` | 0.32 x 0.99 | one brass post of the rope barrier in the hallway | `art` |
| `rope-swag` | 1.05 x 0.43 | the velvet rope between two of them, 0.44 m up | `art` |
| `shipping-crate` | 1.28 x 2.20 | shipping crate | `art` |
| `shipping-crate-inside` | 320 x 180 pixels | from inside, fills the feed | a thing that is brought up with `hold` |
| `fur-coat-1` to `fur-coat-4` | 0.80 x 1.45 | fur coats on hangers | `art` |
| `rope-stretched` | 320 x 64 pixels | the velvet rope pulled across the view | a thing that is brought up with `hold` |
| `crocodile-eye-barely` | 0.11 x 0.034 | one crocodile eye in the dark, barely open | `art` |
| `crocodile-eye-open` | 0.11 x 0.08 | the same, open | `art` |

## Question 5

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `keys` | 0.17 x 0.12 | car keys | `art` |
| `keys-puddle` | 0.60 x 0.40 | keys in the puddle | `art`, on a thing that appears in place of the first |
| `signet-ring` | 0.04 x 0.03 | signet ring | `art`, on a thing that appears in place of the first |
| `mirror-collar` | 24 x 14 pixels | a crimson collar in the wing mirror, cut from `curator` | not used any more: the Curator sits in the car, and its mirrors are real |
| `mirror-back-seat` | 320 x 180 pixels | the empty back seat, fits the mirror in `car-inside` | a thing that is brought up with `hold`, listed before the one with `car-inside` |
| `mirror-curator` | 320 x 180 pixels | the Curator in that mirror, cut from `curator` | the same |
| `mirror-curator-talk` | 320 x 180 pixels | talking, cut from `curator-talk` | look `reach` |
| `rear-mirror-back-seat`, `rear-mirror-curator`, `rear-mirror-curator-talk` | 0.22 x 0.07 | only the glass, cut from the three above | not used any more, for the same reason |
| `blast-1` | 320 x 180 pixels | explosion through the windshield, fills the feed | a thing that is brought up with `hold` |
| `blast-2` | 320 x 180 pixels | the same, a moment later | `art`, on a thing that appears in place of the first |
| `blast-3` | 320 x 180 pixels | the same, afterward | `art`, on a thing that appears in place of the first |

## On the lens

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `lens-cracks` | 320 x 180 pixels | cracks | `cover` |
| `lens-blood` | 320 x 180 pixels | blood | `cover` |
| `lens-water` | 320 x 180 pixels | water | `cover` |
| `lens-fire` | 320 x 180 pixels | fire | `cover` |

## Flying pieces

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `debris-marble` | 78 x 26 pixels | 3 pieces side by side | `burst` or `shower`, `frames` 3 |
| `debris-splinters` | 108 x 34 pixels | 6 pieces side by side | `burst` or `shower`, `frames` 6 |
| `debris-crystals` | 144 x 26 pixels | 6 pieces side by side | `burst` or `shower`, `frames` 6 |
| `debris-paper` | 152 x 22 pixels | 4 pieces side by side | `burst` or `shower`, `frames` 4 |
| `debris-brass` | 48 x 34 pixels | 2 pieces side by side | `burst` or `shower`, `frames` 2 |
| `debris-piano-keys` | 220 x 34 pixels | 5 pieces side by side | `burst` or `shower`, `frames` 5 |

## Desk

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `carter-portrait` | 26 x 26 pixels | Carter’s portrait, supplied by Granite: long blonde hair, black polo neck. A still picture that never changes, so she has no `faces` | `portrait` in `people` |
| `invitation-picture` | 148 x 110 pixels | the picture on the invitation | `art` of the invitation in `desk` |

## Walls, floors and ceilings

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `stone` | 2.20 x 2.74 | hall wall, the part that goes up | a wall, with `repeat` |
| `skirting` | 2.08 x 0.30 | hall wall, along the floor | a wall, with `repeat` |
| `cornice` | 4.18 x 0.53 | hall wall, along the ceiling | a wall, with `repeat` |
| `stone-base` | 8.47 x 2.00 | large blocks under the floor line | a wall, with `repeat` |
| `walnut` | 2.94 x 4.68 | walnut room, the part that goes up | a wall, with `repeat` |
| `walnut-low` | 2.93 x 0.80 | walnut room, along the floor | a wall, with `repeat` |
| `walnut-top` | 2.98 x 0.28 | walnut room, along the ceiling | a wall, with `repeat` |
| `panelling` | 2.00 x 3.20 | salon, carved panels | a wall, with `repeat` |
| `cream` | 1.98 x 5.14 | auction room, the part that goes up | a wall, with `repeat` |
| `cream-low` | 1.98 x 0.60 | auction room, just above the panels | a wall, with `repeat` |
| `wainscot` | 2.01 x 0.88 | auction room, panels along the floor | a wall, with `repeat` |
| `cream-top` | 1.98 x 1.27 | auction room, along the ceiling | a wall, with `repeat` |
| `parquet` | 1.92 x 1.37 | parquet | a floor, with `repeat` |
| `marble-floor` | 1.44 x 1.44 | chequered marble | a floor, with `repeat` |
| `slabs` | 1.80 x 2.40 | stone slabs | a floor, with `repeat` |
| `pavement` | 2.40 x 2.40 | paving in front of the museum | a floor, with `repeat` |
| `street` | 3.50 x 2.60 | wet street | a floor, with `repeat` |
| `pond` | 2.40 x 3.90 | pond | a floor, with `repeat` |
| `runner` | 4.21 x 1.60 | carpet of the auction aisle | a floor, with `repeat` |
| `plaster` | 8.02 x 2.80 | plaster | a ceiling, with `repeat` |

## On the walls

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `facade` | 20.98 x 8.40 | the whole front of the museum, with its doorway | a wall 21 m long |
| `window` | 1.10 x 2.30 | window at night | a short wall |
| `wall-light` | 0.16 x 0.42 | wall light | `sides` of a box |
| `curtain` | 1.60 x 2.70 | crimson curtain | `art` |
| `stage-curtain` | 1.80 x 6.80 | the same, as tall as the stage | `art` |
| `steps` | 1.60 x 0.60 | the front of the stage steps | `sides` of a box |

## The gallery behind the Dalí door

New pictures in the spirit of the exhibition photo Granite sent, not copies of real paintings. Each hangs in a 3D frame from `models/`, which goes 4 mm under its edge.

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `dali-castle-on-stilts` | 0.70 x 0.92 | ink drawing, for `frame-red-wood` | `front` of a box |
| `dali-golden-procession` | 1.00 x 0.92 | elephants under an arch, for `frame-black-gold` | `front` of a box |
| `dali-cliff-of-drawers`, `dali-desert-egg` | 1.50 x 1.10 | the two large ones, for `frame-gold` | `front` of a box |
| `dali-blue-horse` | 1.00 x 0.60 | a white horse in waves, for `frame-dark-wide` | `front` of a box |
| `dali-watercolour-1` to `9` | 0.36 x 0.50 | nine small sheets, for `frame-oak-small` | `front` of a box |

## The dealer's white room

New pictures again, not copies. Their frames are 3D models of the same shape. A picture that is not a rectangle is see-through outside its shape and goes on the `front` and `back` of a paper-thin box, so that no plain back shows round it.

| Picture | Size in metres | Shape and frame | Shows | After |
| --- | --- | --- | --- | --- |
| `dali-eye-of-spheres` | 1.00 x 1.00 | round, `frame-round` | an eye made of balls over the sea | Galatea of the Spheres |
| `dali-rising-rose` | 0.62 x 0.84 | oval, `frame-oval` | a rose rising like the sun | Meditative Rose |
| `dali-sleeping-moon` | 0.92 x 0.80 | six-sided, `frame-hexagon` | the moon asleep on crutches | Sleep |
| `dali-elephant-lake` | 2.00 x 0.62 | very long, `frame-panorama` | boats that look like elephants in the water | Swans Reflecting Elephants |
| `dali-lady-of-flowers` | 0.80 x 1.25 | round top, `frame-arch` | a lady with flowers for a head and drawers in her chest | The Burning Giraffe |
| `dali-butterfly-mill` | 0.90 x 0.90 | on its corner, `frame-diamond` | a windmill with butterflies for sails | Ship with Butterfly Sails |
| `dali-nothing-touches` | 0.42 x 1.35 | very narrow, `frame-tower` | a swan and stones that all float | Leda Atomica |
| `dali-ant` | 0.16 x 0.13 | tiny, `frame-far-too-big` | an ant | the ants in many of his paintings |

### The guard at the entrance

All pictures of him are 94 x 156 pixels, a strip is that many times wider. His face and uniform come from a picture Granite supplied, brought down to the size of everyone else, in crimson with a black peak, tie and shoes, so nobody takes him for the captain. His walk, his sides and the arm he moves come from the pictures of the banana's `guard`, the captain and the concierge. He never speaks, so he has no pictures of talking.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `gallery-guard` | standing | `art` |
| `gallery-guard-blink` | the same, eyes shut | `blink` |
| `gallery-guard-walk` | toward us, a strip of 8 | look `walk` |
| `gallery-guard-cross` | to the right, a strip of 6 | look `cross` |
| `gallery-guard-cross-left` | to the left, where his badge shows, a strip of 6 | `left` of the look `cross` |
| `gallery-guard-leave` | from behind, a strip of 8 | look `leave` |
| `gallery-guard-quarter` | half-turned to us | view `quarter` |
| `gallery-guard-quarter-left` | the same to the left, with his badge where it was | `left` of the view `quarter` |
| `gallery-guard-side` | from the side | view `side` |
| `gallery-guard-quarter-back` | half-turned away | view `quarterBack` |
| `gallery-guard-palm` | a hand up to stop someone | look `palm` |
| `gallery-guard-raise` | skeptical, with narrowed eyes and his mouth pulled to one side | look `raise` |
| `gallery-guard-soft` | won over, with a small smile | look `surrender` |
| `gallery-guard-reach` | the same, showing someone in | look `reach` |
| `gallery-guard-to-raise` | his eyes narrow and he looks someone over, down and up again, a strip of 14 | `changes` |
| `gallery-guard-raise-to-soft` | his face softens, a strip of 4 | `changes` |

## Rooms for questions 4 and 5

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `green-tiles` | 0.48 x 0.48 | cloakroom tiles | a wall, with `repeat` |
| `coats` | 4.21 x 2.50 | cloakroom wall with four racks of coats | spare, 3D models now |
| `counter` | 1.44 x 0.96 | one panel of the counter | spare, a 3D model now |
| `step-front` | 2.83 x 0.17 | one stair, its front, with the red runner | `sides` of a box |
| `step-top` | 2.80 x 0.30 | the same, its top | `sides` of a box |
| `harbour` | 448 x 131 pixels | ship, crane and containers against the night sky | a wall far away |
| `gate-shut` | 17.88 x 5.00 | port gate | a wall |
| `gate-broken` | 17.88 x 5.00 | after the car goes through it | a wall |
| `car-inside` | 320 x 180 pixels | inside the car, fills the feed, clear where the glass and the mirror are | a thing that is brought up with `hold` |

## Inside the bell

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `bell-top` | 1.45 x 1.45 | the bell from below with no gaps at the corners, for the top of the box around Carter | `sides` of a box |

## On the desk

| Picture | Size in metres | Shows | Goes in |
| --- | --- | --- | --- |
| `desk` | 480 x 270 pixels | the room, the desk and the three monitors | `art` of `desk` |
| `monitor-target` | 64 x 96 pixels | security camera picture | `art` of a monitor |
| `monitor-map` | 64 x 96 pixels | map of the harbour | `art` of a monitor |
| `phone` | 128 x 96 pixels | grey office phone, its receiver on the right | desk look `resting` |
| `phone-ringing` | 256 x 96 pixels | the receiver hopping on its cord, 2 frames | desk look `ringing` |
| `phone-off` | 128 x 96 pixels | receiver lifted, the cord running off the bottom of the screen | desk look `answered` |
| `letter` | 49 x 35 pixels | sealed envelope | desk look `sealed` |
| `letter-read` | 48 x 35 pixels | the card lying there | desk look `read` |
| `card` | 240 x 176 pixels | the card held up | desk look `open` |
| `catalogue` | 51 x 32 pixels | open catalogue | desk look `sealed` |
| `catalogue-page` | 136 x 176 pixels | its page held up, with a slip of paper | desk look `open` |
| `catalogue-picture` | 66 x 112 pixels | lot number circled in red | `art` of a letter |
| `buyer-file-picture` | 148 x 110 pixels | the buyer's file, mostly blacked out | `art` of a letter |
