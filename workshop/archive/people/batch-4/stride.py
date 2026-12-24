"""Sideways walks of 16 pictures from one: the foot on the floor stays where it is, and the legs bend to reach it."""
import sys; sys.path.insert(0,'/tmp/new26'); sys.argv=sys.argv[:1]+sys.argv[1:]
from adm import *
N=16; D=.56
# reach: how far ahead the heel lands, off: how far behind the toe leaves, both in cells; lift, swing of the arm, bob
GAIT={
 'dealer':dict(ahead=18,behind=33,lift=6,arm=24,fore=12,bob=4.2,down=.4,tail=.7),        # glides
 'captain':dict(ahead=24,behind=36,lift=12,arm=44,fore=8,bob=5.2,tail=.5),      # marches
 'valet':dict(ahead=33,behind=47,lift=17,arm=58,fore=44,bob=5.6,tail=.8,down=5.2),
 'concierge':dict(ahead=20,behind=33,lift=7,arm=14,fore=10,bob=4.2,down=.8,tail=1.6),
 'admirer':dict(ahead=20,behind=36,lift=8,arm=36,fore=16,bob=5.0,down=.5,tail=.9),
}
ease=lambda t:t*t*(3-2*t)
def foot(p,g,c,toe,high):
    """Where the ankle is, from under the hip and off the floor, and how the foot tilts: heel up is negative."""
    S=(g['ahead']+g['behind'])*c/(2*D)     # one step; the floor goes by at 2S a cycle
    p%=1; flat=lambda q:g['ahead']*c-2*S*q
    def off(x,tilt):                       # tilted round the toe, which stays put
        t=np.radians(-tilt); tx,ty=toe,high; return x+tx-(tx*np.cos(t)+(-ty)*np.sin(t))*1.,  high_up(t,tx,ty)
    def high_up(t,tx,ty): return tx*np.sin(t)+ty*np.cos(t)-ty
    if p<D:
        up=-52*ease(max(0,(p-.33)/(D-.33)))**1.25 if p>.33 else 14*(1-ease(min(1,p/.07)))
        x=flat(p)
        if up<0: x,h=off(x,up); return x,h,up
        return x,0,up
    x0,h0=off(flat(D),-52.); t=(p-D)/(1-D); T=1-D; v=-2*S*T
    x1=g['ahead']*c; m0,m1=v*.15,v*.55     # it leaves forward and slows down as it lands
    x=(2*t**3-3*t*t+1)*x0+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*x1+(t**3-t*t)*m1
    h=h0*(1-t)**2+g['lift']*c*np.sin(np.pi*t**.8)*(1-t)**.35
    tilt=-52*(1-ease(min(1,t/.62)))+14*ease(max(0,(t-.45)/.55)); return x,h,tilt
def swinging(p,q,shade,lift,hipy):
    """A leg with its ankle at q from the hip in the picture: the angles for leg()."""
    J=p['J']; H,K,A=[np.array(J[k],float) for k in 'HKA']; l1,l2=np.hypot(*(K-H)),np.hypot(*(A-K)); v=np.array(q); d=np.hypot(*v)
    if d>l1+l2-.5: v=v*((l1+l2-.5)/d); d=l1+l2-.5
    a=np.arctan2(v[0],v[1]); b=np.arccos(np.clip((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)); th=a+b      # the knee points ahead
    k=np.array([np.sin(th),np.cos(th)])*l1; s=v-k; sh=np.arctan2(s[0],s[1])
    pic=lambda u:np.arctan2(u[0],u[1]); return np.degrees(th-pic(K-H)),np.degrees(sh-pic(A-K))
def tail(torso,p,ph,amount,hipy):
    """The coat hangs behind what the hips do: its hem swings a little late."""
    rgb,a=torso; y,x=np.indices(a.shape,dtype=np.float32); top=p['J']['S'][1]+(hipy-p['J']['S'][1])*.62; f=np.clip((y-top)/(hipy-top),0,1.3)**1.6
    sx=x-f*amount*np.cos(2*np.pi*(2*ph-.16)); g=lambda v:ndi.map_coordinates(v,[y,sx],order=1,mode='nearest'); return np.stack([g(rgb[...,i]) for i in range(3)],-1),ndi.map_coordinates(a,[y,sx],order=1)
def walk16(w,n=N):
    p=pieces(w); d=R[w]; P=p['P']; g=GAIT[w]; J=p['J']; t=art(w+'-cross',0,FR.get(w,4)); r0,a0=crossof(w); s=same(w+'-cross',r0,a0,t,palette_of(*NAMES.get(w,[w+'-cross'])),**({'calm':1.2}))
    c=s.cell; wide=21 if w=='valet' else 8; s.w+=2*wide; s.at=(s.at[0]+P-wide*c,s.at[1]+P); G=ground(p['rgb'],p['a']); H,A=J['H'],J['A']
    fm=p['a']*p['m']['foot']; ys,xs=np.nonzero(fm>.5); toe=xs.max()-14-A[0]; high=G-A[1]-d.get('tilted',4)
    out=[]; low=[]
    for i in range(n):
        ph=i/n; up=c*g['bob']*(.5-.5*np.cos(4*np.pi*(ph-.03)))-c*g.get('down',1.2)     # lowest as a foot lands
        legs=[]
        for q in (ph,ph+.5):
            x,h,tilt=foot(q,g,c,toe,high); a_=swinging(p,(x+d.get('hipx',0),A[1]+0-H[1]+up-h+d.get('tilted',4)*0),1,0,0); legs.append((*a_,tilt+d.get('footat',0)))
        sw=.5-.5*np.cos(2*np.pi*ph); lag=.5-.5*np.cos(2*np.pi*(ph-.05)); far=-g['arm']*sw
        z=(np.zeros_like(p['rgb']),np.zeros_like(p['a'])); L=(0,-up); car=d.get('carries')
        if far>-26: z=over(z,turn(p['rgb'],p['far'],J['FS'],far,(J['FS'][0],J['FS'][1]-up)))
        z=over(z,leg(p,*legs[1],.80,L)); z=over(z,leg(p,*legs[0],1.,L))
        hem=np.interp(H[0]-P,*zip(*d['hem']))+P
        z=over(z,turn(*tail(p['torso'],p,ph,c*g['tail'],hem),J['S'],0,(J['S'][0],J['S'][1]-up)))
        m=p['m']['arm']; y,x=np.indices(m.shape); ax,ay=J['S'][0]-J['E'][0],J['S'][1]-J['E'][1]; k=np.hypot(ax,ay); tt=((x-J['E'][0])*ax+(y-J['E'][1])*ay)/k
        arm,fore=g['arm']*sw,g['arm']*lag+g['fore']*lag; S=(J['S'][0],J['S'][1]-up); E=move(J['S'],arm)(J['E']); E=(E[0],E[1]-up)
        z=over(z,turn(p['rgb'],p['arm']*(tt<9),J['E'],fore,E)); z=over(z,turn(p['rgb'],p['arm']*(tt>-9),J['S'],arm,S))
        low.append(round((ground(*z)-G)/c,1)); out.append(s.make(*z))
    metre=83.33; S=(g['ahead']+g['behind'])/(2*D)/metre
    print(w,'step %.2f m'%S,'ground',low); return out,S
FR={"admirer":2}
def sheet(rows,file,z=3,cols=8,bg=(120,130,120,255)):
    W=max(f.shape[1] for r in rows for f in r)*cols; H=sum(r[0].shape[0]*(-(-len(r)//cols)) for r in rows); s=Image.new('RGBA',(W,H),bg); y=0
    for r in rows:
        for i,f in enumerate(r): im=Image.fromarray(f); s.paste(im,(i%cols*f.shape[1],y+i//cols*f.shape[0]),im)
        y+=r[0].shape[0]*(-(-len(r)//cols))
    s.resize((s.width*z,s.height*z),0).convert('RGB').save(file)
def run16(n=16):
    """The buyer runs: the case swings, one knee drives forward, then the legs swap."""
    rgb,a=crossof('buyer'); r0,a0=rgb,a; rgb=px.clean_edges(rgb,a).astype(np.float32); P=60; (r_,c_)=ndi.distance_transform_edt(a<.9,return_indices=True)[1]; rgb=rgb[r_,c_]
    rgb=np.pad(rgb,((P,P),(P,P),(0,0)),mode='edge'); a=np.pad(a,P); sh=a.shape; Q=lambda *pts:mask(sh,[(x+P,y+P) for x,y in pts]); at=lambda x,y:(x+P,y+P)
    a=a*~Q((209,425),(240,425),(240,480),(209,480))*~Q((5,165),(22,165),(22,203),(5,203)); y,x=np.indices(sh)
    hem=np.interp(np.arange(sh[1])-P,[0,84,106,122,136,142,148,156,164,240],[247,247,248,236,204,215,250,257,250,250])+P; below=y>hem[None]
    case=a*Q((0,206),(38,210),(62,216),(66,220),(92,238),(80,306),(50,306),(0,280)); arm=a*Q((82,64),(92,80),(92,112),(80,124),(62,140),(59,160),(63,190),(66,216),(36,216),(28,190),(28,120),(60,85))*(case==0)
    far=a*Q((184,75),(205,80),(235,150),(235,195),(186,195),(186,150)); up_=((far>0)&(y>P+138))
    thighF=a*Q((112,250),(152,245),(163,330),(165,370),(122,345),(118,320))*below; shinF=a*Q((118,325),(164,340),(180,428),(148,442),(140,425))*below; footF=a*Q((142,428),(172,420),(212,432),(212,472),(142,472))
    kn=np.hypot(x-P-143,y-P-338); thighF=thighF*((y<P+338)|(kn<19)); shinF=shinF*((y>P+338)|(kn<19))
    rear=a*Q((84,247),(108,248),(124,322),(118,342),(40,374),(40,412),(14,412),(14,336),(36,336),(90,306))*(case==0)
    known=(a>.95)&Q((96,90),(150,90),(140,200),(100,235),(94,180)); back=Q((82,70),(80,125),(80,170),(76,212),(80,240),(92,247),(110,247),(112,100))&~below; gone=ndi.binary_dilation((arm+case)>0,iterations=5)
    trgb=np.where(((back|(arm>0))&gone)[...,None],fill(rgb,known,np.ones(sh,bool)),rgb); ta=np.maximum(a*~below*(arm==0)*(case==0)*(far==0),back.astype(np.float32))
    lrgb=fill(rgb,(a>.95)&ndi.binary_erosion(below,iterations=3)&(case==0),np.ones(sh,bool)); ta0=ta
    S,E,W=at(84,90),at(46,150),at(50,205); Hf,K,A=at(134,235),at(144,335),at(160,432); Hr=at(118,250); FS=at(190,90)
    t=art('buyer-cross',0,4); s=same('buyer-cross',r0,a0,t,palette_of('buyer-cross')); like=close(s.make(r0,a0),t); s.at=(s.at[0]+P,s.at[1]+P); g=ground(rgb,a); out=[]; info=[]; wide=16; s.w+=2*wide; s.at=(s.at[0]-wide*s.cell,s.at[1])
    from scipy.interpolate import CubicSpline
    key=np.array([0,.12,.24,.34,.48,.62,.78,.9]); per=lambda v:CubicSpline(np.r_[key,1],np.r_[v,v[0]],bc_type='periodic')
    TH=per([30,14,-10,-27,-20,12,44,42]); FL=per([14,34,24,12,72,104,78,28]); FT=per([10,2,-14,-48,-62,-40,-8,10]); c=s.cell
    def limb(ph,shade,up):
        ph%=1; th,sh_,ft=float(TH(ph)),float(TH(ph)-FL(ph)),float(FT(ph)); H=(Hf[0],Hf[1]-up); t1=th-5.7; t2=sh_-9.4
        k=move(Hf,t1)(K); k=(k[0],k[1]-up); q=move(K,t2)(A); an=(k[0]+q[0]-K[0],k[1]+q[1]-K[1])
        z=turn(rgb,footF,A,ft+min(0,sh_)*.6,an,shade); z=over(z,turn(rgb,shinF,K,t2,k,shade)); return over(z,turn(lrgb,thighF,Hf,t1,H,shade))
    base=None
    for i in range(n):
        ph=i/n; up=c*(1.5+3.2*np.cos(4*np.pi*(ph-.43))); sw=18-18*np.cos(2*np.pi*ph); fo=20-22*np.cos(2*np.pi*(ph-.04)); hang=6-9*np.cos(2*np.pi*(ph-.1)); fa=-19+19*np.cos(2*np.pi*ph)
        U=lambda p:(p[0],p[1]-up); z=(np.zeros_like(rgb),np.zeros_like(a)); z=over(z,turn(rgb,far,FS,fa,U(FS)))
        L1,L2=limb(ph+.5,.8,up),limb(ph,1.,up); z=over(over(z,L1),L2)
        e=U(move(S,sw)(E)); w=move(E,fo)(W); w=(w[0]+e[0]-E[0],w[1]+e[1]-E[1]); z=over(z,turn(trgb,ta,S,0,U(S)))
        nn=np.hypot(S[0]-E[0],S[1]-E[1]); tt=((x-E[0])*(S[0]-E[0])+(y-E[1])*(S[1]-E[1]))/nn
        z=over(z,turn(rgb,case,W,hang,w)); z=over(z,turn(rgb,arm*(tt<9),E,fo,e)); z=over(z,turn(rgb,arm*(tt>-9),S,sw,U(S)))
        info.append(round((ground(*z)-g)/c,1)); out.append((z,up))
    drop=max(info)*c; s.at=(s.at[0],s.at[1]+drop); r=[s.make(*z) for z,_ in out]
    print('buyer',like,'lowest',[float(v) for v in info]); return r,.88
def go(w): return run16() if w=='buyer' else walk16(w)
if __name__=='__main__':
    from multiprocessing import Pool
    ws=sys.argv[1:]
    with Pool(4) as P_: rs=P_.map(go,ws)
    for w,(r,S) in zip(ws,rs): Image.fromarray(np.concatenate(r,1)).save('/tmp/w/made/%s-cross.png'%w); sheet([r],'/tmp/w/s-%s.png'%w)
