"""What every finished picture is called in the game, how big it is, and what it is for."""
# (made as, name in the game, metres high or None, what it is, used for)
def person(folder, name, metres, looks):
    out = []
    for made, look, what in looks:
        out.append((f'{folder}/{made}', name if look == 'art' else f'{name}-{look}', metres, what, look))
    return out

STAND = ('stand', 'art', 'standing')
TALK = ('talk', 'talk', 'talking')
CROSS = ('cross', 'cross', 'walking sideways')
BACK = ('back', 'leave', 'seen from behind')
PICTURES = {
 'Concierge': person('concierge', 'concierge', 1.8, [STAND, TALK, ('walk', 'cross', 'walking sideways'), BACK, ('welcome', 'reach', 'welcoming')]),
 'Dealer': person('dealer', 'dealer', 1.82, [STAND, TALK, CROSS, BACK, ('raise', 'raise', 'with his loupe'), ('reach', 'reach', 'parting the curtain')]),
 'Auctioneer': person('auctioneer', 'auctioneer', 1.87, [STAND, TALK, CROSS, BACK, ('raise', 'raise', 'gavel up'), ('reach', 'reach', 'tapping the lectern')]),
 'Buyer': person('buyer', 'buyer', 1.87, [STAND, TALK, ('cross', 'cross', 'running with the case'), BACK, ('case', 'grip', 'holding the case'), ('raise', 'raise', 'swinging the case'), ('bolt', 'bolt', 'the same, heading left'), ('side', 'stroll', 'walking sideways without the case'), ('surrender', 'surrender', 'giving up, hands raised')]),
 'Captain': person('captain', 'captain', 1.86, [STAND, TALK, CROSS, BACK, ('raise', 'raise', 'showing his badge'), ('point', 'point', 'pointing'), ('grip', 'grip', 'holding the case')]),
 'Valet': person('valet', 'valet', 1.81, [STAND, ('shout', 'talk', 'shouting, palm up'), CROSS, BACK, ('breath', 'palm', 'out of breath, palm up'), ('talk', 'calm', 'talking calmly')]),
 'Curator': person('curator', 'curator', 1.81, [STAND, TALK, CROSS, BACK, ('walk', 'walk', 'walking toward us'), ('grip', 'grip', 'pulling the rope'), ('surrender', 'surrender', 'hands up')]),
 'Guests': [('guests/man-chatting', 'guest-one', 1.84, 'man with a drink', 'art'), ('guests/woman-chatting', 'guest-two', 1.84, 'woman with a drink', 'art'), ('guests/man', 'guest-three', 1.84, 'the same man, facing us', 'art'), ('guests/woman', 'guest-four', 1.84, 'the same woman, facing us', 'art')],
 'Bidders': [(f'bidders/bidder-{i}', f'bidder-{i}', m, w, 'art') for i, m, w in ((1, 1.32, 'grey hair, blue dress'), (2, 1.52, 'man with his paddle up'), (3, 1.37, 'green dress'), (4, 1.36, 'white hair'), (5, 1.51, 'woman with her paddle up'), (6, 1.34, 'man in plum'))],
 'Delegations': [(f'delegations/{c}', f'delegation-{c}', m, w, 'art') for c, m, w in (('sweden', 1.87, 'blue and yellow sashes'), ('finland', 1.86, 'blue and white sashes'), ('denmark', 1.86, 'red and white sashes'), ('norway', 1.86, 'red, white and blue sashes'), ('sweden-leaving', 1.87, 'the Swedish group walking away'))],
 'Hands': [(f'hands/{made}', f'carter-hands-{name}', None, what, look) for made, name, what, look in (
    ('palm', 'palm', 'pushing a door', 'palm'), ('palms', 'palms', 'both palms up', ''), ('grip', 'grip', 'holding a rail', 'grip'), ('point', 'point', 'pointing', 'point'), ('surrender', 'surrender', 'hands up', 'surrender'),
    ('raise', 'raise', 'raising the paddle', 'raise'), ('plate', 'press', 'under the press plate', 'reach'), ('drop', 'drop', 'letting go of the keys', ''), ('wheel', 'wheel', 'driving, fills the feed', ''), ('ignition', 'ignition', 'turning the key, fills the feed', ''))]
    + [('curator-glove/fist', 'curator-fist', 0.13, 'the signet ring', 'art'), ('curator-glove/palm', 'curator-palm', 0.23, 'reaching for the lens', 'art')],
 'Car': [('suv/front', 'suv-front', 1.7, 'front', 'sides'), ('suv/back', 'suv-back', 1.7, 'back', 'sides'), ('suv/right', 'suv-left', 1.7, 'left as you face the front', 'sides'), ('suv/left', 'suv-right', 1.7, 'right as you face the front', 'sides'), ('suv/door-open', 'suv-door-open', 1.7, 'driver’s door open', 'art')],
 'Question 1': [('door/door', 'door', 2.6, 'door', 'art'), ('door/door-frame', 'door-frame', 2.76, 'its frame', 'art'), ('bronze-loop/bronze-loop', 'bronze-loop', 2.0, 'bronze loop', 'art'),
    ('marble-head/head', 'marble-head', 1.4, 'marble head', 'art'), ('marble-head/tilt', 'marble-head-tilt', 1.4, 'tipping off its block', ''), ('marble-head/side', 'marble-head-side', 1.4, 'from the side', ''), ('marble-rubble/rubble', 'marble-rubble', 0.7, 'broken on the floor', ''), ('marble-head/pedestal', 'pedestal', 1.3, 'pedestal', 'sides'), ('marble-head/pedestal-low', 'pedestal-low', 1.0, 'a lower one', 'sides'),
    ('sunflower/front', 'sunflower', 1.5, 'brass sunflower', 'art'), ('sunflower/half', 'sunflower-half', 1.5, 'turned halfway', ''), ('sunflower/edge', 'sunflower-edge', 1.5, 'from the edge', ''), ('sunflower/stem', 'sunflower-stem', 1.65, 'its stem', 'art'),
    ('bridge/deck', 'bridge-deck', None, 'the deck from above, 4.6 x 0.8 m', 'sides'), ('bridge/rail', 'bridge-rail', 1.26, 'one railing', 'art'), ('bridge/bridge-broken', 'bridge-broken', 1.2, 'the whole bridge, broken', ''),
    ('lily-pads/pad', 'lily-pad', 0.9, 'lily pad from above', 'art'), ('lily-pads/pad-under', 'lily-pad-under', 0.9, 'and from below', 'art'), ('lily-pads/lily', 'lily', 0.3, 'lily flower', 'art')],
 'Question 2': [('easel/easel', 'easel', 1.9, 'the Mona Lisa on an easel', 'art'), ('easel/mona-lisa', 'mona-lisa', 1.0, 'the painting on its own', 'art'), ('lamp/lamp', 'desk-lamp', 0.55, 'brass desk lamp', 'art'),
    ('rollers/rollers', 'rollers', 1.9, 'canvas rollers', 'art'), ('rollers/rollers-loose', 'rollers-loose', 1.95, 'canvas flying off', ''), ('rollers/roller', 'roller', 2.2, 'one roller', 'art'), ('rollers/canvas', 'canvas', 2.0, 'a stretch of canvas', 'art'), ('press/open', 'press', 1.7, 'paper press, open', 'art'), ('press/shut', 'press-shut', 1.45, 'slammed shut', ''), ('press/face', 'press-iron', 0.88, 'its iron, for the top and bottom of the plate', 'sides'), ('press/edge', 'press-edge', 0.2, 'the edge of its plate', 'sides'), ('press/post', 'press-post', 2.3, 'one post', 'art'),
    ('bell/bell', 'bell', 1.9, 'copper bell', 'art'), ('bell/bell-inside', 'bell-inside', 1.45, 'the bell from below', 'sides'), ('bell/wall', 'bell-wall', 2.3, 'its wall from inside', 'sides'), ('bell/clapper', 'clapper', 1.2, 'its clapper', 'art')],
 'Question 3': [('auction/lectern', 'lectern', 1.2, 'lectern', 'art'), ('auction/handbell', 'handbell', 0.3, 'handbell', 'art'), ('auction/paddle', 'paddle', 0.4, 'blank paddle', 'art'), ('auction/seat-row', 'seat-row', 1.0, 'six chairs from behind', 'sides'), ('auction/chair', 'chair', 1.0, 'chair', 'art'), ('auction/chair-back', 'chair-back', 1.0, 'chair from behind', 'art'),
    ('piano/strapped', 'piano', 2.1, 'piano on its straps', 'art'), ('piano/straps', 'piano-straps', None, 'the straps above it, as long as the room needs', 'art'), ('piano/key', 'piano-key', 0.5, 'one key', 'art'), ('piano/piano-below', 'piano-below', 2.1, 'the piano from below', ''), ('piano/piano-smashed', 'piano-smashed', 1.2, 'smashed', ''),
    ('chandelier/body', 'chandelier', 1.78, 'chandelier', 'art'), ('chandelier/chain', 'chandelier-chain', None, 'its chain, as long as the room needs', 'art'), ('chandelier/chandelier-below', 'chandelier-below', 1.8, 'from below', ''), ('chandelier/chandelier-crashed', 'chandelier-crashed', 1.1, 'crashed', ''), ('chandelier/crystal', 'crystal', 0.25, 'one crystal', 'art'),
    ('crocodile/crate-front', 'crocodile-crate-front', 1.3, 'crate, its front', 'art'), ('crocodile/crate-inside', 'crocodile-crate-inside', 1.3, 'the inside, seen with the front off', 'sides'), ('crocodile/crate-end', 'crocodile-crate-end', 1.3, 'one end', 'sides'), ('crocodile/crate-top', 'crocodile-crate-top', 1.2, 'the top', 'sides'), ('crocodile/crocodile', 'crocodile', 1.2, 'crocodile, head on', 'art'), ('crocodile/crocodile-leaping', 'crocodile-cross', 0.6, 'crocodile from the side', 'cross')],
 'Question 4': [('case/case', 'brass-case', 0.5, 'brass case', 'art'), ('case/case-end', 'brass-case-end', 0.5, 'its end', ''), ('case/case-open', 'brass-case-open', 0.55, 'open', ''), ('cloakroom/ticket', 'cloakroom-ticket', 0.1, 'blank ticket', 'art'), ('cloakroom/rope', 'rope', 1.0, 'velvet rope', 'art'), ('cloakroom/rope-low', 'rope-low', 1.0, 'pulled low', ''),
    ('shipping-crate/shipping-crate', 'shipping-crate', 2.2, 'shipping crate', 'art'), ('shipping-crate/inside', 'shipping-crate-inside', None, 'from inside, fills the feed', '')],
 'Question 5': [('crescent/keys', 'keys', 0.12, 'car keys', 'art'), ('crescent/keys-puddle', 'keys-puddle', 0.4, 'keys in the puddle', ''), ('crescent/ring', 'signet-ring', 0.03, 'signet ring', ''),
    ('windshield/blast-1', 'blast-1', None, 'explosion through the windshield, fills the feed', ''), ('windshield/blast-2', 'blast-2', None, 'the same, a moment later', ''), ('windshield/blast-3', 'blast-3', None, 'the same, afterward', '')],
 'On the lens': [(f'lens/{n}', f'lens-{n}', None, n, 'cover') for n in ('cracks', 'blood', 'water', 'fire')],
 'Flying pieces': [(f'debris/{n}', f'debris-{n}', None, f'{f} pieces side by side', f) for n, f in (('marble', 3), ('splinters', 6), ('crystals', 6), ('paper', 4), ('brass', 2), ('piano-keys', 5))],
 'Desk': [('carter/portrait', 'carter-portrait', None, 'Carter’s portrait', 'portrait'), ('invitation/melting-watch', 'invitation-picture', None, 'the picture on the invitation', 'art')],
}
W, F, C = 'a wall, with `repeat`', 'a floor, with `repeat`', 'a ceiling, with `repeat`'
ROOMS = {
 'Walls, floors and ceilings': [(f'rooms/{n}', n, m, what, use) for n, m, what, use in (
    ('stone', 2.74, 'hall wall, the part that goes up', W), ('skirting', 0.3, 'hall wall, along the floor', W), ('cornice', 0.53, 'hall wall, along the ceiling', W), ('stone-base', 2.0, 'large blocks under the floor line', W),
    ('walnut', 4.68, 'walnut room, the part that goes up', W), ('walnut-low', 0.8, 'walnut room, along the floor', W), ('walnut-top', 0.28, 'walnut room, along the ceiling', W), ('panelling', 3.2, 'salon, carved panels', W),
    ('cream', 5.14, 'auction room, the part that goes up', W), ('cream-low', 0.6, 'auction room, just above the panels', W), ('wainscot', 0.88, 'auction room, panels along the floor', W), ('cream-top', 1.27, 'auction room, along the ceiling', W),
    ('parquet', 1.37, 'parquet', F), ('marble-floor', 1.44, 'chequered marble', F), ('slabs', 2.4, 'stone slabs', F), ('pavement', 2.4, 'paving in front of the museum', F), ('street', 2.6, 'wet street', F), ('pond', 3.9, 'pond', F), ('runner', 1.6, 'carpet of the auction aisle', F), ('plaster', 2.8, 'plaster', C))],
 'On the walls': [('rooms/facade', 'facade', 8.4, 'the whole front of the museum, with its doorway', 'a wall 21 m long'), ('rooms/window', 'window', 2.3, 'window at night', 'a short wall'), ('rooms/wall-light', 'wall-light', 0.42, 'wall light', 'sides'), ('rooms/curtain', 'curtain', 2.7, 'crimson curtain', 'art'), ('rooms/stage-curtain', 'stage-curtain', 6.8, 'the same, as tall as the stage', 'art'), ('rooms/steps', 'steps', 0.6, 'the front of the stage steps', 'sides')],
 'Rooms for questions 4 and 5': [('rooms/green-tiles', 'green-tiles', 0.48, 'cloakroom tiles', W), ('rooms/coats', 'coats', 2.5, 'cloakroom wall with four racks of coats', 'a wall'), ('rooms/counter', 'counter', 0.96, 'one panel of the counter', W), ('rooms/step-front', 'step-front', 0.17, 'one stair, its front, with the red runner', 'sides'), ('rooms/step-top', 'step-top', 0.3, 'the same, its top', 'sides'), ('rooms/harbour', 'harbour', None, 'ship, crane and containers against the night sky', 'a wall far away'), ('rooms/gate-shut', 'gate-shut', 5.0, 'port gate', 'a wall'), ('rooms/gate-broken', 'gate-broken', 5.0, 'after the car goes through it', 'a wall'), ('rooms/car-inside', 'car-inside', None, 'inside the car, fills the feed, clear where the glass and the mirror are', '')],
 'Inside the bell': [('bell/bell-top', 'bell-top', 1.45, 'the bell from below with no gaps at the corners, for the top of the box around Carter', 'sides')],
 'On the desk': [('desk/desk', 'desk', None, 'the room, the desk and the three monitors', '`art` of `desk`'), ('desk/monitor-target', 'monitor-target', None, 'security camera picture', '`art` of a monitor'), ('desk/monitor-map', 'monitor-map', None, 'map of the harbour', '`art` of a monitor'),
    ('desk/phone', 'phone', None, 'red phone', 'desk look `resting`'), ('desk/phone-ringing', 'phone-ringing', None, 'the handset hopping, 2 frames', 'desk look `ringing`'), ('desk/phone-off', 'phone-off', None, 'without its handset', 'desk look `answered`'),
    ('desk/letter', 'letter', None, 'sealed envelope', 'desk look `sealed`'), ('desk/letter-read', 'letter-read', None, 'the card lying there', 'desk look `read`'), ('desk/card', 'card', None, 'the card held up', 'desk look `open`'),
    ('desk/catalogue', 'catalogue', None, 'open catalogue', 'desk look `sealed`'), ('desk/catalogue-page', 'catalogue-page', None, 'its page held up, with a slip of paper', 'desk look `open`'), ('desk/catalogue-picture', 'catalogue-picture', None, 'lot number circled in red', '`art` of a letter')],
}
ALL = [(group, *one) for group, some in PICTURES.items() for one in some]
if __name__ == '__main__':
    import os
    from PIL import Image
    names = [a[2] for a in ALL]
    print(len(ALL), 'pictures', len(set(names)), 'names'); 
    for group, made, name, *_ in ALL:
        if not os.path.exists(f'out/{made}.png'): print('missing', made)
