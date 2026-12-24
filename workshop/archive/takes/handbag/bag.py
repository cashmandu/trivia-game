"""The handbag: its models, whole and torn, the stand, the tissue paper, and how they all move.
Models: x is along the bag (right on screen when its yaw is 270), y up, z away from its front. Metres.
python3 bag.py writes the models and out/bag.json (with stub tracks where the dog and the lady aren't made yet)."""
import json,os,math
import numpy as np
from plan import *
OUT=188
PLINTH=(-64.25,)+PLINTH[1:]      # far enough back that the bag swings clear of the stand
MODELS='WORK/build/old/gala-handbag/models/'; OUTDIR='WORK/build/out/'
BOX=.8                          # the models' box is a cube, so the engine keeps their slopes as they are
W,HT,DP,TOP=.36,.27,.15,.10     # width, height, depth at the bottom and at the top
TEETH=.03; HAND_REST=.445; HAND_PULLED=.80; BACK=np.array([-.085,0,0])  # grips on the bag's own upright middle; the bag hangs a little behind the performers
GREEN,FLAP,SIDE,SEAM,STRAP,LINE,LINED='#138a58','#17a06a','#0c6643','#075038','#0e7048','#ece0c6','#cdbd9c'
GOLD='#e2b04a'
leather=lambda c:dict(color=c,shine=.22); gold=dict(color=GOLD,shine=.8,mirror=.15); cloth=lambda c:dict(color=c)
S=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
# ---------------------------------------------------------------- the bag at rest
def wide(v): return W*(1-.07*v)
def deep(v): return DP+(TOP-DP)*v
R=.022
def outline(v,part,n=11):
    """One row round the bag at height v (0 to 1): the front with its rounded corners, the back or a side. x,z."""
    w,d=wide(v)/2-R,deep(v)/2-R
    if part in('front','back'):
        th=np.radians([85,55,25]); xs=np.linspace(-w,w,n); row=[(-w-R*math.sin(t),-d-R*math.cos(t)) for t in th]+[(x,-d-R) for x in xs]+[(w+R*math.sin(t),-d-R*math.cos(t)) for t in th[::-1]]
        row=np.array(row)
        if part=='back': row=row*[1,-1]
        return row
    s=1 if part=='right' else -1; zs=np.linspace(-d-.003,d+.003,7); fold=.004+.034*v
    return np.array([(s*(w+R-fold*(1-abs(z)/(d+.003))),z) for z in zs])
def wall(part,vs,off=0,n=11,rag=None):
    rows=[]
    for i,v in enumerate(vs):
        o=outline(v,part,n); 
        if off: 
            d=np.gradient(o,axis=0); nn=np.stack([d[:,1],-d[:,0]],1); nn/=np.maximum(np.hypot(*nn.T),1e-9)[:,None]; m=o.mean(0); 
            if ((o-[0,0])*nn).sum()<0: nn=-nn
            o=o+nn*off
        rows.append([(x,v*HT,z) for x,z in o])
    return np.array(rows)
class Piece:
    def __init__(s,name,mat,pts,out,kind='soft',at=None): s.name,s.mat,s.pts,s.kind,s.at=name,mat,np.array(pts,float),kind,at; s.flip(out)
    def flip(s,out):
        """The engine shows the side that this order of corners faces."""
        p=s.pts; a,b,c=p[:-1,:-1],p[:-1,1:],p[1:,1:]; n=np.cross(c-a,b-a); o=np.array(out(p[:-1,:-1])) if callable(out) else np.array(out,float)
        s.order=(n*o).sum()<0
        if s.order: s.pts=s.pts[:,::-1]
def tube(path,thick,n=6,flat=1.):
    p=np.array(path,float); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; side=np.array([0,0,1.]); rows=[]
    for q,d in zip(p,t):
        side=side-d*(side@d); side/=np.linalg.norm(side); up=np.cross(d,side)
        rows.append([q+thick/2*(math.cos(a)*up*flat+math.sin(a)*side) for a in np.linspace(0,2*np.pi,n+1)])
    return np.array(rows),p
def tube_piece(name,mat,path,thick,kind='soft',at=None,**k): 
    rows,p=tube(path,thick,**k); return Piece(name,mat,rows,lambda c:c-p[:-1,None],kind,at)
def brick(name,mat,c,size,kind='rigid',cut=.25):
    """A small block with bevelled front, seen from the south."""
    (x,y,z),(w,h,d)=c,size; w,h=w/2,h/2; k=cut*min(w,h)*2
    ring=lambda a,b,zz:[(x-a,y-b,zz),(x+a,y-b,zz),(x+a,y+b,zz),(x-a,y+b,zz),(x-a,y-b,zz)]
    side=Piece(name,mat,[ring(w,h,z),ring(w,h,z-d*.5),ring(w-k,h-k,z-d)],lambda p:p-np.array([x,y,z+.001]),kind,c)
    face=Piece(name,mat,[[(x-w+k,y-h+k,z-d),(x+w-k,y-h+k,z-d)],[(x-w+k,y+h-k,z-d),(x+w-k,y+h-k,z-d)]],(0,0,-1),kind,c); return [side,face]
def torus(name,mat,c,r,thick,kind='rigid',upright=True):
    a=np.linspace(0,2*np.pi,11); path=[(c[0]+r*math.cos(t),c[1]+(r*math.sin(t) if upright else 0),c[2]+(0 if upright else r*math.sin(t))) for t in a]
    p=np.array(path); rows=[]
    for q,t in zip(p,a):
        o=np.array([math.cos(t),math.sin(t) if upright else 0,0 if upright else math.sin(t)]); s=np.array([0,0,1.]) if upright else np.array([0,1.,0]); rows.append([q+thick/2*(math.cos(b)*o+math.sin(b)*s) for b in np.linspace(0,2*np.pi,6)])
    return Piece(name,mat,rows,lambda c_:c_-p[:-1,None],kind,c)
FOOT=.085                        # where a handle meets the bag, from the middle
def handle(side,form):
    """The middle line of a handle: side -1 front, 1 back. form: rest, pulled, hanging, limp."""
    t=np.linspace(-1,1,17); z0=side*(TOP/2+.010)
    h0=.215
    if form=='rest': x=FOOT*np.sign(t)*(np.abs(t)**.8)*1.0; x=np.sin(t*np.pi/2)*FOOT*1.02; y=h0+(HAND_REST-h0)*np.cos(t*np.pi/2)**.62; z=z0*(1-.55*np.cos(t*np.pi/2))
    return np.stack([x,y,z],1)
# ---------------------------------------------------------------- how each shape bends the bag: a function of a resting point
def taut(p,twist=0.,gape=0.,waist=1.,pull=1.):
    p=np.asarray(p,float); x,y,z=p[...,0],p[...,1],p[...,2]; v=np.clip(y/HT,0,1); xs=np.clip(x/(W/2),-1.1,1.1)
    Y=.50*v**1.02                                               # the bag itself grows to half a metre
    Y=Y+.125*np.abs(xs)**1.7*(1-v)**1.35                         # pinched where the teeth are
    Y=Y-.055*np.clip(np.abs(xs)-FOOT/(W/2),0,1)**1.2*v**3*2      # and where the handles pull
    k=1-S(v/.32); g=1-S((1-v)/.4)
    X=x*(1-.20*k-(.36*waist)*np.exp(-((v-.52)/.33)**2)-.17*g)
    Z=z*(1-.42*np.exp(-((v-.55)/.35)**2)-.3*k-.3*g)
    fr=np.clip(np.abs(z)/.04,0,1)
    Z=Z+np.sign(z)*fr*(.0085*np.cos(xs*10.5+.7+v*1.6)*(1-np.abs(xs)**4)*(1-.35*v))+0      # creases run from the teeth to the handles
    X=X+.006*np.sin(v*7+.5)
    return turn(X,Y,Z,twist)
def turn(X,Y,Z,twist):
    if twist: a=np.radians(twist)*(np.clip(Y/.75,0,1)-.45)*2; X,Z=X*np.cos(a)+Z*np.sin(a),Z*np.cos(a)-X*np.sin(a)
    return np.stack([X,Y,Z],-1)
def slack(p):
    """Held by its bottom edge, upside down: everything falls towards +y."""
    p=np.asarray(p,float); x,y,z=p[...,0],p[...,1],p[...,2]; v=np.clip(y/HT,0,1); xs=x/(W/2)
    Y=y*1.09+.10*np.abs(xs)**1.6*(1-v)**1.5; X=x*(.80+.20*S(v/.7))+.012*v; Z=z*(.55+.62*S(v/.8))
    Z=Z+np.sign(z)*np.clip(np.abs(z)/.04,0,1)*.008*np.cos(xs*8+.4)*(1-v); return np.stack([X,Y,Z],-1)
def swept(p):
    """Trailing behind the runner."""
    q=slack(p); X,Y,Z=q[...,0],q[...,1],q[...,2]; v=np.clip(Y/.3,0,1.3); return np.stack([X*(1-.18*v)+.05*v**2,Y*1.05,Z*.75+.014*np.sin(v*7+X*14)*v],-1)
def drooped(p):
    """What is left on the handles, hanging from the hand."""
    p=np.asarray(p,float); x,y,z=p[...,0],p[...,1],p[...,2]; d=np.clip((HT-y)/.1,-.2,1.4); xs=x/(W/2)
    return np.stack([x*(1-.24*np.clip(d,0,1.4))-.02*d*np.sign(x)*0,y-.045*np.abs(xs)**2-.012*d,z*(.5)+.02*np.sin(xs*4)*np.clip(d,0,1)],-1)
def handles_taut(P,twist=0):
    x,y,z=P[:,0],P[:,1],P[:,2]; c=np.linspace(-1,1,len(P)); u=1-np.abs(c); foot=taut(np.array([[np.sign(a)*FOOT,.215,b] for a,b in zip(np.where(c==0,1,c),z)]))[0]
    X=c/np.maximum(np.abs(c),1e-9)*abs(foot[0])*(1-u)**1.0; X=np.sign(c)*abs(foot[0])*np.abs(c)**.92; foot=foot-[0,.012,0]; Y=foot[1]+(HAND_PULLED-foot[1])*(1-np.abs(c)**1.12); s=np.sign(z.mean()); Z=s*(.043*(np.abs(c))+.009)
    return turn(X,Y,Z,twist)
def handles_slack(P): 
    c=np.linspace(-1,1,len(P)); s=np.sign(P[:,2].mean()); y0=.215*1.09; return np.stack([.012+np.sin(c*np.pi/2)*FOOT*.9,y0+(HAND_REST+.012-y0)*np.cos(c*np.pi/2)**.75,s*(.055-.03*np.cos(c*np.pi/2))+s*.02*np.cos(c*np.pi/2)],1)
def handles_droop(P):
    c=np.linspace(-1,1,len(P)); s=np.sign(P[:,2].mean()); y0=.205; return np.stack([np.sign(c)*FOOT*.86*np.abs(c)**.8,y0+(HAND_REST-y0)*(1-np.abs(c)**1.35),s*(.007+.022*np.abs(c))],1)
# ---------------------------------------------------------------- building
def rag(n,seed,amount):
    """A torn edge: a few long slopes with small nicks in them, never even teeth."""
    r=np.random.default_rng(seed); x=np.linspace(0,1,n); k=np.sort(np.r_[0,r.uniform(.08,.92,max(2,n//5)),1]); return (np.interp(x,k,r.uniform(-1,1,len(k)))+.32*r.uniform(-1,1,n))*amount
SPLIT=.47                       # the seam that gives, as a share of the height
def whole():
    P=[]; low=np.linspace(0,SPLIT,7); high=np.linspace(SPLIT,1,7); full=np.linspace(0,1,13)
    P+= [Piece('front',leather(GREEN),wall('front',low),(0,0,-1),'low'),Piece('front, upper',leather(GREEN),wall('front',high),(0,0,-1),'high')]
    inn=wall('front',np.linspace(.18,.8,8),off=-.012); P+=[Piece('lining',cloth(LINED),inn,(0,0,-1),'inner')]
    P+= [Piece('back',leather(GREEN),wall('back',full),(0,0,1))]
    for s in('right','left'): P+=[Piece('gusset',leather(SIDE),wall(s,full),(1 if s=='right' else -1,0,0))]
    f=outline(0,'front'); b=outline(0,'back'); P+=[Piece('bottom',leather(SIDE),[[(x,0,z*(1-k)+z2*k) for (x,z),(x2,z2) in zip(f,b)] for k in(0,.33,.67,1)],(0,-1,0))]
    # the flap: up the back, over the top, down the front to a rounded edge
    cols=np.linspace(-1,1,13); fw=wide(1)/2-.006; rows=[]
    for y,z in((.235,TOP/2+.007),(.262,TOP/2+.006),(.277,TOP/2-.012),(.281,0),(.277,-TOP/2+.012),(.262,-TOP/2-.007)): rows.append([(c*fw,y,z) for c in cols])
    for k in(.2,.4,.6,.8,1.):
        r=[]
        for c in cols: end=.123+.034*abs(c)**2.6; y=.262+(end-.262)*k; r.append((c*fw*(1+.02*k),y,-deep(y/HT)/2-.0085))
        rows.append(r)
    edge=[(x*1.0,y-.002,z+.007) for x,y,z in rows[-1]]
    n=lambda p:p-np.array([0,.2,0]); P+=[Piece('flap',leather(FLAP),rows,n,'flap'),Piece('flap edge',leather(SEAM),[rows[-1],edge],(0,-1,-.2),'flap')]
    e=[(x,y+.006,z-.002) for x,y,z in rows[-1]]; P+=[tube_piece('flap piping',leather(SEAM),e,.008,'flap',n=5)]
    # seams along the edges of the front
    w=lambda v:wide(v)/2-.006; P+=[tube_piece('piping',leather(SEAM),[(s*w(v),v*HT,-deep(v)/2+.004) for v in np.linspace(0,1,9)],.009,'soft',n=5) for s in(-1,1)]
    P+=[tube_piece('piping',leather(SEAM),[(x,.004,-DP/2+.004) for x in np.linspace(-w(0),w(0),13)],.010,'soft',n=5)]
    y=.142; z=-deep(y/HT)/2-.009; P+=brick('lock plate',gold,(0,y,z),(.058,.036,.007))+brick('turn lock',gold,(0,y,z-.007),(.014,.026,.012))
    for s in(-1,1): P+=[p for q in(-1,1) for p in brick('foot',gold,(s*.145,-.002,q*.05+.008),(.02,.012,.016))]
    return P
def fittings():
    P=[]
    for s in(-1,1):
        z=s*(TOP/2+.017)
        for x in(-1,1): P+=[torus('ring',gold,(x*FOOT,.213,z),.0135,.007)]
        P+=[('handle',s)]
    return P
def ragged_rows(part,vs,off,cut,n=11):
    """A wall whose last row (or first) is torn along `cut`, one height for each column."""
    g=wall(part,vs,off,n); m=g.shape[1]; k=(np.array(vs)-vs[0])/(vs[-1]-vs[0]); c=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(cut)),cut)
    g[:,:,1]+=k[:,None]*c[None]*HT if cut is not None else 0; return g
def torn_body():
    P=[]; full=np.linspace(0,.62,9); cuts={'front':rag(17,3,.10)-.13*np.exp(-np.linspace(-1.6,2.4,17)**2)-.02,'back':rag(17,8,.09)+.10,'right':rag(7,5,.05)+.0,'left':rag(7,6,.05)+.04}
    out={'front':(0,0,-1),'back':(0,0,1),'right':(1,0,0),'left':(-1,0,0)}
    for k,o in out.items():
        c=cuts[k]; col=GREEN if k in('front','back') else SIDE; P+=[Piece(k,leather(col),ragged_rows(k,full,0,c),o)]
        P+=[Piece('lining',cloth(LINE if k!='front' else LINED),ragged_rows(k,full,-.006,c+ (.012 if k!='back' else -.01)),-np.array(o,float))]
        rim=ragged_rows(k,full,0,c)[-1]; rin=ragged_rows(k,full,-.006,c)[-1]; P+=[Piece('torn edge',cloth(LINE),[rim+[0,.004,0],rin+[0,.004,0]],(0,1,0)),Piece('torn edge',cloth(LINE),[rim-[0,.010,0]+np.array(o)*.002,rim+[0,.004,0]+np.array(o)*.002],o)]
    f=outline(0,'front'); b=outline(0,'back')
    for y,o,c in((0,(0,-1,0),SIDE),(.006,(0,1,0),LINED)): P+=[Piece('bottom',leather(c),[[(x,y,z*(1-k)+z2*k) for (x,z),(x2,z2) in zip(f,b)] for k in(0,.33,.67,1)],o)]
    w=lambda v:wide(v)/2-.006; P+=[tube_piece('piping',leather(SEAM),[(s*w(v),v*HT,-deep(v)/2+.004) for v in np.linspace(0,.55,7)],.009,n=5) for s in(-1,1)]+[tube_piece('piping',leather(SEAM),[(x,.004,-DP/2+.004) for x in np.linspace(-w(0),w(0),13)],.010,n=5)]
    # shreds of the flap, bent outwards: green outside, pale inside
    for x0,ww,bend,ln,seed in((-.12,.06,.03,.085,1),(.10,.075,.045,.06,2)):
        r=np.random.default_rng(seed); rows=[]
        for k in np.linspace(0,1,5): y=.135+ln*math.sin(k*1.9)*.9-.05*k*k; z=-deep(.5)/2-.004-bend*k**1.3; rows.append([(x0+c*ww/2*(1-.45*k)+.01*k*r.uniform(-1,1),y+.008*r.uniform(-1,1)*k,z) for c in np.linspace(-1,1,5)])
        rows=np.array(rows); P+=[Piece('shred',leather(FLAP),rows,(0,.3,-1)),Piece('shred, inside',cloth(LINE),rows+[0,-.002,.004],(0,-.3,1))]
    for s in(-1,1): P+=[p for q in(-1,1) for p in brick('foot',gold,(s*.145,-.002,q*.05+.008),(.02,.012,.016))]
    return P
def torn_handles():
    P=[]; vs=np.linspace(1,.76,5); cuts={'front':-rag(17,12,.085)-.03-.08*np.exp(-np.linspace(-3,1.4,17)**2),'back':-rag(17,14,.08)+.02}
    for k,o in(('front',(0,0,-1)),('back',(0,0,1))):
        P+=[Piece(k,leather(FLAP if k=='front' else GREEN),ragged_rows(k,vs,.004,cuts[k]),o),Piece('lining',cloth(LINE),ragged_rows(k,vs,-.004,cuts[k]-.012),-np.array(o,float))]
        rim=ragged_rows(k,vs,.004,cuts[k])[-1]; P+=[Piece('torn edge',cloth(LINE),[rim+[0,.009,0]+np.array(o)*.002,rim-[0,.004,0]+np.array(o)*.002],o)]
    a=wall('front',[1],.004)[0]; b=wall('back',[1],.004)[0]; P+=[Piece('top',leather(FLAP),[a,a*[1,1,.5]+[0,.008,0],b*[1,1,.5]+[0,.008,0],b],(0,1,0)),Piece('top, inside',cloth(LINED),[a-[0,.004,0],b-[0,.004,0]],(0,-1,0))]
    return P+fittings()
# ---------------------------------------------------------------- shapes
def shaped(pieces,bend,strap,special=None):
    """The rows of every part, bent. Rigid parts only move."""
    out=[]
    for p in pieces:
        if isinstance(p,tuple):
            path=handle(p[1],'rest'); path=strap(path) if strap else path; rows,_=tube(path,.017,n=7); base,c=tube(handle(p[1],'rest'),.017,n=7); q=Piece('handle',leather(STRAP),base,lambda c_:c_-c[:-1,None]); out.append(('handle',leather(STRAP),rows[:,::-1] if q.order else rows)); continue
        pts=p.pts
        if bend:
            if p.kind=='rigid': c=np.array(p.at,float); pts=pts+bend(c)-c
            else: pts=bend(pts)
            if special: pts=special(p,pts)
        out.append((p.name,p.mat,pts))
    return out
def gaping(p,q):
    """The seam under the flap comes open, widest in the middle."""
    if p.kind not in('low','high','flap'): return q
    x,y=p.pts[...,0]/(W/2),p.pts[...,1]/HT; lens=np.clip(1-(np.abs(x+.10)/.98)**1.7,0,1)*(1+.18*np.cos(x*17)); q=q.copy()
    if p.kind=='low': k=S(1-(SPLIT-y)/.22); q[...,1]-=.036*lens*k; q[...,1]-=.007*k*np.cos(x*23)*lens; q[...,2]-=.012*lens*k
    if p.kind=='high': q[...,1]+=.045*lens*S(1-(y-SPLIT)/.25)
    if p.kind=='flap' and True: k=S((.95-y)/.45); q[...,1]+=.034*lens*k; q[...,2]-=.018*lens*k*(p.pts[...,2]<0)
    return q
def save(name,about,parts):
    f=lambda a:[[[round(float(c),4)+0. for c in v] for v in r] for r in a]
    body=',\n    '.join(json.dumps({'name':n,**m,'skin':f(r)}) for n,m,r in parts)
    open(MODELS+name+'.json','w').write('{\n  "about": '+json.dumps(about)+f',\n  "size": [{BOX}, {BOX}, {BOX}],\n  "parts": [\n    '+body+'\n  ]\n}\n')
TWIST=70
def write_models():
    os.makedirs(MODELS,exist_ok=True); b=whole()+fittings()
    A='A green leather handbag with gold fittings'
    save('handbag',A+', standing.',shaped(b,None,None))
    save('handbag-stretched',A+', pulled long between its bottom edge and its handles.',shaped(b,taut,handles_taut))
    save('handbag-hanging',A+', hanging upside down from its bottom edge.',shaped(b,slack,handles_slack))
    save('handbag-twisted',A+', pulled long and wrung.',shaped(b,lambda p:taut(p,TWIST,waist=1.12),lambda p:handles_taut(p,TWIST)))
    save('handbag-straining',A+', pulled until the seam under the flap opens.',shaped(b,lambda p:taut(p,waist=1.15),handles_taut,gaping))
    t=torn_body(); save('handbag-torn-body','The lower half of a torn green handbag, open at the top.',shaped(t,None,None)); save('handbag-torn-body-limp','The lower half of a torn green handbag, hanging from its bottom edge.',shaped(t,slack,None)); save('handbag-torn-body-flying','The lower half of a torn green handbag, trailing behind a runner.',shaped(t,swept,None))
    h=torn_handles(); save('handbag-torn-handles','The handles of a torn green handbag, with a ragged strip of it.',shaped(h,None,None)); save('handbag-torn-handles-limp','The handles of a torn green handbag, hanging from a hand.',shaped(h,drooped,handles_droop))
    stand(); paper(); bits()
def stand():
    stone=dict(color='#ddd2bb'); brass=dict(color='#c79a4e',shine=.7,mirror=.15); P=[]
    B=lambda n,m,w,y0,y1,taper=1:P.append(dict(name=n,**m,block=[w,round(y1-y0,3),w],at=[0,y0,0],taper=taper))
    B('foot',stone,.42,0,.045); B('foot, bevel',stone,.42,.045,.06,.90); B('column',stone,.36,.06,.665,.97); B('head, bevel',stone,.352,.665,.69,1.193); B('brass edge',brass,.42,.69,.722); B('top',dict(color='#e8dec8'),.40,.722,.738); B('cushion',dict(color='#2b2430'),.33,.738,.75,.93)
    for z,s in((-.1815,1),): P.append(dict(name='brass plate',**brass,block=[.12,.05,.006],at=[0,.50,z+.003]))
    open(MODELS+'bag-stand.json','w').write('{\n  "about": "A cream stone stand with a brass edge and a dark cushion.",\n  "size": [0.42, 0.75, 0.42],\n  "parts": [\n    '+',\n    '.join(map(json.dumps,P))+'\n  ]\n}\n')
PBOX=.24
def paper():
    def sheet(form):
        u=np.linspace(-1,1,8); g=np.zeros((7,8,3)); 
        for i,b in enumerate(np.linspace(-1,1,7)):
            for j,a in enumerate(u):
                x,z=a*.105,b*.075
                if form==0: y=.030*a*a-.018*b*b+.010*math.sin(a*4+b*3)
                elif form==1: y=-.034*a*a+.030*b*b*a+.012*math.sin(a*5-b*4); x*=.86
                else: y=.012*math.sin(a*5+1)*math.cos(b*3)+.016*max(0,a-.5)*2+.006; x*=.97
                g[i,j]=(x,y+PBOX/2,z)
        return g
    P=lambda g:[('sheet',cloth('#fbf8f0'),Piece('',{},sheet(0),(0,1,0)).order and g[:,::-1] or g),('sheet, below',cloth('#eee8da'),(Piece('',{},sheet(0),(0,-1,0)).order and g[:,::-1] or g)-[0,.0015,0])]
    global np_or; 
    for n,k,a in(('tissue-paper',0,'A sheet of white tissue paper.'),('tissue-paper-bent',1,'A sheet of white tissue paper, bent the other way.'),('tissue-paper-lying',2,'A sheet of white tissue paper, lying down.')):
        s2(n,a,P,sheet(k))
def s2(n,a,P,g):
    up=Piece('',{},g*1.0,(0,1,0)); f=lambda flip:g[:,::-1] if flip else g; o=ORDER.setdefault('up',up.order)
    # light goes through tissue paper, so it is never dark on one side: its folds are in its colours, and no lamp has to be asked
    fold=lambda c:dict(color=c,glow=True); parts=[]
    for name,flip,drop,tones in(('sheet',o,0,('#eee3cd','#d9ccb3','#f5ecd9')),('sheet, below',not o,.005,('#b7a98f','#c6b89e','#a99b82'))):
        g_=f(flip)-[0,drop,0]; parts+=[(name,fold(c),g_[a:a+3]) for c,a in zip(tones,(0,2,4))]
    fmt=lambda r:[[[round(float(c),4)+0. for c in v] for v in q] for q in r]
    open(MODELS+n+'.json','w').write('{\n  "about": '+json.dumps(a)+f',\n  "size": [{PBOX}, {PBOX}, {PBOX}],\n  "parts": [\n    '+',\n    '.join(json.dumps({'name':m,**c,'skin':fmt(r)}) for m,c,r in parts)+'\n  ]\n}\n')
ORDER={}
def bits():
    r=torus('ring',gold,(0,.03,0),.019,.010,upright=False); lock=[dict(name='plate',**gold,block=[.055,.010,.036],at=[0,.025,0]),dict(name='turn',**gold,block=[.014,.014,.026],at=[0,.035,0])]
    f=[[[round(float(c),4)+0. for c in v] for v in q] for q in r.pts]
    for n,a,p in(('gold-ring','A gold ring off a handbag.',[dict(name='ring',**gold,skin=f)]),('gold-lock','The gold lock of a handbag.',lock)):
        open(MODELS+n+'.json','w').write('{\n  "about": '+json.dumps(a)+',\n  "size": [0.06, 0.06, 0.06],\n  "parts": [\n    '+',\n    '.join(map(json.dumps,p))+'\n  ]\n}\n')
# ---------------------------------------------------------------- the engine's turns, and putting a grip where it must be
def rot(p,size,yaw=0,roll=0,tip=0,twist=0):
    x,y,z=p; t=np.radians(twist); x,z=x*np.cos(t)+z*np.sin(t),z*np.cos(t)-x*np.sin(t)
    r=np.radians(roll); c=size/2; dx,dy=x,y-c; x,y=dx*np.cos(r)-dy*np.sin(r),c+dx*np.sin(r)+dy*np.cos(r)
    t=np.radians(tip); y,z=y*np.cos(t)+z*np.sin(t),z*np.cos(t)-y*np.sin(t); a=np.radians(yaw); return np.array([x*np.cos(a)+z*np.sin(a),y,-x*np.sin(a)+z*np.cos(a)])
def put(point,target,size=BOX,**turns): return np.asarray(target)-rot(point,size,**turns)
def aim(u,yaw,last=None):
    """Roll and tip that make the bag's own upright point along u, close to the roll before."""
    a=np.radians(yaw); lx=u[0]*np.cos(a)-u[2]*np.sin(a); lz=u[0]*np.sin(a)+u[2]*np.cos(a); ly=u[1]
    f=-np.degrees(np.arcsin(np.clip(lx,-1,1))); 
    if ly<0: f=180-f
    c=np.cos(np.radians(f)); t=np.degrees(np.arctan2(-lz/c,ly/c)) if abs(c)>1e-6 else 0.
    if last is not None: f+=360*round((last-f)/360)
    return f,t
def swing(pivot,start,rate,length,damp,first,last,drag=0.,sub=40,floor=None):
    """A weight on the end of the thing, hanging from a moving point (a function of the picture). Its direction at each picture."""
    dt=1/FPS/sub; p0=pivot(first); q=p0+np.array(start)*length; vel=(pivot(first+.05)-p0)*FPS/.05*0+np.array(rate,float); out=[np.array(start,float)]; prev=p0
    for t in range(first,last):
        for s in range(sub):
            p=pivot(t+(s+1)/sub); vel=vel+np.array([0,-9.81,0])*dt; pv=(p-prev)/dt; vel=vel-(vel-pv)*damp*dt-vel*drag*dt; q2=q+vel*dt; d=q2-p; d=d/np.linalg.norm(d)*length; 
            if floor is not None and p[1]+d[1]<floor: d[1]=floor-p[1]; h=np.hypot(d[0],d[2]); k=math.sqrt(max(length**2-d[1]**2,0))/max(h,1e-6); d[0]*=k; d[2]*=k
            q2=p+d; vel=(q2-q)/dt; q=q2; prev=p
        out.append(d/length)
    return np.array(out)
def smooth(points,first): 
    f=PchipInterpolator(np.arange(len(points))+first,np.array(points,float),axis=0); a,b=first,first+len(points)-1; return lambda t:f(np.clip(t,a,b))
# ---------------------------------------------------------------- the track
def stub_mouth(t):
    if t<=GO: return teeth(t)
    g=teeth(GO); return keys({GO:tuple(g),126:(-63.45,1.85,14.45),130:(-63.70,1.75,13.7),140:(-63.72,1.80,11.6),146:(-63.4,1.85,10.2),150:(-62.7,1.35,9.4),153:(-62.2,.70,8.7),OUT:(-62,.75,6.8)})(t)
def stub_hand(t):
    if t<=RIP: return grips(t)[1]
    h=grips(RIP)[1]; return keys({RIP:tuple(h),106:(h[0],2.12,16.05),108:(h[0],2.10,16.45),110:(h[0],1.80,16.72),112:(h[0],1.52,16.62),115:(h[0],1.47,16.57),119:(h[0],1.45,16.55)})(t)
hands_at=lambda w:HAND_REST+(HAND_PULLED-HAND_REST)*w        # w: how much of a pulled shape there is
def seam(t):
    """How far the seam is open: it gives a few stitches at a time."""
    k=[0.]+[v for _,v in STITCHES]; return sum((k[i+1]-k[i])*S((t-s)/1.2) for i,(s,_) in enumerate(STITCHES))
def flap_wobble(t):
    """A jolt runs through the leather after each heave."""
    return sum(a*np.exp(-(t-s)/2.6)*np.sin((t-s)*2*np.pi/4.2) for s,a in((52,11),(57,-10),(71,12),(84,-6),(94,-9),(97.5,7),(100.5,-8),(102.6,8)) if t>=s)
def bag_track(dog=None,lady=None):
    """Tracks for the take: {'handbag','torn bag','torn handles','tissue 1'..,'gold bit 1'..}.
    dog['mouth'], lady['hand']: one [x,y,z] a picture from picture 0 (or from dog['from'])."""
    r4=lambda a:[round(float(v),4) for v in a]; T={}
    def listed(who,key,stub):
        if not who or key not in who: return stub,OUT
        L=who[key]; f=who.get('from',0); L=[list(v) if v is not None else None for v in L]
        have=[(i+f,v) for i,v in enumerate(L) if v is not None]; k=PchipInterpolator([i for i,_ in have],np.array([v for _,v in have],float),axis=0); a,b=have[0][0],have[-1][0]; return (lambda t:k(np.clip(t,a,b))),b
    mouth,lastd=listed(dog,'mouth',stub_mouth); hand,lastl=listed(lady,'hand',stub_hand)
    # ---- whole
    bag=dict(at=[],yaw=[],roll=[],tip=[],twist=[],shape=[]); FROM=BITE-1
    px,pz,py=PLINTH
    fall=keys({40:90,41:84,42:63,43:20,44:-34,45:-76,46:-98,47:-94,48:-76,49:-52,50:-24,51:2,52:18}); turnyaw=keys({44:0,46:8,48:42,49:44,50:30,51:12,52:0}); slackw=keys({40:0,42:.15,44:.7,46:1.0,48:.8,50:.45,51:.2,52:0})
    pull=keys({40:0,42:.06,44:.10,46:.16,48:.10,50:.12,51:.16,52:.1})
    for t in range(FROM,RIP):
        if t<BITE: at=[px,py,pz]; yaw,roll,tip,tw,w=270,0,0,0,[0,0,0,0]
        elif t<GRAB:
            D=teeth(t); k=S((t-BITE)/3); D=np.array([px,py+TEETH,pz])*(1-k)+(D+BACK*(1-.9*S(1-abs(t-49)/3.5)))*k if k<1 else D+BACK*(1-.9*S(1-abs(t-49)/3.5))
            yaw=270+float(turnyaw(t)); roll=float(fall(t))-90; tip=0; tw=flap_wobble(t)+10*math.sin((t-41)*1.1)*S((t-41)/3)*S((52-t)/3); s=float(slackw(t)); w=[float(pull(t))*(1-s),s,0,0]; at=put((0,TEETH,0),D,yaw=yaw,roll=roll,tip=tip,twist=tw)
        else:
            D,H=grips(t); D,H=D+BACK,H+BACK; d=H-D; l=np.linalg.norm(d); yaw=np.degrees(np.arctan2(-d[2],d[0]))%360; roll,tip=np.degrees(np.arctan2(d[1],np.hypot(d[0],d[2])))-90,0
            s=(l+TEETH-HAND_REST)/(HAND_PULLED-HAND_REST); sh=np.interp(t,[83,85,91,94],[0,1,1,0]); wr=.85*sh*math.sin((t-84)*2*np.pi/3.+.9)+flap_wobble(t)/45; g=seam(t)*s; wr*=min(1,s*1.6)
            tw=flap_wobble(t)*.8+26*sh*math.sin((t-84)*2*np.pi/3.); w=[s-wr-g,0,wr,g]; at=put((0,TEETH,0),D,yaw=yaw,roll=roll,tip=0,twist=tw)
            got=np.asarray(at)+rot((0,hands_at(s),0),BOX,yaw=yaw,roll=roll,twist=tw); assert np.abs(got-H).max()<1e-6,(t,got,H)
        for k,v in(('at',r4(at)),('yaw',round(float(yaw),2)),('roll',round(float(roll),2)),('tip',round(float(tip),2)),('twist',round(float(tw),2)),('shape',r4(w))): bag[k].append(v)
    T['handbag']={'from':FROM,**bag,'shown':[1]*(RIP-FROM)+[0]}
    # ---- what the dog keeps
    D,H=grips(RIP); u=(H-D)/np.linalg.norm(H-D); last=max(int(lastd),GO+1); dirs=swing(mouth,u,(0,-1.0,-3.2),.20,3.2,RIP,last,drag=.6)
    B=dict(at=[],yaw=[],roll=[],tip=[],twist=[],shape=[]); prev=None; tw=0; head=0.
    for i,t in enumerate(range(RIP,last+1)):
        v=(mouth(t+.5)-mouth(t-.5))*FPS; sp=np.hypot(v[0],v[2]); go=S((t-GO)/6); want=np.degrees(np.arctan2(v[0],-v[2])) if go>0 and sp>1 else head; want=np.clip(want,-60,75)*go; head+=(want-head)*.35
        yaw=270-head; roll,tip=aim(dirs[i],yaw,prev); prev=roll; fl=S((sp-1.2)/3)*go; li=S((i+1)/4.); tw=16*math.exp(-i/6)*math.sin(i*1.25)+go*9*math.sin(i*2*np.pi/5.); off=BACK*(1-.5*go)
        at=put((0,TEETH,0),mouth(t)+off,yaw=yaw,roll=roll,tip=tip,twist=tw)
        for k,v_ in(('at',r4(at)),('yaw',round(float(yaw),2)),('roll',round(float(roll),2)),('tip',round(float(tip),2)),('twist',round(float(tw),2)),('shape',r4([li*(1-fl),li*fl]))): B[k].append(v_)
    T['torn bag']={'from':RIP-1,**{k:[v[0]]+v for k,v in B.items()},'shown':[0]+[1]*len(B['at'])}
    # ---- what she keeps
    last=max(int(lastl),SAT+30); dirs=swing(hand,-u,(0,.6,2.5),.24,2.6,RIP,last,drag=.5); C=dict(at=[],yaw=[],roll=[],tip=[],twist=[],shape=[]); prev=None
    for i,t in enumerate(range(RIP,last+1)):
        roll,tip=aim(-dirs[i],270,prev); prev=roll; tw=20*math.exp(-i/7)*math.sin(i*1.05); li=.25+.75*S((i+1)/8.); at=put((0,HAND_REST,0),hand(t)+BACK*.9,yaw=270,roll=roll,tip=tip,twist=tw)
        for k,v_ in(('at',r4(at)),('yaw',270),('roll',round(float(roll),2)),('tip',round(float(tip),2)),('twist',round(float(tw),2)),('shape',r4([li]))): C[k].append(v_)
    T['torn handles']={'from':RIP-1,**{k:[v[0]]+v for k,v in C.items()},'shown':[0]+[1]*len(C['at'])}
    T.update(tissue()); return T
SHEETS,BITS=10,4
def tissue():
    r=np.random.default_rng(21); T={}; mid_at=lambda t:(grips(t)[0]*.45+grips(t)[1]*.55)+BACK; mid=mid_at(RIP); sub=20; dt=1/FPS/sub; r4=lambda a:[round(float(v),4) for v in a]; END=OUT
    def low(p): return 1.0 if p[0]<-63.02 else 0.0
    for n in range(SHEETS):
        t0={0:101,1:103}.get(n,RIP); mid=mid_at(t0); side=1 if n%2 else -1; p=mid+r.uniform(-.05,.05,3); v=np.array([r.uniform(-.7,1.0),r.uniform(.6,3.4),(n-(SHEETS-1)/2)*.62+r.uniform(-.5,.5)])*(1. if t0==RIP else np.array([.5,.22,.25])); sinks=r.uniform(.65,1.25); wide_=r.uniform(.5,1.5); ph=r.uniform(0,6.28); w=r.uniform(3.6,5.2); az=r.uniform(0,6.28); turns=np.array([r.uniform(0,360),r.uniform(-70,70),r.uniform(-60,60)]); spin=np.array([r.uniform(-160,160),r.uniform(-420,420),r.uniform(-420,420)]); fin=(r.uniform(-7,7),r.uniform(-6,6)); k=0.; tr=dict(at=[],yaw=[],roll=[],tip=[],shape=[]); down=None; tilt0=None
        for t in range(t0,END+1):
            sh=.5+.5*math.sin(ph+t*.9); lie=0. if down is None else S((t-down)/3.)
            if down is not None: turns=np.array([turns[0],turns[1]+(fin[0]+360*round((turns[1]-fin[0])/180/2)-turns[1])*.55,turns[2]+(fin[1]+360*round((turns[2]-fin[1])/360)-turns[2])*.55])
            y,ro,ti=turns; at=put((0,PBOX/2,0),p,PBOX,yaw=y,roll=ro,tip=ti)
            for key,val in(('at',r4(at)),('yaw',round(y%360,1)),('roll',round(ro,1)),('tip',round(ti,1)),('shape',r4([sh*(1-lie),lie]))): tr[key].append(val)
            for s in range(sub):
                if down is not None: break
                q=t+s/sub; g=S((q-t0)/10.)                                     # paper soon only sinks and sways
                v=v+np.array([0,-9.81,0])*dt; sway=np.array([math.cos(az),0,math.sin(az)])*math.sin(ph+(q/FPS)*w)*wide_*g; air=sway; drag=9.81/sinks; v=v-(v-air)*np.array([5.,drag if v[1]<0 else 4.2,5.])*dt
                p=p+v*dt; p[0]=np.clip(p[0],-64.55,-63.12); turns=turns+spin*dt; spin=spin*(1-1.7*dt); turns[1]+=g*70*math.cos(ph+(q/FPS)*w)*w*dt*.6
                if p[1]<low(p)+.018: p[1]=low(p)+.018; down=t+1
        T[f'tissue {n+1}']={'from':t0-1,**{k_:[v_[0]]+v_ for k_,v_ in tr.items()},'shown':[0]+[1]*len(tr['at'])}
    for n in range(BITS):
        t0={1:101,2:103}.get(n,RIP); p=mid_at(t0)+np.array([.12,0,0]); v=np.array([r.uniform(.1,.45),r.uniform(1.6,2.8),[-.9,.7,1.5,-1.7][n]]); turns=r.uniform(0,360,3); spin=r.uniform(-900,900,3); tr=dict(at=[],yaw=[],roll=[],tip=[]); rest=False
        for t in range(t0,END+1):
            at=put((0,.03,0),p,.06,yaw=turns[0],roll=turns[1],tip=turns[2])
            for key,val in(('at',r4(at)),('yaw',round(turns[0]%360,1)),('roll',round(turns[1],1)),('tip',round(turns[2],1))): tr[key].append(val)
            for s in range(sub):
                if rest: break
                v[1]-=9.81*dt; p=p+v*dt; p[0]=min(p[0],-63.08); turns=turns+spin*dt
                if p[1]<1.008 and v[1]<0:
                    p[1]=1.008; v=v*[.6,-.42,.6]; spin=-spin*.45
                    if v[1]<.45: rest=True; turns=np.array([turns[0],round(turns[1]/180)*180,round(turns[2]/180)*180])
        T[f'gold bit {n+1}']={'from':t0-1,**{k_:[v_[0]]+v_ for k_,v_ in tr.items()},'shown':[0]+[1]*len(tr['at'])}
    return T
def things():
    m=lambda label,color,model,size,**k:dict(label=label,shape='model',size=[size]*3,at=[0,0,0],color=color,model=f'models/{model}.json',**k)
    M=lambda *n:[f'models/{x}.json' for x in n]; hide=dict(hidden=True)
    T={'bag stand':dict(label='Stand',shape='model',size=[.42,.75,.42],at=[PLINTH[0],STAGE,PLINTH[1]],facing='east',color='#ddd2bb',model='models/bag-stand.json'),
     'handbag':{**m('Handbag',GREEN,'handbag',BOX,rim=True),'at':[PLINTH[0],PLINTH[2],PLINTH[1]],'facing':'east','shapes':M('handbag-stretched','handbag-hanging','handbag-twisted','handbag-straining')},
     'torn bag':m('Torn bag',GREEN,'handbag-torn-body',BOX,rim=True,shapes=M('handbag-torn-body-limp','handbag-torn-body-flying'),**hide),'torn handles':m('Handles',GREEN,'handbag-torn-handles',BOX,rim=True,shapes=M('handbag-torn-handles-limp'),**hide)}
    for n in range(SHEETS): T[f'tissue {n+1}']=m('Tissue paper','#fbf8f0','tissue-paper',PBOX,shapes=M('tissue-paper-bent','tissue-paper-lying'),**hide)
    for n in range(BITS): T[f'gold bit {n+1}']=m('Gold bit',GOLD,'gold-lock' if n==0 else 'gold-ring',.06,**hide)
    return T
if __name__=='__main__':
    write_models(); read=lambda n:json.load(open(OUTDIR+n)) if os.path.exists(OUTDIR+n) else None
    T=bag_track(read('dog.json'),read('lady.json')); json.dump({'framesPerSecond':12,'count':OUT+1,'things':T},open(OUTDIR+'bag.json','w')); json.dump(things(),open(OUTDIR+'bag-things.json','w'),indent=1); print({k:len(v['at']) for k,v in T.items()})
