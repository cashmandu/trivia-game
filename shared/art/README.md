# Shared art

Pictures that more than one scenario can use. How the arms work is in `scenarios/README.md`, under "Hands and arms".

## Carter's arms

Lot 13 has bare hands of its own instead, in [`scenarios/lot-13/art/hands/`](../../scenarios/lot-13/art/README.md#hands): the same poses, made from these.

Cut from Cashus's pictures of her hands and straightened. `grip` and `hold` close from picture to picture as Cashus drew them (pictures C16 and C18 of the image list); in the others the steps in between were bent from one picture. 460 pixels are a metre. Each hand is 116 x 144 pixels with the wrist at 58, 94, and a strip has six of them, from open to closed. The sleeve is 64 x 262 pixels: black knit, as on Carter's portrait, cut from one of the people in Cashus's picture of the Finnish delegation walking away, until there is a picture of Carter's. The gold bracelet is on the right wrist. The cuffs end level: `workshop/archive/people/cuffs.py` takes off corners that would stick out beside the sleeve, so run it after adding a hand.

| Picture | Shows | Used for |
| --- | --- | --- |
| `carter-arm-left`, `carter-arm-right` | the arm in its black sleeve, from the wrist to the shoulder | `limb` of each arm |
| `carter-left-open`, `carter-right-open` | the open hand | `art` of each arm |
| `…-grip` | closing on something | door handles, a railing |
| `…-steer` | round the rim | a steering wheel |
| `…-spread` | fingers spread | giving up, shielding herself |
| `…-press` | flat on something | pushing down |
| `…-cup` | palms up | catching something |
| `…-tug` | tugging at a glove; the left hand is the one whose glove it is | |
| `…-point` | pointing | buttons |
| `…-pinch` | thumb and finger | tickets, keys, anything small |
| `…-take` | reaching for something | fruit, a box |
| `…-hold` | a fist round something upright, seen from the side of the palm; what it holds sticks out at the top | a paddle, a banana, a glass |
| `…-drop` | letting go | an open hand while talking |
| `carter-right-drum` | four fingers drumming one after the other, from the little one to the index finger | waiting at a counter |

Copy these into a room and leave out the looks you do not use:

```json
"left arm": {
  "label": "Carter's left arm", "shape": "arm", "hand": "left", "size": [0.252, 0.313], "at": [0, 0], "color": "#17181a", "hidden": true,
  "art": "shared/art/carter-left-open.png", "limb": "shared/art/carter-arm-left.png",
  "looks": {
    "point": {"art": "shared/art/carter-left-point.png", "frames": 6, "holds": [0.001, 0.177]},
    "hold": {"art": "shared/art/carter-left-hold.png", "frames": 6, "holds": [0.004, 0.067]},
    "pinch": {"art": "shared/art/carter-left-pinch.png", "frames": 6, "holds": [0.023, 0.142]},
    "take": {"art": "shared/art/carter-left-take.png", "frames": 6, "holds": [0.023, 0.154]},
    "drop": {"art": "shared/art/carter-left-drop.png", "frames": 6, "holds": [0.042, 0.115]},
    "grip": {"art": "shared/art/carter-left-grip.png", "frames": 6, "holds": [0.002, 0.068]},
    "press": {"art": "shared/art/carter-left-press.png", "frames": 6, "holds": [0.011, 0.083]},
    "steer": {"art": "shared/art/carter-left-steer.png", "frames": 6, "holds": [0.016, 0.104]},
    "cup": {"art": "shared/art/carter-left-cup.png", "frames": 6, "holds": [-0.009, 0.072]},
    "tug": {"art": "shared/art/carter-left-tug.png", "frames": 6, "holds": [0.022, -0.029]},
    "spread": {"art": "shared/art/carter-left-spread.png", "frames": 6, "holds": [0.008, 0.076]}
  }
},
"right arm": {
  "label": "Carter's right arm", "shape": "arm", "hand": "right", "size": [0.252, 0.313], "at": [0, 0], "color": "#17181a", "hidden": true,
  "art": "shared/art/carter-right-open.png", "limb": "shared/art/carter-arm-right.png",
  "looks": {
    "grip": {"art": "shared/art/carter-right-grip.png", "frames": 6, "holds": [-0.006, 0.076]},
    "point": {"art": "shared/art/carter-right-point.png", "frames": 6, "holds": [-0.001, 0.177]},
    "hold": {"art": "shared/art/carter-right-hold.png", "frames": 6, "holds": [-0.004, 0.067]},
    "pinch": {"art": "shared/art/carter-right-pinch.png", "frames": 6, "holds": [-0.023, 0.142]},
    "take": {"art": "shared/art/carter-right-take.png", "frames": 6, "holds": [-0.023, 0.154]},
    "press": {"art": "shared/art/carter-right-press.png", "frames": 6, "holds": [-0.008, 0.09]},
    "steer": {"art": "shared/art/carter-right-steer.png", "frames": 6, "holds": [-0.009, 0.101]},
    "cup": {"art": "shared/art/carter-right-cup.png", "frames": 6, "holds": [0.005, 0.074]},
    "drop": {"art": "shared/art/carter-right-drop.png", "frames": 6, "holds": [-0.042, 0.115]},
    "tug": {"art": "shared/art/carter-right-tug.png", "frames": 6, "holds": [-0.038, 0.125]},
    "drum": {"art": "shared/art/carter-right-drum.png", "frames": 6, "holds": [-0.008, 0.09]},
    "spread": {"art": "shared/art/carter-right-spread.png", "frames": 6, "holds": [-0.004, 0.083]}
  }
}
```
