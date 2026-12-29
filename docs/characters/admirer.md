# The admirer

A rich guest who admires Carter for exactly as long as she seems educated.

| | |
| --- | --- |
| **Caption colour** | `#d3a6f2` |
| **Height** | 1.85 m |

## How they talk

Polished compliments, holiday stories, and then either an indecent proposal or contempt. Never loud.

> “My good sir, I absolutely love your outfit. Pray tell, who are you wearing?” (Lot 13)
>
> “Madam, you look absolutely ravishing tonight.” (The original)
>
> “Don’t worry. Somebody has to carry the luggage.” (Lot 13)
>
> “Allow me to show you my yacht. My wife prefers the other one.” (Lot 13)
>
> “Wait, wait! I can pay!”

## What they look like

Young face, **thick white hair, plum dinner jacket with black lapels**, grey bow tie, white pocket square on **his left**.

## Hands and what they carry

Empty. In Lot 13 he does four things and nothing else: he walks up, bows slightly with a hand on his chest, puts a hand on his chin for “Interesting…”, and lifts a dismissive hand before he walks off. In between he stands still, and while he talks only his mouth moves. In the original he also holds out a hand when he talks and straightens his cuff.

## Where he is

In Lot 13 he stands all by himself beside the big marble globe, with nobody near him, because Cashus wants no friends to have a part in it. He is turned to Carter while Carter looks round, and waits for him there. After a wrong answer he turns his back on Carter, and that is all.

## Pictures

`C11`, `C12` and `M7`. In [`workshop/pictures`](../../workshop/pictures/README.md).

## Watch out for

- **He has one face, the one of `admirer.png`** (Lot 13). His poses came from different drawings, and at this size each looked like another man. Now every picture from the front has the same head, pixel by pixel, and the side views have its colours. For a new pose, add it to [`one_face.py`](../../workshop/archive/people/one_face.py) and never convert a whole new picture.
- **He is the measure for everybody else**: whole pictures, hardly any movement.
- The pocket square changes sides when he is mirrored, so he has a `left` picture half-turned. His sideways walk has none, because no scene shows him walking to the left.
- In Lot 13 he can turn round and walk toward us, sideways and away. No scene shows him walking slantwise. `python3 workshop/archive/people/slantwise.py … admirer-depart` makes that picture for slantwise away.
