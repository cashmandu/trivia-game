"""The sounds of Lot 13's drive and reception, made with arithmetic (no recordings). python3 drive.py <folder>

car-engine.wav   a fast car from the inside, loops without a seam (a .wav, because an .mp3 has a gap at its end)
car-slows.mp3    the same car slows down for a corner, goes round it and speeds up a little, for "brakes" of the drive before the corner
car-pulls-up.mp3 and then it rolls to its place and stops: it stands after 5.35 s
blinker.mp3      the ticking of the light that says where it is going, 8 times, one every 0.66 s
car-passes.mp3   a small car shoots past the open window
paper-rustles.mp3, fingers-drum.mp3
"""
import subprocess
import sys

import numpy as np

R = 48000
LOW = 24000  # samples a second of the .wav; nothing in it is higher than that needs
OUT = sys.argv[1]
rng = np.random.default_rng(31)


def times(s, rate=R):
    return np.arange(int(round(rate * s))) / rate


def band(x, lo, hi, rate=R):
    """Only what is between two pitches. Goes round in a circle, so noise still loops."""
    f = np.fft.rfftfreq(len(x), 1 / rate)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))


def noise(s, rate=R):
    return rng.standard_normal(int(round(rate * s)))


def unit(x):
    return x / np.sqrt((x**2).mean())


def put(a, b, at):
    i = int(at * R)
    out = np.zeros(max(len(a), i + len(b)))
    out[: len(a)] += a
    out[i : i + len(b)] += b
    return out


def curve(s, points):
    return np.interp(times(s), *zip(*points))


def fired(phase):
    """Six cylinders, heard through a floor. phase: turns of the crankshaft times three."""
    return sum(a * np.sin(2 * np.pi * h * phase + h * h) for h, a in ((0.5, 0.45), (1, 1), (1.5, 0.25), (2, 0.4), (3, 0.2)))


def save(name, x, peak):
    a, b = int(0.004 * R), int(0.03 * R)
    x = np.asarray(x, float).copy()
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b) ** 2
    if peak:
        x = x / np.abs(x).max() * peak
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'{OUT}/{name}.mp3'], input=x.astype('<f4').tobytes(), check=True)


CRUISE = 84  # firings a second at 65 km/h: 1,680 turns a minute
LOUD = 0.024  # of the engine and the road on average: a car with its windows shut, well below people's voices

# --- the loop: every part of it fits a whole number of times into its 5 seconds
S = 5
t = times(S, LOW)
engine = unit(fired(CRUISE * t + 0.12 * np.sin(2 * np.pi * t / S) + 0.05 * np.sin(2 * np.pi * 3 * t / S)))
road = unit(band(noise(S, LOW), 45, 190, LOW)) + 0.22 * unit(band(noise(S, LOW), 300, 1500, LOW))
swell = 1 + 0.12 * np.sin(2 * np.pi * t / S + 1) + 0.08 * np.sin(2 * np.pi * 2 * t / S)
loop = (0.42 * engine + 0.75 * road * swell)
loop = unit(loop) * LOUD
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(LOW), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', f'{OUT}/car-engine.wav'], input=loop.astype('<f4').tobytes(), check=True)

# --- slowing down, round the corner, and on. The speeds are those of the drives in the scene, in kilometres an hour


def driven(S, speeds, revs):
    """The car at changing speeds. Louder the faster, and as loud as the loop at 65."""
    speed = curve(S, speeds) / 65
    engine = unit(fired(np.cumsum(CRUISE * curve(S, revs)) / R))
    road = unit(band(noise(S), 45, 190)) + 0.22 * unit(band(noise(S), 300, 1500))
    return 0.42 * engine * (0.45 + 0.55 * speed) + 0.75 * road * speed**0.8


S = 6.3
x = driven(S, [(0, 65), (0.5, 57), (1, 51), (1.5, 44), (2.3, 38), (3.3, 35), (3.8, 29), (4.3, 25), (4.8, 25), (5.3, 28), (S, 33)],
           [(0, 1), (0.9, 0.78), (1.05, 1.02), (2.2, 0.74), (2.35, 0.95), (3.3, 0.88), (4.3, 0.62), (4.8, 0.62), (5.3, 0.74), (S, 0.88)])
save('car-slows', x * LOUD / np.sqrt(0.42**2 + 0.75**2 * 1.05), None)

S, STOP = 6.2, 5.35
x = driven(S, [(0, 34), (0.5, 36), (2.4, 35), (2.9, 30), (3.5, 22), (4.2, 14), (4.9, 5), (STOP, 0), (S, 0)],
           [(0, 0.89), (0.5, 0.95), (2.4, 0.92), (3.1, 0.68), (3.25, 0.9), (4.2, 0.55), (STOP, 0.42), (S, 0.4)])
t = times(S)
squeal = np.sin(2 * np.pi * np.cumsum(1180 + 40 * np.sin(2 * np.pi * 9 * t) + 25 * band(noise(S), 2, 14)) / R)
x += 0.5 * squeal * curve(S, [(0, 0), (4.7, 0), (5.1, 0.55), (5.28, 0.1), (5.38, 0), (S, 0)])
nod = np.sin(2 * np.pi * 62 * times(0.3)) * np.exp(-times(0.3) / 0.06)  # the body of the car settles
save('car-pulls-up', put(x, 1.6 * nod, STOP) * LOUD / np.sqrt(0.42**2 + 0.75**2 * 1.05), None)


# --- the blinker: a relay behind the dashboard, on and off
def relay(pitch, loud, s=0.05):
    return loud * (np.sin(2 * np.pi * pitch * times(s)) * np.exp(-times(s) / 0.006) + 0.35 * band(noise(s), 1800, 6000) * np.exp(-times(s) / 0.0025))


x = np.zeros(int(R * 5.4))
for i in range(8):
    x = put(put(x, relay(1150, 1.0), 0.66 * i), relay(880, 0.8), 0.66 * i + 0.33)
save('blinker', x, 0.09)

# --- a small car shoots past on the left: higher as it comes, lower as it goes
S = 2.4
t = times(S)
where = (t - 0.95) * 11  # metres ahead of us
near = 1 / (1 + (where / 3.2) ** 2)
pitch = 118 * (1 - 0.055 * np.tanh(where / 3))
rasp = fired(np.cumsum(pitch) / R)
x = near * (unit(np.tanh(rasp * 1.6)) * 0.55 + unit(band(noise(S), 250, 2600)) * 0.8) + 0.05 * unit(rasp)
save('car-passes', x * curve(S, [(0, 0.2), (0.4, 1), (1.7, 1), (S, 0)]), 0.3)

# --- papers: somebody looks for the right page, close to a microphone
S = 1.25
x = np.zeros(int(R * S))
for at, long, loud in ((0.0, 0.26, 0.8), (0.3, 0.18, 0.55), (0.52, 0.34, 1), (0.93, 0.2, 0.6)):
    crackle = noise(long) * (rng.random(int(round(R * long))) < 0.02) * 9 + noise(long) * 0.5
    x = put(x, loud * band(crackle, 1500, 6500) * np.sin(np.pi * times(long) / long) ** 0.7, at)
save('paper-rustles', x, 0.3)


def knock(low, high, s=0.12):
    return np.sin(2 * np.pi * low * times(s)) * np.exp(-times(s) / 0.018) + 0.5 * band(noise(s), high * 0.6, high * 1.6) * np.exp(-times(s) / 0.006)


# --- four fingers on marble, little finger first, twice
x = np.zeros(int(R * 1.1))
for start in (0.0, 0.5):
    for i, loud in enumerate((0.55, 0.7, 0.85, 1.0)):
        x = put(x, loud * knock(210 + 25 * i, 1300 + 160 * i, 0.09), start + i * 0.085)
save('fingers-drum', x, 0.36)
