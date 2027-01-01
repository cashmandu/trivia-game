# Bare hands from gloves

Lot 13's Carter is a man from New York, and Cashus wanted his hands "more masculine now, with no gloves". There were no pictures of such hands, so these are made from the gloves that Cashus had drawn. They keep every pose and stay until [C37 to C41](../../../pictures/still-wanted.md#c36-to-c41-carter-as-the-new-yorker) are here.

```
python3 workshop/archive/people/bare-hands/bare.py             # all of them, 3 minutes
python3 workshop/archive/people/bare-hands/bare.py left-grip   # one
```

It needs numpy, Pillow and scipy, runs as often as you like and writes `scenarios/lot-13/art/hands/`. What it does, all at four times the size:

1. **Finds out how light the leather is** and takes the gold bracelet out.
2. **Makes the hand a man's:** 6 % longer and 13 % wider from the wrist, and every finger a pixel thicker on both sides. Where two fingers touch now, a dark line stays between them. The finger he points with stays as slim as you see it on the glove and gets 7 % longer instead, because Cashus found it stubby. `SLIM` says where it is in each picture.
3. **Turns leather into skin.** The deep shadows between the fingers stay, the shine is weaker, the folds at the wrist go, and every finger is shaded round. `SKIN` has the twelve tones.
4. **Adds nails** on fingertips that show their back. `NAILS` says how many in each picture. Where a thumb has to be told by hand, `PLACED` has the place in the first and in the last picture of the strip. A nail that is there in one picture and gone in the next flickers, so look at the whole strip.
5. **Puts on a shirt cuff and a jacket sleeve,** the same in every picture, so that nothing moves at the wrist.
6. **Gives each pixel of the game one colour:** skin, shirt or jacket, never a mix.

What Carter holds:

| Picture | How it is made |
| --- | --- |
| `carter-right-banana`, `carter-right-paddle` | `bare.py`, from the two in `gloved/`. Whatever isn't glove stays as it is, pixel by pixel |
| `carter-right-keycard` | `python3 workshop/archive/people/hand_with_card.py . scenarios/lot-13/art/hands/carter-right-keycard.png scenarios/lot-13/art/hands` |
| `carter-left-purse`, `-inside` | `python3 workshop/archive/takes/held-items/purse.py . <front.png> <inside.png> scenarios/lot-13/art/hands` |

**What the paper press leaves,** `scenarios/lot-13/art/hand-prints.png`: `python3 workshop/archive/people/bare-hands/prints.py` takes the original's sheet with the two flat gloves, clears the paper and lays Carter's bare hands on it, in three flat tones.

**Light:** a bare hand gets `"soft": true` in `stage.json`, as people have. Lamps then reach it from every side. Without that the hand with the car keys was dark brown in front of the lit museum, while the valet's face next to it was bright.
