"""The ice Titanic, made with arithmetic (no recordings). python3 ice.py <folder>"""
import subprocess, sys
import numpy as np
R = 48000; rng = np.random.default_rng(1912); OUT = sys.argv[1]
T = lambda s: np.arange(int(R * s)) / R
def noise(s): return rng.standard_normal(int(R * s))
def band(x, lo, hi):
    n = len(x); f = np.fft.rfftfreq(n, 1 / R); return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), n)
def put(a, b, at): i = int(at * R); a = np.pad(a, (0, max(0, i + len(b) - len(a)))); a[i:i + len(b)] += b; return a
def save(name, x, peak):
    x = x.copy(); x[:150] *= np.linspace(0, 1, 150); x[-2400:] *= np.linspace(1, 0, 2400) ** 2
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'{OUT}/{name}.mp3'], input=(x / np.abs(x).max() * peak).astype('<f4').tobytes(), check=True)
def crack(size):
    s = .12; t = T(s); return band(noise(s), 900 * size, 6500) * np.exp(-t / .012) + .5 * np.sin(2 * np.pi * (380 * size) * t) * np.exp(-t / .025)

# It creaks: small slips in quick succession, slower and deeper towards the end, and two cracks.
s = 1.3; x = np.zeros(int(R * s)); at = 0
while at < 1.0:
    p = T(.05); f = 900 - 420 * at; x = put(x, (np.sin(2 * np.pi * f * p) + .5 * np.sin(2 * np.pi * f * 2.76 * p)) * np.exp(-p / .009) * (.35 + .4 * np.sin(np.pi * at)), at); at += .012 + .016 * at + rng.uniform(0, .006)
x = put(put(x, crack(1) * .8, .06), crack(.7), .82); save('ice-creaks', x, .4)

# It lands: a deep blow, a crack through the whole of it, and pieces that skip over the floor.
s = 1.6; t = T(s); f = 48 + 75 * np.exp(-t / .03)
x = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t / .13) * 1.3 + band(noise(s), 120, 1500) * np.exp(-t / .05) * .9
for i in range(5): x = put(x, crack(rng.uniform(.6, 1.2)) * (.9 - .13 * i), .004 + .035 * i)
for i in range(26):
    a = .12 + 1.2 * rng.random() ** 1.5; p = T(.09); g = rng.uniform(1900, 5200)
    x = put(x, (np.sin(2 * np.pi * g * p) + .6 * np.sin(2 * np.pi * g * 1.51 * p)) * np.exp(-p / rng.uniform(.008, .02)) * .22 * (1 - a / 1.6), a)
save('ice-lands', x, .55)

# One drop into a puddle.
s = .35; t = T(s); f = 700 + 1500 * np.minimum(1, t / .05) ** 2
save('ice-drips', np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t / .035) + .15 * band(noise(s), 2000, 7000) * np.exp(-t / .006), .22)
