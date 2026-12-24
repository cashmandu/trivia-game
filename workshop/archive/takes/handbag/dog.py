"""The dog: a jointed skeleton with the build of the Great Dane in Cashus's pictures D1 to D3, posed picture by picture for the place
Carter watches from. hound.py lays the pictures over it.
World is [x east, y up, z north] in metres. Headings in degrees: 0 north, 90 east (towards Carter), 180 south, 270 west."""
import json,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from plan import *
DENS=150/1.8; FINE=4; CELL=(168,120); COLS=16; END=OUT
rad=np.radians
def smooth(u): u=np.clip(u,0,1); return u*u*(3-2*u)
def K(table): 
    f=keys({k:(v if isinstance(v,(tuple,list)) else (v,)) for k,v in table.items()}); return lambda t:(lambda r:float(r[0]) if len(r)==1 else r)(f(t))
def ahead(h,p=0): h,p=rad(h),rad(p); return np.array([np.sin(h)*np.cos(p),np.sin(p),np.cos(h)*np.cos(p)])
def right(h): h=rad(h); return np.array([np.cos(h),0,-np.sin(h)])
UP=np.array([0,1.,0])
# where Carter's eyes are; she walks up while the dog drags the baroness
EYE=K({0:(-56.6,1.6,16.25),35:(-56.7,1.6,16.25),48:(-58.6,1.6,16.25),60:(-60.35,1.6,16.25)})

# ------------------------------------------------------------------ the performance
TRUNK=.475; HEADLEN,DROP=.19,.10; OLDNECK,NECK=1.,.68      # his neck is shorter than the first stand-in's, whose settings are kept
floor=lambda t:0. if t<30.5 else 1. if t<141.6 else 0.
def wave(t,period,t0): return np.sin((t-t0)*2*np.pi/period)
P={} # keyed settings, all heights above the floor the dog is on (absolute after `floor`)
# chest and hip heights (shoulder joint .56, hip .62 when standing), back arch, neck length
P['yc']=K({0:.56,3:.57,5:.46,6:.47, 8:.55,10.5:.45,13:.47,15:.56,17.5:.45,20:.47,22:.56,24.5:.44,26:.46,27:.60, 28:.84,29:1.10,30:1.32,31:1.46,32:1.53,33.4:1.50,34.5:1.42,36:1.44,38:1.45,40:1.49,43:1.56,46:1.555,49:1.53,52:1.45,54:1.41,
  60:1.38,66:1.36,70:1.38,75:1.43,80:1.44,84:1.42,93:1.42,98:1.38,103:1.345,104:1.36,106:1.43,108.5:1.43,112:1.43,117:1.45,122:1.45,124:1.47,126:1.56,128:1.58,129:1.56,
  130.5:1.60,132.5:1.50,134:1.53,135.5:1.60,137.5:1.50,138.6:1.53,140:1.72,141.6:1.50,143:.95,144.6:.52,146:.53,147.5:.60,149.5:.50,152:.56})
P['yp']=K({0:.60,3:.60,5:.50,6:.52, 8:.53,10.5:.565,13:.54,15:.52,17.5:.565,20:.54,22:.52,24.5:.56,26:.50,27:.48, 28:.64,29:.84,30:1.08,31:1.30,32:1.47,33.4:1.60,34.5:1.66,36:1.58,38:1.52,40:1.57,43:1.61,46:1.58,49:1.57,52:1.52,54:1.44,
  60:1.38,66:1.355,70:1.38,75:1.44,80:1.45,84:1.41,93:1.41,98:1.37,103:1.33,104:1.33,106:1.40,108.5:1.33,112:1.19,117:1.18,122:1.19,124:1.27,126:1.42,128:1.50,129:1.51,
  130.5:1.57,132.5:1.63,134:1.58,135.5:1.55,137.5:1.63,138.6:1.52,140:1.55,141.6:1.62,143:1.22,144.6:.76,146:.62,147.5:.54,149.5:.63,152:.58})
P['arch']=K({0:0,5:.01,8:-.015,10.5:.015,13:.03,15:-.015,17.5:.015,20:.03,22:-.015,24.5:.015,26:.05,28:-.02,31:-.02,33.5:.03,35:.07,38:.04,40:0,46:.02,52:.03,56:.07,66:.09,75:.06,84:.07,103:.10,106:.03,109:.06,112:.05,122:.04,125:.06,128:.05,
  130.5:-.03,133.3:.08,135.8:-.03,137.9:.09,140.5:-.03,143:.01,145:.09,147.5:-.03,150:.08})
P['neck']=K({0:.37,3:.38,6:.35,28:.32,32:.27,36:.27,38:.31,40:.38,43:.39,46:.39,49:.37,52:.33,56:.35,66:.36,70:.35,80:.355,84:.34,93:.34,103:.365,105:.34,108:.31,112:.34,116:.36,122:.36,128:.36,160:.36})
# headings: hips, chest, head
P['hp']=K({0:180,24:180,27:186,29:216,31:228,33:218,35:196,38:184,40:182,45:180,47:158,48:132,49:104,50:72,51:44,52:24,54:6,56:0,104:0,107:14,110:26,122:26,124:28,126:42,127:62,128:96,129:128,130:152,132:172,134:178,138:176,140:166,143:160,146:171,149:180})
P['hc']=K({0:180,23:180,26:190,29:222,31:226,33:208,35:190,38:181,40:180,44:180,46:160,47:134,48:106,49:78,50:50,51:28,52:12,54:2,56:0,104:0,107:16,110:28,122:28,124:34,125:46,126:62,127:92,128:122,129:146,130:164,132:176,134:180,138:172,140:158,143:160,146:176,149:181})
P['hh']=K({0:180,2:172,4:180,26:180,27:192,30:214,33:194,36:180,43:180,45:172,46:154,47:126,48:94,49:64,50:38,51:18,52:6,54:0,104:0,107:10,110:16,112:24,115:28,122:26,123.5:38,125:68,126:98,127:126,128:148,129:164,131:176,134:180,139:166,143:162,147:180})
# seen from a little ahead all the way, as in the pictures: 0 is where he faces right on the feed, 180 left
_mid=K({0:(-62.2,19.6),13:(-62.2,18.7),26:(-62.2,17.1),34:(-63.8,15.7),46:(-64,15.0),60:(-63.95,14.35),104:(-63.95,14.25),122:(-63.9,14.2)})
def gaze(t): e=EYE(t); m=_mid(t); return float(np.degrees(np.arctan2(m[0]-e[0],m[1]-e[2]))%360)
AHEAD=108
def turned(name):
    g=P[name]
    def f(t):
        h=min(g(t),186) if t<45 else g(t); v=gaze(t); a,b=v+AHEAD-360,v-AHEAD; return h+(a+(b-a)*h/180-h)*float(np.interp(t,[122,129],[1,0]))
    P[name]=f
for _n in('hp','hc','hh'): turned(_n)
# head: pitch, roll (tilt), and the height of the teeth while they are free
P['ph']=K({0:4,3:10,6:-6,8:12,10.5:-8,15:12,17.5:-8,22:12,24.5:-8,27:16,30:10,33:-10,35:-14,37:4,39:-16,40:-14,43:8,46:4,49:0,52:8,54:10,56:14,60:18,66:20,75:16,80:16,84:14,93:14,103:22,104:22,106:2,109:6,112:4,115:-4,122:-4,124:-12,128:2,131:4,134:-4,137:4,141:0,143:-6,146:-4,160:0})
P['rh']=K({0:0,104:0,112:0,114.5:-20,119:-20,121.5:0,160:0})
P['yt']=K({0:1.04,3:1.09,5:.89,6:.82,8:.90,10.5:.74,13:.76,15:.90,17.5:.73,20:.76,22:.90,24.5:.74,26:.80,27:1.0,28:1.18,29:1.42,30:1.65,31:1.78,33:1.76,34.5:1.65,36:1.68,38:1.76,39:1.78,40:1.78, 122:1.92,124:1.80,126:1.88,128:1.90,130.5:1.93,132.5:1.80,134:1.82,135.5:1.93,137.5:1.80,139:1.88,140.5:2.02,142:1.72,143.5:1.10,145:.78,147.5:.90,150:.80,160:.85})
P['jaw']=K({0:0,5:0,7:10,9:14,26:12,28:4,34:8,38:10,39:26,40:8,41:5,160:5})
P['ears']=K({0:0,2:26,5:26,8:-8,26:-8,112:0,114:26,121:24,124:-12,160:-14})       # lift of the ears
P['tail']=K({0:-10,3:22,6:44,8:62,10.5:56,13:60,15.5:66,18:58,20:60,22.5:66,25:58,27:50,29:34,31:30,33:52,36:40,40:46,46:34,50:16,54:0,60:-8,68:4,75:10,84:-6,93:2,103:-4,106:24,109:10,112:0,122:4,126:30,130:42,160:44})
# the tug's rhythm: it jerks back in pulses, sinks into each pull, and shakes its head hard
def pulse(t): return (np.interp(t,[55,57,67,69],[0,1,1,0])+np.interp(t,[93,95,102,104],[0,1.2,1.2,0]))*np.maximum(0,np.sin((t-56)*2*np.pi/5))**1.5
def hold(t): return np.interp(t,[69,73,80,83],[0,1,1,0])
def shaking(t): return np.interp(t,[83,85,91,93.5],[0,1,1,0])*np.sin((t-84)*2*np.pi/3)
def beat(name,f):
    g=P[name]; P[name]=lambda t:g(t)+f(t)
beat('yp',lambda t:-.055*pulse(t)-.03*np.interp(t,[53,56,103,106],[0,1,1,0])-.05*hold(t)); beat('yc',lambda t:-.02*pulse(t)-.03*hold(t)+.012*shaking(t+.7)); beat('arch',lambda t:.035*pulse(t)+.03*hold(t)); beat('ph',lambda t:-7*pulse(t)-5*hold(t)); beat('neck',lambda t:.03*pulse(t)+.02*hold(t))
beat('hh',lambda t:15*shaking(t)); beat('rh',lambda t:24*shaking(t-.35)); beat('hc',lambda t:5*shaking(t-.6)); beat('hp',lambda t:-4*shaking(t-.9))
# the chest's way over the ground while the dog leads: x,z
START=K({0:(GAP,19.32),5:(GAP,19.40),6:(GAP,19.38),8:(GAP,19.06),10.5:(GAP,18.66),13:(GAP,18.50),15:(GAP,18.18),17.5:(GAP,17.80),20:(GAP,17.64),22:(GAP,17.36),24.5:(GAP,17.02),26:(GAP-.02,16.93),27:(GAP-.10,16.80)})
def wag(t): return 0. if not 113<t<121 else 26*np.sin((t-113)*2*np.pi/4)*smooth((t-113)/2)*smooth((121-t)/2)
def head_and_neck(t,yteeth,chest_y,teeth_at=None,chest=None):
    """The neck's rise that takes the teeth to their height, then everything from the teeth back, or from the chest on."""
    hc,hh,ph,L=P['hc'](t),P['hh'](t),P['ph'](t),P['neck'](t)*NECK; hv=ahead(hh,ph); hu=np.cross(right(hh),hv)*-1 if False else ahead(hh,ph+90)
    pitch=trunk_pitch(t); base=ahead(hc,pitch)*.045+ahead(hc,pitch+90)*.135       # neck's root from the shoulder joints
    occ=hv*HEADLEN-hu*DROP                                                          # from the back of the skull to the teeth
    rise=(yteeth-(hv[1]*.265-hu[1]*.02)-base[1]-chest_y)/P['neck'](t) if teeth_at is None else (yteeth-occ[1]-base[1]-chest_y)/L; np_=np.degrees(np.arcsin(np.clip(rise,-.98,.98))); hn=hh+((hc-hh+180)%360-180)*.55
    neck=ahead(hn,np_)*L
    if teeth_at is not None:
        if GRAB<t<RIP:      # a jolt in the bag stretches the neck before it moves the dog
            far=float((teeth_at-heavy(0,t))@ahead(hn)); L2=np.hypot(L*np.cos(rad(np_))+far,L*np.sin(rad(np_))); neck=neck*0+ahead(hn)*(L*np.cos(rad(np_))+far)+UP*L*np.sin(rad(np_)); neck*=np.clip(L2,L*.90,L*1.12)/L2; np_=float(np.degrees(np.arctan2(neck[1],np.hypot(neck[0],neck[2]))))
        chest=teeth_at-occ-neck-base
    root=chest+base; skull=root+neck; return chest,root,skull,skull+occ,hv,hu,hn,np_,rise
def trunk_pitch(t): return np.degrees(np.arcsin(np.clip((P['yc'](t)+.06-P['yp'](t))/TRUNK,-.95,.95)))
def lead(t):
    """Chest while nothing is in the mouth, or while the dog runs off with it."""
    if t<=BITE:
        if t<=27: x,z=START(t)
        else: x,z=JUMP(t)
    else: x,z=AWAY(t)
    return np.array([x,P['yc'](t),z])
def body(t):
    free=not BITE<=t<=GO; yt=P['yt'](t) if free else teeth(t)[1]
    c,root,skull,teeth_,hv,hu,hn,np_,rise=head_and_neck(t,yt,P['yc'](t),None if free else teeth(t),lead(t) if free else None)
    hp,hc=P['hp'](t),P['hc'](t); tp=trunk_pitch(t); mid=hc+((hp-hc+180)%360-180)*.5; tl=TRUNK*(1-abs(P['arch'](t))*.9); p=c-ahead(mid,tp)*tl; p[1]=P['yp'](t)+(c[1]-P['yc'](t))
    return dict(c=c,p=p,hp=hp,hc=hc,hh=P['hh'](t),tp=tp,root=root,skull=skull,teeth=teeth_,hv=hv,hu=hu,hn=hn,np=np_,rise=rise,arch=P['arch'](t),mid=mid)
JUMP=AWAY=None
c40=body(BITE)['c']; c122=body(GO)['c']
JUMP=K({26:(GAP-.02,16.93),27:(GAP-.10,16.78),28.5:(-62.55,16.45),30.5:(-63.05,16.03),32.5:(-63.56,15.66),34:(-63.76,15.48),36:(-63.82,15.33),37.5:(-63.83,15.28),39:(c40[0],c40[2]+.05),BITE:(c40[0],c40[2])})
AWAY=K({GO:(c122[0],c122[2]),123.5:(c122[0]+.03,c122[2]-.07),125:(-63.58,14.20),126.5:(-63.37,14.02),128:(-63.20,13.72),129.5:(-63.15,13.36),131:(-63.15,12.92),133:(-63.15,12.40),134.5:(-63.15,12.02),136:(-63.15,11.52),137.5:(-63.15,11.02),139:(-63.05,10.50),140.5:(-62.78,9.94),142:(-62.47,9.36),143.5:(-62.20,8.80),145:(-62.05,8.30),146.5:(-62.0,7.62),148:(-62,6.90),150:(-62,5.85),152:(-62,4.8),160:(-62,4.7)})

# ------------------------------------------------------------------ legs
FRONT=dict(a=.165,b=.295,c=.12,w=.085,full=.57); HIND=dict(a=.185,b=.265,c=.20,w=.085,full=.645)
def joint(leg,t,b=None):
    b=b or body(t); s=-1 if leg[0]=='L' else 1
    if leg[1]=='F': return b['c']+right(b['hc'])*s*.085+ahead(b['hc'],b['tp'])*.02
    return b['p']+right(b['hp'])*s*.085
def heading(leg,t): return P['hc'](t) if leg[1]=='F' else P['hp'](t)
STEPS={k:[] for k in('LF','RF','LH','RH')}
def step(leg,t0,t1,off=0.,at=None,lat=None,tm=None):
    """A foot on the floor from t0 to t1, `off` metres ahead of its joint at the middle of that time (or tm)."""
    m=(t0+t1)/2 if tm is None else tm; h=heading(leg,m); j=joint(leg,m); s=-1 if leg[0]=='L' else 1
    p=j+ahead(h)*off+right(h)*s*((.0 if lat is None else lat)) if at is None else np.array([j[0]-np.sin(rad(h))/min(np.cos(rad(h)),-.3)*(j[2]-at[1]) if at[0] is None else at[0],0,at[1]]); p[1]=floor((t0+t1)/2) if at is None or len(at)<3 else at[2]
    STEPS[leg].append((t0,t1,p))
SKID=K({0:0,70:0,72:.03,76:.24,80:.36,82:.37,160:.37})     # she drags all four feet along the boards
def choreography():
    # alert, then three straining lunges on the leash: hind feet drive together, front feet reach and claw
    for l,o in(('LF',.03),('RF',-.02),('LH',-.05),('RH',-.12)): step(l,-9,{'LF':6.6,'RF':7.2,'LH':8.6,'RH':8.2}[l],o,tm=1)
    for i,t in enumerate((9.6,16.6)):
        step('RF',t,t+4.0,-.04,lat=.03); step('LF',t-.7,t+3.4,.02,lat=.03); step('LH',t+1.6,t+6.0,-.07,lat=.03); step('RH',t+2.2,t+6.4,-.07,lat=.03)
    step('RF',23.3,26.4,-.03); step('LF',22.6,25.9,.02); step('LH',25.2,27.4,at=(None,17.34)); step('RH',25.6,27.6,at=(None,17.40))
    # lands on the stage, front feet first
    step('LF',32.8,36.0,at=(None,15.40)); step('RF',33.3,36.8,at=(None,15.28)); step('LH',34.6,38.2,at=(None,15.88)); step('RH',34.9,39.0,at=(None,15.97))
    step('LF',37.2,43.6,at=(None,15.10)); step('RF',38.0,44.2,at=(None,15.17)); step('LH',39.4,44.9,at=(None,15.60)); step('RH',40.2,45.6,at=(None,15.72))
    # turns round towards Carter on its hind feet
    step('LF',44.6,46.6,.0); step('RF',45.8,48.0,0.); step('LH',46.4,48.4,0.); step('RH',47.4,49.6,0.); step('LF',47.6,49.8,0); step('RF',49.2,51.4,.0); step('LH',49.6,51.6,0); step('RH',50.6,55.4,.10,tm=54); 
    step('LF',50.8,57.6,.20,tm=54); step('RF',52.4,59.2,.13,tm=55); step('LH',52.6,56.6,.12,tm=55)
    # the tug: braced, small steps back while it wins, all four feet skid while she does
    step('RH',56.4,61.4,.13,tm=59); step('LH',57.6,63.0,.17,tm=61); step('LF',58.6,63.6,.24,tm=61); step('RF',60.2,65.2,.18,tm=63); step('RH',62.4,95.4,.14,tm=66); step('LH',64.0,97.0,.20,tm=67); step('LF',64.6,96.4,.26,tm=67); step('RF',66.2,98.2,.19,tm=68)
    step('RH',96.4,105.8,.12,tm=100); step('LH',98.0,106.6,.18,tm=101); step('LF',97.4,104.6,.26,tm=101); step('RF',99.2,105.4,.20,tm=102)
    # the rip: it staggers back and sits
    step('RH',107.0,125.2,.24,tm=113,lat=.03); step('LH',107.9,126.6,.28,tm=113,lat=.03); step('LF',106.6,109.0,.06); step('RF',107.2,110.0,.0); step('LF',110.2,124.6,.04,tm=114); step('RF',111.2,123.6,-.01,tm=114)
    # away: round towards Carter, two strides along the front of the stage, off it, and out
    step('LF',126.2,127.8,0,lat=-.02); step('RF',125.2,127.0,.02,lat=-.02)
    def stride(t,fronts,hinds,lat=-.045):
        for l,(a,b,o) in {**fronts,**hinds}.items(): step(l,t+a,t+b,o,lat=lat)
    stride(0,{},{'RH':(127.6,129.9,-.05),'LH':(128.2,130.6,-.08)}); stride(0,{'LF':(131.35,132.9,.02),'RF':(131.7,133.5,-.02)},{'RH':(133.3,135.0,.0),'LH':(133.9,135.6,-.06)})
    stride(0,{'LF':(136.15,137.5,.02),'RF':(136.5,138.0,-.02)},{'RH':(137.7,139.7,-.05),'LH':(138.1,140.1,-.08)})
    stride(0,{'LF':(144.1,145.0,.0),'RF':(144.3,145.4,.0)},{'RH':(145.2,146.3,.02),'LH':(145.4,146.9,-.05)}); stride(0,{'LF':(147.3,148.6,.02),'RF':(148.1,149.1,-.02)},{'RH':(149.3,150.6,0),'LH':(149.9,150.8,-.05)}); 
    for l in STEPS: step(l,153,165,0); STEPS[l].sort(key=lambda s:s[0])
def skid(t,t0): return ahead(0)*(SKID(t)-SKID(t0)) if 69<t<105 else ahead(0)*0
def foot(leg,t,b):
    """Where a foot is, how far through its swing it is (0 while it is down)."""
    L=STEPS[leg]; L_=(FRONT if leg[1]=='F' else HIND)['full']
    for i,(t0,t1,p) in enumerate(L):
        if t0<=t<=t1: return p+skid(t,min(max(t0,60),t)) if t0<=70 else p,0.,(t-t0)/(t1-t0)
        if t<t0: break
    a,c=L[i-1],L[i]; u=(t-a[1])/(c[0]-a[1])
    def rel(p,tt): h=heading(leg,tt); d=p-joint(leg,tt); return np.array([d@ahead(h),d[1],d@right(h)])
    pa=a[2]+(skid(a[1],60) if a[0]<=70<a[1] else 0); r0,r1=rel(pa,a[1]),rel(c[2],c[0]); long=min(1,(c[0]-a[1])/3); k=smooth(u); r=r0+(r1-r0)*k; fold=np.sin(np.pi*u**.85)
    tuck=(.60 if (t>GO or 27<t<34) else .74); y=-L_*(tuck if leg[1]=='F' else tuck+.02); lift=min(1,long*1.1)*fold; r[1]=r[1]+(max(y,r[1])-r[1])*lift
    if leg[1]=='H' and 27<t<35: r[0]+=(.02-r[0])*.9*min(1,fold*1.1); r[1]=max(r[1],-L_*(1-.42*min(1,fold*1.15)))      # hind legs tuck over the edge of the stage
    h=heading(leg,t); q=joint(leg,t,b)+ahead(h)*r[0]+UP*r[1]+right(h)*r[2]; gy=max(floor(a[1]),floor(c[0])) if abs(floor(a[1])-floor(c[0]))<.1 else (1. if (q[0]<-63.02) else 0.); q[1]=max(q[1],gy+.012+.03*fold); return q,u,-1.
def bones(leg,t,b):
    """Joint, elbow or knee, wrist or hock, foot; and how far the foot is out of reach."""
    q,u,st=foot(leg,t,b); S=FRONT if leg[1]=='F' else HIND; j=joint(leg,t,b); h=heading(leg,t); f=ahead(h); d=j-q; lean=np.degrees(np.arctan2(d@f,max(d[1],.05))); swing=np.sin(np.pi*u)
    if leg[1]=='F': th=np.clip(1.0*lean-14,-38,62)+swing*(70 if t>GO or 27<t<34 else 48)
    else: th=np.clip(1.25*lean-6,-62,66)+swing*(42 if t>GO or 27<t<34 else -8 if 53<=t<=105 else 26)      # crouched in the tug he only shuffles back
    side=(j-q)@right(h); best=None
    for extra in np.r_[0,np.ravel([(e,-e) for e in range(4,80,4)])]:      # the last joint gives if the leg cannot reach
        a=rad(th+extra); w=q+f*np.sin(a)*S['c']+UP*np.cos(a)*S['c']+right(h)*side*.12; n=np.linalg.norm(w-j); miss=max(0,n-(S['a']+S['b'])*.995)
        if best is None or miss<best[0]-1e-4: best=(miss,w,th+extra)
        if miss==0: break
    miss,w,th=best; v=w-j; n=np.linalg.norm(v); v=v/n; n=np.clip(n,abs(S['a']-S['b'])+.01,(S['a']+S['b'])*.995); w=j+v*n; c=(S['a']**2+n*n-S['b']**2)/(2*S['a']*n); s=np.sqrt(max(0,1-c*c)); way=-f if leg[1]=='F' else f; way=way-v*(way@v); way/=max(np.linalg.norm(way),1e-6)
    e=j+v*c*S['a']+way*s*S['a']; end=w+(q-w)/max(np.linalg.norm(q-w),1e-6)*S['c']; paw=-min(75,max(0,th-22)*.9)*(1 if u>0 or th>30 else 0); 
    return j,e,w,end,paw,h,miss,u

# ------------------------------------------------------------------ drawing: dots on the surface of tapering tubes, nearest one wins
TONES=np.array([[0,0,0],[112,125,143],[88,99,117],[66,75,92],[46,52,66],[205,178,118],[24,26,34],[232,228,214]],np.uint8)
BODY,SHADE,FAR,DARK,COLLAR,BLACK,TOOTH=1,2,3,4,5,6,7
class Dots:
    def __init__(s): s.p,s.n,s.c,s.k=[],[],[],[]; s.kind=0
    def tube(s,centres,ups,sides,hs,ws,tone,kind=None,gap=.0024,square=0.):
        """Rings along a line; each ring is hs up and down, ws to the sides."""
        C,U,S,H,W=[np.asarray(a,float) for a in(centres,ups,sides,hs,ws)]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; n=max(3,int(d[-1]/gap)); q=np.linspace(0,d[-1],n)
        if len(C)>2:
            keep=np.r_[True,np.diff(d)>1e-6]; f=lambda a:PchipInterpolator(d[keep],a[keep],axis=0)(q)
        else: f=lambda a:np.stack([np.interp(q,d,a[:,i]) for i in range(a.shape[1])],1) if a.ndim>1 else np.interp(q,d,a)
        C,U,S,H,W=f(C),f(U),f(S),f(H),f(W); m=max(8,int(2*np.pi*max(H.max(),W.max())/gap)); a=np.linspace(0,2*np.pi,m,endpoint=False); ca,sa=np.cos(a),np.sin(a)
        if square: g=lambda v:np.sign(v)*np.abs(v)**(1-square); ca,sa=g(ca),g(sa)
        pts=C[:,None]+U[:,None]*(H[:,None]*ca)[...,None]+S[:,None]*(W[:,None]*sa)[...,None]; nn=U[:,None]*(ca[None]*W[:,None])[...,None]+S[:,None]*(sa[None]*H[:,None])[...,None]; nn/=np.maximum(np.linalg.norm(nn,axis=-1,keepdims=True),1e-9)
        s.add(pts.reshape(-1,3),nn.reshape(-1,3),tone,kind)
    def add(s,p,n,tone,kind=None):
        s.kind+=1; k=s.kind if kind is None else kind; s.p.append(p); s.n.append(n); s.c.append(np.full(len(p),tone,np.uint8)); s.k.append(np.full(len(p),k,np.int16))
    def ball(s,at,f,u,r,dims,tone,kind=None):
        k=np.linspace(-1,1,9); w=np.sqrt(np.clip(1-k*k,0.0004,1)); s.tube([at+f*dims[0]*i for i in k],[u]*9,[r]*9,w*dims[1],w*dims[2],tone,kind)
def limb(D,points,radii,h,tone,kind,flat=1.):
    pts=[np.asarray(p) for p in points]
    for (a,b),(ra,rb) in zip(zip(pts,pts[1:]),radii):
        v=b-a; v/=max(np.linalg.norm(v),1e-6); r=right(h); u=np.cross(v,r); u/=max(np.linalg.norm(u),1e-6); r=np.cross(u,v); k=np.array([-1,-.9,-.6,0]); n=len(k)
        cen=[a+v*ra*i for i in k]+[a+(b-a)*i for i in(.33,.66)]+[b-v*rb*i for i in k[::-1]]; w=np.sqrt(np.clip(1-k*k,.001,1)); mid=[ra+(rb-ra)*.33,ra+(rb-ra)*.66]; R=np.r_[w*ra,mid,w[::-1]*rb]
        D.tube(cen,[u]*len(cen),[r]*len(cen),R,R*flat,tone,kind)
def lagged(t,f,lag,back=1.): return f(max(0,t-lag))
_cache={}
def bodyc(t):
    k=round(float(t),3)
    if k not in _cache: _cache[k]=body(t)
    return _cache[k]
def dress(t,eye):
    """All the dots of the dog at time t."""
    b=bodyc(t); D=Dots(); to=eye-b['c']; to[1]=0; to/=np.linalg.norm(to)
    # trunk
    c,p,tp=b['c'],b['p'],b['tp']; hc,hp=b['hc'],b['hp']; line=lambda s:(p*(1-s)+c*s)+(ahead(b['mid'],tp+90))*b['arch']*4*max(0,min(1,s))*(1-max(0,min(1,s)))
    prof=[(-.245,.655,.645,.004),(-.235,.700,.600,.035),(-.19,.742,.545,.075),(-.08,.768,.50,.105),(.05,.775,.485,.112),(.25,.775,.520,.102),(.45,.770,.487,.118),(.68,.778,.430,.132),(.88,.795,.408,.134),(1.02,.800,.420,.125),(1.15,.765,.455,.105),(1.25,.700,.500,.07),(1.30,.65,.545,.03),(1.312,.60,.594,.004)]
    cen,ups,sid,hh,ww=[],[],[],[],[]; breath=.004*np.sin(t*2*np.pi/9)
    for s,top,bot,w in prof:
        k=np.clip(s,0,1); h=hp+((hc-hp+180)%360-180)*k; slope=np.degrees(4*b['arch']*(1-2*k)/TRUNK); u=ahead(h,tp+slope+90); ref=.62-.06*s; e=line(s) if 0<=s<=1 else (p if s<0 else c)+ahead(h,tp+slope)*(s if s<0 else s-1)*TRUNK
        cen.append(e+u*((top+bot)/2-ref)); ups.append(u); sid.append(right(h)); hh.append((top-bot)/2); ww.append(w+(breath if .4<s<1.1 else 0))
    D.tube(cen,ups,sid,hh,ww,BODY,1)
    # legs
    for leg in STEPS:
        j,e,w,q,paw,h,miss,u=bones(leg,t,b); s=-1 if leg[0]=='L' else 1; near=(right(h)*s)@to>-.12; tone=BODY if near else FAR; upper=BODY if near else (FAR if abs(right(h)@to)>.93 else SHADE); k=10+['LF','RF','LH','RH'].index(leg); r=right(h)*s
        if leg[1]=='F':
            top=j+ahead(hc,tp+90)*.13-ahead(hc,tp)*.05-r*.015       # the shoulder blade glides over the ribs
            limb(D,[top,j+r*.01,e],[(.055,.072),(.072,.047)],h,upper,1 if near else k,.62); limb(D,[e,w,q+UP*.02],[(.044,.027),(.028,.022)],h,tone,k)
        else:
            limb(D,[j+ahead(hp,tp+90)*.02-ahead(hp,tp)*.01-r*.015,j+(e-j)*.4,e],[(.095,.105),(.105,.062)],h,upper,1 if near else k,.55); limb(D,[e,w],[(.060,.025)],h,tone,k,.8); limb(D,[w,q+UP*.02],[(.029,.021)],h,tone,k)
        f=ahead(h,paw); uu=ahead(h,paw+90); D.ball(q+uu*.024+f*.022,f,uu,right(h),(.058,.027,.034),tone,k)
    # neck
    root,skull=b['root'],b['skull']; hv,hu,hh_=b['hv'],b['hu'],b['hh']; hr=right(hh_); rl=rad(P['rh'](t)); hu2=hu*np.cos(rl)+hr*np.sin(rl); hr2=hr*np.cos(rl)-hu*np.sin(rl)
    T0=ahead(hc,min(70,tp+38)); back=root-ahead(hc,tp)*.10-ahead(hc,tp+90)*.02; n0,n1=back,skull+hu*-.012; m0=root+T0*.09+(skull-root)*.12; m1=skull-hv*.06-hu*.035-UP*.0
    q=np.linspace(0,1,9)[:,None]; line_=(1-q)**3*n0+3*q*(1-q)**2*m0+3*q*q*(1-q)*m1+q**3*n1; tang=np.gradient(line_,axis=0); tang/=np.linalg.norm(tang,axis=1,keepdims=True); hs=[hc+((hh_-hc+180)%360-180)*i for i in np.linspace(0,1,9)]; sd=[right(h) for h in hs]; up_=[np.cross(a,s_)for a,s_ in zip(tang,sd)]; up_=[u if u@ahead(hc,tp+90)>-2 else -u for u in up_]
    H=np.interp(np.linspace(0,1,9),[0,.3,.6,1],[.150,.122,.090,.066]); W=np.interp(np.linspace(0,1,9),[0,.3,.6,1],[.10,.080,.062,.050]); D.tube(line_,up_,sd,H,W,BODY,1)
    i=5; ring=line_[i]; ax=tang[i]; D.tube([ring-ax*.017,ring+ax*.017],[up_[i]]*2,[sd[i]]*2,[H[i]+.008]*2,[W[i]+.008]*2,COLLAR,3); low=up_[i] if up_[i][1]<0 else -up_[i]; collar=ring-low*0+low*(H[i]+.012) if False else ring+(-up_[i] if up_[i]@UP>0 else up_[i])*(H[i]+.012)
    # head: skull, long square muzzle, jaw
    B=skull; at=lambda f,u,r=0:B+hv*f+hu2*u+hr2*r
    D.tube([at(-.045,.0),at(-.03,.004),at(.02,.012),at(.08,.014),at(.115,.006),at(.13,.0)],[hu2]*6,[hr2]*6,[.02,.050,.066,.060,.050,.044],[.02,.045,.058,.053,.044,.038],BODY,2)
    D.tube([at(.09,.002),at(.13,.0),at(.20,.0),at(.265,.0),at(.282,.0),at(.287,0)],[hu2]*6,[hr2]*6,[.050,.046,.043,.041,.035,.014],[.043,.039,.036,.035,.029,.012],DARK,2,square=.4)
    jw=rad(P['jaw'](t)); jf=hv*np.cos(jw)-hu2*np.sin(jw); ju=hu2*np.cos(jw)+hv*np.sin(jw); hinge=at(.055,-.028); D.tube([hinge,hinge+jf*.08,hinge+jf*.17,hinge+jf*.195],[ju]*4,[hr2]*4,[.026,.020,.017,.008],[.036,.028,.024,.012],DARK,4)
    D.ball(at(.282,.022),hv,hu2,hr2,(.014,.013,.018),BLACK,5)
    for s in(-1,1):
        D.ball(at(.098,.030,s*.040),hv,hu2,hr2,(.013,.012,.012),BLACK,6)
        # ears hang from high on the skull and swing behind the head's movement
        lift=P['ears'](max(0,t-.6)); a0=np.array([P['hh'](t),P['ph'](t)]); a1=np.array([P['hh'](max(0,t-1.2)),P['ph'](max(0,t-1.2))]); v=(b['skull']-bodyc(max(0,t-1))['skull'])*1.0 if t>1 else np.zeros(3); sh=np.interp(t,[83,85,92,94],[0,1,1,0])*np.sin((t-85.0)*2*np.pi/3)
        base=at(.0,.052,s*.045); hang=-UP*1.0-v*2.6+hr2*s*(.30+.010*max(0,lift))+hr2*sh*1.5+UP*(abs(sh)*.7+max(0,lift)*.012)+hv*(max(0,lift)*.014)-hv*(max(0,-lift)*.03); hang/=np.linalg.norm(hang); r=np.cross(hang,hr2*s); r=r/max(np.linalg.norm(r),1e-6); th=np.cross(r,hang)
        top=base+hr2*s*.012+hv*.006*max(0,lift)/10; D.tube([base-hang*.005,top+hang*.03,top+hang*.075,top+hang*.115,top+hang*.13],[r]*5,[th]*5,[.030,.040,.036,.020,.005],[.010]*5,DARK,20+s)
    # tail: a chain that trails the hips
    q0=p-ahead(hp,tp)*.115+ahead(hp,tp+90)*.105; pts=[q0]; 
    for i in range(7):
        tt=max(0,t-.45*i); hh2=P['hp'](tt); ang=P['tail'](tt)+trunk_pitch(tt)*.4-62+i*9+(0 if t<GO else 34-3*i); side=wag(t-.35*i)*(.5+.1*i); d=-ahead(hh2,0)*np.cos(rad(ang))+UP*np.sin(rad(ang)); d=d*np.cos(rad(side))+right(hh2)*np.sin(rad(side)); pts.append(pts[-1]+d*.078)
    pts=np.array(pts); ground=(0. if b['p'][0]>-62.97 else 1.); pts[:,1]=np.maximum(pts[:,1],ground+.022); tg=np.gradient(pts,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); sd=[right(hp)]*8; D.tube(pts,[np.cross(a,s_) for a,s_ in zip(tg,sd)],sd,np.linspace(.030,.010,8),np.linspace(.027,.010,8),BODY,30)
    return b,np.concatenate(D.p),np.concatenate(D.n),np.concatenate(D.c),np.concatenate(D.k),collar
def draw(t,eye=None):
    """One picture: RGBA at game density, where its bottom middle goes, which way it faces."""
    eye=EYE(t) if eye is None else eye; b,p,n,c,k,collar=dress(t,eye); feet=[bones(l,t,b)[3] for l in STEPS]
    if t<GO: r=np.array([0,0,1.]); v=np.array([-1.,0,0]); yaw=270.
    else: d=b['c']*.5+b['p']*.5-eye; d[1]=0; v=d/np.linalg.norm(d); r=np.array([-v[2],0,v[0]]); yaw=float(np.degrees(np.arctan2(v[0],v[2]))%360)
    if t>=GO: r=np.array([v[2],0,-v[0]])
    plane=min(min(f@v for f in feet)-.035,(b['c']@v)); depth=(p-eye)@v; s=(plane-eye@v)/depth       # everything is brought onto the card the way her eye sees it
    q=eye+(p-eye)*s[:,None]; u,y=q@r,q[:,1]; F=DENS*FINE; mid=b['c']*.5+b['p']*.5; mid=eye+(mid-eye)*((plane-eye@v)/((mid-eye)@v)); w,h=CELL
    left=np.round((mid@r)*DENS)-w//2; low=floor_row=np.floor(y.min()*DENS+.35); X=((u*DENS-left)*FINE).astype(int); Y=((low+h-y*DENS)*FINE).astype(int); ok=(X>=0)&(Y>=0)&(X<w*FINE)&(Y<h*FINE); clipped=(~ok&(y*DENS>=low)).sum()
    shade=(n[:,1]<-.42)&(c==BODY); c=np.where(shade,SHADE,c); o=np.argsort(-depth[ok],kind='stable'); X,Y=X[ok][o],Y[ok][o]; T=np.zeros((h*FINE,w*FINE),np.uint8); Z=np.full(T.shape,np.inf); G=np.zeros(T.shape,np.int16); T[Y,X]=c[ok][o]; Z[Y,X]=depth[ok][o]; G[Y,X]=k[ok][o]
    on=T>0; full=ndi.binary_closing(on,iterations=2); holes=full&~on; _,(iy,ix)=ndi.distance_transform_edt(~on,return_indices=True); T=np.where(holes,T[iy,ix],T); Z=np.where(holes,Z[iy,ix],Z); G=np.where(holes,G[iy,ix],G); on=full
    # a darker line where one part passes in front of another
    zz=np.where(on,Z,-np.inf); near=ndi.minimum_filter(np.where(on,Z,1e6),7); cut=on&(np.where(on,Z,0)-near>.045)&(T<=FAR)&(ndi.maximum_filter(G,7)!=ndi.minimum_filter(np.where(on,G,99),7)); T=np.where(cut&(T==BODY),SHADE,np.where(cut&(T==SHADE),FAR,np.where(cut&(T==FAR),DARK,T)))
    blocks=T.reshape(h,FINE,w,FINE).transpose(0,2,1,3).reshape(h,w,-1); counts=np.stack([(blocks==i).sum(-1) for i in range(len(TONES))],-1); solid=counts[...,1:].sum(-1); counts[...,BLACK]*=2; counts[...,COLLAR]=counts[...,COLLAR]*3//2; best=counts[...,1:].argmax(-1)+1; im=np.zeros((h,w,4),np.uint8); m=solid>=FINE*FINE*.45; im[m,:3]=TONES[best[m]]; im[m,3]=255
    lab,cnt=ndi.label(m,np.ones((3,3))); 
    if cnt>1: sz=np.bincount(lab.ravel()); sz[0]=0; im[(lab!=sz.argmax())&m]=0
    rows=np.nonzero(im[...,3].any(1))[0]; lift=h-1-rows.max(); at=eye*0+r*((left+w/2)/DENS)+v*plane; at[1]=(low+lift)/DENS; im=np.roll(im,lift,0)
    eye_to=lambda q_:eye+(q_-eye)*((plane-eye@v)/((q_-eye)@v)); drawn=eye_to(b['teeth']); return im,dict(at=at,yaw=yaw,mouth=b['teeth'],collar=collar,heading=P['hc'](t)%360,drawn=drawn,clipped=int(clipped),feet=[f.tolist() for f in feet],plane=plane,mid=float((b['c'][2]+b['p'][2])/2))
choreography()
GAITS={'alert':[0,6],'straining lunges on the leash':[6,27],'jump onto the stage':[27,34],'gathers and bites':[34,46],'turns round, bag swinging':[46,52],'tug, feet braced':[52,104],'recoil, sits':[104,112],'looks at her':[112,122],'turns away':[122,129],'gallop':[129,139],'jumps down':[139,144],'out by the side door':[144,151]}
def sheet(frames,path,scale=2,per=6,ims=None):
    w,h=CELL; rows=-(-len(frames)//per); S=Image.new('RGB',(per*w,rows*(h+6)),(126,112,110)); d=ImageDraw.Draw(S)
    for i,t in enumerate(frames):
        im,m=ims[t] if ims else draw(t); x0,y0=i%per*w,i//per*(h+6); fl=floor(t); gy=h-4; 
        zc=np.round(m['mid']*DENS/ (1)) ; d.rectangle([x0,y0+gy,x0+w-1,y0+h+4],fill=(92,72,58))
        z0=(m['at'][2] if m['yaw']==270 else 0)*DENS-w/2
        for z in np.arange(np.ceil(z0/25)*25,z0+w,25): d.line([x0+z-z0,y0+gy,x0+z-z0,y0+gy+4],fill=(220,200,170))
        dy=int(round((m['at'][1]-fl)*DENS)); a=Image.fromarray(im); S.paste(a,(x0,y0+gy-h-dy),a); d.text((x0+3,y0+2),str(t),fill=(255,255,255)); d.line([x0,y0,x0,y0+h],fill=(100,90,90))
    S.resize((S.width*scale,S.height*scale),0).save(path)
def run_beat_sheet(ims=None):
    for name,(a,b) in{'1-drag':(0,28),'2-jump-bite':(26,47),'3-turn-tug':(45,72),'4-tug':(71,104),'5-rip-look':(102,124),'6-away':(122,152)}.items(): sheet(list(range(a,b)),f'out/sheet-{name}.png',2,6,ims)
def check():
    worst=[]
    for t in range(0,152):
        b=body(t)
        for l in STEPS:
            m=bones(l,t,b); 
            if m[6]>.012: worst.append((t,l,round(m[6],3),'down' if m[7]==0 else 'swing'))
        if abs(b['rise'])>.98: worst.append((t,'neck cannot reach',round(b['rise'],2)))
    print('out of reach:',worst); return worst
def bake():
    """The strip and the tracks. Pictures that are the same are kept once; past the curtain the dog is hidden."""
    last=151; ims={t:draw(t) for t in range(0,last+1)}; cells,which,tr=[],[],{k:[] for k in('at','picture','yaw','shown','mouth','collar','heading','drawnTeeth','mid')}
    seen={}
    for t in range(0,END+1):
        im,m=ims[min(t,last)]; b=im.tobytes()
        if b not in seen: seen[b]=len(cells); cells.append(im)
        for k,v in(('at',m['at']),('mouth',m['mouth']),('collar',m['collar']),('drawnTeeth',m['drawn'])): tr[k].append([round(float(x),4) for x in v])
        tr['picture'].append(seen[b]); tr['yaw'].append(round(m['yaw'],2)); tr['shown'].append(int(t<150)); tr['heading'].append(round(m['heading'],1)); tr['mid'].append(round(m['mid'],3))
    w,h=CELL; rows=-(-len(cells)//COLS); S=np.zeros((rows*h,COLS*w,4),np.uint8)
    for i,c in enumerate(cells): S[i//COLS*h:i//COLS*h+h,i%COLS*w:i%COLS*w+w]=c
    Image.fromarray(S).save('out/dog.png'); print('cells',len(cells),'grid',COLS,rows,S.shape,'cut off dots',max(m['clipped'] for _,m in ims.values()))
    json.dump(dict(strip=dict(art='art/dog.png',frames=len(cells),rows=rows,cell=CELL,size=[w/DENS,h/DENS]),framesPerSecond=FPS,count=END+1,eye=[[round(float(x),3) for x in EYE(t)] for t in range(END+1)],gaits=GAITS,**tr),open('out/dog.json','w'))
    return ims
def slides():
    """How far each drawn paw strays from its spot while it is down (skids on purpose are left out)."""
    worst=0
    for l in STEPS:
        for t0,t1,p in STEPS[l]:
            for t in range(max(0,int(np.ceil(t0))),min(151,int(t1))+1):
                b=body(t); q=bones(l,t,b)[3]; w=p+(skid(t,max(t0,60)) if t0<=70 else 0); d=np.linalg.norm(q-w); worst=max(worst,d); 
                if d>.012: print('slides',l,t,round(d,3))
    print('worst slide m',round(worst,4))
if __name__=='__main__':
    check(); slides()
    if len(sys.argv)>1 and sys.argv[1]!='bake': a,b=map(int,sys.argv[1].split('-')); sheet(list(range(a,b+1)),'out/part.png',2,int(sys.argv[2]) if len(sys.argv)>2 else 5)
    else:
        ims=bake(); run_beat_sheet(ims); e=max(np.linalg.norm(body(t)['teeth']-teeth(t)) for t in range(BITE,GO+1)); print('teeth off the plan by',e)
