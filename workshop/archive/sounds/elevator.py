"""The sounds of the lobby and the elevator, made with arithmetic (no recordings). Needs numpy and ffmpeg.
python3 elevator.py <folder> [--ride 52.5] [--hum 44.2] [--doors 1.6] [--alarm 5] [--only elevator-music,elevator-hum]
--ride is the length of the scene in the elevator, --hum how long it moves, --doors how long its doors slide,
--alarm how long the bell behind the reception rings: from when he presses the button until Carter lies on the floor. All in seconds.
A hum and doors last 0.4 seconds longer than that. elevator-ride-length.mjs measures the first two."""
import argparse, os, subprocess
import numpy as np
A = argparse.ArgumentParser(); A.add_argument('out'); A.add_argument('--only', default='')
for name, usual in (('ride', 52.5), ('hum', 44.2), ('doors', 1.6), ('alarm', 5)): A.add_argument(f'--{name}', type=float, default=usual)
A = A.parse_args(); ONLY = [n for n in A.only.split(',') if n]; os.makedirs(A.out, exist_ok=True)
R = 44100; rng = np.random.default_rng(13)

# ---- tools
T = lambda s: np.arange(int(R * s)) / R
noise = lambda s: rng.standard_normal(int(R * s))
def band(x, lo, hi, steep=4):
    f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** steep) / (1 + (f / hi) ** steep), len(x))
def put(a, b, at): # b into a, at a second
    i = int(round(at * R)); o = np.zeros(max(len(a), i + len(b))); o[:len(a)] += a; o[i:i + len(b)] += b; return o
def curve(s, points): return np.interp(T(s), *zip(*points))
def ring(fs, ds, amps, s, attack=.0015): t = T(s); return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d, a in zip(fs, ds, amps)) * np.minimum(1, t / attack)
def thump(f0, f1, s, d): t = T(s); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / .03)) / R) * np.exp(-t / d) * np.minimum(1, t / .002)
def tick(lo, hi, s, d): t = T(s); return band(noise(s), lo, hi) * np.exp(-t / d) * np.minimum(1, t / .0008)
def room(x, s=.35, wet=.12, lo=250, hi=4500):
    ir = band(noise(s), lo, hi) * np.exp(-T(s) / (s / 5)); ir /= np.sqrt((ir ** 2).sum()); n = len(x) + len(ir)
    return np.pad(x, (0, len(ir))) + wet * np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
def loudest(x): # the loudest 0.4 seconds, in LUFS (ITU-R BS.1770: its two filters, then the mean square)
    x = np.pad(x, (R // 2, R // 2)); z = np.exp(-2j * np.pi * np.fft.rfftfreq(len(x), 1 / R) / R); h = 1
    for f, q, g in ((1681.974, .7071752, 3.999844), (38.13547, .5003270, None)):
        k = np.tan(np.pi * f / R); v = 10 ** ((g or 0) / 20); b = v ** .4996667741545416
        top = (1, -2, 1) if g is None else tuple(c / (1 + k / q + k * k) for c in (v + b * k / q + k * k, 2 * (k * k - v), v - b * k / q + k * k))
        h = h * (top[0] + top[1] * z + top[2] * z * z) / (1 + 2 * (k * k - 1) / (1 + k / q + k * k) * z + (1 - k / q + k * k) / (1 + k / q + k * k) * z * z)
    p = np.concatenate([[0], np.cumsum(np.fft.irfft(np.fft.rfft(x) * h, len(x)) ** 2)]); w = int(.4 * R)
    return -.691 + 10 * np.log10((p[w:] - p[:-w]).max() / w)
def save(name, x, lufs, start=.003, end=.03, rate=R, bits='96k', length=None):
    if ONLY and name not in ONLY: return
    x = np.asarray(x, float)
    if length: n = int(round(length * R)); x = np.pad(x, (0, max(0, n - len(x))))[:n]
    x = x - x.mean() * (start < .5); a, b = int(start * R), int(end * R); x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2; x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    x *= 10 ** ((lufs - loudest(x)) / 20); peak = 20 * np.log10(np.abs(x).max()); assert peak < -3, f'{name} would be cut off: {peak:.1f} dB'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-ar', str(rate), '-b:a', bits, f'{A.out}/{name}.mp3'], input=x.astype('<f4').tobytes(), check=True)
    print(f'{name:22} {len(x) / R:6.2f} s   loudest {lufs:.0f} LUFS   peak {peak:.1f} dB')

# ---- the reception
def key(hard=1, low=1): # one key goes down onto its rubber, and comes up again a little later
    down = put(tick(1100, 5200, .05, .0045) * .9, ring([330 * low, 610 * low, 1240 * low], [.012, .009, .005], [.5, .32, .2], .06), .0008)
    return put(down, tick(1900, 6000, .03, .0025) * .28, rng.uniform(.055, .08)) * hard
x = np.zeros(int(1.3 * R)) # a name: two quick runs with a look at the list in between, a space, and Enter
for at, hard, low in ((.03, .7, 1.05), (.135, .55, .96), (.215, .8, 1.1), (.325, .6, 1), (.40, .75, .93), (.585, .6, 1.08), (.67, .8, 1), (.775, .5, .97), (.845, .7, 1.04), (1.06, 1, .72)): x = put(x, key(hard, low), at)
save('typing', room(x, .2, .10), -33, length=1.3)
t = T(.6); turn = curve(.6, [(0, 0), (.03, 1), (.17, 1), (.2, .25), (.23, 1), (.44, .9), (.47, 0), (.6, 0)]); f = curve(.6, [(0, 190), (.05, 265), (.18, 275), (.2, 230), (.24, 300), (.4, 315), (.47, 270), (.6, 250)])
p = 2 * np.pi * np.cumsum(f) / R; x = (np.sin(p) + .6 * np.sin(2 * p + 1) + .4 * np.sin(3 * p) + .25 * np.sin(5 * p + 2)) * turn * .3 + band(noise(.6), 900, 3800) * turn * (.6 + .4 * np.sin(p)) * .22
x = put(x, tick(1300, 5200, .08, .005) * 1.1, .492); x = put(x, ring([520, 1180, 2060], [.022, .014, .008], [.6, .35, .2], .1), .493); save('key-card-machine', x, -31, length=.68)

# an alarm bell: a hammer that hits a steel gong sixteen times a second, stops, and lets it ring out
def alarm(s):
    gong = lambda hard: ring([1180, 1187, 2090, 3260, 4710], [.16, .13, .09, .05, .025], [1, .55, .7, .45, .22], .5, .001) * hard + np.pad(tick(2500, 7000, .03, .003) * .5, (0, int(.5 * R) - int(.03 * R)))
    x = np.zeros(int((s + .5) * R))
    for i in range(int((s - .4) * 16)): x = put(x, gong(rng.uniform(.8, 1)), i / 16 + rng.uniform(0, .004))
    return room(x[:int((s + .5) * R)], .5, .16, 300, 5000)
save('alarm', alarm(A.alarm), -27, end=.15, length=A.alarm)

# ---- the elevator: every note is one of the music's key, F major
C6, F6, A5 = 1046.5, 1396.91, 880.
def tone(f, s): t = T(s); return (np.sin(2 * np.pi * f * t) + .12 * np.sin(2 * np.pi * 2 * f * t) + .06 * np.sin(2 * np.pi * 3 * f * t)) * np.minimum(1, t / .006) * np.minimum(1, (s - t) / .02)
save('card-reader', put(tone(C6, .085), tone(F6, .15), .095), -31, length=.26)
S = 1.5; t = T(S); x = ring([A5, A5 * 1.0025, 2 * A5, 2.76 * A5, 5.4 * A5], [.48, .4, .22, .08, .02], [1, .1, .16, .1, .035], S, .004) # a metal bar and a soft hammer
save('elevator-bell', x, -28, end=.5, length=S)
def click(f, body, s=.09): return put(tick(f * .5, f * 1.8, s, .0035), ring([body, body * 2.3, body * 3.7], [.014, .009, .005], [.6, .35, .2], s), .0006)
save('elevator-button', room(put(click(2300, 540), click(2900, 700) * .45, .085), .12, .1), -33, length=.24)
def doors(bump, latch): # as fast as the `slide` of the panels: a third of the time to get going, and a third to stop
    D = A.doors; s = D + .45; t = T(s); u = np.clip(3 * np.minimum(t, D - t) / D, 0, 1); v = u * u * (3 - 2 * u); f = 74 + 46 * v; p = 2 * np.pi * np.cumsum(f) / R
    x = band(noise(s), 160, 900, 3) * v ** 1.2 * .5 + band(noise(s), 1200, 3600) * v ** 2 * .07 # rollers, and air
    x += (np.sin(2 * p) + .5 * np.sin(3 * p + 1) + .25 * np.sin(5 * p)) * v * .05 # a small motor
    if latch: x = put(x, click(1500, 330) * .16, .015)
    x = put(x, (thump(112, 68, .3, .055) + tick(150, 800, .3, .025) * .5) * np.minimum(1, T(.3) / .009) * bump, D - .02); return room(x, .3, .1, 150, 2500)
save('elevator-doors-open', doors(.26, True), -31, start=.02, end=.12, length=A.doors + .4)
save('elevator-doors-close', doors(.38, False), -31, start=.02, end=.12, length=A.doors + .4)

# ---- the ride: it sets off, hums, slows down and stands
L = A.hum; t = T(L + .4); go, stop = np.clip(t / .8, 0, 1), np.clip((L - t) / .8, 0, 1); ease = lambda u: u * u * (3 - 2 * u); v = ease(go) * ease(stop)
p = 2 * np.pi * np.cumsum(26 + 24 * v) / R; slow = 1 + .1 * np.sin(2 * np.pi * .23 * t) + .06 * np.sin(2 * np.pi * .61 * t + 1)
x = (np.sin(2 * p) + .55 * np.sin(3 * p + .5) + .5 * np.sin(4 * p + 1) + .2 * np.sin(6 * p + 2) + .1 * np.sin(8 * p)) * .16 * slow + band(noise(L + .4), 70, 420, 3)[:len(t)] * .8 + band(noise(L + .4), 500, 1600, 3)[:len(t)] * .1
x *= v; x = put(x, thump(82, 48, .3, .06) * .45, .02)[:len(t)]; x = put(x, thump(88, 50, .35, .06) * .5, L - .03)[:len(t)] # it takes the strain, and sets down
save('elevator-hum', x, -45, end=.05, rate=22050, bits='40k', length=L + .4)

# ---- the music: an easy bossa nova for a small speaker in a ceiling
NAMES = {n: i for i, n in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}
def hertz(note): return 440 * 2 ** ((NAMES[note[:-1]] + 12 * int(note[-1]) - 57) / 12)
CHORDS = {'Fmaj9': 'F2 C2 A3 C4 E4 G4', 'Dm9': 'D2 A2 F3 A3 C4 E4', 'Gm9': 'G2 D2 Bb3 D4 F4 A4', 'C9': 'C2 G2 Bb3 D4 E4 A4', 'Am7': 'A2 E2 G3 C4 E4 G4', 'Bbmaj9': 'Bb2 F2 A3 C4 D4 F4', 'Ebmaj9': 'Eb2 Bb2 G3 Bb3 D4 F4'}
# One bar each: its chord, then the tune as <eighth it starts on>:<note>:<how many eighths>
FIRST = ['Fmaj9 1:C5:1 2:E5:1 3:G5:3 6:E5:2', 'Dm9 0:F5:3 3:E5:1 4:C5:4', 'Gm9 1:D5:1 2:F5:1 3:A5:3 6:F5:2', 'C9 0:G5:3 3:E5:5', 'Am7 0:G5:2 2:E5:1 3:C5:3 6:D5:1 7:E5:1', 'Dm9 0:F5:3 3:A5:5', 'Gm9 0:Bb5:3 3:A5:1 4:F5:2 6:D5:2', 'C9 0:E5:5']
MIDDLE = ['Bbmaj9 0:D5:3 3:F5:3 6:A5:2', 'Bbmaj9 0:A5:6', 'Am7 0:C5:3 3:E5:3 6:G5:2', 'Dm9 0:F5:3 3:E5:4', 'Ebmaj9 0:G5:3 3:F5:3 6:D5:2', 'Ebmaj9 0:Bb4:6', 'Gm9 1:D5:1 2:F5:1 3:A5:3 6:Bb5:2', 'C9 0:A5:3 3:G5:4']
AGAIN = [b.split()[0] for b in FIRST[:4]] + FIRST[4:]; CLOSE = ['Gm9 0:Bb5:3 3:A5:1 4:F5:2 6:D5:2', 'C9 0:E5:3 3:G5:4'] # the third time the tune waits a little
def piano(f, s, loud): # an electric one: a soft tone that starts brighter, and the ting of its metal tine
    s += .12; t = T(s); d = 1.5 * (330 / f) ** .5; y = np.sin(2 * np.pi * f * t + (1.1 * loud * np.exp(-t / .35) + .15) * np.sin(2 * np.pi * f * t)) * np.exp(-t / d) + .05 * loud * np.sin(2 * np.pi * 7 * f * t) * np.exp(-t / .05)
    return y * loud * np.minimum(1, t / .003) * np.minimum(1, (s - t) / .12) * (1 + .1 * np.sin(2 * np.pi * 4.6 * t))
def bass(f, s, loud): t = T(s + .06); return sum(a * np.sin(2 * np.pi * k * f * t) * np.exp(-t / d) for k, a, d in ((1, 1, .9), (2, .7, .6), (3, .35, .35), (4, .16, .22), (5, .07, .12))) * loud * np.minimum(1, t / .006) * np.minimum(1, (s + .06 - t) / .06)
def brush(s, loud): t = T(s); return band(noise(s), 1800, 6500) * np.minimum(1, t / (.25 * s)) * np.minimum(1, (s - t) / (.6 * s)) * loud
def music(L):
    LAST = 2.3; bars = max(4, round((L - LAST) / 2)); bar = (L - LAST) / bars; e = bar / 8 # the tempo gives way a little, so that the last chord comes just before the end
    song = [(FIRST + MIDDLE + AGAIN)[i % 24] for i in range(bars)]; song[-2:] = CLOSE; x = np.zeros(int(R * (L + 2))); wave = lambda: rng.uniform(.9, 1.1)
    def add(y, at): i = int(round(at * R)); x[i:i + len(y)] += y[:len(x) - i]
    for i, text in enumerate(song + ['Fmaj9 0:A5:9']):
        chord, *tune = text.split(); low, fifth, *hand = [hertz(n) for n in CHORDS[chord].split()]; at = i * bar; end = i == bars
        for start, long in ([(0, 9)] if end else [(0, 2.6), (3, 2.2), (6, 1.8)] if i % 2 == 0 else [(2, 2.4), (5, 2.6)]): # the bossa nova's own rhythm, over two bars
            for k, f in enumerate(hand): add(piano(f, long * e, .2 * wave()), at + start * e + (.012 * k if end else 0))
        for start, long, f in ([(0, 9, low)] if end else [(0, 2.8, low), (3, .9, low), (4, 2.8, fifth), (7, .9, fifth)]): add(bass(f, long * e, .42 if start % 4 == 0 else .3), at + start * e)
        for note in tune: start, name, long = note.split(':'); add(piano(hertz(name), float(long) * e * .95, .34 * wave()), at + int(start) * e)
        if not end:
            for k in range(8): add(brush(e * (.9 if k % 2 == 0 else .5), (.2, .09, .32, .09)[k % 4] * wave()), at + k * e)
            for k in ((0, 3, 6) if i % 2 == 0 else (2, 5)): add(ring([1750, 2600], [.012, .007], [.14, .08], .06), at + k * e) # a stick on the rim
    x = band(x[:int(round(L * R))], 230, 3800); x = np.tanh(x / np.abs(x).max() * 1.4); return room(x, .25, .1, 300, 3500), bar
if not ONLY or 'elevator-music' in ONLY:
    x, bar = music(A.ride); save('elevator-music', x, -34, start=1.2, end=1.3, rate=22050, bits='48k', length=A.ride); print(f'one bar lasts {bar:.4f} s ({240 / bar:.1f} beats a minute)')
