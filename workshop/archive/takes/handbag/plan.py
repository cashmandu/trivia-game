"""The timetable everyone follows: 12 pictures a second, metres. z is north (right on screen, seen from Carter), y up, x east (towards Carter).
Performers move in the plane x = PLANE on the stage (floor y=1) and x = GAP in front of row 1 (floor y=0)."""
import numpy as np
from scipy.interpolate import PchipInterpolator
FPS=12; PLANE=-63.75; GAP=-62.2; STAGE=1.0; REST=.46      # REST: bag's length from the dog's teeth to her hands, not pulled
YANK,LEAP,LAND,BITE,TURN,GRAB,TUG,RIP,SAT,GO,OUT=6,27,34,40,46,52,54,104,112,122,160   # picture numbers
PLINTH=(-63.95,14.9,1.75)       # x, z, top
def keys(table):
    k=sorted(table); f=PchipInterpolator(k,np.array([table[i] for i in k],float),axis=0); return lambda t:f(np.clip(t,k[0],k[-1]))
# What the two of them try to do: bag's middle (z,y), length, angle of (hands - teeth) in degrees up from north, sideways push x.
_want=keys({GRAB:(15.42,1.72,.47,18,.06),55:(15.40,1.72,.50,22,0),60:(15.22,1.72,.55,30,0),66:(15.05,1.72,.565,34,0),70:(15.08,1.73,.555,32,0),
 74:(15.38,1.80,.575,34,0),80:(15.50,1.84,.59,34,0),84:(15.46,1.80,.57,31,0),93:(15.40,1.78,.575,32,0),98:(15.32,1.74,.60,33,0),103:(15.29,1.72,.64,33,0),RIP:(15.29,1.72,.655,33,0)})
# The sudden heaves on top of that: when, how much longer the bag gets, who pulls (z; the dog towards -). The last three are stitches giving way.
HEAVES=((57,.060,-.05),(62,.035,-.04),(71,.050,.06),(76,.040,.05),(84,.030,-.02),(94,-.02,.0),(97.5,.050,-.03),(100.5,.045,-.03),(102.6,.045,-.02))
STITCHES=((97.5,.30),(100.5,.62),(102.6,.90))       # how far the seam is open from then on
def _springs():
    """The bag is leather between two heavy bodies: every heave stretches it too far, and it swings back."""
    sub=24; dt=1/FPS/sub; n=(RIP-GRAB)*sub+1; tt=GRAB+np.arange(n)/sub; W=np.array([_want(t) for t in tt]); 
    for t0,dl,dz in HEAVES:
        k=np.clip((tt-t0)/1.2,0,1); k=k*k*(3-2*k); fade=np.exp(-np.maximum(tt-t0-2,0)/7) if t0<96 else 1.; W[:,2]+=dl*k*fade; W[:,0]+=dz*k*fade
    freq=2*np.pi*np.array([1.5,1.6,2.9,1.5,2.]); damp=np.array([.55,.6,.30,.6,.8]); x=W[0].copy(); v=np.zeros(5); out=[x.copy()]
    for i in range(1,n): v+=(freq**2*(W[i]-x)-2*damp*freq*v)*dt; x=x+v*dt; out.append(x.copy())
    out=np.array(out); return lambda t:np.array([np.interp(t,tt,out[:,j]) for j in range(5)])
tug=_springs()
def grips(t):
    """The dog's teeth D and the lady's hands H, each (x,y,z), from GRAB to RIP."""
    cz,cy,l,a,px=tug(t); a=np.radians(a); shake=np.sin((t-84)*2*np.pi/3.0)*np.interp(t,[83,85,91,93.5],[0,1,1,0])     # a head shake: 4 a second
    D=np.array([PLANE+px+.10*shake,cy-np.sin(a)*l/2+.05*np.cos((t-84)*2*np.pi/3.)*np.interp(t,[83,85,91,93.5],[0,1,1,0]),cz-np.cos(a)*l/2+.03*shake]); H=np.array([PLANE+px+.02*shake,cy+np.sin(a)*l/2,cz+np.cos(a)*l/2]); return D,H
def heavy(which,t):
    """The same grips the way a heavy body follows them: without the jolts, which the arms and the neck take up. which: 0 dog, 1 lady."""
    h=float(min(3.6,t-GRAB,RIP-t)); 
    if h<=.05: return grips(t)[which]
    o=np.linspace(-h,h,13); w=np.cos(o/h*np.pi/2)**2+1e-6; return sum(a*grips(t+b)[which] for a,b in zip(w,o))/w.sum()
_teeth=keys({BITE:(0,1.78,14.90),43:(0,1.86,14.80),TURN:(.05,1.84,14.55),49:(.50,1.76,14.80)})
def teeth(t):
    """Where the dog's front teeth close on the bag, from BITE to GO. Before and after, the dog leads."""
    if t<=49: v=_teeth(t); return np.array([PLANE+v[0],v[1],v[2]])
    if t<GRAB: a,b=teeth(49),grips(GRAB)[0]; k=(t-49)/3; k=k*k*(3-2*k); return a+(b-a)*k
    if t<=RIP: return grips(t)[0]
    d=grips(RIP)[0]; v=keys({RIP:(0,0,0),106:(0,.13,-.28),109:(0,.15,-.46),SAT:(0,.16,-.44),117:(0,.19,-.38),GO:(0,.19,-.36)})(t); return d+v
