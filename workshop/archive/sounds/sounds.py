"""The sounds of part 4, made with arithmetic (no recordings). python3 sounds.py <folder>"""
import numpy as np, subprocess, sys, os
R=48000; rng=np.random.default_rng(13); OUT=sys.argv[1]
T=lambda s: np.arange(int(R*s))/R
def noise(s): return rng.standard_normal(int(R*s))
def band(x,lo,hi):
    n=len(x); F=np.fft.rfft(x); f=np.fft.rfftfreq(n,1/R)
    g=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); return np.fft.irfft(F*g,n)
def put(a,b,at):
    i=int(at*R); n=max(len(a),i+len(b)); o=np.zeros(n); o[:len(a)]+=a; o[i:i+len(b)]+=b; return o
def fade(x,i=.004,o=.03):
    x=x.copy(); a,b=int(i*R),int(o*R); x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b)**2; return x
def ring(fs,ds,s,amps=None): 
    t=T(s); return sum((amps[i] if amps else 1/(i+1))*np.sin(2*np.pi*f*t+i)*np.exp(-t/d) for i,(f,d) in enumerate(zip(fs,ds)))
def thump(f0,f1,s,d): 
    t=T(s); f=f1+(f0-f1)*np.exp(-t/.03); return np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t/d)
def room(x,s=.5,wet=.2,hi=5000):
    ir=band(noise(s),200,hi)*np.exp(-T(s)/(s/5)); ir/=np.sqrt((ir**2).sum()); n=len(x)+len(ir)
    y=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(ir,n),n); return np.pad(x,(0,len(ir)))+wet*y
def save(name,x,peak=.5):
    x=fade(np.asarray(x,float)); x=x/np.abs(x).max()*peak
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','96k',f'{OUT}/{name}.mp3'],input=x.astype('<f4').tobytes(),check=True)
    if os.environ.get('KEEP'): np.save(f"{os.environ['KEEP']}/{name}.npy",x)
def click(f=2600,s=.09,d=.008,body=700): return put(band(noise(s),f*.6,f*1.9)*np.exp(-T(s)/d)*1.2, ring([body,body*2.31,body*3.9],[.03,.02,.012],s,[.5,.35,.2]),.001)
# keys into a puddle
s=band(noise(.6),500,5200)*np.exp(-T(.6)/.09)*np.minimum(1,T(.6)/.006)
for k in range(12):
    f=rng.uniform(600,1700); d=T(.07); s=put(s,.25*np.sin(2*np.pi*(f+f*5*d)*d)*np.exp(-d/.018),.06+rng.uniform(0,.38))
for k in range(5): s=put(s,.35*ring([3400+300*k,5200+170*k,7100],[.05,.04,.02],.16),.0+.028*k)
save('splash',s,.42)
# two spring latches of the case; the car's lock uses the same
s=put(click(2300,.12,.007,620),click(2900,.12,.006,760)*.9,.11); save('latch',room(s,.25,.12),.42)
# engines: cylinders firing, a rumble with a rough edge
def engine(rpm,load,cyl=6):
    ph=np.cumsum(rpm/60*cyl/2)/R; n=len(rpm); x=np.zeros(n)
    for h,a in((.5,.5),(1,1),(1.5,.3),(2,.55),(3,.35),(4,.22),(5,.14),(6,.1)): x+=a*np.sin(2*np.pi*h*ph+h*h)
    puff=np.maximum(0,np.sin(2*np.pi*ph))**3; g=band(noise(n/R+.001)[:n],80,1400)*puff
    return np.tanh((x*.55+g*1.3)*(.6+load))*(.35+.65*load)
def curve(s,pts): return np.interp(T(s),*zip(*pts))
st=T(.55); starter=(np.sign(np.sin(2*np.pi*9.5*st))*.3+.7)*(np.sin(2*np.pi*210*st)+.5*np.sin(2*np.pi*421*st)+.6*band(noise(.55),300,2500))*.35
rpm=curve(1.9,[(0,300),(.12,1500),(.35,1250),(.7,850),(1.9,800)]); ld=curve(1.9,[(0,.2),(.1,.9),(.4,.6),(.8,.3),(1.9,.25)])
save('engine-start',band(put(starter,engine(rpm,ld),.5),50,4200),.45)
# the chase in the alley: closer and closer (3.75 s), tyres on stone
S=3.75; rpm=curve(S,[(0,1100),(.9,3300),(1.05,2300),(2.3,4300),(2.45,3100),(3.75,4900)]); near=curve(S,[(0,.12),(1.2,.25),(2.4,.5),(3.4,.95),(3.75,1)])
e=engine(rpm,np.full(int(R*S),.95)); far=band(e,60,900); x=far*(1-near)+band(e,60,5000)*near
t=T(S); sq=np.sin(2*np.pi*np.cumsum(980+60*np.sin(2*np.pi*7*t)+rng.standard_normal(len(t)).cumsum()*.02)/R)*curve(S,[(0,0),(.55,0),(.7,.3),(1.3,.12),(1.5,0),(3.2,0),(3.4,.35),(3.75,.5)])
save('car-chase',x*near*1.1+band(sq,700,3500)*.5+band(noise(S),100,900)*near*.25,.55)
# the jam: a deep hit, metal scraping stone, then bits falling
s=thump(120,38,1.9,.16)*1.4+band(noise(1.9),60,2600)*np.exp(-T(1.9)/.09)*1.1
t=T(1.0); scr=band(noise(1.0),900,4200)*np.exp(-t/.3)*(1+.6*np.sin(2*np.pi*43*t))
for f in(1130,1710,2390): scr+=.3*np.sin(2*np.pi*(f-260*t)*t+4*np.sin(2*np.pi*31*t))*np.exp(-t/.25)
s=put(s,scr*.75,.02)
for k in range(9): s=put(s,.3*ring([1500+rng.uniform(0,2400),3900+rng.uniform(0,900)],[.05,.03],.2),.45+rng.uniform(0,.95))
save('car-jam',room(s,.9,.3),.7)
s=thump(190,85,.3,.045)+band(noise(.3),200,2400)*np.exp(-T(.3)/.02); save('door-bump',room(put(s,.12*ring([870,1410],[.08,.06],.25),.01),.5,.22),.5)
# no brakes: the engine lifts off, the pedal goes down on nothing four times, and the road gets louder (3.6 s)
S=3.6; e=engine(curve(S,[(0,3300),(1,2700),(3.6,2300)]),np.full(int(R*S),.5)); x=band(e,60,900)*.5+band(noise(S),90,700)*.35+band(noise(S),900,3000)*curve(S,[(0,.05),(3.6,.16)])
for k in(.35,.75,1.05,1.3): x=put(x,1.6*(thump(170,80,.16,.02)),k)
save('no-brakes',x,.42)
# through the gate, and .47 s later into something that does not give: a hollow steel box
s=thump(150,55,2.6,.09)*.7+band(noise(2.6),300,5200)*np.exp(-T(2.6)/.05)*.8
for f,d in((412,.5),(690,.42),(1130,.3),(1870,.22),(2650,.16)): s+=.22*np.sin(2*np.pi*f*T(2.6)+f)*np.exp(-T(2.6)/d)*(1+.4*np.sin(2*np.pi*17*T(2.6)))
for k in range(14): s=put(s,.3*ring([2300+rng.uniform(0,2600),4900+rng.uniform(0,1500)],[.05,.03],.2),.03+rng.uniform(0,.5))
b=thump(95,31,2.0,.2)*2+band(noise(2.0),50,2200)*np.exp(-T(2.0)/.11)*1.5
for f,d in((71,.75),(118,.6),(187,.45),(264,.32)): b+=.4*np.sin(2*np.pi*f*T(2.0)+f)*np.exp(-T(2.0)/d)
s=put(s,b,.47)
for k in range(12): s=put(s,.22*ring([1400+rng.uniform(0,2600),3900+rng.uniform(0,900)],[.05,.03],.2),.75+rng.uniform(0,1.1))
save('port-crash',room(s,.9,.25),.72)
# the airbag, late: a bang, cloth, and air going out of it
s=thump(130,60,1.5,.05)*1.2+band(noise(1.5),200,5200)*np.exp(-T(1.5)/.03)*1.3+band(noise(1.5),2200,6500)*curve(1.5,[(0,0),(.06,.16),(.5,.1),(1.5,0)])
save('airbag',room(s,.25,.12),.6)
# the car comes back at her: a gear going in, then a rising whine and tyres (1.15 s)
S=1.25; t=T(S); e=engine(curve(S,[(0,900),(.2,1300),(1.15,4300),(1.25,3000)]),np.full(int(R*S),.9)); wh=np.sin(2*np.pi*np.cumsum(curve(S,[(0,240),(.2,300),(1.15,1450),(1.25,900)]))/R)*curve(S,[(0,0),(.2,.1),(1.1,.32),(1.25,0)])
x=(band(e,60,3500)*.8+wh)*curve(S,[(0,.1),(.2,.3),(1.1,1),(1.15,.9),(1.25,0)]); save('reversing',put(x,click(1300,.12,.008,380)*.5,.0),.5)
# it hits her, and the lens cracks
s=thump(110,42,1.0,.1)*1.5+band(noise(1.0),80,1800)*np.exp(-T(1.0)/.05)*.9
for k in range(16): s=put(s,.25*ring([3600+rng.uniform(0,3200),6100+rng.uniform(0,1500)],[.03,.02],.12),.02+rng.exponential(.11))
save('run-over',room(s,.5,.2),.62)
# a car window goes down: a small motor under load, rubber on glass, and a soft stop (1.5 s)
t=T(1.75); w=np.minimum(1,t/.06)*(t<1.5)*np.exp(-np.maximum(0,t-1.46)/.012); f=curve(1.75,[(0,95),(.1,148),(1.4,139),(1.5,120),(1.75,100)]); ph=2*np.pi*np.cumsum(f)/R
x=(np.sin(ph)+.5*np.sin(2*ph+1)+.35*np.sin(5*ph)+.2*np.sin(9*ph))*w*.5+band(noise(1.75),700,2600)*w*.12
save('window-down',room(put(x,thump(140,80,.2,.03)*.9,1.49),.25,.1),.3)
# leather and brass on stone
s=thump(150,80,.35,.04)+band(noise(.35),300,2600)*np.exp(-T(.35)/.016)*.8; save('case-down',room(put(s,.3*click(1900,.1,.006,540),.045),.45,.15),.42)
# the lid goes up: a small creak, soft velvet
t=T(1.1); trem=np.maximum(0,np.sin(2*np.pi*np.cumsum(26+16*np.sin(2*np.pi*.8*t))/R))**8; cr=band(trem*(np.sin(2*np.pi*640*t)+.6*np.sin(2*np.pi*1130*t)+.4*noise(1.1)),350,2600)*np.sin(np.pi*np.minimum(1,t/1.05))
save('case-open',put(cr*.8+band(noise(1.1),300,1500)*.05*np.sin(np.pi*t/1.1),thump(170,95,.2,.03)*.6,.9),.28)
save('compact-open',room(click(3800,.1,.005,1500),.2,.1),.34)
# the click: small, exact, and with a note that stays
c=put(click(3300,.12,.006,1250),click(4300,.12,.005,1700)*1.1,.075)
bell=ring([1318.5,1975.5,2637,3951],[.5,.35,.25,.15],1.5,[.22,.16,.1,.05]); save('compact-click',room(put(c,bell,.08),.8,.18),.42)
# the mirror wakes: a glassy chord that swells
S=2.4; t=T(S); env=np.minimum(1,t/1.3)**1.6*np.minimum(1,(S-t)/.7)
x=sum(a*np.sin(2*np.pi*f*t+1.5*np.sin(2*np.pi*(.7+.13*i)*t)) for i,(f,a) in enumerate([(329.6,.8),(330.9,.6),(493.9,.6),(659.3,.45),(987.8,.3),(990.4,.22),(1318.5,.18),(1975.5,.09)]))
save('mirror-hum',room(x*env,1,.3),.3)
# the time warp: 3.4 s of being pulled in, then the flight (10.4 s), cut off short at the end
S=13.75; t=T(S); lift=curve(S,[(0,.02),(1.2,.25),(2.9,.95),(3.5,1),(6.2,.7),(10.4,.6),(13.4,1),(13.75,1)])
def sweep(pts,lo=.18):
    n=noise(S); y=np.zeros(len(n)); f=np.interp(t,*zip(*pts)); b1=b2=0.
    # a filter that glides, in blocks
    B=2048; w=np.hanning(B)
    for i in range(0,len(n)-B,B//2):
        F=np.fft.rfft(n[i:i+B]*w); fr=np.fft.rfftfreq(B,1/R); c=f[i+B//2]; g=np.exp(-(np.log(np.maximum(fr,1)/c)/lo/2)**2); y[i:i+B]+=np.fft.irfft(F*g,B)
    return y
wind=sweep([(0,180),(2.4,700),(3.4,2600),(4.2,900),(6,1300),(8,800),(10.4,1000),(13.75,3000)],.3); wind/=np.abs(wind).max()
spin=.55+.45*np.sin(2*np.pi*np.cumsum(curve(S,[(0,.8),(3.2,5),(4,2.4),(6.5,2),(10.4,2),(13.75,4.5)]))/R)
shep=np.zeros(len(t)); base=np.cumsum(curve(S,[(0,.05),(3.3,.5),(4,.22),(10.4,.22),(13.75,.4)]))/R
for k in range(7):
    p=(base+k/7)%1*7; f=55*2**p; shep+=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-((p-3.2)/1.35)**2)
chord=sum(a*np.sin(2*np.pi*f*t+2*np.sin(2*np.pi*.4*t+i)) for i,(f,a) in enumerate([(110,.6),(164.8,.5),(220,.4),(329.6,.35),(415.3,.3),(493.9,.25),(659.3,.18)]))*curve(S,[(0,0),(3,0),(3.8,.6),(6,.7),(10.4,.8),(13,1.1),(13.75,1)])
sub=np.sin(2*np.pi*np.cumsum(curve(S,[(0,34),(3.3,70),(3.6,42),(13.75,46)]))/R)*.5
x=(wind*spin*1.5+shep*.4+sub)*lift+chord*.33
x=put(x,thump(90,30,1.4,.35)*1.5,3.3)[:len(t)]; save('time-warp',np.tanh(x*.8),.42)
# the hubcap: it rolls over the joints between the cobbles, then rings round on its rim, faster and lower, and lies still
S=3.1; ROLL=.55*S; x=np.zeros(int(R*(S+.5))); plate=lambda s,b=1: ring([417*b,1093*b,1787*b,2710*b,3925*b],[.16,.11,.08,.05,.03],s,[.5,.6,.45,.3,.2])
at=0.; 
while at<ROLL: # one tick for every joint
    v=1-.8*at/ROLL; h=(.35+.65*rng.random())*(.35+.65*v); k=plate(.3,1+rng.uniform(-.02,.02))*h*.5+np.pad(band(noise(.03),900,5000),(0,int(R*.3)-int(R*.03)))*h*.35
    i=int(at*R); x[i:i+len(k)]+=k; at+=.075/max(v,.25)*(.8+.4*rng.random())
u=np.linspace(0,1,4000); flat=np.radians(np.maximum(1,52*(1-u)**.6)); w=np.minimum(1080,np.degrees(2*np.sqrt(9.8/.25/np.sin(flat))*.7)); turned=np.concatenate([[0],np.cumsum(w)*(S-ROLL)/4000])/360
for n in np.arange(.25,turned[-1],.5): # its rim meets the stones twice in every turn round
    q=np.searchsorted(turned,n)/4000; low=(1-q)**.6; k=plate(.22,1.05+.35*q)*(.25+.55*low)+np.pad(band(noise(.02),1200,6000),(0,int(R*.22)-int(R*.02)))*.22
    i=int((ROLL+q*(S-ROLL))*R); x[i:i+len(k)]+=k
k=plate(.3,.92)*.55; i=int(S*R)-400; x[i:i+len(k)]+=k; save('hubcap',room(x,.6,.22),.42)
# the lipstick is turned up: a small ratchet
x=np.zeros(int(R*.5))
for i in range(11): k=click(3100+60*i,.05,.0025,1500)*(.5+.5*rng.random()); a=int((.03+i*.036)*R); x[a:a+len(k)]+=k
save('lipstick-turn',x,.16)
# everything loose starts to go: air that finds a hole, higher and higher, and dry leaves over stone
S=2.1; t=T(S); g=curve(S,[(0,0),(.4,.12),(1.4,.6),(1.9,1),(2.1,.9)]); n=noise(S); y=np.zeros(len(n)); B=2048; win=np.hanning(B)
for i in range(0,len(n)-B,B//2):
    F=np.fft.rfft(n[i:i+B]*win); fr=np.fft.rfftfreq(B,1/R); c=np.interp(t[i+B//2],[0,1,1.8,2.1],[260,520,1500,2100]); y[i:i+B]+=np.fft.irfft(F*np.exp(-(np.log(np.maximum(fr,1)/c)/.5)**2),B)
y/=np.abs(y).max(); x=y*g
for k in range(70): a=rng.uniform(.25,1.7); q=band(noise(.03),2500,8000)*np.exp(-T(.03)/.006)*rng.uniform(.03,.14); i=int(a*R); x[i:i+len(q)]+=q
save('pulled-in',room(x,.5,.2),.4)
# the crane's magnet: a slab of iron that comes down on a roof, and the hum of the current in it (1.1 s)
s=thump(120,52,1.3,.12)*1.3+band(noise(1.3),150,3200)*np.exp(-T(1.3)/.03)*.9
for f,d in((158,.5),(243,.42),(391,.3),(655,.2),(1090,.12)): s+=.3*np.sin(2*np.pi*f*T(1.3)+f)*np.exp(-T(1.3)/d)
t=T(1.3); s+=.22*np.tanh(3*np.sin(2*np.pi*50*t)+1.5*np.sin(2*np.pi*150*t))*np.minimum(1,t/.05)*np.exp(-t/.5)
save('magnet-clank',room(s,.6,.2),.6)
# the crane lifts: a winch that takes the strain, chain links over a wheel, and a body that creaks as it swings (4.9 s)
S=4.9; t=T(S); f=curve(S,[(0,40),(.5,92),(1.5,118),(3.2,118),(4.9,84)]); ph=2*np.pi*np.cumsum(f)/R
x=(np.tanh(2*np.sin(ph)+np.sin(2*ph+1))*.4+.25*np.sin(6*ph)+.12*np.sin(11*ph)+band(noise(S),120,900)*.3)*curve(S,[(0,0),(.12,.8),(.6,1),(3.4,.7),(4.9,.35)])*.55
at=.15
while at<4.5: # a link every so often, as fast as the winch turns
    x=put(x,.3*rng.uniform(.6,1)*(ring([1240*rng.uniform(.95,1.05),2070,3310],[.05,.035,.02],.18)+band(noise(.18),900,4000)*np.exp(-T(.18)/.008)),at)[:len(t)]; at+=14/f[int(at*R)]*rng.uniform(.85,1.15)
for a,l,h in((.25,.55,310),(1.9,.7,270),(3.5,.75,290)):
    q=T(l); tr=np.maximum(0,np.sin(2*np.pi*np.cumsum(curve(l,[(0,38),(l/2,70),(l,30)]))/R))**6
    x=put(x,.5*band(tr*(np.sin(2*np.pi*h*q)+.6*np.sin(2*np.pi*h*2.6*q)+.5*noise(l)),200,2400)*np.sin(np.pi*q/l),a)[:len(t)]
save('crane-lift',room(x,.6,.2),.42)
# the current goes off: a clunk, air going past (.8 s), and four tyres and a floor pan on steel, glass and all
s=np.zeros(int(R*2.9)); s=put(s,click(1500,.15,.01,330)*.8+0,0); t=T(.82); s=put(s,band(noise(.82),150,1500)*(t/.82)**2*.45,0)
b=thump(105,34,2.0,.17)*2.1+band(noise(2.0),50,2400)*np.exp(-T(2.0)/.08)*1.5
for f,d in((62,.7),(97,.6),(163,.45),(291,.3)): b+=.4*np.sin(2*np.pi*f*T(2.0)+f)*np.exp(-T(2.0)/d)
s=put(s,b,.8); s=put(s,.55*(thump(120,50,.6,.08)+band(noise(.6),90,1600)*np.exp(-T(.6)/.04)),1.07)
for k in range(10): s=put(s,.2*ring([1500+rng.uniform(0,2600),4100+rng.uniform(0,900)],[.05,.03],.2),.9+rng.uniform(0,.8))
save('crane-drop',room(s,.9,.28),.68)
# the crusher: a pump that starts, steel that is pushed until it gives, all the windows at once (1.0 s in), and a last long squeeze
S=2.9; t=T(S); f=curve(S,[(0,55),(.3,128),(1.0,112),(2.2,86),(2.9,60)]); ph=2*np.pi*np.cumsum(f)/R
x=(np.tanh(2.4*np.sin(ph))*.35+.3*np.sin(4*ph)+.2*np.sin(9*ph)+band(noise(S),300,1800)*.2)*curve(S,[(0,0),(.2,.7),(1,1),(2.3,.9),(2.9,0)])*.6
at=.55
while at<2.4:
    q=.12+.16*rng.random(); a=rng.uniform(.4,1)*(1 if at>.9 else .5); h=rng.uniform(170,620)
    x=put(x,a*(band(noise(q),120,2600)*np.exp(-T(q)/.03)+.5*thump(h*.6,h*.25,q,.05)+.4*np.sin(2*np.pi*(h-90*T(q))*T(q)+3*np.sin(2*np.pi*37*T(q)))*np.exp(-T(q)/.09)),at)[:len(t)]; at+=rng.uniform(.05,.13)
for k in range(46): x=put(x,.3*ring([2900+rng.uniform(0,3600),6000+rng.uniform(0,1800)],[.035,.02],.13),1.0+rng.exponential(.17))[:len(t)]
x=put(x,band(noise(.3),1500,7000)*np.exp(-T(.3)/.04)*1.1,1.0)[:len(t)]
save('crusher',room(x,.8,.25),.66)
# a neat cube is put down with the others
s=thump(100,45,.9,.1)*1.3+band(noise(.9),80,1500)*np.exp(-T(.9)/.05)
for f,d in((210,.16),(377,.12),(640,.07)): s+=.25*np.sin(2*np.pi*f*T(.9))*np.exp(-T(.9)/d)
save('cube-down',room(s,.7,.25),.5)
