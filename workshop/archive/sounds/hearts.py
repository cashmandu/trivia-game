"""The sounds of the hearts, and of Lot 13's second endings, made without recordings.

    python3 workshop/archive/sounds/hearts.py .

The folder is that of the game. Needs numpy and ffmpeg.
"""

import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

R = 44100
GAME = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SHARED, LOT_13 = 'shared/sounds', 'scenarios/lot-13/audio'


def t(seconds):
    return np.arange(int(R * seconds)) / R


def save(name, x, folder, peak=0.7):
    """What lasts sounds louder than a crack with the same peak, so it gets a lower one."""
    x = x / np.max(np.abs(x)) * peak
    x[-400:] *= np.linspace(1, 0, 400)
    with tempfile.NamedTemporaryFile(suffix='.wav') as file:
        with wave.open(file.name, 'wb') as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(R)
            out.writeframes((x * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', file.name, '-ac', '1', '-b:a', '96k', str(GAME / folder / f'{name}.mp3')], check=True)


rng = np.random.default_rng(13)

# A heart breaks: a dull knock, a crack like thin glass, and two small pieces that ring a moment later.
a=t(0.75)
x=0.9*np.sin(2*np.pi*(70*a+45*(1-np.exp(-a*30))/30*1.0))*np.exp(-a*16)
n=rng.standard_normal(a.size); hp=np.diff(n,prepend=0)
x+=0.35*hp*np.exp(-a*70)
for at,f0,g in [(0.0,2350,0.35),(0.012,3170,0.28),(0.03,4210,0.2),(0.42,2790,0.12),(0.5,3650,0.09)]:
    k=a-at; on=k>=0
    for m,gm in [(1,1),(1.47,.5),(2.09,.3)]:
        x+=on*g*gm*np.sin(2*np.pi*f0*m*np.maximum(k,0))*np.exp(-np.maximum(k,0)*28)
save('heart-breaks', x, SHARED)
# A heart comes back: two notes of a small bell, going up.
a=t(1.5); x=np.zeros_like(a)
for at,f0 in [(0,1318.5),(0.16,1975.5)]:
    k=np.maximum(a-at,0); on=(a>=at)*np.minimum(1,k*400)
    for m,g,d in [(1,1,3.2),(2.0,.35,5),(2.76,.22,7),(5.4,.08,12)]:
        x+=on*g*np.sin(2*np.pi*f0*m*k)*np.exp(-k*d)
save('heart-comes-back', x, SHARED, 0.35)

rng = np.random.default_rng(13)


def ring(x,a,at,f0,g,d,ms=((1,1),(1.47,.5),(2.09,.3),(2.9,.15))):
    k=np.maximum(a-at,0); on=(a>=at)
    for m,gm in ms: x+=on*g*gm*np.sin(2*np.pi*f0*m*k)*np.exp(-k*d*(0.6+0.4*m))

# A glass globe breaks: a crack, a burst of splinters, and small pieces that go on falling.
a=t(1.6); x=np.zeros_like(a); n=rng.standard_normal(a.size); hp=np.diff(n,prepend=0)
x+=0.9*hp*np.exp(-a*26)*np.minimum(1,a*900)
x+=0.5*np.sin(2*np.pi*180*a)*np.exp(-a*40)
for i in range(46):
    at=0.004+rng.exponential(0.2); ring(x,a,min(at,1.35),rng.uniform(2300,7800),0.22*np.exp(-at*2.2)*rng.uniform(.4,1),rng.uniform(24,60))
save('glass-breaks', x, LOT_13)
# Glass that rings under a high note: a tone that swells.
a=t(1.5); x=np.zeros_like(a); env=np.minimum(1,a/1.0)**1.6*np.minimum(1,(1.5-a)*12)
for f,g in [(2093,1),(2099,.7),(4186,.3),(6290,.12)]: x+=g*np.sin(2*np.pi*f*a)*env
save('glass-rings', x, LOT_13, 0.18)
# A car horn: two notes at once, short.
a=t(0.75); x=np.zeros_like(a); env=np.minimum(1,a*60)*np.minimum(1,(0.75-a)*25)
for f in (415,523):
    for m in range(1,9): x+=np.sin(2*np.pi*f*m*a+m)/m**0.8*env
save('car-horn', np.tanh(x*0.6), LOT_13, 0.32)
# A tire bursts: a bang, and the air that runs out.
a=t(1.7); n=rng.standard_normal(a.size); hp=np.diff(n,prepend=0)
low=np.convolve(n,np.ones(90)/90,'same')
x=6*low*np.exp(-a*30)+1.2*n*np.exp(-a*45)+0.5*hp*np.minimum(1,np.maximum(a-0.08,0)*20)*np.exp(-a*2.6)*(1+0.3*np.sin(2*np.pi*17*a))
save('tire-bursts', x, LOT_13)
# An airbag: a bang with a soft end.
a=t(0.6); n=rng.standard_normal(a.size); low=np.convolve(n,np.ones(40)/40,'same')
x=5*low*np.exp(-a*16)+n*np.exp(-a*60)
save('airbag', x, LOT_13)
# Bulls on a stone floor, coming closer: three of them, four hooves each.
a=t(2.1); x=np.zeros_like(a)
for bull in range(3):
    at=rng.uniform(0,0.12)
    while at<2.05:
        for hoof in (0,0.075,0.17,0.24):
            s=at+hoof+rng.normal(0,0.008); k=np.maximum(a-s,0); on=(a>=s)
            loud=(0.18+0.82*min(1,s/1.9)**1.7)*rng.uniform(.7,1)
            x+=on*loud*(np.sin(2*np.pi*rng.uniform(62,88)*k)*np.exp(-k*34)+0.35*np.sin(2*np.pi*rng.uniform(210,320)*k)*np.exp(-k*80))
        at+=rng.uniform(0.36,0.44)
save('hooves', np.tanh(x*0.9), LOT_13, 0.45)
# Carter gets out of a pond as fast as she can: five splashes, each a slap, a rush of water and a few drops.
a=t(1.9); x=np.zeros_like(a)
n=rng.standard_normal(a.size); low=np.convolve(n,np.ones(14)/14,'same'); high=np.convolve(n,np.ones(4)/4,'same')-low
for i,(at,g) in enumerate([(0.02,1.0),(0.36,.8),(0.69,.95),(1.03,.7),(1.36,.5)]):
    k=np.maximum(a-at,0); on=a>=at
    x+=on*g*(1.6*low*np.minimum(1,k*120)*np.exp(-k*11)+0.8*high*np.minimum(1,k*18)*np.exp(-k*7))
    for j in range(3):
        d=np.maximum(k-0.13-0.06*j-0.02*i,0); f=900+260*j+90*i
        x+=on*g*0.09*np.sin(2*np.pi*(f*d+2200*d*d))*np.exp(-d*45)*(d>0)
save('splashing-steps', x, LOT_13, 0.45)
