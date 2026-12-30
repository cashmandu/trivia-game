"""The guard's katana, made with arithmetic (no recordings). python3 blade.py <folder>"""
import sys
import numpy as np, subprocess
R = 48000; rng = np.random.default_rng(31); OUT = sys.argv[1]
T = lambda s: np.arange(int(R * s)) / R


def glide(seconds, points, wide):
    """Hiss through a filter that moves along the points, each (second, hertz)."""
    B = 2048; n = rng.standard_normal(int(R * seconds) + B); y = np.zeros(len(n)); w = np.hanning(B); fr = np.fft.rfftfreq(B, 1 / R)
    for i in range(0, len(n) - B, B // 2):
        c = np.interp((i + B / 2) / R, *zip(*points))
        y[i:i + B] += np.fft.irfft(np.fft.rfft(n[i:i + B] * w) * np.exp(-(np.log(np.maximum(fr, 1) / c) / wide) ** 2 / 2), B)
    return y[:int(R * seconds)] / np.abs(y).max()


def ring(seconds, tones):
    t = T(seconds); return sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t / d) for i, (f, d, a) in enumerate(tones))


def save(name, x, peak):
    x = x.copy(); x[:200] *= np.linspace(0, 1, 200); x[-2400:] *= np.linspace(1, 0, 2400) ** 2
    x = (x / np.abs(x).max() * peak).astype('<f4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'{OUT}/{name}.mp3'], input=x.tobytes(), check=True)


# Drawn: steel slides out of wood, brighter and brighter, and rings when it is free.
s = 1.5; t = T(s)
scrape = glide(s, [(0, 1700), (0.42, 5600), (1.5, 6000)], 0.3) * np.interp(t, [0, 0.05, 0.36, 0.45, 0.6, 1.5], [0, 0.35, 0.8, 0.25, 0, 0])
free = np.zeros(len(t)); at = int(0.38 * R)
free[at:] = ring(s - 0.38, [(2310, 0.5, 0.5), (3950, 0.42, 0.42), (5830, 0.3, 0.3), (7420, 0.2, 0.2), (2322, 0.45, 0.35)])[:len(t) - at]
save('blade-is-drawn', scrape + 0.55 * free, 0.4)

# Swung: air, loudest where it passes the lens.
s = 0.5; t = T(s)
save('blade-swings', glide(s, [(0, 500), (0.17, 2600), (0.32, 900), (0.5, 400)], 0.42) * np.exp(-((t - 0.17) / 0.075) ** 2) + 0.06 * ring(s, [(3950, 0.2, 1), (5830, 0.15, 0.6)]) * (t > 0.17), 0.45)
