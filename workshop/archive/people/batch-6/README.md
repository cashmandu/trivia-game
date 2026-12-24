# Carter's arms in black knit

Carter has worn a black long-sleeved turtleneck since Granite's portrait (PR 67), so her arms have sleeves in every shot.

1. `python3 sleeve.py <game>/shared/art` makes `carter-arm-left` and `carter-arm-right` from the sleeves in Cashus's picture M1. Nothing is drawn.
2. `python3 cuffs.py <game>/shared/art` takes the leftover bare skin at the wrist out of all the hand strips, so glove meets sleeve.

`limb.py` is the older version with bare arms (from the guest in the vermilion gown, G2). Don't use it any more.

C15 to C18 came with bare arms, so these sleeves stay. The gloves from those pictures are in batch-7. Run `cuffs.py` only on strips that batch-7 does not make.
