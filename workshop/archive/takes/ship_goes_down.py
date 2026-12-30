"""The ice Titanic of Lot 13 slides off its table, comes down bow first and stands on its head, for the couple's two deaths.

  python3 workshop/archive/takes/ship_goes_down.py scenarios/lot-13/takes/the-ship-goes-down.json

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
