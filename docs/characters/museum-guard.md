# The museum guard

Guards a banana that is taped to a wall, and carries spare ones. In Lot 13 he stands in the hallway with the art, beside the rope, and later in the back hallway. In the original he is only in the back hallway.

| | |
| --- | --- |
| **Caption colour** | `#9ccf8a` |
| **Height** | 1.85 m |

## How they talk

Outraged on behalf of art.

> “No running in the museum!”
>
> “Madam! That is a work of art! Do you have ANY idea what it’s worth?”
>
> “Six point two MILLION. I was supposed to guard it with my fucking LIFE.” (Lot 13)
>
> “Six point two MILLION, you philistine.” (The original)

## What they look like

About 60, grey moustache, thin face. **In Lot 13 a crimson uniform**, crimson cap with a gold badge, black tie, black shoes. In the original the same uniform is dark green.

## Hands and what they carry

A fresh banana in the inside pocket of his jacket, and tape. He takes the banana out with his left hand and tapes with his right. In Lot 13 he tapes up the one Carter gives him from her purse, or she tapes one up herself.

## Pictures

`C14` and `C28`. In [`workshop/pictures`](../../workshop/pictures/README.md).

Lot 13's are made from the green ones, pixel for pixel, with only the cloth in another colour: `museum-guard…` in `scenarios/lot-13/art`. There he also has 39 pictures of taping up a banana, `museum-guard-taping.png`: his own head and body, with arms that bend at shoulder, elbow and wrist. They play in the take `taping up hers`. The banana is in his left hand in every one. He holds that hand out for it as Carter comes up to him, `museum-guard-hand.png`, the look `reach`. 18 more in the same strip show him half-turned to us, walking over to the canvas, for the take `over to the canvas`. Since Carter brings the new banana, the scenes play `over to the canvas with it` and `taping up hers`, the same pictures with the banana in his hand from the start. [How they were made](../../workshop/archive/takes/banana).

## Watch out for

- One face: in Lot 13 every picture of him from the front has the head of the standing one, cap included, and only his mouth moves when he talks ([`speaking_faces.py`](../../workshop/archive/people/speaking_faces.py)). A new pose needs that head too.
- He isn’t [the gallery guard](gallery-guard.md), who has a full dark moustache and gold braid. In Lot 13 both wear crimson, but nobody sees them together.
- His limp in the older walk is gone in Lot 13: the fourth picture of `museum-guard-walk.png` showed the same leg in front as the second.
