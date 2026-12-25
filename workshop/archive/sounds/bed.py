# The sound of Lot 13's tanning bed on its wheels, made from how fast it goes and what it rolls over: a hollow stage, a ramp with rubber strips, a wooden floor.
# python3 workshop/archive/sounds/bed.py <game folder> <folder for the sounds>/   needs numpy and ffmpeg
import json,os,subprocess,sys
import numpy as np
R=44100; GAME,OUT=os.path.abspath(sys.argv[1]),sys.argv[2]; SPEED=os.path.join(os.path.dirname(os.path.abspath(__file__)),'bed.mjs')
rng=np.random.default_rng(13)
def band(x,lo,hi):
    f=np.fft.rfftfreq(len(x),1/R); g=1/(1+(lo/np.maximum(f,1))**6)/(1+(f/hi)**6); return np.fft.irfft(np.fft.rfft(x)*g,len(x))
def thud(at,n,strength,pitch=70,noise=.5):
    t=np.arange(int(.22*R))/R; y=np.sin(2*np.pi*pitch*t*(1-.8*t))*np.exp(-t*22)+noise*band(rng.normal(size=len(t)),150,1600)*np.exp(-t*60)
    i=int(at*R); m=min(len(y),n-i)
    if m>0: out[i:i+m]+=strength*y[:m]
def make(scene,name,far=False):
    global out
    rows=np.array(json.loads(subprocess.run(['node',SPEED,GAME,scene],capture_output=True,text=True,check=True).stdout))
    long=len(rows)/50+.5; n=int(long*R); t=np.arange(n)/R; at=np.arange(len(rows))/50
    v=np.interp(t,at,rows[:,0],right=rows[-1,0]); high=np.interp(t,at,rows[:,1]); out=np.zeros(n)
    hollow=np.clip(high,0,1) if scene=='sold' else np.zeros(n)
    # rolling: the harder the faster; the stage under it is hollow, so deeper and louder there
    wob=1+.35*np.sin(np.cumsum(v)/R*2*np.pi/.314)
    out+=band(rng.normal(size=n),45,190)*(.6+1.5*hollow)*(v/3)**1.1*wob*3
    out+=band(rng.normal(size=n),300,1500)*.35*(v/3)**1.3
    # a rattle of the lid
    beat=np.maximum(0,np.sin(np.cumsum(4+v*2.2)/R*2*np.pi))**12
    out+=band(rng.normal(size=n),1400,4200)*beat*.3*(v/3)
    if scene=='sold':
        way=np.concatenate([[0],np.cumsum(np.hypot(np.diff(rows[:,2]),np.diff(rows[:,3])))])
        z=rows[:,3]
        for k in range(9): # each strip, first the front wheels and then the back ones
            s=12.1-3.2+.35+k*.38
            for off in(-.76,.76):
                hit=np.where((z[:-1]+off>s)&(z[1:]+off<=s))[0]
                if len(hit): thud(hit[0]/50,n,.5,95,.8)
        for off in(-.76,.76): # onto the ramp, and off its foot
            for s,k in((14.9,.9),(8.9,1.1)):
                hit=np.where((z[:-1]+off>s)&(z[1:]+off<=s))[0]
                if len(hit): thud(hit[0]/50,n,k)
    # one wheel squeaks, a little higher and quicker the faster it goes
    turn=np.cumsum(1.1+v*.95)/R; phase=turn%1; wave=np.exp(-((phase-.32)/.16)**2)
    pitch=1500+260*v+420*np.sin(phase*np.pi); tone=np.cumsum(pitch)/R*2*np.pi
    squeak=(np.sin(tone)+.45*np.sin(2*tone+.4)+.2*np.sin(3*tone))*wave*np.clip(v/1.2,0,1)*(.8+.2*np.sin(turn*2.1))
    out+=squeak*.30
    if far: # further and further down a hallway
        away=np.linspace(1,.32,n); out=band(out,60,3800)*away
        for d,g in((.031,.35),(.057,.25),(.093,.16)): k=int(d*R); out[k:]+=out[:-k].copy()*g
    fade=np.minimum(1,(long-t)/.5); out*=fade*np.minimum(1,t/.03)
    out=np.tanh(out/np.percentile(np.abs(out),99.7)*1.1)*(.5 if far else .72)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','96k',OUT+name],input=out.astype('<f4').tobytes(),check=True)
    print(name,round(long,2),'s')
make('sold','bed-rolls-away.mp3'); make('gone with the bed','bed-in-the-hallway.mp3',True)
