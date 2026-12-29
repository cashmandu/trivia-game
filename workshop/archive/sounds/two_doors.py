import numpy as np, subprocess, sys
R=44100; rng=np.random.default_rng(3); OUT='/home/user/trivia-game/scenarios/lot-13/audio/'
t=lambda s: np.arange(int(s*R))/R
def low(x,f):  # simple one-pole low pass, twice
    a=np.exp(-2*np.pi*f/R)
    from scipy.signal import lfilter
    for _ in range(2): x=lfilter([1-a],[1,-a],x)
    return x
def save(n,x,peak=.8,kb='64k'):
    x=x/np.abs(x).max()*peak; f=int(.01*R); x[-f:]*=np.linspace(1,0,f)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(R),'-ac','1','-i','-','-b:a',kb,'-map_metadata','-1',OUT+n],input=(x*32767).astype('<i2').tobytes(),check=True)
def add(a,b,at):
    i=int(at*R); n=min(len(b),len(a)-i); a[i:i+n]+=b[:n]
def echo(x,d=.09,g=.35,n=5):
    y=x.copy()
    for k in range(1,n+1): add(y,low(x,3500/k)*g**k,d*k*(1+.13*k))
    return y
def strike(f,s,brighter=1): 
    q=t(s); return sum(a*np.sin(2*np.pi*f*r*q+p)*np.exp(-q*d) for r,a,d,p in ((1,1,1.6,0),(2.01,.6,2.4,1),(2.76,.5*brighter,3.4,2),(4.1,.3*brighter,5,.5),(5.43,.2*brighter,8,1.5)))*np.minimum(1,q*900)
b=np.zeros(int(2.8*R)); add(b,strike(740,2.7),0); add(b,strike(740,2.1)*.9,.55); save('gallery-bell.mp3',echo(b,.07,.3),.6)
q=t(1.6); thump=np.sin(2*np.pi*(62+70*np.exp(-q*30))*q)*np.exp(-q*9); wood=low(rng.normal(size=len(q)),900)*np.exp(-q*38)*4
s=thump+wood; two=np.zeros(len(q)); add(two,s,0); add(two,s*.8,.045); rattle=low(rng.normal(size=len(q)),4000)*np.exp(-((q-.16)%.07)*70)*np.exp(-q*7)*.12*(q>.12); save('doors-slam.mp3',echo(two+rattle,.1,.42,6),.9)
q=t(.5); c=low(rng.normal(size=len(q)),2500)*np.exp(-q*90)*3+np.sin(2*np.pi*190*q)*np.exp(-q*50); l=np.zeros(len(q)); add(l,c*.6,0); add(l,c,.09); save('door-latch.mp3',echo(l,.06,.25,3),.6)
q=t(.75); hum=np.sign(np.sin(2*np.pi*100*q))*.3+np.sin(2*np.pi*200*q)*.4+low(rng.normal(size=len(q)),5000)*.5; gate=(np.sin(2*np.pi*13*q+np.sin(2*np.pi*3.1*q)*2)>-.2)*np.minimum(1,q*25)*(q<.52); tick=np.zeros(len(q)); add(tick,rng.normal(size=600)*np.exp(-np.arange(600)/60)*2.2,.52); save('lamp-out.mp3',low(hum*gate,3000)*.5+tick*.5,.5)
q=t(11); d=sum(np.sin(2*np.pi*f*q+3*np.sin(2*np.pi*w*q))*a for f,w,a in ((41,.11,1),(43.7,.07,.9),(61.5,.05,.5),(87,.13,.25)))+low(rng.normal(size=len(q)),160)*5*(.5+.5*np.sin(2*np.pi*.17*q)); beat=np.zeros(len(q)); bb=t(.3); h=np.sin(2*np.pi*48*bb)*np.exp(-bb*14)
for k in np.arange(2.5,10.8,.85): add(beat,h*2.2,k); add(beat,h*1.5,k+.24)
save('dark-room.mp3',(d*.5+beat)*np.minimum(1,q/3),.75)
q=t(1.1); f=np.array([233,247,349,370,523,554,831,880])*1.0; v=sum(np.sign(np.sin(2*np.pi*x*q*(1+.012*np.sin(2*np.pi*(6+i)*q))))*.3+np.sin(2*np.pi*x*2*q) for i,x in enumerate(f)); save('the-face.mp3',echo((low(v,3800)+low(rng.normal(size=len(q)),1500)*4)*np.minimum(1,q*60)*np.exp(-q*2.4),.05,.3,4),.9)
