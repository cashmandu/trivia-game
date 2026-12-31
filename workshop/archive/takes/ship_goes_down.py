"""The ice Titanic of Lot 13 slides off its table, comes down bow first and stands on its head, for the couple's two deaths.

  python3 workshop/archive/takes/ship_goes_down.py scenarios/lot-13/takes/the-ship-goes-down.json scenarios/lot-13/takes/a-shrimp-comes-loose.json

The second file is what sets it off in one of the two: Carter pulls at a shrimp that is frozen in, it comes loose with a jerk,
and the ship rocks on its ice. He has it in his fingers, so his hand goes exactly where the shrimp goes.

Real gravity as far as it falls. Then its bow stays where it lands, and the rest of it goes up and over like a pole vaulter.
"""
import json, math, sys
FPS, G, STEPS = 12, 9.81, 200
TABLE, REACH, FACING, TOP = (-12.1, 17.0), .62, 50, .84   # the middle of the table, how far its edge holds the ship, where the bow points, and how high the keel lies
HALF, LANDS = .85, .27                                    # half the ship, and how high his chest is
ahead = (-math.sin(math.radians(FACING)), -math.cos(math.radians(FACING)))

at, tip = [], []
def show(out, up, angle):
    at.append([round(TABLE[0] + ahead[0] * out, 3), round(up, 3), round(TABLE[1] + ahead[1] * out, 3)]); tip.append(round(angle, 1))

out, speed, up, angle, turning, time = 0, 0, TOP, 0, 0, 0
fall, frames, marks = 0, 0, {}
dt = 1 / FPS / STEPS
while True:
    if time * FPS >= frames - 1e-9:
        show(out, up, angle); frames += 1
    a = math.radians(angle); over = out - REACH   # how far its middle is past the edge
    if over < 0: speed += 1.9 * dt                # it slips on its own water, faster and faster
    else:
        turning += math.degrees(G * over * math.cos(a) / (HALF ** 2 / 3 + over ** 2)) * dt
        speed += G * math.sin(a) * .35 * dt; fall += (G * .55 * dt if angle > 22 else 0)
    angle += turning * dt; out += speed * math.cos(a) * dt
    if over > 0: up = min(up, TOP - over * math.tan(a) * .6) - fall * dt
    time += dt
    if up - HALF * math.sin(math.radians(angle)) <= LANDS: break
bow = (out + HALF * math.cos(math.radians(angle)), LANDS)
marks['falls'] = [0, frames - 1]; first = angle
print('lands after', round(time, 2), 's at', round(angle), 'degrees; bow at', [round(TABLE[i] + ahead[i] * bow[0], 2) for i in (0, 1)])
def stands(angle):
    a = math.radians(angle); show(bow[0] - HALF * math.cos(a), bow[1] + HALF * math.sin(a), angle)
VAULT, HOLD = 13, 62
for i in range(1, VAULT + 1): t = i / VAULT; stands(first + (87 - first) * (1 - (1 - t) ** 2.2))
marks['stands up'] = [frames, frames + VAULT - 1]; frames += VAULT
for i in range(1, HOLD + 1): stands(87 + 1.6 * math.sin(i / FPS * 2.1) * math.exp(-i / 40) + 4.5 * (i / HOLD) ** 2)
marks['stands'] = [frames, frames + HOLD - 1]; frames += HOLD
for i in range(1, 9): stands(tip[marks['stands'][1]] + 66 * (i / 8) ** 2)
marks['goes over'] = [frames, frames + 7]; frames += 8
json.dump({'framesPerSecond': FPS, 'count': frames, 'marks': marks, 'things': {'ice titanic': {'at': at, 'tip': tip}}}, open(sys.argv[1], 'w'), separators=(',', ':'))
print(marks); print(list(zip(at, tip))[:marks['stands up'][1] + 2])

# Frozen in, he pulls twice. Then it is out, and he holds it up in front of him.
OUT = [0, .008, .016, .012, .004, .012, .03, .1, .19, .27, .325, .355, .37, .375, .375, .375]   # metres it has come, one for each picture
SHIP = [0, 0, .3, .5, .2, .1, 1.5, 1, -.5, -.9, -.1, .5, .3, -.1, -.1, 0]                        # degrees the ship dips its bow: it rocks when the shrimp comes loose
HELD_AT, IN_FRONT = (-12.673, .885, 16.841), (-12.85, 1.04, 16.6)  # where it is bent, which is what he pinches: in the tray, and where he looks at it
BENT = (.045, .105)                                               # the same spot on the shrimp: metres to its front from the middle of its foot, and up
YAW, SHOWS = 74.5, 128                                            # how it lies in the tray, and turned so that he sees it from the side
moved = lambda o: o / OUT[-1]
def hand(o):
    up = math.sin(math.pi * moved(o)) * .03                       # in a slight bow over the edge of the tray
    return [a + (b - a) * moved(o) + (up if i == 1 else 0) for i, (a, b) in enumerate(zip(HELD_AT, IN_FRONT))]
def turned(o): t = max(0, min(1, (o - .03) / .3)); return YAW + (SHOWS - YAW) * t * t * (3 - 2 * t)
def foot(o):
    (x, y, z), a = hand(o), math.radians(turned(o))
    return [x + BENT[0] * math.sin(a), y - BENT[1], z + BENT[0] * math.cos(a)]
near = lambda spot: [round(v, 3) for v in spot]
n = len(OUT)
json.dump({'framesPerSecond': FPS, 'count': n, 'things': {
    'one shrimp': {'at': [near(foot(o)) for o in OUT], 'yaw': [round(turned(o), 1) for o in OUT]},
    'left arm': {'at': [near(hand(o)) for o in OUT], 'pose': [['pinch', 1]] * n},
    'ice titanic': {'at': [[TABLE[0], TOP, TABLE[1]]] * n, 'tip': SHIP}}}, open(sys.argv[2], 'w'), separators=(',', ':'))
print('he pulls it', round(math.dist(HELD_AT, IN_FRONT), 2), 'm in', n, 'pictures; it lies at', near(foot(0)))
